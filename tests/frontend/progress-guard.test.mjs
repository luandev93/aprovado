import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUBLIC = path.join(ROOT, "public");

function loadGuard() {
  const context = vm.createContext({});
  vm.runInContext(readFileSync(path.join(PUBLIC, "js", "progress-guard.js"), "utf8"), context);
  return context.AprovadoProgressGuard;
}

const guard = loadGuard();

test("arquivo de progresso malicioso não leva HTML para links nem textos", () => {
  const payload = '" onmouseover="alert(1)" x="';
  const clean = guard.sanitizeProgress({
    app: "Aprova360",
    answers: {
      "farmacia:00:1": { choice: "A", correct: true, scorable: true, at: 1, attemptId: "abc-123" },
      "farmacia:00:2": { choice: `<img src=x onerror=alert(1)>`, correct: true },
      "<script>": { choice: "A" },
      "farmacia:00:3": { revealed: true, choice: null },
    },
    last: { farmacia: { aula: payload, n: 1 }, portugues: { aula: "01", n: 3 } },
    resume: {
      current: { subject: "farmacia", aula: payload, n: 2 },
      bySubject: {
        farmacia: { aula: payload, n: 1 },
        "x\"><svg onload=alert(1)>": { aula: "01", n: 1 },
        informatica: { aula: "02", n: 4 },
      },
      byAula: { "farmacia:00": 5, [`farmacia:${payload}`]: 1, "farmacia:00:extra": 2 },
    },
  });
  const serialized = JSON.stringify(clean);
  assert.doesNotMatch(serialized, /onmouseover|onerror|onload|<script|<img|<svg/);
  assert.deepEqual(Object.keys(clean.answers).sort(), ["farmacia:00:1", "farmacia:00:3"]);
  assert.equal(clean.answers["farmacia:00:1"].attemptId, "abc-123");
  assert.equal(clean.answers["farmacia:00:3"].revealed, true);
  assert.deepEqual(JSON.parse(JSON.stringify(clean.last)), { portugues: { aula: "01", n: 3 } });
  assert.equal(clean.resume.current, null);
  assert.deepEqual(Object.keys(clean.resume.bySubject), ["informatica"]);
  assert.deepEqual(JSON.parse(JSON.stringify(clean.resume.byAula)), { "farmacia:00": 5 });
});

test("entrada inválida vira progresso vazio sem lançar erro", () => {
  for (const input of [null, undefined, 42, "x", [], { answers: [] }]) {
    const clean = guard.sanitizeProgress(input);
    assert.deepEqual(JSON.parse(JSON.stringify(clean)), {
      answers: {},
      last: {},
      resume: { current: null, byAula: {}, bySubject: {} },
    });
  }
});

test("app.js usa o validador na importação e o carrega antes de si", () => {
  const app = readFileSync(path.join(PUBLIC, "js", "app.js"), "utf8");
  const html = readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.match(app, /guard\.sanitizeProgress\(data\)/);
  assert.doesNotMatch(app, /state\.answers = data\.answers/);
  assert.ok(
    html.indexOf("js/progress-guard.js") > -1 && html.indexOf("js/progress-guard.js") < html.indexOf("js/app.js"),
    "progress-guard.js precisa vir antes de app.js",
  );
});

test("lista de arquivadas não depende de constante inexistente", () => {
  const app = readFileSync(path.join(PUBLIC, "js", "app.js"), "utf8");
  assert.doesNotMatch(app, /EDITORIAL_ARCHIVED_IDS/);
  const context = vm.createContext({});
  const start = app.indexOf("function setArchivedQuestionIds");
  const end = app.indexOf("\n}\n", start) + 3;
  vm.runInContext(
    `let archivedQuestionIds = new Set(); let rendered = 0; const localStorage = { setItem() {} };
     function render() { rendered += 1; }
     ${app.slice(start, end)}
     globalThis.run = (ids) => { setArchivedQuestionIds(ids); return { ids: [...archivedQuestionIds], rendered }; };`,
    context,
  );
  const result = context.run(["farmacia:00:1", 7, "portugues:01:2"]);
  assert.deepEqual([...result.ids], ["farmacia:00:1", "portugues:01:2"]);
  assert.equal(result.rendered, 1);
});
