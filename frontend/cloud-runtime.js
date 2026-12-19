/**
 * Adaptador fino entre o frontend vanilla e o Convex.
 *
 * - Usa o cliente oficial do Convex no navegador.
 * - Usa o AuthClient oficial e framework-agnóstico do Convex Auth (SPA).
 * - Não contém regra de autorização: o servidor resolve a identidade da sessão.
 */
import { ConvexClient } from "convex/browser";
import { AuthClient, defaultStorage } from "@convex-dev/auth/browser";
import { api } from "../convex/_generated/api.js";

const STATE_PAGE_SIZE = 200;
const ARCHIVE_PAGE_SIZE = 200;
const MAX_PAGES = 100;
const AUTH_CONFIRM_TIMEOUT_MS = 15000;

function storageNamespaceFor(url) {
  return `aprovado${String(url).replace(/[^a-zA-Z0-9]/g, "")}`;
}

function withTimeout(promise, timeoutMs, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Tempo esgotado: ${label}`)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function createCloudRuntime(config) {
  if (!config || typeof config.convexUrl !== "string" || !config.convexUrl.trim()) {
    throw new Error("convexUrl não configurada");
  }
  const convex = new ConvexClient(config.convexUrl);
  const authClient = new AuthClient({
    mode: "spa",
    storage: defaultStorage(),
    storageNamespace: storageNamespaceFor(config.convexUrl),
    authApi: {
      refreshSession: (refreshToken) =>
        convex.mutation(api.auth.refreshSession, { refreshToken }),
      signOut: (refreshToken) => convex.mutation(api.auth.signOut, { refreshToken }),
    },
  });

  const authListeners = new Set();
  let authApplied = false;
  let lastAuthenticated = false;
  let authSignature = "";

  function notifyAuth() {
    const snapshot = authClient.getSnapshot();
    const signature = JSON.stringify([snapshot.isLoading, snapshot.isAuthenticated]);
    if (signature === authSignature) return;
    authSignature = signature;
    for (const listener of authListeners) {
      try {
        listener(snapshot);
      } catch (error) {
        console.warn("[APROVADO] Falha ao notificar sessão:", error);
      }
    }
  }

  function applyAuthToConvex() {
    const snapshot = authClient.getSnapshot();
    if (authApplied && snapshot.isAuthenticated === lastAuthenticated) return;
    authApplied = true;
    lastAuthenticated = snapshot.isAuthenticated;
    // O Convex renova o token sob demanda chamando fetchAccessToken com
    // forceRefreshToken=true. O AuthClient cuida da rotação do refresh token.
    convex.setAuth(authClient.fetchAccessToken);
  }

  const unsubscribeAuthClient = authClient.subscribe(() => {
    applyAuthToConvex();
    notifyAuth();
  });

  async function confirmAuthentication(expected, timeoutMs = AUTH_CONFIRM_TIMEOUT_MS) {
    return await new Promise((resolve) => {
      let settled = false;
      let unsubscribe = () => {};
      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          unsubscribe();
        } catch (error) {
          console.warn("[APROVADO] Falha ao cancelar assinatura de auth:", error);
        }
        resolve(value);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      try {
        unsubscribe = convex.onUpdate(
          api.auth.isAuthenticated,
          {},
          (isAuthenticated) => {
            if (Boolean(isAuthenticated) === expected) finish(Boolean(isAuthenticated));
          },
          () => finish(false),
        );
      } catch (error) {
        finish(false);
      }
    });
  }

  async function init() {
    await authClient.init();
    applyAuthToConvex();
    notifyAuth();
    return authClient.getSnapshot();
  }

  function subscribeAuth(listener) {
    authListeners.add(listener);
    return () => authListeners.delete(listener);
  }

  function getAuthState() {
    return authClient.getSnapshot();
  }

  async function signIn(username, password) {
    const result = await convex.mutation(api.auth.signInWithUsernamePassword, {
      username,
      password,
    });
    if (result.status === "complete") {
      await authClient.setSession(result.tokens);
      applyAuthToConvex();
      await confirmAuthentication(true);
      notifyAuth();
    }
    return result;
  }

  async function signUp(username, password) {
    const result = await convex.mutation(api.auth.signUpWithUsernamePassword, {
      username,
      password,
    });
    if (result.status === "complete") {
      await authClient.setSession(result.tokens);
      applyAuthToConvex();
      await confirmAuthentication(true);
      notifyAuth();
    }
    return result;
  }

  async function signOut() {
    await authClient.signOut();
    applyAuthToConvex();
    notifyAuth();
  }

  async function waitForAuthentication(timeoutMs = AUTH_CONFIRM_TIMEOUT_MS) {
    if (!authClient.getSnapshot().isAuthenticated) return false;
    applyAuthToConvex();
    return await confirmAuthentication(true, timeoutMs);
  }

  async function me() {
    return await convex.query(api.users.me, {});
  }

  async function listArchivedIds() {
    const ids = [];
    let cursor = null;
    for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
      const result = await convex.query(api.questions.listArchived, {
        paginationOpts: { numItems: ARCHIVE_PAGE_SIZE, cursor },
      });
      ids.push(...result.page);
      if (result.isDone || !result.continueCursor) break;
      cursor = result.continueCursor;
    }
    return ids;
  }

  async function getMyState() {
    const answers = [];
    let preferences = null;
    let studyState = null;
    let cursor = null;
    for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
      const result = await convex.query(api.progress.getMyState, {
        paginationOpts: { numItems: STATE_PAGE_SIZE, cursor },
      });
      answers.push(...result.answers.page);
      if (result.preferences) preferences = result.preferences;
      if (result.studyState) studyState = result.studyState;
      if (result.answers.isDone || !result.answers.continueCursor) break;
      cursor = result.answers.continueCursor;
    }
    return { answers, preferences, studyState };
  }

  async function syncProgress(payload) {
    return await convex.mutation(api.progress.syncProgress, payload);
  }

  async function getMyHistory(limit = 20) {
    return await convex.query(api.progress.getMyHistory, { limit });
  }

  async function startSimulation(payload) {
    return await convex.mutation(api.simulations.start, payload);
  }

  async function submitSimulationAnswer(payload) {
    return await convex.mutation(api.simulations.submitAnswer, payload);
  }

  async function finishSimulation(simulationId) {
    return await convex.mutation(api.simulations.finish, { simulationId });
  }

  async function listMySimulations(limit = 20) {
    return await convex.query(api.simulations.listMine, { limit });
  }

  async function getMySimulation(simulationId) {
    return await convex.query(api.simulations.getMine, { simulationId });
  }

  function connectionState() {
    return convex.connectionState();
  }

  function subscribeConnectionState(listener) {
    return convex.subscribeToConnectionState(listener);
  }

  async function close() {
    unsubscribeAuthClient();
    authListeners.clear();
    await convex.close();
  }

  return {
    init,
    subscribeAuth,
    getAuthState,
    signIn,
    signUp,
    signOut,
    waitForAuthentication,
    me,
    listArchivedIds,
    getMyState,
    syncProgress,
    getMyHistory,
    startSimulation,
    submitSimulationAnswer,
    finishSimulation,
    listMySimulations,
    getMySimulation,
    connectionState,
    subscribeConnectionState,
    close,
  };
}

export { withTimeout };
