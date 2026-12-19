import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { findArchive, normalizeReason, requireQuestion } from "./lib/questions";
import { archivedQuestionPageValidator } from "./lib/validators";

const MAX_HISTORY = 100;

/**
 * Lista pública de questões arquivadas. Não expõe dados de usuários; serve
 * para o frontend deixar de oferecer questões arquivadas em novas práticas.
 * O conteúdo pedagógico continua em public/data e nunca é apagado.
 */
export const listArchived = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },
  returns: archivedQuestionPageValidator,
  handler: async (ctx, args) => {
    const result = await ctx.db
      .query("questionArchives")
      .withIndex("by_status", (q) => q.eq("status", "archived"))
      .order("asc")
      .paginate(args.paginationOpts);
    return {
      page: result.page.map((row) => row.questionId),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

/**
 * Arquivamento lógico. Questão, tentativas e referências históricas não são
 * apagadas. Motivo, data e responsável ficam registrados na própria questão
 * arquivada e em um evento append-only de auditoria.
 */
export const archive = mutation({
  args: {
    questionId: v.string(),
    reason: v.string(),
  },
  returns: v.object({
    questionId: v.string(),
    status: v.union(v.literal("archived"), v.literal("active")),
    archivedAt: v.optional(v.number()),
    archiveReason: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const question = await requireQuestion(ctx, args.questionId);
    const reason = normalizeReason(args.reason);
    const now = Date.now();
    const existing = await findArchive(ctx, args.questionId);

    if (existing?.status === "archived") {
      return {
        questionId: existing.questionId,
        status: existing.status,
        archivedAt: existing.archivedAt,
        archiveReason: existing.archiveReason,
      };
    }

    if (existing) {
      await ctx.db.patch("questionArchives", existing._id, {
        status: "archived",
        archivedAt: now,
        archivedBy: admin._id,
        archiveReason: reason,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("questionArchives", {
        questionId: question.questionId,
        subject: question.subject,
        aula: question.aula,
        n: question.n,
        status: "archived",
        archivedAt: now,
        archivedBy: admin._id,
        archiveReason: reason,
        updatedAt: now,
      });
    }

    await ctx.db.insert("questionArchiveEvents", {
      questionId: question.questionId,
      action: "archived",
      reason,
      actorId: admin._id,
      at: now,
    });

    return {
      questionId: question.questionId,
      status: "archived" as const,
      archivedAt: now,
      archiveReason: reason,
    };
  },
});

/**
 * Restauração lógica. O evento de restauração é preservado; nunca removemos
 * o histórico de arquivamento.
 */
export const restore = mutation({
  args: {
    questionId: v.string(),
    reason: v.string(),
  },
  returns: v.object({
    questionId: v.string(),
    status: v.union(v.literal("archived"), v.literal("active")),
    restoredAt: v.optional(v.number()),
  }),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const question = await requireQuestion(ctx, args.questionId);
    const reason = normalizeReason(args.reason);
    const existing = await findArchive(ctx, args.questionId);
    if (!existing) {
      throw new ConvexError({ code: "QUESTION_NOT_ARCHIVED" });
    }
    if (existing.status === "active") {
      return {
        questionId: existing.questionId,
        status: existing.status,
        restoredAt: existing.restoredAt,
      };
    }

    const now = Date.now();
    await ctx.db.patch("questionArchives", existing._id, {
      status: "active",
      restoredAt: now,
      restoredBy: admin._id,
      restoredReason: reason,
      updatedAt: now,
    });
    await ctx.db.insert("questionArchiveEvents", {
      questionId: question.questionId,
      action: "restored",
      reason,
      actorId: admin._id,
      at: now,
    });

    return {
      questionId: question.questionId,
      status: "active" as const,
      restoredAt: now,
    };
  },
});

/**
 * Trilha de auditoria (somente admin). Ordenada do evento mais recente para o
 * mais antigo.
 */
export const archiveHistory = query({
  args: {
    questionId: v.string(),
    limit: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      eventId: v.string(),
      questionId: v.string(),
      action: v.union(v.literal("archived"), v.literal("restored")),
      reason: v.string(),
      actorId: v.id("users"),
      at: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const rawLimit = args.limit ?? 50;
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(MAX_HISTORY, Math.floor(rawLimit)))
      : 50;
    const events = await ctx.db
      .query("questionArchiveEvents")
      .withIndex("by_question", (q) => q.eq("questionId", args.questionId))
      .order("desc")
      .take(limit);
    return events.map((event) => ({
      eventId: event._id,
      questionId: event.questionId,
      action: event.action,
      reason: event.reason,
      actorId: event.actorId,
      at: event.at,
    }));
  },
});
