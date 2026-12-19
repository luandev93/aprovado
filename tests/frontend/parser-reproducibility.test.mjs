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

function relativeFiles(directory) {
  return walk(directory)
    .map((file) => path.relative(directory, file).replaceAll(path.sep, "/"))
    .sort();
}

test(
  "regenerar pelo parser preserva as correções editoriais e reproduz os ativos gerados",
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

      const repositoryFiles = relativeFiles(path.join(ROOT, "public"));
      const generatedFiles = relativeFiles(path.join(temporary, "public"));
      assert.deepEqual(generatedFiles, repositoryFiles);
      for (const relative of repositoryFiles) {
        const expected = readFileSync(path.join(ROOT, "public", relative));
        const actual = readFileSync(path.join(temporary, "public", relative));
        assert.ok(
          expected.equals(actual),
          `regeneração divergente em public/${relative}; rode python scripts/parse_questions.py`,
        );
      }
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  },
);
