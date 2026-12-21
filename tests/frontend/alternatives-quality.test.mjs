import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DATA = path.join(ROOT, "public", "data");

function allQuestions() {
  const map = new Map();
  for (const subject of readdirSync(DATA, { withFileTypes: true })) {
    if (!subject.isDirectory()) continue;
    for (const name of readdirSync(path.join(DATA, subject.name))) {
      if (!/^aula-\d{2}\.json$/.test(name)) continue;
      const pack = JSON.parse(readFileSync(path.join(DATA, subject.name, name), "utf8"));
      for (const question of pack.questions) map.set(question.id, question);
    }
  }
  return map;
}

const QUESTIONS = allQuestions();

function alternatives(id) {
  const question = QUESTIONS.get(id);
  assert.ok(question, `questão ausente: ${id}`);
  return Object.fromEntries(question.alternatives.map((alt) => [alt.id, alt.text]));
}

test("questões pontuáveis de múltipla escolha não têm alternativa vazia", () => {
  const empty = [];
  for (const question of QUESTIONS.values()) {
    if (!question.scorable || question.type !== "mc") continue;
    for (const alt of question.alternatives) {
      if (!String(alt.text || "").trim()) empty.push(`${question.id}:${alt.id}`);
    }
  }
  assert.deepEqual(empty, []);
});

test("nenhuma alternativa pontuável traz a alternativa seguinte grudada", () => {
  const glued = [];
  for (const question of QUESTIONS.values()) {
    if (!question.scorable || question.type !== "mc") continue;
    for (const alt of question.alternatives) {
      const later = ["b", "c", "d", "e"].filter((letter) => letter > alt.id.toLowerCase());
      // "(a+ b)" é álgebra, não marcador: ignora letra precedida de operador.
      const hit = later.find((letter) =>
        new RegExp(`(?<![+\\-−=×*/(]\\s?)(?:^|\\s|\\.)${letter}\\)\\s*[A-Za-zÀ-ú0-9]`).test(alt.text),
      );
      if (hit) glued.push(`${question.id}:${alt.id}`);
    }
  }
  assert.deepEqual(glued, []);
});

test("alternativas grudadas pelo PDF voltam separadas", () => {
  assert.deepEqual(alternatives("farmacia:04:11"), {
    A: "inibidores não-nucleosídeos da transcriptase reversa.",
    B: "inibidores nucleosídeos da transcriptase reversa.",
    C: "inibidores de protease.",
    D: "inibidores de entrada.",
    E: "inibidores de integrase.",
  });
  assert.equal(alternatives("informatica:03:56").E, "CTRL + E");
  assert.deepEqual(Object.keys(alternatives("informatica:14:18")), ["A", "B", "C", "E"]);
});

test("letra repetida no lugar da ausente é corrigida sem mudar o gabarito", () => {
  const q12 = QUESTIONS.get("farmacia:04:12");
  assert.equal(q12.gabarito, "D");
  assert.equal(alternatives("farmacia:04:12").D, "Etravirina");
  assert.equal(alternatives("farmacia:04:12").E, "Lamivudina");
  const q127 = QUESTIONS.get("portugues:04:127");
  assert.equal(q127.gabarito, "E");
  assert.equal(alternatives("portugues:04:127").E, "existem.");
});

test("bloco final de alternativas vence a lista rotulada do enunciado", () => {
  const q = QUESTIONS.get("farmacia:06:29");
  assert.equal(q.gabarito, "A");
  assert.equal(alternatives("farmacia:06:29").A, "1-D, 2-A, 3-E, 4-B, 5-C");
  assert.match(q.statement, /antagonista muscarínico/);
  assert.equal(alternatives("raciocinio:12:95").D, "4,50");
  assert.equal(alternatives("informatica:11:55").D, "1 A- 2C - 3 B");
});

test("alternativas f)–j) e layout embaralhado do PDF", () => {
  assert.deepEqual(Object.keys(alternatives("farmacia:22:53")), ["A", "B", "C", "D", "E"]);
  assert.equal(alternatives("farmacia:22:3").D, "maconha, haxixe e sinsemilla");
  assert.equal(alternatives("farmacia:22:9").C, "Estão corretas apenas as afirmativas I e III");
  assert.equal(alternatives("farmacia:22:10").A, "Anfetamina; MDMA (3,4-Metilenodioximetanfetamina) ; cocaína");
});

test("item Certo/Errado rotulado C) e E) com ponto vira julgamento", () => {
  const q = QUESTIONS.get("farmacia:29:22");
  assert.equal(q.type, "ce");
  assert.equal(q.gabarito, "CERTO");
});

test("questões sem alternativas em texto saem do catálogo, com motivo registrado", () => {
  const list = JSON.parse(readFileSync(path.join(ROOT, "scripts", "excluded_questions.json"), "utf8")).questoes;
  assert.equal(list.length, 21);
  for (const item of list) {
    assert.ok(item.motivo && item.motivo.trim().length > 10, `motivo ausente em ${item.id}`);
    assert.equal(QUESTIONS.has(item.id), false, `questão ainda publicada: ${item.id}`);
  }
  for (const id of ["informatica:10:90", "raciocinio:00:222", "farmacia:09:22", "farmacia:14:35", "farmacia:02:2"]) {
    assert.equal(QUESTIONS.has(id), false, id);
  }
});

test("nenhuma questão publicada fica sem pontuação por falta de alternativas", () => {
  const unanswerable = [...QUESTIONS.values()].filter((question) =>
    question.type === "open" && /alternativas em imagem/i.test(question.figureNote || ""),
  );
  assert.deepEqual(unanswerable.map((question) => question.id), []);
});

test("questão colada no fim da última alternativa é removida dela", () => {
  assert.equal(alternatives("raciocinio:09:200").E, "10 jovens não vacinados.");
  assert.equal(QUESTIONS.get("raciocinio:09:200").gabarito, "A");
});
