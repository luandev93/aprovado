import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";
import { roleValidator } from "./lib/validators";

/**
 * Cria o registro aplicacional do usuário. A autenticação (senha, username e
 * sessão) pertence aos componentes do Convex Auth; esta tabela só guarda
 * dados do APROVADO, como o papel de autorização.
 *
 * A chamada é interna: somente o fluxo de cadastro do Convex Auth pode criar
 * usuários. Nunca aceitamos userId, papel ou nome de usuário vindos do frontend.
 */
export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const now = Date.now();
    return await ctx.db.insert("users", {
      role: "student",
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Identidade efetivamente autenticada, resolvida no servidor.
 * O username é lido do componente de username; não fica duplicado em `users`.
 */
export const me = query({
  args: {},
  returns: v.union(
    v.object({
      userId: v.id("users"),
      username: v.string(),
      role: roleValidator,
    }),
    v.null(),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx, components.auth);
    if (userId === null) return null;
    const user = await ctx.db.get("users", userId);
    if (user === null) return null;
    const username = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId,
    });
    return {
      userId,
      username: username ?? "Estudante",
      role: user.role,
    };
  },
});

/**
 * Bootstrap administrativo. É intencionalmente interno: só pode ser chamado
 * pela CLI/deploy key do proprietário, nunca por uma conta do navegador.
 *
 * Exemplo (após o primeiro login e com o ambiente de desenvolvimento ativo):
 *   npx convex run users:setRole '{userId:"<id>",role:"admin"}'
 */
export const setRole = internalMutation({
  args: {
    userId: v.id("users"),
    role: roleValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const target = await ctx.db.get("users", args.userId);
    if (target === null) {
      throw new ConvexError({ code: "USER_NOT_FOUND" });
    }
    await ctx.db.patch("users", args.userId, {
      role: args.role,
      updatedAt: Date.now(),
    });
    return null;
  },
});
