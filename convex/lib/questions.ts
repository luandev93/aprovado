import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type AppCtx = QueryCtx | MutationCtx;

export async function findQuestion(
  ctx: AppCtx,
  questionId: string,
): Promise<Doc<"questions"> | null> {
  return await ctx.db
    .query("questions")
    .withIndex("by_question_id", (q) => q.eq("questionId", questionId))
    .first();
}

export async function requireQuestion(
  ctx: AppCtx,
  questionId: string,
): Promise<Doc<"questions">> {
  const question = await findQuestion(ctx, questionId);
  if (question === null) {
    throw new ConvexError({
      code: "QUESTION_NOT_FOUND",
      questionId,
    });
  }
  return question;
}

export async function findArchive(
  ctx: AppCtx,
  questionId: string,
): Promise<Doc<"questionArchives"> | null> {
  return await ctx.db
    .query("questionArchives")
    .withIndex("by_question_id", (q) => q.eq("questionId", questionId))
    .first();
}

export async function isArchived(ctx: AppCtx, questionId: string): Promise<boolean> {
  const archive = await findArchive(ctx, questionId);
  return archive?.status === "archived";
}

export function normalizeReason(reason: string, field = "reason"): string {
  const normalized = reason.trim().replace(/\s+/g, " ");
  if (normalized.length < 8) {
    throw new ConvexError({ code: "INVALID_REASON", field });
  }
  if (normalized.length > 500) {
    throw new ConvexError({ code: "REASON_TOO_LONG", field });
  }
  return normalized;
}
