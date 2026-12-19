/**
 * Helpers puros de sincronização do APROVADO. Não acessam DOM, Convex ou
 * localStorage, para poderem ser testados isoladamente.
 */

export const OUTBOX_VERSION = 1;
export const MAX_OPS_PER_REQUEST = 100;
export const GUEST_STORAGE_KEY = "porfarrev-progress-v1";
export const MIN_ANSWERED_AT = Date.UTC(2020, 0, 1);
export const FALLBACK_ANSWERED_AT = Date.UTC(2024, 0, 1);
export const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
export const GUEST_CLAIM_KEY = "aprovado-guest-claim-v1";
export const LAST_ACCOUNT_KEY = "aprovado-cloud-last-account-v1";
export const ARCHIVED_CACHE_KEY = "aprovado-archived-ids-v1";
export const ACCOUNT_STORAGE_PREFIX = "aprovado-account-v1:";
export const OUTBOX_STORAGE_PREFIX = "aprovado-cloud-outbox-v1:";

export function accountStorageKey(userId) {
  return `${ACCOUNT_STORAGE_PREFIX}${userId}`;
}

export function outboxStorageKey(userId) {
  return `${OUTBOX_STORAGE_PREFIX}${userId}`;
}

export function legacyAttemptKey(questionId, at) {
  return `legacy:${questionId}:${at}`;
}

/**
 * attemptId é gerado no aparelho ao responder. Respostas antigas, sem
 * attemptId, usam uma chave determinística derivada de pergunta + horário,
 * o que torna a migração repetível sem duplicar tentativas.
 */
export function attemptKeyFor(questionId, record) {
  if (record && typeof record.attemptId === "string" && record.attemptId.length >= 6) {
    return record.attemptId;
  }
  const at = record && Number.isFinite(record.at) ? record.at : 0;
  return legacyAttemptKey(questionId, at);
}

export function createOutbox() {
  return {
    v: OUTBOX_VERSION,
    ops: [],
    preferences: null,
    studyState: null,
    preferencesDirty: false,
    studyDirty: false,
    lastSyncedAt: null,
    syncedPreferences: null,
    syncedStudyState: null,
  };
}

export function normalizeOutbox(value) {
  if (!value || typeof value !== "object" || !Array.isArray(value.ops)) {
    return createOutbox();
  }
  return {
    v: OUTBOX_VERSION,
    ops: value.ops.filter(
      (op) => op && typeof op === "object" && typeof op.key === "string",
    ),
    preferences:
      value.preferences && typeof value.preferences === "object"
        ? value.preferences
        : null,
    studyState:
      value.studyState && typeof value.studyState === "object"
        ? value.studyState
        : null,
    preferencesDirty: Boolean(value.preferencesDirty),
    studyDirty: Boolean(value.studyDirty),
    lastSyncedAt: Number.isFinite(value.lastSyncedAt) ? value.lastSyncedAt : null,
    syncedPreferences:
      value.syncedPreferences && typeof value.syncedPreferences === "object"
        ? value.syncedPreferences
        : null,
    syncedStudyState:
      value.syncedStudyState && typeof value.syncedStudyState === "object"
        ? value.syncedStudyState
        : null,
  };
}

function safeAnsweredAt(value, hadAttemptId) {
  const now = Date.now();
  if (Number.isFinite(value) && value >= MIN_ANSWERED_AT && value <= now + MAX_FUTURE_SKEW_MS) {
    return value;
  }
  // Um horário ilegível não pode bloquear a sincronização para sempre. Para
  // respostas antigas sem attemptId usamos um valor fixo, mantendo a chave
  // determinística; para respostas novas o attemptId já garante idempotência.
  return hadAttemptId ? now : FALLBACK_ANSWERED_AT;
}

export function queueOp(outbox, op) {
  if (!op || typeof op.key !== "string" || !op.key) return outbox;
  if (outbox.ops.some((existing) => existing.key === op.key)) return outbox;
  return { ...outbox, ops: [...outbox.ops, op] };
}

export function queueAttempt(outbox, questionId, record, source = "web") {
  if (!record || (!record.choice && !record.revealed)) return outbox;
  const hadAttemptId =
    typeof record.attemptId === "string" && record.attemptId.length >= 6;
  const answeredAt = safeAnsweredAt(record.at, hadAttemptId);
  const attemptKey = attemptKeyFor(questionId, {
    ...record,
    at: answeredAt,
  });
  return queueOp(outbox, {
    kind: "attempt",
    key: `attempt:${attemptKey}`,
    attemptKey,
    questionId,
    choice: record.choice ?? null,
    revealed: Boolean(record.revealed),
    answeredAt,
    source,
  });
}

export function queueClearQuestion(outbox, questionId, at) {
  const stamp = Number.isFinite(at) ? at : Date.now();
  return queueOp(outbox, {
    kind: "clearQuestion",
    key: `clearq:${questionId}:${stamp}`,
    questionId,
    at: stamp,
  });
}

export function queueClearLesson(outbox, subject, aula, at) {
  const stamp = Number.isFinite(at) ? at : Date.now();
  return queueOp(outbox, {
    kind: "clearLesson",
    key: `clearl:${subject}:${aula}:${stamp}`,
    subject,
    aula,
    at: stamp,
  });
}

export function outboxOpCount(outbox) {
  if (!outbox) return 0;
  return outbox.ops.length + (outbox.preferencesDirty ? 1 : 0) + (outbox.studyDirty ? 1 : 0);
}

export function acknowledgeOps(outbox, ackedKeys) {
  const acked = new Set(ackedKeys || []);
  if (acked.size === 0) return outbox;
  return { ...outbox, ops: outbox.ops.filter((op) => !acked.has(op.key)) };
}

export function segmentOps(ops, size = MAX_OPS_PER_REQUEST) {
  const chunks = [];
  const step = Math.max(1, size);
  for (let index = 0; index < ops.length; index += step) {
    chunks.push(ops.slice(index, index + step));
  }
  return chunks;
}

/**
 * Converte respostas locais em tentativas de migração. Não gera operação para
 * registros vazios; a chave determinística garante idempotência em retentativas.
 */
export function migrationOps(answers) {
  const ops = [];
  if (!answers || typeof answers !== "object") return ops;
  for (const [questionId, record] of Object.entries(answers)) {
    if (!record || (!record.choice && !record.revealed)) continue;
    const next = queueAttempt(createOutbox(), questionId, record, "migration");
    if (next.ops[0]) ops.push(next.ops[0]);
  }
  return ops;
}

export function countLocalAnswers(answers) {
  if (!answers || typeof answers !== "object") return 0;
  let total = 0;
  for (const record of Object.values(answers)) {
    if (record && (record.choice || record.revealed)) total += 1;
  }
  return total;
}

function validLocation(value) {
  if (!value || typeof value !== "object") return null;
  if (
    typeof value.subject !== "string" ||
    value.subject.length < 1 ||
    value.subject.length > 40 ||
    typeof value.aula !== "string" ||
    value.aula.length < 1 ||
    value.aula.length > 40 ||
    !Number.isInteger(value.n) ||
    value.n < 1 ||
    value.n > 10000
  ) {
    return null;
  }
  return { subject: value.subject, aula: value.aula, n: value.n };
}

/**
 * Extrai do estado local o subconjunto que o servidor aceita, descartando
 * entradas legadas inválidas em vez de enviar estruturas arbitrárias.
 */
export function studyStateFromLocal(state) {
  const resume = state && state.resume && typeof state.resume === "object" ? state.resume : {};
  const rawByAula = resume.byAula && typeof resume.byAula === "object" ? resume.byAula : {};
  const rawBySubject = resume.bySubject && typeof resume.bySubject === "object" ? resume.bySubject : {};
  const rawLast = state && state.last && typeof state.last === "object" ? state.last : {};

  const byAula = {};
  for (const [key, value] of Object.entries(rawByAula).slice(0, 300)) {
    if (
      typeof key === "string" &&
      key.length >= 1 &&
      key.length <= 81 &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 10000
    ) {
      byAula[key] = value;
    }
  }
  const bySubject = {};
  for (const [key, value] of Object.entries(rawBySubject).slice(0, 20)) {
    if (typeof key !== "string" || key.length < 1 || key.length > 40) continue;
    // O app antigo guardava apenas {aula, n}; o sujeito é a chave do mapa.
    const location = validLocation({
      subject: value && value.subject ? value.subject : key,
      aula: value && value.aula,
      n: value && value.n,
    });
    if (location) bySubject[key] = location;
  }
  const last = {};
  for (const [key, value] of Object.entries(rawLast).slice(0, 20)) {
    if (typeof key !== "string" || key.length < 1 || key.length > 40) continue;
    if (
      value &&
      typeof value.aula === "string" &&
      value.aula.length >= 1 &&
      value.aula.length <= 40 &&
      Number.isInteger(value.n) &&
      value.n >= 1 &&
      value.n <= 10000
    ) {
      last[key] = { aula: value.aula, n: value.n };
    }
  }
  return {
    current: validLocation(resume.current),
    byAula,
    bySubject,
    last,
  };
}

export function preferencesFromLocal(state) {
  const theme = state && state.theme === "dark" ? "dark" : "light";
  const palette = ["blue", "graphite", "emerald"].includes(state && state.palette)
    ? state.palette
    : "blue";
  return { theme, palette };
}

export function applyRemoteState(baseState, remote) {
  const base = baseState && typeof baseState === "object" ? baseState : {};
  const answers = {};
  for (const record of remote?.answers || []) {
    if (!record || typeof record.questionId !== "string") continue;
    answers[record.questionId] = {
      choice: record.choice ?? null,
      correct: record.correct ?? null,
      scorable: Boolean(record.scorable),
      revealed: Boolean(record.revealed),
      at: Number.isFinite(record.answeredAt) ? record.answeredAt : 0,
      ...(record.latestAttemptKey ? { attemptId: record.latestAttemptKey } : {}),
    };
  }
  const study = remote?.studyState || {
    current: null,
    byAula: {},
    bySubject: {},
    last: {},
  };
  const preferences = remote?.preferences;
  return {
    ...base,
    v: 1,
    answers,
    last: study.last || {},
    resume: {
      current: study.current || null,
      byAula: study.byAula || {},
      bySubject: study.bySubject || {},
    },
    ...(preferences
      ? { theme: preferences.theme, palette: preferences.palette }
      : {}),
  };
}

export function remoteAnswerCount(remote) {
  return Array.isArray(remote?.answers) ? remote.answers.length : 0;
}

export function hasDirtyOutbox(outbox) {
  return Boolean(
    outbox &&
      (outbox.ops.length > 0 || outbox.preferencesDirty || outbox.studyDirty),
  );
}
