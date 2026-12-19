#!/usr/bin/env node
/**
 * Empacota a integração de nuvem para o frontend vanilla.
 *
 * O site é publicado como arquivos estáticos no GitHub Pages; por isso o
 * bundle precisa existir em public/js/cloud.bundle.js. O carregador
 * (public/js/cloud-loader.js) só o solicita quando config.js tem convexUrl.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(ROOT, "frontend", "cloud-main.js");
const generatedApi = path.join(ROOT, "convex", "_generated", "api.js");
const outfile = path.join(ROOT, "public", "js", "cloud.bundle.js");

if (!existsSync(generatedApi)) {
  console.error(
    "convex/_generated/api.js não encontrado. Rode `npm run cloud:codegen` (ou `npm run cloud:dev:once`) antes do build.",
  );
  process.exit(1);
}
if (!existsSync(entry)) {
  console.error("Entrada do bundle não encontrada:", entry);
  process.exit(1);
}

await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  minify: false,
  legalComments: "eof",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
  logLevel: "info",
});

console.log("Bundle da nuvem gerado em", path.relative(ROOT, outfile));
