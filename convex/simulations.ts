import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { isArchived, requireQuestion } from "./lib/questions";
import { simulationAnswerValidator, simulationSummaryValidator } from "./lib/validators";
import type { Doc } from "./_generated/dataModel";

const MAX_QUESTIONS = 200;
const MAX_TITLE = 120;
const MAX_HISTORY = 50;
const MIN_TIMESTAMP = Date.UTC(2020, 0, 1);
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

function fail(code: string, extra: Record<string, unknown> = {}): never {
  throw new ConvexError({ code, ...extra });
}

function validateTimestamp(value: number, field: string, now: number): number {
  if (!Number.isInteger(value) || value < MIN_TIMESTAMP || value > now + MAX_CLOCK_SKEW_MS) {
    fail("INVALID_TIMESTAMP", { field });
  }
  return value;
}

function validateAttemptKey(value: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9:_.-]{5,199}$/.test(value)) {
    fail("INVALID_KEY", { field: "attemptKey" });
  }
  return value;
}

function summaryOf(simulation: Doc<"simulations">) {
  return {
    simulationId: simulation._id,
    title: simulation.title,
    status: simulation.status,
    questionCount: simulation.questionCount,
    answeredCount: simulation.answeredCount,
    correctCount: simulation.correctCount,
    wrongCount: simulation.wrongCount,
    startedAt: simulation.startedAt,
    durationMinutes: simulation.durationMinutes,
    deadlineAt: simulation.deadlineAt,
    completedAt: simulation.completedAt,
  };
}

/**
 * Inicia um simulado com questões atualmente ativas no catálogo. A lista é
 * congelada em `questionIds`; arquivar uma questão depois não altera o simulado
 * já criado, preservando as referências históricas.
 */
export const start = mutation({
  args: {
    title: v.optional(v.string()),
    questionIds: v.array(v.string()),
    durationMinutes: v.optional(v.number()),
  },
  returns: v.object({
    simulationId: v.id("simulations"),
    questionCount: v.number(),
    status: v.literal("in_progress"),
    startedAt: v.number(),
    deadlineAt: v.optional(v.number()),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.questionIds.length < 1 || args.questionIds.length > MAX_QUESTIONS) {
      fail("INVALID_QUESTION_COUNT", { maximum: MAX_QUESTIONS });
    }
    const durationMinutes = args.durationMinutes ?? 0;
    if (!Number.isInteger(durationMinutes) || durationMinutes < 0 || durationMinutes > 180) {
      fail("INVALID_DURATION", { minimum: 0, maximum: 180 });
    }
    const uniqueIds = new Set(args.questionIds);
    if (uniqueIds.size !== args.questionIds.length) {
      fail("DUPLICATE_QUESTION");
    }
    let title: string | undefined;
    if (args.title !== undefined) {
      title = args.title.trim().replace(/\s+/g, " ");
      if (title.length > MAX_TITLE) fail("TITLE_TOO_LONG", { maximum: MAX_TITLE });
      if (title.length === 0) title = undefined;
    }

    for (const questionId of args.questionIds) {
      const question = await requireQuestion(ctx, questionId);
      if (!question.scorable) {
        fail("QUESTION_NOT_SCORABLE", { questionId });
      }
      if (await isArchived(ctx, questionId)) {
        fail("QUESTION_ARCHIVED", { questionId });
      }
    }

    const now = Date.now();
    const deadlineAt = durationMinutes > 0 ? now + durationMinutes * 60_000 : undefined;
    const simulationId = await ctx.db.insert("simulations", {
      userId: user._id,
      title,
      status: "in_progress",
      questionIds: args.questionIds,
      questionCount: args.questionIds.length,
      answeredCount: 0,
      correctCount: 0,
      wrongCount: 0,
      startedAt: now,
      durationMinutes,
      deadlineAt,
      updatedAt: now,
    });
    return {
      simulationId,
      questionCount: args.questionIds.length,
      status: "in_progress" as const,
      startedAt: now,
      deadlineAt,
    };
  },
});

/**
 * Registra a resposta de uma questão do simulado. A correção é feita no
 * servidor com o gabarito do catálogo. Cada envio vira uma tentativa imutável
 * em `answerAttempts`; a projeção atual do simulado é atualizada, e reenviar a
 * mesma tentativa é idempotente.
 */
export const submitAnswer = mutation({
  args: {
    simulationId: v.id("simulations"),
    questionId: v.string(),
    choice: v.string(),
    attemptKey: v.string(),
    answeredAt: v.number(),
  },
  returns: v.object({
    simulationId: v.id("simulations"),
    questionId: v.string(),
    choice: v.string(),
    correct: v.boolean(),
    answeredAt: v.number(),
    duplicate: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = Date.now();
    const simulation = await ctx.db.get("simulations", args.simulationId);
    if (simulation === null || simulation.userId !== user._id) {
      fail("SIMULATION_NOT_FOUND");
    }
    if (simulation.status !== "in_progress") {
      fail("SIMULATION_NOT_IN_PROGRESS", { status: simulation.status });
    }
    if (!simulation.questionIds.includes(args.questionId)) {
      fail("QUESTION_NOT_IN_SIMULATION", { questionId: args.questionId });
    }
    const attemptKey = validateAttemptKey(args.attemptKey);
    const answeredAt = validateTimestamp(args.answeredAt, "answeredAt", now);
    const question = await requireQuestion(ctx, args.questionId);
    if (!question.scorable) {
      fail("QUESTION_NOT_SCORABLE", { questionId: args.questionId });
    }
    if (!question.alternativeIds.includes(args.choice)) {
      fail("INVALID_CHOICE", { questionId: args.questionId });
    }
    if (question.answerKey === null) {
      fail("QUESTION_WITHOUT_ANSWER_KEY", { questionId: args.questionId });
    }
    const correct = args.choice === question.answerKey;

    const existingAttempt = await ctx.db
      .query("answerAttempts")
      .withIndex("by_user_attempt", (q) =>
        q.eq("userId", user._id).eq("attemptKey", attemptKey),
      )
      .first();
    if (existingAttempt) {
      if (
        existingAttempt.simulationId !== simulation._id ||
        existingAttempt.questionId !== args.questionId ||
        existingAttempt.choice !== args.choice
      ) {
        fail("ATTEMPT_KEY_CONFLICT", { attemptKey });
      }
      return {
        simulationId: simulation._id,
        questionId: args.questionId,
        choice: args.choice,
        correct,
        answeredAt,
        duplicate: true,
      };
    }

    if (simulation.deadlineAt !== undefined && now >= simulation.deadlineAt) {
      fail("SIMULATION_TIME_EXPIRED", { deadlineAt: simulation.deadlineAt });
    }

    const order = simulation.questionIds.indexOf(args.questionId) + 1;
    const existingAnswer = await ctx.db
      .query("simulationAnswers")
      .withIndex("by_simulation_question", (q) =>
        q.eq("simulationId", simulation._id).eq("questionId", args.questionId),
      )
      .first();

    await ctx.db.insert("answerAttempts", {
      userId: user._id,
      attemptKey,
      questionId: question.questionId,
      subject: question.subject,
      aula: question.aula,
      n: question.n,
      choice: args.choice,
      correct,
      scorable: true,
      revealed: false,
      answeredAt,
      recordedAt: now,
      source: "simulation",
      simulationId: simulation._id,
    });

    let nextCorrect = simulation.correctCount;
    let nextWrong = simulation.wrongCount;
    let nextAnswered = simulation.answeredCount;
    if (existingAnswer) {
      nextCorrect += (correct ? 1 : 0) - (existingAnswer.correct === true ? 1 : 0);
      nextWrong += (correct ? 0 : 1) - (existingAnswer.correct === false ? 1 : 0);
      await ctx.db.patch("simulationAnswers", existingAnswer._id, {
        choice: args.choice,
        correct,
        answeredAt,
        latestAttemptKey: attemptKey,
        updatedAt: now,
      });
    } else {
      nextAnswered += 1;
      if (correct) nextCorrect += 1;
      else nextWrong += 1;
      await ctx.db.insert("simulationAnswers", {
        simulationId: simulation._id,
        userId: user._id,
        questionId: args.questionId,
        order,
        choice: args.choice,
        correct,
        answeredAt,
        latestAttemptKey: attemptKey,
        updatedAt: now,
      });
    }
    await ctx.db.patch("simulations", simulation._id, {
      answeredCount: nextAnswered,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      updatedAt: now,
    });
    return {
      simulationId: simulation._id,
      questionId: args.questionId,
      choice: args.choice,
      correct,
      answeredAt,
      duplicate: false,
    };
  },
});

/** Conclui o simulado e recalcula o resumo a partir das respostas atuais. */
export const finish = mutation({
  args: {
    simulationId: v.id("simulations"),
  },
  returns: simulationSummaryValidator,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const simulation = await ctx.db.get("simulations", args.simulationId);
    if (simulation === null || simulation.userId !== user._id) {
      fail("SIMULATION_NOT_FOUND");
    }
    if (simulation.status === "completed") {
      return summaryOf(simulation);
    }
    if (simulation.status === "abandoned") {
      fail("SIMULATION_ABANDONED");
    }
    const answers = await ctx.db
      .query("simulationAnswers")
      .withIndex("by_simulation_order", (q) =>
        q.eq("simulationId", simulation._id),
      )
      .take(MAX_QUESTIONS);
    let correctCount = 0;
    let wrongCount = 0;
    for (const answer of answers) {
      if (answer.correct === true) correctCount += 1;
      else if (answer.correct === false) wrongCount += 1;
    }
    const now = Date.now();
    await ctx.db.patch("simulations", simulation._id, {
      status: "completed",
      completedAt: now,
      answeredCount: answers.length,
      correctCount,
      wrongCount,
      updatedAt: now,
    });
    return summaryOf({
      ...simulation,
      status: "completed",
      completedAt: now,
      answeredCount: answers.length,
      correctCount,
      wrongCount,
      updatedAt: now,
    });
  },
});

/** Histórico de simulados do próprio usuário, do mais recente ao mais antigo. */
export const listMine = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(simulationSummaryValidator),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const rawLimit = args.limit ?? 20;
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(MAX_HISTORY, Math.floor(rawLimit)))
      : 20;
    const simulations = await ctx.db
      .query("simulations")
      .withIndex("by_user_started", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(limit);
    return simulations.map(summaryOf);
  },
});

/**
 * Detalhe de um simulado do próprio usuário, inclusive com questões que
 * tenham sido arquivadas depois. Referências históricas são preservadas.
 */
export const getMine = query({
  args: {
    simulationId: v.id("simulations"),
  },
  returns: v.union(
    v.object({
      simulation: simulationSummaryValidator,
      questionIds: v.array(v.string()),
      answers: v.array(simulationAnswerValidator),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const simulation = await ctx.db.get("simulations", args.simulationId);
    if (simulation === null || simulation.userId !== user._id) {
      // Não revelamos a existência de simulados de outra conta.
      return null;
    }
    const answers = await ctx.db
      .query("simulationAnswers")
      .withIndex("by_simulation_order", (q) =>
        q.eq("simulationId", simulation._id),
      )
      .take(MAX_QUESTIONS);
    return {
      simulation: summaryOf(simulation),
      questionIds: simulation.questionIds,
      answers: answers.map((answer) => ({
        questionId: answer.questionId,
        order: answer.order,
        choice: answer.choice,
        correct: answer.correct,
        answeredAt: answer.answeredAt,
        updatedAt: answer.updatedAt,
      })),
    };
  },
});
