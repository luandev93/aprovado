import assert from "node:assert/strict";
import test from "node:test";
import {
  acknowledgeOps,
  applyRemoteState,
  attemptKeyFor,
  countLocalAnswers,
  createOutbox,
  FALLBACK_ANSWERED_AT,
  hasDirtyOutbox,
  MAX_OPS_PER_REQUEST,
  migrationOps,
  normalizeOutbox,
  outboxOpCount,
  preferencesFromLocal,
  queueAttempt,
  queueClearLesson,
  queueClearQuestion,
  segmentOps,
  studyStateFromLocal,
} from "../../frontend/sync-core.js";

const at = Date.UTC(2026, 11, 17, 18, 0, 0);

test("tentativa nova usa attemptId e é idempotente na fila", () => {
  const record = { choice: "E", correct: true, scorable: true, at, attemptId: "11111111-2222-3333-4444-555555555555" };
  let outbox = createOutbox();
  outbox = queueAttempt(outbox, "farmacia:00:1", record);
  outbox = queueAttempt(outbox, "farmacia:00:1", record);
  assert.equal(outbox.ops.length, 1);
  assert.equal(outbox.ops[0].attemptKey, record.attemptId);
  assert.equal(outbox.ops[0].kind, "attempt");
  assert.equal(outbox.ops[0].source, "web");
  assert.equal(outbox.ops[0].choice, "E");
});

test("respostas legadas usam chave determinística por pergunta e horário", () => {
  const record = { choice: "D", correct: true, scorable: true, at };
  const first = migrationOps({ "farmacia:00:2": record });
  const second = migrationOps({ "farmacia:00:2": record });
  assert.equal(first.length, 1);
  assert.equal(first[0].attemptKey, `legacy:farmacia:00:2:${at}`);
  assert.equal(first[0].source, "migration");
  assert.deepEqual(second, first);
  assert.equal(attemptKeyFor("farmacia:00:2", record), `legacy:farmacia:00:2:${at}`);
});

test("registros vazios não geram operação; revelação gera", () => {
  assert.deepEqual(
    migrationOps({
      "farmacia:00:1": { at },
      "farmacia:00:2": { revealed: true, choice: null, at },
    }).map((op) => op.questionId),
    ["farmacia:00:2"],
  );
  assert.equal(countLocalAnswers({ a: { choice: "A" }, b: { revealed: true }, c: {} }), 2);
});

test("horário inválido não bloqueia a fila e mantém a chave legada estável", () => {
  const broken = { choice: "A", scorable: true, at: 123, revealed: false };
  const one = migrationOps({ "farmacia:00:3": broken })[0];
  const two = migrationOps({ "farmacia:00:3": broken })[0];
  assert.equal(one.answeredAt, FALLBACK_ANSWERED_AT);
  assert.equal(one.attemptKey, two.attemptKey);
});

test("coleta de lixo da fila só remove chaves confirmadas pelo servidor", () => {
  let outbox = createOutbox();
  outbox = queueAttempt(outbox, "farmacia:00:1", { choice: "E", at, attemptId: "abcdef-111111" });
  outbox = queueAttempt(outbox, "farmacia:00:2", { choice: "D", at: at + 1, attemptId: "abcdef-222222" });
  const acked = acknowledgeOps(outbox, [outbox.ops[0].key]);
  assert.deepEqual(acked.ops.map((op) => op.questionId), ["farmacia:00:2"]);
  assert.equal(outbox.ops.length, 2, "a função não deve mutar a fila original");
});

test("limpezas entram na ordem e preservam a chave própria", () => {
  let outbox = createOutbox();
  outbox = queueClearQuestion(outbox, "farmacia:00:1", at + 10);
  outbox = queueClearLesson(outbox, "farmacia", "00", at + 20);
  assert.equal(outbox.ops.length, 2);
  assert.equal(outbox.ops[0].kind, "clearQuestion");
  assert.equal(outbox.ops[0].key, `clearq:farmacia:00:1:${at + 10}`);
  assert.equal(outbox.ops[1].kind, "clearLesson");
  assert.equal(outbox.ops[1].key, `clearl:farmacia:00:${at + 20}`);
});

test("lotes respeitam o limite do servidor", () => {
  const ops = Array.from({ length: MAX_OPS_PER_REQUEST * 2 + 3 }, (_, index) => ({ key: `k${index}` }));
  const chunks = segmentOps(ops, MAX_OPS_PER_REQUEST);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, MAX_OPS_PER_REQUEST);
  assert.equal(chunks[1].length, MAX_OPS_PER_REQUEST);
  assert.equal(chunks[2].length, 3);
});

test("preferências e estudo são sanitizados para contrato do servidor", () => {
  const state = {
    theme: "dark",
    palette: "emerald",
    last: { farmacia: { aula: "00", n: 4 }, invalido: { aula: "00", n: -1 } },
    resume: {
      current: { subject: "farmacia", aula: "00", n: 4 },
      byAula: { "farmacia:00": 4, ruim: -1 },
      // Formato antigo: sem o campo subject.
      bySubject: { farmacia: { aula: "00", n: 4 } },
    },
  };
  assert.deepEqual(preferencesFromLocal(state), { theme: "dark", palette: "emerald" });
  const study = studyStateFromLocal(state);
  assert.deepEqual(study.current, { subject: "farmacia", aula: "00", n: 4 });
  assert.deepEqual(study.bySubject.farmacia, { subject: "farmacia", aula: "00", n: 4 });
  assert.deepEqual(study.byAula, { "farmacia:00": 4 });
  assert.deepEqual(study.last, { farmacia: { aula: "00", n: 4 } });
});

test("estado remoto substitui projeção local e preserva preferências quando ausentes", () => {
  const remote = {
    answers: [
      {
        questionId: "farmacia:00:1",
        choice: "E",
        correct: true,
        scorable: true,
        revealed: false,
        answeredAt: at,
        latestAttemptKey: "remote-attempt-1",
      },
    ],
    preferences: null,
    studyState: {
      current: { subject: "farmacia", aula: "00", n: 1 },
      byAula: { "farmacia:00": 1 },
      bySubject: { farmacia: { subject: "farmacia", aula: "00", n: 1 } },
      last: { farmacia: { aula: "00", n: 1 } },
    },
  };
  const base = {
    theme: "dark",
    palette: "emerald",
    answers: { antiga: { choice: "A" } },
    theme_extra: "ignorado",
  };
  const local = applyRemoteState(base, remote);
  assert.deepEqual(Object.keys(local.answers), ["farmacia:00:1"]);
  assert.equal(local.answers["farmacia:00:1"].attemptId, "remote-attempt-1");
  assert.equal(local.answers["farmacia:00:1"].at, at);
  assert.equal(local.theme, "dark");
  assert.equal(local.palette, "emerald");
  assert.deepEqual(local.resume, {
    current: { subject: "farmacia", aula: "00", n: 1 },
    byAula: { "farmacia:00": 1 },
    bySubject: { farmacia: { subject: "farmacia", aula: "00", n: 1 } },
  });
  assert.deepEqual(local.last, { farmacia: { aula: "00", n: 1 } });
  const withPrefs = applyRemoteState(base, {
    ...remote,
    preferences: { theme: "light", palette: "blue" },
  });
  assert.equal(withPrefs.theme, "light");
  assert.equal(withPrefs.palette, "blue");
  const empty = applyRemoteState(base, { answers: [], preferences: null, studyState: null });
  assert.deepEqual(empty.answers, {});
  assert.deepEqual(empty.resume, { current: null, byAula: {}, bySubject: {} });
});

test("fila persistida é normalizada sem perder sincronizados nem flags", () => {
  const restored = normalizeOutbox({
    v: 1,
    ops: [{ key: "attempt:x" }, { semChave: true }, null],
    preferences: { theme: "dark" },
    studyState: { current: null },
    preferencesDirty: true,
    studyDirty: false,
    lastSyncedAt: 123,
    syncedPreferences: { theme: "light" },
    syncedStudyState: { current: null },
  });
  assert.equal(restored.ops.length, 1);
  assert.equal(restored.preferencesDirty, true);
  assert.equal(restored.studyDirty, false);
  assert.equal(restored.lastSyncedAt, 123);
  assert.deepEqual(restored.syncedPreferences, { theme: "light" });
  assert.equal(outboxOpCount(restored), 2);
  assert.equal(hasDirtyOutbox(restored), true);
  assert.equal(hasDirtyOutbox(createOutbox()), false);
  assert.equal(normalizeOutbox(null).ops.length, 0);
});
