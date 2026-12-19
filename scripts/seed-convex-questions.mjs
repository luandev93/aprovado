#!/usr/bin/env node
/**
 * Gera o catálogo derivado e o importa para o deployment Convex selecionado.
 *
 * Uso:
 *   npm run cloud:seed:questions            # deployment de desenvolvimento/local
 *   npm run cloud:seed:questions -- --prod  # deployment de produção (manual)
 *
 * A tabela `questions` é derivada de public/data. A tabela de arquivamento
 * (`questionArchives`), as tentativas e os simulados NÃO são substituídos por
 * este comando. Ainda assim, ele reescreve o catálogo; execute-o de forma
 * deliberada, como parte de uma atualização editorial revisada.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeQuestionCatalog } from "./prepare-convex-questions.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extraArgs = process.argv.slice(2);
const allowProd = process.env.CONVEX_SEED_ALLOW_PROD === "1";
if (extraArgs.includes("--prod") && !allowProd) {
  console.error(
    "Importação de produção bloqueada por padrão. Defina CONVEX_SEED_ALLOW_PROD=1 e execute manualmente com --prod.",
  );
  process.exit(1);
}

const { count, path: catalogPath } = await writeQuestionCatalog();
console.log(`Catálogo gerado com ${count} questões.`);
const cli = path.join(ROOT, "node_modules", "convex", "bin", "main.js");
const cliArgs = [
  cli,
  "import",
  "--table",
  "questions",
  catalogPath,
  "--replace",
  "--yes",
  ...extraArgs,
];
const result = spawnSync(process.execPath, cliArgs, {
  cwd: ROOT,
  stdio: "inherit",
  shell: false,
});
process.exit(result.status ?? 1);
