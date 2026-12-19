import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { requireQuestion } from "./lib/questions";
import {
  attemptHistoryItemValidator,
  preferencesValidator,
  progressOpValidator,
  progressPageValidator,
  storedPreferencesValidator,
  studyStateValidator,
  type Location,
  type Preferences,
  type StudyState,
} from "./lib/validators";

const MAX_OPS = 200;
const MAX_HISTORY = 100;
const MIN_TIMESTAMP = Date.UTC(2020, 0, 1);
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_LOCATION_FIELD = 40;
const MAX_QUESTION_NUMBER = 10000;
const MAX_AULA_ENTRIES = 300;
const MAX_SUBJECT_ENTRIES = 20;

type ProgressOp = {
  kind: "attempt" | "clearQuestion" | "clearLesson";
  key: string;
  [key: string]: unknown;
};

function fail(code: string, extra: Record<string, unknown> = {}): never {
  throw new ConvexError({ code, ...extra });
}

function validateKey(value: string, field: string): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9:_.-]{5,199}$/.test(value)) {
    fail("INVALID_KEY", { field });
  }
  return value;
}

function validateTimestamp(value: number, field: string, now: number): number {
  if (!Number.isInteger(value) || value < MIN_TIMESTAMP || value > now + MAX_CLOCK_SKEW_MS) {
    fail("INVALID_TIMESTAMP", { field });
  }
  return value;
}

function validateChoice(value: string | null): string | null {
  if (value !== null && (typeof value !== "string" || value.length > 80)) {
    fail("INVALID_CHOICE");
  }
  return value;
}

function validateLocation(value: Location): Location {
  if (
    typeof value.subject !== "string" ||
    value.subject.length < 1 ||
    value.subject.length > MAX_LOCATION_FIELD ||
    typeof value.aula !== "string" ||
    value.aula.length < 1 ||
    value.aula.length > MAX_LOCATION_FIELD ||
    !Number.isInteger(value.n) ||
    value.n < 1 ||
    value.n > MAX_QUESTION_NUMBER
  ) {
    fail("INVALID_STUDY_STATE", { field: "location" });
  }
  return { subject: value.subject, aula: value.aula, n: value.n };
}

/**
 * Normaliza o estado de retomada vindo do frontend. O objeto é pequeno e
 * contém apenas a posição de estudo; ainda assim, todos os limites são
 * verificados no servidor para não gravar estruturas arbitrárias.
 */
function validateStudyState(state: StudyState): StudyState {
  const current = state.current === null ? null : validateLocation(state.current);
  const byAula: Record<string, number> = {};
  const aulaEntries = Object.entries(state.byAula);
  if (aulaEntries.length > MAX_AULA_ENTRIES) {
    fail("INVALID_STUDY_STATE", { field: "byAula" });
  }
  for (const [key, value] of aulaEntries) {
    if (key.length < 1 || key.length > 1 + MAX_LOCATION_FIELD * 2 || !Number.isInteger(value) || value < 1 || value > MAX_QUESTION_NUMBER) {
      fail("INVALID_STUDY_STATE", { field: "byAula" });
    }
    byAula[key] = value;
  }
  const bySubject: Record<string, Location> = {};
  const subjectEntries = Object.entries(state.bySubject);
  if (subjectEntries.length > MAX_SUBJECT_ENTRIES) {
    fail("INVALID_STUDY_STATE", { field: "bySubject" });
  }
  for (const [key, value] of subjectEntries) {
    if (key.length < 1 || key.length > MAX_LOCATION_FIELD) {
      fail("INVALID_STUDY_STATE", { field: "bySubject" });
    }
    bySubject[key] = validateLocation(value);
  }
  const last: Record<string, { aula: string; n: number }> = {};
  const lastEntries = Object.entries(state.last);
  if (lastEntries.length > MAX_SUBJECT_ENTRIES) {
    fail("INVALID_STUDY_STATE", { field: "last" });
  }
  for (const [key, value] of lastEntries) {
    if (
      key.length < 1 ||
      key.length > MAX_LOCATION_FIELD ||
      typeof value.aula !== "string" ||
      value.aula.length < 1 ||
      value.aula.length > MAX_LOCATION_FIELD ||
      !Number.isInteger(value.n) ||
      value.n < 1 ||
      value.n > MAX_QUESTION_NUMBER
    ) {
      fail("INVALID_STUDY_STATE", { field: "last" });
    }
    last[key] = { aula: value.aula, n: value.n };
  }
  return { current, byAula, bySubject, last };
}

function validatePreferences(preferences: Preferences): Preferences {
  return { theme: preferences.theme, palette: preferences.palette };
}

export const getMyState = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },
  returns: v.object({
    answers: progressPageValidator,
    preferences: v.union(storedPreferencesValidator, v.null()),
    studyState: v.union(studyStateValidator, v.null()),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const result = await ctx.db
      .query("userQuestionProgress")
      .withIndex("by_user_active", (q) => q.eq("userId", user._id).eq("active", true))
      .order("asc")
      .paginate(args.paginationOpts);

    const preferences = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    const studyState = await ctx.db
      .query("userStudyState")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    return {
      answers: {
        page: result.page.map((row) => ({
          questionId: row.questionId,
          choice: row.choice,
          correct: row.correct,
          scorable: row.scorable,
          revealed: row.revealed,
          answeredAt: row.answeredAt,
          latestAttemptKey: row.latestAttemptKey,
        })),
        isDone: result.isDone,
        continueCursor: result.continueCursor,
      },
      preferences: preferences
        ? { theme: preferences.theme, palette: preferences.palette }
        : null,
      studyState: studyState
        ? {
            current: studyState.current,
            byAula: studyState.byAula,
            bySubject: studyState.bySubject,
            last: studyState.last,
          }
        : null,
    };
  },
});

export const getMyHistory = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(attemptHistoryItemValidator),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const rawLimit = args.limit ?? 50;
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(MAX_HISTORY, Math.floor(rawLimit)))
      : 50;
    const attempts = await ctx.db
      .query("answerAttempts")
      .withIndex("by_user_answered", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(limit);
    return attempts.map((attempt) => ({
      id: attempt._id,
      questionId: attempt.questionId,
      subject: attempt.subject,
      aula: attempt.aula,
      n: attempt.n,
      choice: attempt.choice,
      correct: attempt.correct,
      scorable: attempt.scorable,
      revealed: attempt.revealed,
      answeredAt: attempt.answeredAt,
      recordedAt: attempt.recordedAt,
      source: attempt.source,
      simulationId: attempt.simulationId,
    }));
  },
});

/**
 * Sincronização em lote. O frontend envia uma fila ordenada de operações
 * idempotentes (tentativas e limpezas de projeção) e recebe a confirmação das
 * chaves aceitas. Uma tentativa é identificada por (usuário, attemptKey):
 * reenviar a mesma fila depois de uma queda de conexão não duplica respostas.
 *
 * Nenhum argumento identifica o usuário. A identidade vem da sessão Convex
 * Auth, resolvida em `requireUser`.
 */
export const syncProgress = mutation({
  args: {
    ops: v.array(progressOpValidator),
    preferences: v.optional(preferencesValidator),
    studyState: v.optional(studyStateValidator),
  },
  returns: v.object({
    ackedOpKeys: v.array(v.string()),
    processedAttempts: v.number(),
    duplicateAttempts: v.number(),
    ignoredAttempts: v.number(),
    serverTime: v.number(),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = Date.now();

    if (args.ops.length > MAX_OPS) {
      fail("TOO_MANY_OPS", { maximum: MAX_OPS });
    }

    // Validações de formato antes de qualquer escrita. A transação inteira
    // continua atômica; isso evita trabalho parcial em entradas malformadas.
    const cleanPreferences = args.preferences
      ? validatePreferences(args.preferences)
      : null;
    const cleanStudyState = args.studyState
      ? validateStudyState(args.studyState)
      : null;

    const ackedOpKeys: string[] = [];
    let processedAttempts = 0;
    let duplicateAttempts = 0;
    let ignoredAttempts = 0;

    for (const op of args.ops as ProgressOp[]) {
      const key = validateKey(op.key, "ops.key");

      if (op.kind === "attempt") {
        const attemptOp = op as {
          kind: "attempt";
          key: string;
          attemptKey: string;
          questionId: string;
          choice: string | null;
          revealed: boolean;
          answeredAt: number;
          source?: "web" | "migration" | "simulation";
        };
        const attemptKey = validateKey(attemptOp.attemptKey, "ops.attemptKey");
        const answeredAt = validateTimestamp(attemptOp.answeredAt, "ops.answeredAt", now);
        const choice = validateChoice(attemptOp.choice);
        const source = attemptOp.source ?? "web";
        if (source === "simulation") {
          fail("INVALID_ATTEMPT_SOURCE", { key });
        }

        const question = await requireQuestion(ctx, attemptOp.questionId);
        const existingAttempt = await ctx.db
          .query("answerAttempts")
          .withIndex("by_user_attempt", (q) =>
            q.eq("userId", user._id).eq("attemptKey", attemptKey),
          )
          .first();
        if (existingAttempt) {
          if (
            existingAttempt.questionId !== question.questionId ||
            existingAttempt.choice !== choice
          ) {
            fail("ATTEMPT_KEY_CONFLICT", { attemptKey });
          }
          duplicateAttempts += 1;
          ackedOpKeys.push(key);
          continue;
        }

        let correct: boolean | null = null;
        if (question.scorable) {
          if (choice === null || !question.alternativeIds.includes(choice)) {
            fail("INVALID_CHOICE", { questionId: question.questionId });
          }
          if (question.answerKey === null) {
            fail("QUESTION_WITHOUT_ANSWER_KEY", { questionId: question.questionId });
          }
          correct = choice === question.answerKey;
        } else if (choice !== null && !question.alternativeIds.includes(choice)) {
          fail("INVALID_CHOICE", { questionId: question.questionId });
        }
        const revealed = question.scorable
          ? false
          : Boolean(attemptOp.revealed) && choice === null;

        await ctx.db.insert("answerAttempts", {
          userId: user._id,
          attemptKey,
          questionId: question.questionId,
          subject: question.subject,
          aula: question.aula,
          n: question.n,
          choice,
          correct,
          scorable: question.scorable,
          revealed,
          answeredAt,
          recordedAt: now,
          source,
        });

        // A projeção atual só muda se esta tentativa for mais recente que a
        // última operação que afetou a questão. Tentativas antigas continuam
        // no histórico, mas não ressuscitam um estado já limpo.
        const lessonState = await ctx.db
          .query("userLessonStates")
          .withIndex("by_user_lesson", (q) =>
            q
              .eq("userId", user._id)
              .eq("subject", question.subject)
              .eq("aula", question.aula),
          )
          .first();
        const progress = await ctx.db
          .query("userQuestionProgress")
          .withIndex("by_user_question", (q) =>
            q.eq("userId", user._id).eq("questionId", question.questionId),
          )
          .first();

        const blockedByLessonClear =
          lessonState !== null && answeredAt <= lessonState.clearedAt;
        const canProject = !blockedByLessonClear && (!progress || answeredAt > progress.stateAt);

        if (!canProject) {
          ignoredAttempts += 1;
          ackedOpKeys.push(key);
          continue;
        }

        if (progress) {
          await ctx.db.patch("userQuestionProgress", progress._id, {
            subject: question.subject,
            aula: question.aula,
            n: question.n,
            active: true,
            choice,
            correct,
            scorable: question.scorable,
            revealed,
            answeredAt,
            stateAt: answeredAt,
            latestAttemptKey: attemptKey,
            clearedAt: undefined,
            updatedAt: now,
          });
        } else {
          await ctx.db.insert("userQuestionProgress", {
            userId: user._id,
            questionId: question.questionId,
            subject: question.subject,
            aula: question.aula,
            n: question.n,
            active: true,
            choice,
            correct,
            scorable: question.scorable,
            revealed,
            answeredAt,
            stateAt: answeredAt,
            latestAttemptKey: attemptKey,
            updatedAt: now,
          });
        }
        processedAttempts += 1;
        ackedOpKeys.push(key);
        continue;
      }

      if (op.kind === "clearQuestion") {
        const clearOp = op as {
          kind: "clearQuestion";
          key: string;
          questionId: string;
          at: number;
        };
        const at = validateTimestamp(clearOp.at, "ops.at", now);
        const question = await requireQuestion(ctx, clearOp.questionId);
        const progress = await ctx.db
          .query("userQuestionProgress")
          .withIndex("by_user_question", (q) =>
            q.eq("userId", user._id).eq("questionId", question.questionId),
          )
          .first();

        if (progress) {
          if (at >= progress.stateAt) {
            await ctx.db.patch("userQuestionProgress", progress._id, {
              active: false,
              clearedAt: at,
              stateAt: at,
              updatedAt: now,
            });
          }
        } else {
          await ctx.db.insert("userQuestionProgress", {
            userId: user._id,
            questionId: question.questionId,
            subject: question.subject,
            aula: question.aula,
            n: question.n,
            active: false,
            choice: null,
            correct: null,
            scorable: question.scorable,
            revealed: false,
            answeredAt: 0,
            stateAt: at,
            clearedAt: at,
            updatedAt: now,
          });
        }
        ackedOpKeys.push(key);
        continue;
      }

      if (op.kind === "clearLesson") {
        const clearOp = op as {
          kind: "clearLesson";
          key: string;
          subject: string;
          aula: string;
          at: number;
        };
        if (
          typeof clearOp.subject !== "string" ||
          clearOp.subject.length < 1 ||
          clearOp.subject.length > MAX_LOCATION_FIELD ||
          typeof clearOp.aula !== "string" ||
          clearOp.aula.length < 1 ||
          clearOp.aula.length > MAX_LOCATION_FIELD
        ) {
          fail("INVALID_LESSON", { key });
        }
        const at = validateTimestamp(clearOp.at, "ops.at", now);

        const lessonState = await ctx.db
          .query("userLessonStates")
          .withIndex("by_user_lesson", (q) =>
            q
              .eq("userId", user._id)
              .eq("subject", clearOp.subject)
              .eq("aula", clearOp.aula),
          )
          .first();
        if (lessonState) {
          if (at > lessonState.clearedAt) {
            await ctx.db.patch("userLessonStates", lessonState._id, {
              clearedAt: at,
              updatedAt: now,
            });
          }
        } else {
          await ctx.db.insert("userLessonStates", {
            userId: user._id,
            subject: clearOp.subject,
            aula: clearOp.aula,
            clearedAt: at,
            updatedAt: now,
          });
        }

        const rows = await ctx.db
          .query("userQuestionProgress")
          .withIndex("by_user_lesson", (q) =>
            q
              .eq("userId", user._id)
              .eq("subject", clearOp.subject)
              .eq("aula", clearOp.aula),
          )
          .take(500);
        for (const row of rows) {
          if (at >= row.stateAt) {
            await ctx.db.patch("userQuestionProgress", row._id, {
              active: false,
              clearedAt: at,
              stateAt: at,
              updatedAt: now,
            });
          }
        }
        ackedOpKeys.push(key);
        continue;
      }

      fail("INVALID_OP_KIND", { key });
    }

    if (cleanPreferences) {
      const current = await ctx.db
        .query("userPreferences")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .first();
      if (current) {
        await ctx.db.patch("userPreferences", current._id, {
          ...cleanPreferences,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("userPreferences", {
          userId: user._id,
          ...cleanPreferences,
          updatedAt: now,
        });
      }
    }

    if (cleanStudyState) {
      const current = await ctx.db
        .query("userStudyState")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .first();
      if (current) {
        await ctx.db.patch("userStudyState", current._id, {
          ...cleanStudyState,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("userStudyState", {
          userId: user._id,
          ...cleanStudyState,
          updatedAt: now,
        });
      }
    }

    return {
      ackedOpKeys,
      processedAttempts,
      duplicateAttempts,
      ignoredAttempts,
      serverTime: now,
    };
  },
});
