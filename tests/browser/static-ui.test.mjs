import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUBLIC = path.join(ROOT, "public");
const require = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const BROWSER_PATH = [
  process.env.BROWSER_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((candidate) => candidate && existsSync(candidate));

if (!BROWSER_PATH) {
  throw new Error(
    "Nenhum navegador Chromium encontrado. Defina BROWSER_PATH para rodar os testes de navegador.",
  );
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

let server;
let baseUrl;
let browser;

before(async () => {
  server = createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const prefix = "/aprovado/";
    if (url.pathname === "/" || url.pathname === "/aprovado") {
      response.writeHead(302, { Location: prefix }).end();
      return;
    }
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404).end("not found");
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(prefix.length)) || "index.html";
    const file = path.resolve(PUBLIC, relative);
    if (!file.startsWith(PUBLIC) || !existsSync(file) || statSync(file).isDirectory()) {
      response.writeHead(404).end("not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/aprovado/`;
  browser = await chromium.launch({ executablePath: BROWSER_PATH, headless: true });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function newPage({ javascript = true } = {}) {
  const context = await browser.newContext({
    serviceWorkers: "block",
    javaScriptEnabled: javascript,
  });
  await context.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await context.route("https://fonts.gstatic.com/**", (route) => route.abort());
  const page = await context.newPage();
  return { context, page };
}

async function axe(page) {
  await page.addScriptTag({ content: AXE_SOURCE });
  return await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });
}

test("home, aula e quiz funcionam sem backend e sem botão de conta", async () => {
  const { context, page } = await newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");
  assert.equal(await page.title(), "APROVADO — sua aprovação começa aqui");
  assert.equal(await page.locator(".subject-grid .card").count(), 5);
  assert.equal(await page.locator("#cloud-account-button").count(), 0);
  assert.equal(await page.locator("link[href='css/auth.css']").count(), 0);

  await page.goto(`${baseUrl}#/farmacia/00/1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".qcard .opt");
  assert.match(await page.locator(".q-kicker").innerText(), /Questão 1 de 40/);
  assert.ok((await page.locator("#q-title").innerText()).length > 0);
  await page.locator('.qcard .opt[data-choice="E"]').click();
  await page.waitForSelector(".result #result-title");
  assert.equal(await page.locator("#result-title").innerText(), "Certa");
  assert.match((await page.locator(".result").innerText()).toLowerCase(), /gabarito/);
  assert.equal(await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("porfarrev-progress-v1") || "{}");
    return saved.answers?.["farmacia:00:1"]?.choice;
  }), "E");
  assert.deepEqual(errors, []);
  await context.close();
});

test("tema, paleta e navegação por teclado preservam o comportamento existente", async () => {
  const { context, page } = await newPage();
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");

  await page.locator("#theme").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("porfarrev-progress-v1")).theme), "dark");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");

  await page.locator("#appearance").click();
  await page.waitForSelector("#dialog[open]");
  await page.selectOption("#palette-select", "emerald");
  await page.locator("#save-appearance").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.palette), "emerald");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("porfarrev-progress-v1")).palette), "emerald");

  await page.goto(`${baseUrl}#/farmacia/00/1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".qcard .opt");
  await page.locator("#conteudo").click({ position: { x: 2, y: 2 } });
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => location.hash === "#/farmacia/00/2");
  assert.equal(await page.evaluate(() => location.hash), "#/farmacia/00/2");
  await context.close();
});

test("skip link, foco e estrutura semântica são utilizáveis", async () => {
  const { context, page } = await newPage();
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Ir para o conteúdo");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.id === "conteudo");
  assert.equal(await page.evaluate(() => document.documentElement.lang), "pt-BR");
  assert.equal(await page.locator("h1").count(), 1);
  await context.close();
});

test("layout não cria rolagem horizontal em celular, tablet e desktop", async () => {
  const { context, page } = await newPage();
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");
  for (const viewport of [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(120);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      bodyScrollWidth: document.body.scrollWidth,
    }));
    assert.ok(
      overflow.scrollWidth <= overflow.innerWidth + 1,
      `overflow horizontal em ${viewport.width}px: ${JSON.stringify(overflow)}`,
    );
  }
  await context.close();
});

// Dívida visual herdada da PR #10 (marca/cores), fora do escopo deste PR de
// infraestrutura. O teste falha se surgir qualquer violação séria/crítica além
// destes seletores; a correção de contraste deve ir numa PR visual separada.
const BASELINE_CONTRAST_NODES = new Set(["#brand-date", ".brand-data-note"]);

function unexpectedSeriousViolations(result) {
  return result.violations
    .filter((violation) => ["serious", "critical"].includes(violation.impact))
    .flatMap((violation) =>
      violation.nodes
        .map((node) => ({ id: violation.id, target: node.target.join(" ") }))
        .filter(
          (node) =>
            !(violation.id === "color-contrast" && BASELINE_CONTRAST_NODES.has(node.target)),
        ),
    );
}

test("WCAG A/AA automatizado via axe-core na home e no quiz", async () => {
  const { context, page } = await newPage();
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero");
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;}",
  });
  const home = await axe(page);
  assert.deepEqual(
    unexpectedSeriousViolations(home),
    [],
    "violações sérias/críticas novas na home",
  );
  await page.goto(`${baseUrl}#/farmacia/00/1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".qcard .opt");
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;}",
  });
  const quiz = await axe(page);
  assert.deepEqual(
    unexpectedSeriousViolations(quiz),
    [],
    "violações sérias/críticas novas no quiz",
  );
  await context.close();
});

test("service worker instala o precache e permite abrir o app offline", async () => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  await context.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await context.route("https://fonts.gstatic.com/**", (route) => route.abort());
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: "load" });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {
    timeout: 20000,
  });
  await page.waitForFunction(
    async () => {
      const keys = await caches.keys();
      if (keys.length === 0) return false;
      const cache = await caches.open(keys[0]);
      return (await cache.keys()).length > 100;
    },
    null,
    { timeout: 20000 },
  );
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".brand-hero", { timeout: 15000 });
  assert.equal(await page.title(), "APROVADO — sua aprovação começa aqui");
  const offlineCards = await page.locator(".subject-grid .card").count();
  assert.equal(offlineCards, 5);
  assert.equal(await page.locator("#cloud-account-button").count(), 0);
  await context.close();
});
