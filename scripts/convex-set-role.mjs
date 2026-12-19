#!/usr/bin/env node
/**
 * Define o papel de um usuário usando a função interna users:setRole.
 * É um comando administrativo: usa as credenciais/deploy key do ambiente
 * Convex selecionado. Por padrão opera no deployment de desenvolvimento;
 * só aceita --prod quando o proprietário pedir explicitamente.
 *
 * Uso:
 *   node scripts/convex-set-role.mjs <userId> <admin|student>
 *   node scripts/convex-set-role.mjs <userId> <admin|student> --prod
 *
 * O userId pode ser obtido com `npx convex data users` ou no dashboard.
 * Para descobrir o usuário pelo nome, a página de conta no navegador exibe
 * o username, mas não o id; use o dashboard/CLI para obter o id.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const prod = args.includes("--prod");
const clean = args.filter((arg) => arg !== "--prod");
const [userId, role] = clean;

if (!userId || !role) {
  console.error(
    "Uso: node scripts/convex-set-role.mjs <userId> <admin|student> [--prod]",
  );
  process.exit(1);
}
if (!["admin", "student"].includes(role)) {
  console.error("Papel inválido. Use admin ou student.");
  process.exit(1);
}
if (prod && process.env.CONVEX_ALLOW_PROD_ROLE !== "1") {
  console.error(
    "Alteração de papel em produção bloqueada por padrão. Defina CONVEX_ALLOW_PROD_ROLE=1 e execute manualmente com --prod.",
  );
  process.exit(1);
}

const cli = path.join(ROOT, "node_modules", "convex", "bin", "main.js");
const cliArgs = [cli, "run", "users:setRole", JSON.stringify({ userId, role })];
if (prod) cliArgs.push("--prod");
const result = spawnSync(process.execPath, cliArgs, {
  cwd: ROOT,
  stdio: "inherit",
  shell: false,
});
process.exit(result.status ?? 1);
