#!/usr/bin/env node
/**
 * E2E real da nuvem (Convex Auth + sincronização individual) no navegador.
 *
 * Pré-requisitos:
 *   1. `npx convex dev` ativo (deployment local anônimo);
 *   2. `npm run cloud:seed:questions` executado.
 *
 * O teste NÃO usa o config.js real: intercepta config.js no navegador e aponta
 * para o deployment local. O site publicado continua com config.js vazio.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { ConvexHttpClient } from "convex/browser";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const require = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
process.loadEnvFile(path.join(ROOT, ".env.local"));
const CONVEX_URL = process.env.CONVEX_URL;
const PASSWORD = "SenhaLocal!2026";
const BASELINE_CONTRAST = new Set(["#brand-date", ".brand-data-note"]);

if (!CONVEX_URL) {
  console.error("CONVEX_URL ausente. Inicie `npx convex dev` antes do teste E2E.");
  process.exit(1);
}
const parsed = new URL(CONVEX_URL);
if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname)) {
  console.error(`Este teste é somente para deployment local; URL recebida: ${CONVEX_URL}`);
  process.exit(1);
}

const BROWSER_PATH = [
  process.env.BROWSER_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((candidate) => candidate && existsSync(candidate));
if (!BROWSER_PATH) {
  console.error("Nenhum navegador Chromium encontrado. Defina BROWSER_PATH.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

let server;
let baseUrl;
let browser;
let context;
let page;
const errors = [];
const startedAt = Date.now();
const suffix = startedAt.toString(36) + Math.floor(Math.random() * 1296).toString(36);
const usernameA = `e2e${suffix}a`;
const usernameB = `e2e${suffix}b`;

async function step(name, fn) {
  const before = Date.now();
  try {
    await fn();
    console.log(`  ok  ${name} (${Date.now() - before} ms)`);
  } catch (error) {
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

async function startServer() {
  server = createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const prefix = "/aprovado/";
    if (url.pathname === "/" || url.pathname === "/aprovado") {
      response.writeHead(302, { Location: prefix }).end();
      return;
    }
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404).end("not found");
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(prefix.length)) || "index.html";
    const file = path.resolve(PUBLIC, relative);
    if (!file.startsWith(PUBLIC) || !existsSync(file) || statSync(file).isDirectory()) {
      response.writeHead(404).end("not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/aprovado/`;
}

async function pageStateHash(hash) {
  await page.evaluate((next) => { location.hash = next; }, hash);
}

async function waitForHeader(predicate, timeout = 20000) {
  await page.waitForFunction(
    (source) => {
      const button = document.querySelector("#cloud-account-button");
      return Boolean(button && new Function("label", `return ${source}`)(button.getAttribute("aria-label") || ""));
    },
    predicate,
    { timeout },
  );
}

async function waitServerState(username, check, timeout = 30000) {
  const deadline = Date.now() + timeout;
  let last = null;
  while (Date.now() < deadline) {
    try {
      const anon = new ConvexHttpClient(CONVEX_URL);
      const result = await anon.mutation("auth:signInWithUsernamePassword", {
        username,
        password: PASSWORD,
      });
      if (result.status === "complete") {
        const client = new ConvexHttpClient(CONVEX_URL, { auth: result.tokens.accessToken });
        const answers = [];
        let cursor = null;
        let preferences = null;
        let studyState = null;
        for (let index = 0; index < 20; index += 1) {
          const state = await client.query("progress:getMyState", {
            paginationOpts: { numItems: 100, cursor },
          });
          answers.push(...state.answers.page);
          preferences = state.preferences || preferences;
          studyState = state.studyState || studyState;
          if (state.answers.isDone || !state.answers.continueCursor) break;
          cursor = state.answers.continueCursor;
        }
        last = { answers, preferences, studyState };
        if (check(last)) return last;
      }
    } catch (error) {
      last = { error: String(error) };
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Tempo esgotado aguardando estado do servidor: ${JSON.stringify(last)}`);
}

async function selectDialogInput(selector, value) {
  await page.locator(selector).fill(value);
}

async function signUpInUi(username) {
  await page.locator("#cloud-account-button").click();
  await page.waitForSelector("#cloud-auth-form");
  if (await page.locator("#cloud-auth-switch").isVisible()) {
    await page.locator("#cloud-auth-switch").click();
  }
  await page.waitForFunction(() => document.querySelector("#cloud-auth-submit")?.textContent?.includes("Criar"));
  await selectDialogInput("#cloud-username", username);
  await selectDialogInput("#cloud-password", PASSWORD);
  await page.locator("#cloud-auth-submit").click();
}

async function signInInUi(username) {
  await page.locator("#cloud-account-button").click();
  await page.waitForSelector("#cloud-auth-form");
  if ((await page.locator("#cloud-auth-submit")?.innerText())?.includes("Criar")) {
    await page.locator("#cloud-auth-switch").click();
    await page.waitForFunction(() => document.querySelector("#cloud-auth-submit")?.textContent?.includes("Entrar"));
  }
  await selectDialogInput("#cloud-username", username);
  await selectDialogInput("#cloud-password", PASSWORD);
  await page.locator("#cloud-auth-submit").click();
}

async function openAccountDialog() {
  await page.locator("#cloud-account-button").click();
  await page.waitForSelector("#cloud-dialog[open]");
}

async function closeDialog() {
  if (await page.locator("#cloud-dialog").evaluate((dialog) => dialog.open).catch(() => false)) {
    await page.locator("#cloud-dialog").evaluate((dialog) => dialog.close());
    await page.waitForFunction(() => !document.querySelector("#cloud-dialog")?.open);
  }
}

async function axeInDialog() {
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;}",
  });
  await page.addScriptTag({ content: AXE_SOURCE });
  const result = await page.evaluate(async () => {
    const dialog = document.querySelector("#cloud-dialog");
    return await window.axe.run(dialog, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });
  const unexpected = result.violations
    .filter((violation) => ["serious", "critical"].includes(violation.impact))
    .flatMap((violation) =>
      violation.nodes
        .map((node) => ({ id: violation.id, target: node.target.join(" ") }))
        .filter(
          (node) =>
            !(violation.id === "color-contrast" && BASELINE_CONTRAST.has(node.target)),
        ),
    );
  assert.deepEqual(unexpected, [], "violações de acessibilidade no diálogo de conta");
}

async function main() {
  await startServer();
  browser = await chromium.launch({ executablePath: BROWSER_PATH, headless: true });
  context = await browser.newContext({ serviceWorkers: "block" });
  await context.route("**/config.js", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `window.APROVADO_CLOUD_CONFIG = { convexUrl: ${JSON.stringify(CONVEX_URL)} };`,
    }),
  );
  // Permite simular queda de conexão fechando os WebSockets reais no teste.
  await context.addInitScript(() => {
    const NativeWebSocket = window.WebSocket;
    window.__aprovadoTestSockets = [];
    window.WebSocket = class TestWebSocket extends NativeWebSocket {
      constructor(...args) {
        super(...args);
        window.__aprovadoTestSockets.push(this);
      }
    };
  });
  page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });

  console.log("E2E da nuvem — deployment local:", CONVEX_URL);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector("#cloud-account-button", { timeout: 20000 });

  await step("visitante resolve questão local; botão de conta é real", async () => {
    await pageStateHash("#/farmacia/00/1");
    await page.waitForSelector(".qcard .opt");
    await page.locator('.qcard .opt[data-choice="E"]').click();
    await page.waitForSelector(".result #result-title");
    assert.equal(await page.locator("#result-title").innerText(), "Certa");
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem("porfarrev-progress-v1") || "{}").answers?.["farmacia:00:1"]?.choice),
      "E",
    );
    assert.match(await page.locator("#cloud-account-button").getAttribute("aria-label"), /Entrar/);
  });

  await step("diálogo de autenticação está acessível", async () => {
    await page.locator("#cloud-account-button").click();
    await page.waitForSelector("#cloud-auth-form");
    await axeInDialog();
    await page.locator("#cloud-auth-switch").click();
    await page.waitForFunction(() => document.querySelector("#cloud-auth-submit")?.textContent?.includes("Criar"));
    await axeInDialog();
    await page.locator("#cloud-auth-switch").click();
    await page.waitForFunction(() => document.querySelector("#cloud-auth-submit")?.textContent?.includes("Entrar"));
  });

  await step("cadastro real, confirmação e migração do progresso local", async () => {
    await page.locator("#cloud-auth-switch").click();
    await page.waitForFunction(() => document.querySelector("#cloud-auth-submit")?.textContent?.includes("Criar"));
    await selectDialogInput("#cloud-username", usernameA);
    await selectDialogInput("#cloud-password", PASSWORD);
    await page.locator("#cloud-auth-submit").click();
    // O diálogo de migração abre automaticamente após a conta ativar.
    await page.waitForSelector("#cloud-migration-confirm", { timeout: 25000 });
    await axeInDialog();
    await page.locator("#cloud-migration-confirm").click();
    await page.waitForSelector("#cloud-migration-account", { timeout: 40000 });
    assert.match(
      await page.locator("#cloud-dialog").innerText(),
      /confirmadas pelo servidor/i,
    );
    await page.waitForFunction(() => {
      const marker = JSON.parse(localStorage.getItem("aprovado-guest-claim-v1") || "null");
      return Boolean(marker && marker.userId);
    });
    const state = await waitServerState(usernameA, (current) =>
      current.answers.some((answer) => answer.questionId === "farmacia:00:1"),
    );
    assert.equal(
      state.answers.find((answer) => answer.questionId === "farmacia:00:1")?.correct,
      true,
    );
    assert.equal(
      state.answers.find((answer) => answer.questionId === "farmacia:00:1")?.choice,
      "E",
    );
    assert.equal(state.answers.length, 1);
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem("porfarrev-progress-v1") || "{}").answers?.["farmacia:00:1"]?.choice),
      "E",
      "progresso local deve ser preservado depois da migração",
    );
  });

  await step("conta autenticada sincroniza novas respostas; histórico usa chave idempotente", async () => {
    await page.locator("#cloud-migration-account").click();
    await page.waitForSelector("#cloud-account-status");
    await page.waitForFunction(() => document.querySelector("#cloud-account-status")?.textContent?.includes("Sincron"));
    await axeInDialog();
    await closeDialog();
    await pageStateHash("#/farmacia/00/2");
    await page.waitForSelector(".qcard .opt");
    await page.locator('.qcard .opt[data-choice="D"]').click();
    await page.waitForSelector(".result #result-title");
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 30000 },
    );
    const state = await waitServerState(usernameA, (current) =>
      current.answers.some((answer) => answer.questionId === "farmacia:00:2"),
    );
    assert.equal(
      state.answers.find((answer) => answer.questionId === "farmacia:00:2")?.correct,
      true,
    );
    assert.equal(state.answers.length, 2);
    assert.equal(
      await page.evaluate(() => {
        const keys = Object.keys(localStorage).filter((key) => key.startsWith("aprovado-cloud-outbox-v1:"));
        if (!keys.length) return 0;
        return JSON.parse(localStorage.getItem(keys[0]) || "{}").ops?.length || 0;
      }),
      0,
    );
  });

  await step("simulado cronometrado persiste no servidor e retoma após recarregar", async () => {
    await page.locator("#aprovado-sim-button").click();
    await page.waitForSelector("#sim-quantity");
    await page.locator("#sim-subject").selectOption("farmacia");
    await page.locator("#sim-quantity").selectOption("5");
    await page.locator("#sim-duration").selectOption("30");
    await page.getByRole("button", { name: "Iniciar simulado" }).click();
    await page.waitForSelector(".sim-question");
    await page.locator(".sim-option").first().click();
    await page.waitForFunction(() => /Resposta (correta|incorreta)/.test(document.querySelector(".sim-note")?.textContent || ""));

    const client = await signIn(usernameA);
    const inProgress = (await client.query("simulations:listMine", { limit: 10 }))
      .find((item) => item.status === "in_progress");
    assert.ok(inProgress, "simulado deve existir no histórico da conta");
    assert.equal(inProgress.questionCount, 5);
    assert.equal(inProgress.durationMinutes, 30);
    assert.equal(inProgress.deadlineAt, inProgress.startedAt + 30 * 60_000);

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#aprovado-sim-button", { timeout: 20000 });
    await waitForHeader(`label.includes("${usernameA}")`);
    await page.locator("#aprovado-sim-button").click();
    await page.waitForSelector("#sim-quantity");
    await page.getByRole("button", { name: "Retomar" }).click();
    await page.waitForFunction(() => document.querySelector(".sim-kpis")?.textContent?.includes("Questão 2 de 5"));
    await page.getByRole("button", { name: "Finalizar prova" }).click();
    await page.waitForSelector(".sim-wrap h1");
    await page.waitForFunction(() => document.querySelector(".sim-wrap h1")?.textContent === "Resultado do simulado");
    const completed = (await client.query("simulations:listMine", { limit: 10 }))
      .find((item) => item.simulationId === inProgress.simulationId);
    assert.equal(completed?.status, "completed");
    assert.equal(completed?.answeredCount, 1);
  });

  await step("recarregar mantém a sessão e a projeção da conta", async () => {
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#cloud-account-button", { timeout: 20000 });
    await waitForHeader(`label.includes("${usernameA}")`);
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 30000 },
    );
    await pageStateHash("#/farmacia/00/1");
    await page.waitForSelector(".qcard .result #result-title");
    assert.equal(await page.locator("#result-title").innerText(), "Certa");
    assert.equal(await page.locator("#cloud-dialog").evaluate((dialog) => dialog.open), false);
  });

  await step("respostas offline ficam na fila local e sincronizam ao reconectar", async () => {
    await pageStateHash("#/farmacia/00/3");
    await page.waitForSelector(".qcard .opt");
    await context.setOffline(true);
    // O Chromium não fecha WebSockets existentes ao emular offline; fechamos
    // os sockets capturados para simular a perda de conexão de forma realista.
    await page.evaluate(() => {
      for (const socket of window.__aprovadoTestSockets || []) {
        try {
          socket.close();
        } catch (error) {}
      }
    });
    await page.waitForFunction(
      () => {
        const label = document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "";
        return /Sem conexão|Conectando/.test(label);
      },
      null,
      { timeout: 20000 },
    );
    await page.locator('.qcard .opt[data-choice="D"]').click();
    await page.waitForSelector(".result #result-title");
    const queued = await page.evaluate(() => {
      const keys = Object.keys(localStorage).filter((key) => key.startsWith("aprovado-cloud-outbox-v1:"));
      return keys.map((key) => {
        const outbox = JSON.parse(localStorage.getItem(key) || "{}");
        return outbox.ops?.some((op) => op.questionId === "farmacia:00:3") || false;
      });
    });
    assert.ok(queued.some(Boolean), "a tentativa offline deve estar persistida na fila local");
    await context.setOffline(false);
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 45000 },
    );
    const state = await waitServerState(usernameA, (current) =>
      current.answers.some((answer) => answer.questionId === "farmacia:00:3"),
    );
    assert.equal(
      state.answers.find((answer) => answer.questionId === "farmacia:00:3")?.correct,
      true,
    );
  });

  await step("cabeçalho com botão de conta e diálogo cabem na tela", async () => {
    await pageStateHash("#/");
    await page.waitForSelector(".brand-hero");
    for (const viewport of [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(120);
      // Verifica o cabeçalho (onde o botão de conta foi inserido). O restante
      // da página tem dívida visual herdada da PR #10, registrada na documentação.
      const metrics = await page.evaluate(() => {
        const header = document.querySelector(".top");
        const visible = [...header.children].filter((element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0;
        });
        const offenders = visible
          .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return `${element.tagName}.${element.className} left=${Math.round(rect.left)} right=${Math.round(rect.right)}`;
          });
        return {
          headerScrollWidth: header.scrollWidth,
          headerClientWidth: header.clientWidth,
          maxChildRight: Math.max(...visible.map((element) => element.getBoundingClientRect().right)),
          innerWidth: window.innerWidth,
          offenders,
        };
      });
      assert.ok(
        metrics.offenders.length === 0 &&
          metrics.headerScrollWidth <= metrics.headerClientWidth + 1 &&
          metrics.maxChildRight <= metrics.innerWidth + 1,
        `cabeçalho com overflow em ${viewport.width}px: ${JSON.stringify(metrics)}`,
      );
    }
    await page.setViewportSize({ width: 360, height: 800 });
    await openAccountDialog();
    await page.waitForSelector("#cloud-account-status");
    const dialogMetrics = await page.evaluate(() => {
      const rect = document.querySelector("#cloud-dialog").getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width, innerWidth: window.innerWidth };
    });
    assert.ok(
      dialogMetrics.left >= -1 &&
        dialogMetrics.right <= dialogMetrics.innerWidth + 1 &&
        dialogMetrics.width <= dialogMetrics.innerWidth,
      `diálogo de conta com overflow: ${JSON.stringify(dialogMetrics)}`,
    );
    await closeDialog();
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  await step("sair restaura o progresso local e não vaza conta no botão", async () => {
    await openAccountDialog();
    assert.match(await page.locator("#cloud-account-status").innerText(), /Sincronizado/);
    await page.locator("#cloud-sign-out").click();
    await page.waitForFunction(() => {
      const label = document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "";
      return label === "Entrar na sua conta";
    }, null, { timeout: 20000 });
    assert.equal(await page.locator("#cloud-dialog").evaluate((dialog) => dialog.open), false);
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("porfarrev-progress-v1") || "{}").answers?.["farmacia:00:1"]?.choice === "E",
    );
  });

  await step("segunda conta não herda o progresso local de outra conta", async () => {
    await signUpInUi(usernameB);
    await waitForHeader(`label.includes("${usernameB}")`);
    await page.waitForTimeout(1800);
    assert.equal(
      await page.locator("#cloud-dialog").evaluate((dialog) => dialog.open),
      false,
      "diálogo de migração não deve abrir automaticamente para outra conta",
    );
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 30000 },
    );
    await openAccountDialog();
    assert.equal(await page.locator("#cloud-migrate-local").count(), 0);
    assert.match(await page.locator("#cloud-dialog").innerText(), /outra conta/i);
    await closeDialog();
    await pageStateHash("#/farmacia/00/1");
    await page.waitForSelector(".qcard .opt");
    assert.equal(await page.locator(".qcard .result").count(), 0);
    const stateB = await waitServerState(usernameB, () => true);
    assert.equal(stateB.answers.length, 0, "a segunda conta não deve receber respostas da primeira");
  });

  await step("entrar novamente na primeira conta recupera os dados da nuvem", async () => {
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 30000 },
    );
    await openAccountDialog();
    await page.locator("#cloud-sign-out").click();
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "") === "Entrar na sua conta",
      null,
      { timeout: 20000 },
    );
    await signInInUi(usernameA);
    await waitForHeader(`label.includes("${usernameA}")`);
    await page.waitForFunction(
      () => (document.querySelector("#cloud-account-button")?.getAttribute("aria-label") || "").includes("Sincronizado"),
      null,
      { timeout: 30000 },
    );
    await pageStateHash("#/farmacia/00/2");
    await page.waitForSelector(".qcard .result #result-title");
    assert.equal(await page.locator("#result-title").innerText(), "Certa");
    await page.waitForTimeout(1200);
    assert.equal(await page.locator("#cloud-dialog").evaluate((dialog) => dialog.open), false);
  });
}

let exitCode = 0;
try {
  await main();
} catch (error) {
  exitCode = 1;
  console.error("\nFalhou:", error?.stack || error);
} finally {
  if (exitCode !== 0 && page) {
    try {
      const dialogText = await page.locator("#cloud-dialog").innerText({ timeout: 1000 });
      console.error("Diálogo no momento da falha:\n" + dialogText.slice(0, 1500));
    } catch (error) {}
    try {
      console.error(
        "Botão de conta:",
        await page.locator("#cloud-account-button").getAttribute("aria-label", { timeout: 1000 }),
      );
    } catch (error) {}
    try {
      const local = await page.evaluate(() =>
        Object.fromEntries(
          Object.keys(localStorage)
            .filter((key) => key.startsWith("aprovado-") || key === "porfarrev-progress-v1")
            .map((key) => [key, (localStorage.getItem(key) || "").slice(0, 700)]),
        ),
      );
      console.error("LocalStorage:", JSON.stringify(local, null, 2));
    } catch (error) {}
    console.error("Erros do navegador:", errors.slice(0, 20));
  }
  const unexpectedErrors = errors.filter(
    (message) => !/WebSocket|net::ERR_INTERNET_DISCONNECTED|net::ERR_NETWORK|Failed to load resource/i.test(message),
  );
  if (unexpectedErrors.length > 0) {
    console.error("Erros inesperados do navegador:");
    for (const message of unexpectedErrors.slice(0, 20)) console.error(" -", message);
    exitCode = 1;
  }
  if (browser) await browser.close().catch(() => {});
  if (server) await new Promise((resolve) => server.close(resolve));
  console.log(`\nDuração: ${Math.round((Date.now() - startedAt) / 1000)}s`);
  process.exit(exitCode);
}
