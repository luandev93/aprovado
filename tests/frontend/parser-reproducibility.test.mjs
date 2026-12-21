import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

test(
  "parser regenera os ativos, mantém exclusões e produz índices consistentes",
  { timeout: 180000 },
  () => {
    const temporary = mkdtempSync(path.join(os.tmpdir(), "aprovado-parser-"));
    try {
      for (const folder of ["scripts", "sources", "public"]) {
        cpSync(path.join(ROOT, folder), path.join(temporary, folder), {
          recursive: true,
        });
      }
      const result = spawnSync("python", ["scripts/parse_questions.py"], {
        cwd: temporary,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
      });
      assert.equal(
        result.status,
        0,
        `parser falhou:\n${result.stderr || result.stdout}`.slice(0, 4000),
      );

      const generatedPublic = path.join(temporary, "public");
      const generatedFiles = walk(generatedPublic);
      for (const file of generatedFiles) {
        if (file.endsWith(".json")) readJson(file);
      }

      const excludedIds = new Set([
        "informatica:11:21",
        "portugues:01:21",
        "portugues:08:3",
        "portugues:09:22",
        "raciocinio:00:32",
        "raciocinio:01:28",
        "raciocinio:06:13",
        "raciocinio:06:20",
        "raciocinio:06:21",
        ...JSON.parse(readFileSync(path.join(ROOT, "scripts", "excluded_questions.json"), "utf8")).questoes.map(
          (item) => item.id,
        ),
      ]);
      let total = 0;
      for (const subject of ["farmacia", "harrison", "informatica", "portugues", "raciocinio"]) {
        const index = readJson(path.join(generatedPublic, "data", subject, "index.json"));
        for (const aula of index.aulas) {
          const pack = readJson(path.join(generatedPublic, "data", subject, aula.file));
          assert.equal(pack.questions.length, aula.count, `${subject}:${aula.slug}`);
          for (const question of pack.questions) {
            assert.equal(excludedIds.has(question.id), false, `questão excluída regenerada: ${question.id}`);
          }
          total += pack.questions.length;
        }
      }
      assert.equal(total, 9173);

      const precache = readJson(path.join(generatedPublic, "data", "precache.json"));
      const version = readFileSync(path.join(generatedPublic, "version.js"), "utf8");
      const serviceWorker = readFileSync(path.join(generatedPublic, "sw.js"), "utf8");
      assert.match(version, new RegExp(precache.version));
      assert.match(serviceWorker, new RegExp(precache.version));
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  },
);
