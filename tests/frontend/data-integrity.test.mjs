import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DATA = path.join(ROOT, "public", "data");

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function lessonFiles() {
  return readdirSync(DATA, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((subject) =>
      readdirSync(path.join(DATA, subject.name))
        .filter((name) => /^aula-.*\.json$/.test(name))
        .sort()
        .map((name) => ({
          file: path.join(DATA, subject.name, name),
          subject: subject.name,
          name,
        })),
    );
}

test("inventário pedagógico: 5 disciplinas, 95 aulas e 9.173 questões com IDs estáveis", () => {
  const indexes = [];
  let total = 0;
  for (const subject of ["farmacia", "harrison", "informatica", "portugues", "raciocinio"]) {
    const index = readJson(path.join(DATA, subject, "index.json"));
    assert.equal(index.id, subject);
    indexes.push(index);
    for (const aula of index.aulas) {
      assert.match(aula.slug, /^\d{2}$/);
      assert.equal(aula.file, `aula-${aula.slug}.json`);
      total += aula.count;
    }
  }
  assert.equal(total, 9173);
  const files = lessonFiles();
  assert.equal(files.length, 95);
  const seen = new Set();
  for (const { file, subject, name } of files) {
    const pack = readJson(file);
    assert.equal(pack.subject, subject);
    assert.match(name, /^aula-\d{2}\.json$/);
    assert.equal(`aula-${pack.slug}.json`, name);
    for (const question of pack.questions) {
      const expectedId = `${pack.subject}:${pack.slug}:${question.n}`;
      assert.equal(question.id, expectedId);
      assert.equal(seen.has(expectedId), false, `id duplicado: ${expectedId}`);
      seen.add(expectedId);
      assert.ok(Array.isArray(question.alternatives));
      assert.equal(question.id.split(":").length, 3);
      if (question.scorable) {
        assert.ok(
          question.alternatives.some((alternative) => alternative.id === question.gabarito),
          `gabarito fora das alternativas em ${question.id}`,
        );
        assert.ok(question.gabaritoRaw, `gabaritoRaw ausente em ${question.id}`);
      }
    }
  }
  assert.equal(seen.size, 9173);
});

test("índices e relatório refletem as questões efetivamente geradas", () => {
  for (const subject of ["farmacia", "harrison", "informatica", "portugues", "raciocinio"]) {
    const index = readJson(path.join(DATA, subject, "index.json"));
    for (const aula of index.aulas) {
      const pack = readJson(path.join(DATA, subject, aula.file));
      assert.equal(aula.count, pack.questions.length, `${subject}:${aula.slug} count`);
      assert.equal(
        aula.scorable,
        pack.questions.filter((question) => question.scorable).length,
        `${subject}:${aula.slug} scorable`,
      );
      assert.equal(pack.aula, aula.n);
      assert.equal(pack.title, aula.title);
    }
  }
  const report = readJson(path.join(DATA, "relatorio.json"));
  const bySubject = Object.fromEntries(report.map((entry) => [entry.subject, entry]));
  assert.equal(Object.keys(bySubject).length, 5);
  for (const entry of report) {
    assert.equal(entry.parsed, entry.expected, entry.subject);
    assert.equal(entry.failures.length, 0, `falhas de parse em ${entry.subject}`);
    assert.equal(entry.headerCount, entry.parsed);
  }
  assert.equal(
    report.reduce((sum, entry) => sum + entry.parsed, 0),
    9173,
  );
});

test("auditoria editorial mantém somente as 9 pendências de fonte em imagem", () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "aprovado-audit-"));
  const output = path.join(tmp, "audit.json");
  try {
    const result = spawnSync(
      "python",
      ["scripts/audit_question_completeness.py", "--output", output],
      { cwd: ROOT, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const audit = readJson(output);
    assert.equal(audit.unresolvedMarkers, 0);
    assert.equal(audit.pendingOriginalImageSource, 0);
    assert.deepEqual(audit.invalidJsonFiles, []);
    assert.deepEqual(
      audit.pendingSourceItems.map((item) => item.id).sort(),
      [],
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("as 9 questões irrecuperáveis foram excluídas do catálogo publicado", () => {
  const excludedIds = [
    "informatica:11:21",
    "portugues:01:21",
    "portugues:08:3",
    "portugues:09:22",
    "raciocinio:00:32",
    "raciocinio:01:28",
    "raciocinio:06:13",
    "raciocinio:06:20",
    "raciocinio:06:21",
  ];
  const allQuestions = new Map();
  for (const { file } of lessonFiles()) {
    for (const question of readJson(file).questions) allQuestions.set(question.id, question);
  }
  for (const id of excludedIds) assert.equal(allQuestions.has(id), false, `questão ainda publicada: ${id}`);
});

test("correções editoriais ficam restritas ao overlay e aplicadas aos dados", () => {
  const overrides = readJson(path.join(ROOT, "scripts", "editorial_overrides.json"));
  const ids = Object.keys(overrides);
  assert.equal(ids.length, 50);
  const questions = new Map();
  for (const { file } of lessonFiles()) {
    const pack = readJson(file);
    for (const question of pack.questions) questions.set(question.id, question);
  }
  const pendingIds = new Set([
    "informatica:11:21",
    "portugues:01:21",
    "portugues:08:3",
    "portugues:09:22",
    "raciocinio:00:32",
    "raciocinio:01:28",
    "raciocinio:06:13",
    "raciocinio:06:20",
    "raciocinio:06:21",
  ]);
  for (const id of ids) {
    assert.ok(questions.has(id), `overlay aponta questão inexistente: ${id}`);
    assert.equal(pendingIds.has(id), false, `pendência de imagem não deve ter gabarito inventado: ${id}`);
    const question = questions.get(id);
    for (const [field, value] of Object.entries(overrides[id])) {
      assert.deepEqual(
        question[field],
        value,
        `overlay não foi aplicado em ${id}.${field}`,
      );
    }
    assert.equal(
      typeof question.gabaritoNote,
      "string",
      `correção sem nota editorial em ${id}`,
    );
    assert.ok(question.gabaritoNote.trim().length > 10, `nota editorial vazia em ${id}`);
  }
});

test("todas as figuras referenciadas existem no pacote público", () => {
  const missing = [];
  for (const { file } of lessonFiles()) {
    const pack = readJson(file);
    for (const question of pack.questions) {
      for (const figure of [...(question.figures || []), ...(question.commentFigures || [])]) {
        assert.equal(typeof figure.src, "string");
        if (!existsSync(path.join(ROOT, "public", figure.src))) {
          missing.push(`${question.id} -> ${figure.src}`);
        }
      }
    }
  }
  assert.deepEqual(missing, []);
});
