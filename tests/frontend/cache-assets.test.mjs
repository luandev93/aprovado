import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUBLIC = path.join(ROOT, "public");

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function relativeFiles() {
  return walk(PUBLIC)
    .map((file) => path.relative(PUBLIC, file).replaceAll(path.sep, "/"))
    .sort();
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

const EXCLUDED = new Set(["sw.js", "version.js", "data/precache.json", "data/relatorio.json"]);

test("precache contém todos os ativos servidos pelo service worker e nenhuma figura pesada", () => {
  const precache = readJson(path.join(PUBLIC, "data", "precache.json"));
  const expected = relativeFiles().filter(
    (file) => !EXCLUDED.has(file) && !file.startsWith("figs/"),
  );
  for (const extra of ["index.html", "manifest.json", "version.js"]) {
    if (!expected.includes(extra)) expected.push(extra);
  }
  assert.deepEqual(precache.files, expected);
  for (const file of precache.files) {
    assert.ok(existsSync(path.join(PUBLIC, file)), `arquivo precacheado ausente: ${file}`);
  }
  for (const required of [
    "config.js",
    "css/auth.css",
    "js/cloud-loader.js",
    "js/cloud.bundle.js",
    "js/app.js",
  ]) {
    assert.ok(precache.files.includes(required), `ativo novo fora do precache: ${required}`);
  }
  assert.equal(precache.files.includes("sw.js"), false);
  assert.equal(precache.files.some((file) => file.startsWith("figs/")), false);
});

test("hash de versão, version.js e nome do cache do service worker estão alinhados", () => {
  const precache = readJson(path.join(PUBLIC, "data", "precache.json"));
  const versionSource = readFileSync(path.join(PUBLIC, "version.js"), "utf8");
  const versionMatch = versionSource.match(/APROVA360_VERSION\s*=\s*"([a-f0-9]+)"/);
  assert.ok(versionMatch, "version.js sem APROVA360_VERSION");
  const version = versionMatch[1];
  assert.equal(precache.version, version);

  // O hash é calculado pelo parser Python (a ordem de arquivos considera
  // caminhos do Windows). A reprodução integral é validada no teste do parser.
  const sw = readFileSync(path.join(PUBLIC, "sw.js"), "utf8");
  assert.match(sw, new RegExp(`const CACHE = "aprova360-${version}"`));
  assert.doesNotMatch(sw, /__CACHE_VERSION__/);
  assert.match(sw, /addEventListener\("fetch"/);
});

test("HTML referencia apenas ativos locais existentes", () => {
  const html = readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<script src="config\.js"><\/script>/);
  assert.match(html, /<script src="js\/cloud-loader\.js"><\/script>/);
  const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((value) => !/^(?:https?:|#|data:)/.test(value));
  for (const reference of references) {
    assert.ok(
      existsSync(path.join(PUBLIC, reference)),
      `recurso local ausente referenciado em index.html: ${reference}`,
    );
  }
  for (const required of ["css/app.css", "js/app.js", "js/cloud-loader.js", "manifest.json"]) {
    assert.ok(references.includes(required), `index.html não referencia ${required}`);
  }
  // auth.css é carregado dinamicamente apenas com backend configurado.
  assert.ok(existsSync(path.join(PUBLIC, "css", "auth.css")));

});

test("manifest PWA mantém o escopo /aprovado/ e os ícones existem", () => {
  const manifest = readJson(path.join(PUBLIC, "manifest.json"));
  assert.equal(manifest.scope, "/aprovado/");
  assert.equal(manifest.start_url, "/aprovado/");
  assert.equal(manifest.id, "/aprovado/");
  for (const icon of manifest.icons) {
    assert.ok(existsSync(path.join(PUBLIC, icon.src)), `ícone ausente: ${icon.src}`);
  }
});
