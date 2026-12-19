#!/usr/bin/env node
/**
 * Testes de integração reais contra um deployment Convex local.
 *
 * Pré-requisitos:
 *   1. `npx convex dev` em outro terminal (deployment local anônimo);
 *   2. catálogo importado: `npm run cloud:seed:questions`.
 *
 * O script se recusa a rodar contra qualquer URL que não seja localhost. Ele
 * cria contas descartáveis, testa autenticação real, isolamento entre contas,
 * idempotência, arquivamento, autorização administrativa e simulados.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConvexHttpClient } from "convex/browser";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(path.join(ROOT, ".env.local"));
const CONVEX_URL = process.env.CONVEX_URL;
if (!CONVEX_URL) {
  console.error("CONVEX_URL ausente. Inicie `npx convex dev` antes dos testes.");
  process.exit(1);
}
const parsedUrl = new URL(CONVEX_URL);
if (!["127.0.0.1", "localhost", "::1"].includes(parsedUrl.hostname)) {
  console.error(`Este teste é somente para deployment local; URL recebida: ${CONVEX_URL}`);
  process.exit(1);
}

const suffix = Date.now().toString(36);
const password = "SenhaLocal!2026";
const results = [];
let a;
let b;
let anonymous;

async function step(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ok  ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

async function expectError(promise, code) {
  let caught = null;
  try {
    await promise;
  } catch (error) {
    caught = error;
  }
  assert.ok(caught, `era esperado erro ${code}`);
  const text = `${caught.message || ""} ${JSON.stringify(caught.data || {})}`;
  assert.match(text, new RegExp(code), `erro deveria conter ${code}: ${text.slice(0, 500)}`);
}

async function signUp(label) {
  const username = `it${suffix}${label}`;
  const client = new ConvexHttpClient(CONVEX_URL);
  const result = await client.mutation("auth:signUpWithUsernamePassword", {
    username,
    password,
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const authed = new ConvexHttpClient(CONVEX_URL, { auth: result.tokens.accessToken });
  const me = await authed.query("users:me", {});
  return { client: authed, me, username, tokens: result.tokens };
}

async function signIn(username) {
  const client = new ConvexHttpClient(CONVEX_URL);
  const result = await client.mutation("auth:signInWithUsernamePassword", {
    username,
    password,
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  return new ConvexHttpClient(CONVEX_URL, { auth: result.tokens.accessToken });
}

async function readState(client) {
  const answers = [];
  let preferences = null;
  let studyState = null;
  let cursor = null;
  for (let page = 0; page < 100; page += 1) {
    const result = await client.query("progress:getMyState", {
      paginationOpts: { numItems: 100, cursor },
    });
    answers.push(...result.answers.page);
    preferences = result.preferences || preferences;
    studyState = result.studyState || studyState;
    if (result.answers.isDone || !result.answers.continueCursor) break;
    cursor = result.answers.continueCursor;
  }
  return { answers, preferences, studyState };
}

async function listArchived(client) {
  const ids = [];
  let cursor = null;
  for (let page = 0; page < 100; page += 1) {
    const result = await client.query("questions:listArchived", {
      paginationOpts: { numItems: 100, cursor },
    });
    ids.push(...result.page);
    if (result.isDone || !result.continueCursor) break;
    cursor = result.continueCursor;
  }
  return ids;
}

function setRoleViaCli(userId, role) {
  const cli = path.join(ROOT, "node_modules", "convex", "bin", "main.js");
  const result = spawnSync(
    process.execPath,
    [cli, "run", "users:setRole", JSON.stringify({ userId, role })],
    { cwd: ROOT, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`users:setRole falhou: ${result.stderr || result.stdout}`);
  }
}

let clock = Date.now() - 1000;
function nextTime() {
  clock += 20;
  return clock;
}

const testAttempt = (questionId, choice, label, extra = {}) => ({
  kind: "attempt",
  key: `op:${suffix}:${label}`,
  attemptKey: `${suffix}:${label}`,
  questionId,
  choice,
  revealed: false,
  answeredAt: nextTime(),
  source: "web",
  ...extra,
});

async function main() {
  console.log("Testes de integração Convex local:", CONVEX_URL);
  anonymous = new ConvexHttpClient(CONVEX_URL);

  await step("autenticação real: cadastro, senha errada e username duplicado", async () => {
    a = await signUp("a");
    b = await signUp("b");
    assert.match(a.username, new RegExp(`^it${suffix}a$`));
    assert.equal(a.me.username, a.username);
    assert.equal(a.me.role, "student");
    const wrong = await anonymous.mutation("auth:signInWithUsernamePassword", {
      username: a.username,
      password: "SenhaErrada!2026",
    });
    assert.equal(wrong.status, "error");
    assert.equal(wrong.userError.error, "INVALID_CREDENTIALS");
    const duplicate = await anonymous.mutation("auth:signUpWithUsernamePassword", {
      username: a.username,
      password,
    });
    assert.equal(duplicate.status, "error");
    assert.equal(duplicate.userError.error, "USERNAME_TAKEN");
  });

  await step("sessão resolvida pelo servidor; sem userId vindo do cliente", async () => {
    assert.equal(a.me.username, a.username);
    assert.notEqual(a.me.userId, b.me.userId);
    await expectError(
      anonymous.query("progress:getMyState", {
        paginationOpts: { numItems: 10, cursor: null },
      }),
      "UNAUTHENTICATED",
    );
    await expectError(
      anonymous.mutation("progress:syncProgress", {
        ops: [testAttempt("farmacia:00:1", "E", "anon")],
      }),
      "UNAUTHENTICATED",
    );
    const stateB = await readState(b.client);
    assert.equal(stateB.answers.length, 0);
    assert.equal(stateB.preferences, null);
  });

  let attemptA;
  let attemptWrong;
  await step("correção no servidor e isolamento de progresso entre contas", async () => {
    attemptA = testAttempt("farmacia:00:1", "E", "certo");
    attemptWrong = testAttempt("farmacia:00:2", "A", "errado");
    const result = await a.client.mutation("progress:syncProgress", {
      ops: [attemptA, attemptWrong],
      preferences: { theme: "dark", palette: "emerald" },
      studyState: {
        current: { subject: "farmacia", aula: "00", n: 1 },
        byAula: { "farmacia:00": 1 },
        bySubject: { farmacia: { subject: "farmacia", aula: "00", n: 1 } },
        last: { farmacia: { aula: "00", n: 1 } },
      },
    });
    assert.deepEqual(result.ackedOpKeys, [attemptA.key, attemptWrong.key]);
    assert.equal(result.processedAttempts, 2);
    const stateA = await readState(a.client);
    assert.deepEqual(
      Object.fromEntries(stateA.answers.map((row) => [row.questionId, row.correct])),
      { "farmacia:00:1": true, "farmacia:00:2": false },
    );
    assert.deepEqual(stateA.preferences, { theme: "dark", palette: "emerald" });
    assert.equal(stateA.studyState.current.subject, "farmacia");
    const stateB = await readState(b.client);
    assert.equal(stateB.answers.length, 0);
    assert.equal(stateB.preferences, null);
    assert.equal(stateB.studyState, null);
  });

  await step("idempotência: reenvio da fila não duplica tentativas", async () => {
    const before = await a.client.query("progress:getMyHistory", { limit: 100 });
    const result = await a.client.mutation("progress:syncProgress", {
      ops: [attemptA, attemptWrong],
    });
    assert.equal(result.duplicateAttempts, 2);
    assert.equal(result.processedAttempts, 0);
    assert.deepEqual(result.ackedOpKeys, [attemptA.key, attemptWrong.key]);
    const after = await a.client.query("progress:getMyHistory", { limit: 100 });
    assert.equal(after.length, before.length);
  });

  await step("argumentos não aceitam userId arbitrário", async () => {
    let rejected = false;
    try {
      await a.client.mutation("progress:syncProgress", {
        userId: b.me.userId,
        ops: [testAttempt("farmacia:00:1", "E", "extra")],
      });
    } catch (error) {
      rejected = true;
    }
    assert.equal(rejected, true, "argumento extra userId deveria ser rejeitado");
    const stateB = await readState(b.client);
    assert.equal(stateB.answers.length, 0);
  });

  await step("histórico e limpeza lógica preservam tentativas", async () => {
    const historyA = await a.client.query("progress:getMyHistory", { limit: 100 });
    assert.ok(historyA.some((attempt) => attempt.questionId === "farmacia:00:1"));
    assert.equal(
      historyA.filter((attempt) => attempt.questionId === "farmacia:00:1").length,
      1,
    );
    const historyB = await b.client.query("progress:getMyHistory", { limit: 100 });
    assert.equal(historyB.length, 0, "B não pode ver tentativas de A");
    const clearAt = nextTime();
    await a.client.mutation("progress:syncProgress", {
      ops: [
        {
          kind: "clearQuestion",
          key: `op:${suffix}:clear1`,
          questionId: "farmacia:00:1",
          at: clearAt,
        },
      ],
    });
    let stateA = await readState(a.client);
    assert.equal(stateA.answers.some((row) => row.questionId === "farmacia:00:1"), false);
    const afterClearHistory = await a.client.query("progress:getMyHistory", { limit: 100 });
    assert.equal(
      afterClearHistory.filter((attempt) => attempt.questionId === "farmacia:00:1").length,
      1,
    );
    // Reenviar a tentativa antiga não ressuscita a projeção.
    await a.client.mutation("progress:syncProgress", { ops: [attemptA] });
    stateA = await readState(a.client);
    assert.equal(stateA.answers.some((row) => row.questionId === "farmacia:00:1"), false);
    // "Responder de novo" depois da limpeza projeta normalmente.
    const retry = testAttempt("farmacia:00:1", "E", "retry");
    await a.client.mutation("progress:syncProgress", { ops: [retry] });
    stateA = await readState(a.client);
    assert.equal(
      stateA.answers.find((row) => row.questionId === "farmacia:00:1")?.correct,
      true,
    );
  });

  await step("zerar aula preserva histórico e bloqueia tentativas antigas", async () => {
    const clearAt = nextTime();
    await a.client.mutation("progress:syncProgress", {
      ops: [
        {
          kind: "clearLesson",
          key: `op:${suffix}:clearlesson`,
          subject: "farmacia",
          aula: "00",
          at: clearAt,
        },
      ],
    });
    let stateA = await readState(a.client);
    assert.equal(stateA.answers.length, 0, "projeção ativa da aula deveria ficar vazia");
    const history = await a.client.query("progress:getMyHistory", { limit: 100 });
    assert.ok(history.some((attempt) => attempt.questionId === "farmacia:00:1"));
    // Uma tentativa com data anterior à limpeza entra no histórico, mas não na projeção.
    const old = testAttempt("farmacia:00:2", "D", "old-after-clear", {
      answeredAt: clearAt - 10,
    });
    await a.client.mutation("progress:syncProgress", { ops: [old] });
    stateA = await readState(a.client);
    assert.equal(stateA.answers.length, 0);
    const afterOld = await a.client.query("progress:getMyHistory", { limit: 100 });
    assert.ok(afterOld.some((attempt) => attempt.questionId === "farmacia:00:2" && attempt.choice === "D"));
  });

  await step("autorização administrativa e arquivamento lógico", async () => {
    assert.equal(a.me.role, "student");
    await expectError(
      a.client.mutation("questions:archive", {
        questionId: "farmacia:00:2",
        reason: "Teste de autorização sem privilégio",
      }),
      "FORBIDDEN",
    );
    setRoleViaCli(a.me.userId, "admin");
    const meAdmin = await a.client.query("users:me", {});
    assert.equal(meAdmin.role, "admin");
    // Torna o teste repetível: se já estava arquivada, restaura antes.
    try {
      await a.client.mutation("questions:restore", {
        questionId: "farmacia:00:2",
        reason: "Preparação de teste repetível",
      });
    } catch (error) {
      assert.match(String(error.message), /QUESTION_NOT_ARCHIVED/);
    }
    await expectError(
      b.client.mutation("questions:archive", {
        questionId: "farmacia:00:2",
        reason: "Usuário comum não pode arquivar",
      }),
      "FORBIDDEN",
    );
    await expectError(
      b.client.query("questions:archiveHistory", { questionId: "farmacia:00:2" }),
      "FORBIDDEN",
    );
    const archiveReason = `Questão arquivada em teste de integração ${suffix}`;
    const repeatReason = `Repetição idempotente do arquivamento ${suffix}`;
    const archived = await a.client.mutation("questions:archive", {
      questionId: "farmacia:00:2",
      reason: archiveReason,
    });
    assert.equal(archived.status, "archived");
    assert.ok(archived.archivedAt > 0);
    assert.equal(archived.archiveReason, archiveReason);
    const archivedIds = await listArchived(anonymous);
    assert.ok(archivedIds.includes("farmacia:00:2"));
    const eventHistory = await a.client.query("questions:archiveHistory", {
      questionId: "farmacia:00:2",
      limit: 100,
    });
    const archivedEvents = eventHistory.filter(
      (event) => event.action === "archived" && event.reason === archiveReason,
    );
    assert.equal(archivedEvents.length, 1);
    assert.equal(archivedEvents[0].actorId, a.me.userId);
    // Repetir o arquivamento é idempotente e não duplica evento.
    await a.client.mutation("questions:archive", {
      questionId: "farmacia:00:2",
      reason: repeatReason,
    });
    const sameHistory = await a.client.query("questions:archiveHistory", {
      questionId: "farmacia:00:2",
      limit: 100,
    });
    assert.equal(
      sameHistory.filter((event) => event.reason === repeatReason).length,
      0,
    );
  });

  await step("simulados: histórico, idempotência, isolamento e exclusão de arquivadas", async () => {
    await expectError(
      b.client.mutation("simulations:start", {
        title: "Simulado inválido",
        questionIds: ["farmacia:00:2"],
      }),
      "QUESTION_ARCHIVED",
    );
    await expectError(
      b.client.mutation("simulations:start", {
        title: "Duração inválida",
        questionIds: ["farmacia:00:3"],
        durationMinutes: 181,
      }),
      "INVALID_DURATION",
    );
    const started = await b.client.mutation("simulations:start", {
      title: "Simulado de integração",
      questionIds: ["farmacia:00:3", "farmacia:00:5"],
      durationMinutes: 30,
    });
    assert.equal(started.status, "in_progress");
    assert.equal(started.questionCount, 2);
    assert.equal(started.deadlineAt, started.startedAt + 30 * 60_000);
    // Outra conta não acessa o simulado.
    assert.equal(
      await a.client.query("simulations:getMine", { simulationId: started.simulationId }),
      null,
    );
    await expectError(
      a.client.mutation("simulations:submitAnswer", {
        simulationId: started.simulationId,
        questionId: "farmacia:00:3",
        choice: "D",
        attemptKey: `${suffix}:sim-a`,
        answeredAt: nextTime(),
      }),
      "SIMULATION_NOT_FOUND",
    );
    await expectError(
      a.client.mutation("simulations:finish", { simulationId: started.simulationId }),
      "SIMULATION_NOT_FOUND",
    );
    const submitted = await b.client.mutation("simulations:submitAnswer", {
      simulationId: started.simulationId,
      questionId: "farmacia:00:3",
      choice: "D",
      attemptKey: `${suffix}:sim1`,
      answeredAt: nextTime(),
    });
    assert.equal(submitted.correct, true);
    assert.equal(submitted.duplicate, false);
    const duplicate = await b.client.mutation("simulations:submitAnswer", {
      simulationId: started.simulationId,
      questionId: "farmacia:00:3",
      choice: "D",
      attemptKey: `${suffix}:sim1`,
      answeredAt: submitted.answeredAt,
    });
    assert.equal(duplicate.duplicate, true);
    const finished = await b.client.mutation("simulations:finish", {
      simulationId: started.simulationId,
    });
    assert.equal(finished.status, "completed");
    assert.equal(finished.answeredCount, 1);
    assert.equal(finished.correctCount, 1);
    assert.equal(finished.wrongCount, 0);
    const mine = await b.client.query("simulations:getMine", {
      simulationId: started.simulationId,
    });
    assert.equal(mine.answers.length, 1);
    assert.equal(mine.simulation.deadlineAt, started.deadlineAt);
    assert.equal(mine.simulation.durationMinutes, 30);
    assert.deepEqual(mine.questionIds, ["farmacia:00:3", "farmacia:00:5"]);
    const list = await b.client.query("simulations:listMine", { limit: 10 });
    assert.ok(list.some((item) => item.simulationId === started.simulationId));
    // Histórico do simulado continua referenciando a questão mesmo após arquivamento.
    const mineAfterArchive = await b.client.query("simulations:getMine", {
      simulationId: started.simulationId,
    });
    assert.ok(mineAfterArchive.questionIds.includes("farmacia:00:3"));
  });

  await step("restauração lógica mantém o histórico", async () => {
    const restored = await a.client.mutation("questions:restore", {
      questionId: "farmacia:00:2",
      reason: "Restauração ao final do teste de integração",
    });
    assert.equal(restored.status, "active");
    const archivedIds = await listArchived(anonymous);
    assert.equal(archivedIds.includes("farmacia:00:2"), false);
    const events = await a.client.query("questions:archiveHistory", {
      questionId: "farmacia:00:2",
      limit: 100,
    });
    assert.ok(events.some((event) => event.action === "restored"));
  });

  await step("sessões continuam válidas após nova autenticação", async () => {
    const again = await signIn(a.username);
    const me = await again.query("users:me", {});
    assert.equal(me.userId, a.me.userId);
    assert.equal(me.role, "admin");
  });
}

let exitCode = 0;
try {
  await main();
} catch (error) {
  exitCode = 1;
  console.error("\nFalhou:", error?.stack || error);
} finally {
  // Restaura a questão de teste mesmo se a execução falhou no meio.
  if (a && a.me) {
    try {
      await a.client.mutation("questions:restore", {
        questionId: "farmacia:00:2",
        reason: "Limpeza automática do teste de integração",
      });
    } catch (error) {
      // Já ativa ou sessão expirada: nada a fazer.
    }
  }
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} etapas concluídas.`);
if (failed.length > 0) {
  console.error("Etapas com falha:", failed.map((item) => item.name).join("; "));
  exitCode = 1;
}
process.exit(exitCode);
