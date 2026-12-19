import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type AppCtx = QueryCtx | MutationCtx;

/**
 * Resolve o usuário a partir da sessão verificada pelo Convex Auth.
 *
 * Nenhuma função pública do APROVADO aceita `userId` do cliente. A identidade
 * vem do token JWT validado pelo deployment e é traduzida para o usuário da
 * aplicação pelo componente de autenticação.
 */
export async function requireUser(ctx: AppCtx): Promise<Doc<"users">> {
  const userId = await getAuthUserId(ctx, components.auth);
  if (userId === null) {
    throw new ConvexError({ code: "UNAUTHENTICATED" });
  }
  const user = await ctx.db.get("users", userId);
  if (user === null) {
    throw new ConvexError({ code: "USER_NOT_FOUND" });
  }
  return user;
}

export async function requireAdmin(ctx: AppCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError({ code: "FORBIDDEN" });
  }
  return user;
}
