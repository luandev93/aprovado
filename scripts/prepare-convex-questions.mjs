#!/usr/bin/env node
/**
 * Gera o catálogo derivado que o backend Convex usa para:
 * - validar tentativas e corrigir respostas no servidor;
 * - impedir que questões arquivadas entrem em novos simulados.
 *
 * O conteúdo pedagógico continua sendo a fonte de verdade em public/data/.
 * O arquivo gerado fica em .convex/seed/questions.jsonl e não é versionado.
 */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "public", "data");
export const CATALOG_PATH = path.join(ROOT, ".convex", "seed", "questions.jsonl");

export async function buildQuestionCatalog() {
  const subjectDirs = (await readdir(DATA, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const rows = [];
  const seen = new Set();

  for (const subjectDir of subjectDirs) {
    const dir = path.join(DATA, subjectDir);
    const files = (await readdir(dir)).filter((name) => /^aula-.*\.json$/.test(name)).sort();
    for (const file of files) {
      const pack = JSON.parse(await readFile(path.join(dir, file), "utf8"));
      if (!pack || typeof pack !== "object" || !Array.isArray(pack.questions)) {
        throw new Error(`Pacote inválido: ${subjectDir}/${file}`);
      }
      for (const question of pack.questions) {
        if (!question || typeof question.id !== "string" || !question.id) {
          throw new Error(`Questão sem id em ${subjectDir}/${file}`);
        }
        if (seen.has(question.id)) {
          throw new Error(`Id de questão duplicado: ${question.id}`);
        }
        seen.add(question.id);
        const alternatives = Array.isArray(question.alternatives)
          ? question.alternatives.map((alt) => String(alt?.id ?? "")).filter(Boolean)
          : [];
        rows.push({
          questionId: question.id,
          subject: String(pack.subject ?? subjectDir),
          aula: String(pack.slug ?? question.id.split(":")[1] ?? ""),
          n: Number(question.n),
          scorable: Boolean(question.scorable),
          answerKey: question.scorable ? String(question.gabarito ?? "") || null : null,
          alternativeIds: alternatives,
        });
      }
    }
  }

  rows.sort((a, b) => {
    return (
      a.subject.localeCompare(b.subject) ||
      a.aula.localeCompare(b.aula) ||
      a.n - b.n
    );
  });
  return rows;
}

export async function writeQuestionCatalog() {
  const rows = await buildQuestionCatalog();
  await mkdir(path.dirname(CATALOG_PATH), { recursive: true });
  await writeFile(
    CATALOG_PATH,
    rows.map((row) => JSON.stringify(row)).join("\n") + "\n",
    "utf8",
  );
  return { count: rows.length, path: CATALOG_PATH };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await writeQuestionCatalog();
  console.log(`Catálogo gerado: ${result.count} questões em ${path.relative(ROOT, result.path)}`);
}
