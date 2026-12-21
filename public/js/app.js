const STORAGE_KEY = "porfarrev-progress-v1";
const FILTER_KEY = "porfarrev-filter";
const ARCHIVED_STORAGE_KEY = "aprovado-archived-ids-v1";
let archivedQuestionIds = new Set();
try {
  const cachedArchived = JSON.parse(localStorage.getItem(ARCHIVED_STORAGE_KEY) || "[]");
  if (Array.isArray(cachedArchived)) {
    archivedQuestionIds = new Set(cachedArchived.filter((id) => typeof id === "string"));
  }
} catch (error) {}

function cloudHook(name, ...args) {
  try {
    return window.AprovadoCloudHooks?.[name]?.(...args);
  } catch (error) {
    console.warn(`[APROVADO] hook ${name}:`, error);
    return undefined;
  }
}
const SUBJECTS = [
  { id: "farmacia", name: "Farmácia" },
  { id: "portugues", name: "Português" },
  { id: "informatica", name: "Informática" },
  { id: "raciocinio", name: "Raciocínio Lógico" },
  { id: "harrison", name: "Harrison (Autoavaliação)" },
];

function tone(id) {
  return {
    farmacia: "farm",
    portugues: "port",
    informatica: "info",
    raciocinio: "logic",
    harrison: "harrison",
  }[id] || "";
}

let storageKey = STORAGE_KEY;
let state = loadState();
const memory = new Map();
let slide = "next";
let touch = null;
let deferredPrompt = null;

const main = document.querySelector("#conteudo");
const dialog = document.querySelector("#dialog");
const installBtn = document.querySelector("#install");
const themeBtn = document.querySelector("#theme");
const appearanceBtn = document.querySelector("#appearance");

document.querySelector(".skip")?.addEventListener("click", (event) => {
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
});

function emptyResume() {
  return { current: null, byAula: {}, bySubject: {} };
}

function normalizeResume(data) {
  const guard = window.AprovadoProgressGuard;
  if (guard) {
    const clean = guard.sanitizeProgress({ resume: data.resume, last: data.last });
    data.resume = clean.resume;
    data.last = clean.last;
  }
  const resume = data.resume && typeof data.resume === "object" ? data.resume : emptyResume();
  resume.byAula = resume.byAula && typeof resume.byAula === "object" ? resume.byAula : {};
  resume.bySubject = resume.bySubject && typeof resume.bySubject === "object" ? resume.bySubject : {};
  const current = resume.current;
  resume.current = current && current.subject && current.aula && current.n ? current : null;
  if (data.last && typeof data.last === "object") {
    Object.entries(data.last).forEach(([subject, info]) => {
      if (!info || !info.aula || !info.n) return;
      const key = `${subject}:${info.aula}`;
      if (resume.byAula[key] == null) resume.byAula[key] = info.n;
      if (!resume.bySubject[subject]) resume.bySubject[subject] = { aula: info.aula, n: info.n };
      if (!resume.current) resume.current = { subject, aula: info.aula, n: info.n };
    });
  }
  data.resume = resume;
  data.last = data.last && typeof data.last === "object" ? data.last : {};
  return data;
}

function loadState(key = storageKey) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "");
    if (!data || typeof data !== "object") throw new Error("vazio");
    data.v = 1;
    data.answers = data.answers && typeof data.answers === "object" ? data.answers : {};
    return normalizeResume(data);
  } catch (error) {
    return normalizeResume({ v: 1, theme: null, palette: "blue", answers: {}, last: {} });
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function newAttemptId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatInt(value) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPct(value) {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 }).format(value);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function unescapeMd(value) {
  return String(value).replace(/\\([\\`*_{}\[\]()#+\-.!|])/g, "$1");
}

const FORMULA_RE = /[√⁰¹²³⁴⁵⁶⁷⁸⁹ⁿₐₑₒₓₕₖₗₘₙₚₛₜ∈∉⊂⊃⊆⊇∀∃∧∨¬→↔⇒⇔∑∏±×÷≤≥≠≈∞∪∩∅]|\([^)\n]{1,24}\)\/\(|\^[A-Za-z0-9]+_/;

function inlineHtml(value) {
  let html = escapeHtml(unescapeMd(value));
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  return html;
}

function lineHtml(line) {
  if (FORMULA_RE.test(line)) return `<span class="formula">${escapeHtml(unescapeMd(line))}</span>`;
  return inlineHtml(line);
}

function isTable(block) {
  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return false;
  const pipes = lines.filter((line) => line.includes("|"));
  return pipes.length >= 2 && pipes.length >= lines.length - 1;
}

function tableHtml(block) {
  const rows = block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^\|?\s*:?-{3,}/.test(line));
  const body = rows.map((line) => {
    const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|");
    const tag = /---/.test(line) ? "th" : "td";
    return `<tr>${cells.map((cell) => `<${tag}>${lineHtml(cell.trim())}</${tag}>`).join("")}</tr>`;
  }).join("");
  return `<table class="md">${body}</table>`;
}

function richHtml(text) {
  if (!text) return "";
  return String(text).split(/\n{2,}/).map((block) => {
    if (isTable(block)) return tableHtml(block);
    return `<p class="keep">${block.split("\n").map(lineHtml).join("\n")}</p>`;
  }).join("");
}

const TIP_RE = /\b(macetes?|dicas?|atenção|cuidado|lembrem-se|lembre-se|pegadinhas?|mnem[oô]nicos?)\b/i;

function commentHtml(text) {
  if (!text) return "<p>Esta questão não traz comentário no material.</p>";
  return String(text).split(/\n{2,}/).map((block) => {
    const lines = block.split("\n");
    let html = "";
    let buffer = [];
    let tipping = false;
    const flush = () => {
      if (!buffer.length) return;
      const chunk = buffer.join("\n");
      if (tipping) {
        const label = (chunk.match(TIP_RE) || ["", ""])[1];
        html += `<aside class="tip"><span class="tip-label">${escapeHtml(label)}</span>${richHtml(chunk)}</aside>`;
      } else if (isTable(chunk)) {
        html += tableHtml(chunk);
      } else {
        html += `<p class="keep">${chunk.split("\n").map(lineHtml).join("\n")}</p>`;
      }
      buffer = [];
    };
    lines.forEach((line) => {
      const tip = TIP_RE.test(line);
      if (buffer.length && tip !== tipping) flush();
      tipping = tip;
      buffer.push(line);
    });
    flush();
    return html;
  }).join("");
}

async function loadJson(path) {
  if (memory.has(path)) return memory.get(path);
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  const data = await response.json();
  memory.set(path, data);
  return data;
}

function subjectIndex(id) {
  return loadJson(`data/${id}/index.json`);
}

function aulaData(subject, slug) {
  return loadJson(`data/${subject}/aula-${slug}.json`);
}

function answerOf(id) {
  return state.answers[id] || null;
}

function isDone(record) {
  return Boolean(record && (record.choice || record.revealed));
}

function tally(prefix, total) {
  let done = 0;
  let correct = 0;
  let wrong = 0;
  let graded = 0;
  Object.entries(state.answers).forEach(([id, record]) => {
    if (!id.startsWith(prefix)) return;
    if (isDone(record)) done += 1;
    if (record.scorable && record.choice) {
      graded += 1;
      if (record.correct) correct += 1;
      else wrong += 1;
    }
  });
  return {
    done,
    total,
    correct,
    wrong,
    graded,
    accuracy: graded ? correct / graded : null,
    pending: Math.max(total - done, 0),
  };
}

function sumAulas(index) {
  return index.aulas.reduce((sum, aula) => sum + aula.count, 0);
}

function filterMode() {
  return sessionStorage.getItem(FILTER_KEY) || "todas";
}

function visibleQuestions(questions) {
  const mode = filterMode();
  return questions.filter((question) => {
    if (archivedQuestionIds.has(question.id)) return false;
    const record = answerOf(question.id);
    if (mode === "abertas") return !isDone(record);
    if (mode === "erros") return record && record.correct === false;
    return true;
  });
}

function parseRoute() {
  const parts = (location.hash.replace(/^#/, "") || "/").split("/").filter(Boolean);
  if (!parts.length) return { name: "home" };
  if (parts[0] === "painel") return { name: "painel" };
  if (SUBJECTS.some((subject) => subject.id === parts[0])) {
    if (!parts[1]) return { name: "subject", subject: parts[0] };
    return {
      name: "quiz",
      subject: parts[0],
      aula: parts[1],
      n: parts[2] ? Number(parts[2]) : null,
    };
  }
  return { name: "home" };
}

function goHash(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function rememberPlace(subject, aula, n) {
  const key = `${subject}:${aula}`;
  const current = state.resume.current;
  const same = state.resume.byAula[key] === n
    && current
    && current.subject === subject
    && current.aula === aula
    && current.n === n;
  state.resume.byAula[key] = n;
  state.resume.bySubject[subject] = { subject, aula, n };
  state.resume.current = { subject, aula, n };
  state.last[subject] = { aula, n };
  if (!same) {
    saveState();
    cloudHook("studyStateChanged");
  }
}

function pickResume(questions, route) {
  const list = visibleQuestions(questions);
  if (!list.length) return { mode: "empty", list };
  const pending = list.find((question) => !isDone(answerOf(question.id)));
  if (pending) return { mode: "question", n: pending.n, finished: false, list };
  const lastN = Number(state.resume.byAula[`${route.subject}:${route.aula}`]);
  if (lastN && list.some((question) => question.n === lastN)) {
    return { mode: "question", n: lastN, finished: true, list };
  }
  return { mode: "complete", n: list[list.length - 1].n, first: list[0].n, list };
}

function bar(percent, label) {
  const width = Math.max(0, Math.min(100, percent || 0));
  return `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(width)}" aria-label="${escapeHtml(label)}"><i style="width:${width}%"></i></div>`;
}

function resumeDetail(picked) {
  if (picked.mode === "question" && !picked.finished) return `Questão ${picked.n}`;
  if (picked.mode === "question" && picked.finished) return `Aula concluída · questão ${picked.n}`;
  if (picked.mode === "complete") return "Aula concluída";
  return "Nada neste filtro";
}

async function renderHome(indexes, token) {
  const current = state.resume.current;
  let resumeBlock = "";
  if (current && indexes[current.subject]) {
    const aulaMeta = indexes[current.subject].aulas.find((aula) => aula.slug === current.aula);
    const subjectName = SUBJECTS.find((item) => item.id === current.subject).name;
    if (aulaMeta && aulaMeta.count) {
      let detail = "Retomar a aula";
      try {
        const pack = await aulaData(current.subject, current.aula);
        detail = resumeDetail(pickResume(pack.questions, { subject: current.subject, aula: current.aula }));
      } catch (error) {
        detail = "Retomar a aula";
      }
      resumeBlock = `<a class="resume-card" href="${escapeHtml(`#/${encodeURIComponent(current.subject)}/${encodeURIComponent(current.aula)}`)}">
        <span class="eyebrow">Continuar de onde parei</span>
        <strong>${escapeHtml(subjectName)} · Aula ${aulaMeta.slug}</strong>
        <span>${escapeHtml(aulaMeta.title)}</span>
        <span class="meta">${escapeHtml(detail)}</span>
      </a>`;
    }
  }
  const cards = SUBJECTS.map((subject) => {
    const index = indexes[subject.id];
    const total = sumAulas(index);
    const stats = tally(`${subject.id}:`, total);
    const place = state.resume.bySubject[subject.id];
    const href = place ? `#/${subject.id}/${encodeURIComponent(String(place.aula))}` : `#/${subject.id}`;
    const label = place ? "Continuar" : "Abrir aulas";
    return `<article class="card ${tone(subject.id)}">
      <p class="eyebrow">${escapeHtml(subject.name)}</p>
      <h2>${escapeHtml(subject.name)}</h2>
      <p class="meta">${formatInt(index.aulas.length)} aulas · ${formatInt(total)} questões</p>
      ${bar(total ? (stats.done / total) * 100 : 0, `Progresso em ${subject.name}`)}
      <p class="meta">${formatInt(stats.done)} estudadas · acurácia ${formatPct(stats.accuracy)}</p>
      <div class="actions">
        <a class="primary" href="${escapeHtml(href)}">${label}</a>
        <a class="ghost text-btn" href="#/${subject.id}">Ver aulas</a>
      </div>
    </article>`;
  }).join("");
  const grandTotal = SUBJECTS.reduce((sum, subject) => sum + sumAulas(indexes[subject.id]), 0);
  const grand = tally("", grandTotal);
  const cloudConfigured = Boolean(window.APROVADO_CLOUD_CONFIG && window.APROVADO_CLOUD_CONFIG.convexUrl);
  const dataNote = cloudConfigured
    ? "A sincronização por conta está disponível. Entre para salvar seu progresso na nuvem; o progresso local continua neste aparelho."
    : "Nesta versão, o progresso permanece salvo neste dispositivo. A sincronização segura por conta será habilitada após a integração de autenticação e banco de dados.";
  if (token != null && token !== renderToken) return;
  main.innerHTML = `<section class="brand-hero"><div class="brand-hero-copy"><p class="brand-kicker"><span class="pulse-dot"></span> PLATAFORMA DE PREPARAÇÃO</p><h1 id="brand-title">Sua próxima<br><span>aprovação</span> começa aqui.</h1><p class="brand-lede">Estude com método, acompanhe sua evolução e transforme preparação em resultado. Um passo de cada vez, com consistência.</p><div class="brand-hero-actions"><a class="brand-cta" href="#/farmacia">Começar a estudar <span>↗</span></a><a class="brand-secondary" href="#/painel">Ver meu desempenho</a></div><div class="brand-proof"><span class="proof-mark">✓</span> Seu ritmo. Sua evolução. Seu objetivo.</div></div><div class="brand-hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-emblem"><img src="brand-mark.svg" alt=""></div><div class="float-card float-card-top"><span class="float-icon">↗</span><span><b>Progresso contínuo</b><small>Uma questão por vez</small></span></div><div class="float-card float-card-bottom"><span class="float-check">✓</span><span><b>Foco no resultado</b><small>Estude com direção</small></span></div></div></section>
    <section class="brand-section-head"><div><p class="eyebrow">SUA JORNADA</p><h2>Escolha por onde começar</h2><p>Conteúdo organizado para manter sua preparação em movimento.</p></div><span class="brand-section-index">01 / 05</span></section>
    ${resumeBlock}<div class="stats-row brand-stats"><div class="stat"><b>${formatInt(grand.done)}</b><span>questões estudadas</span></div><div class="stat"><b>${formatPct(grand.accuracy)}</b><span>taxa de acerto</span></div><div class="stat"><b>${formatInt(grand.wrong)}</b><span>respostas incorretas</span></div></div><div class="subject-grid brand-subject-grid">${cards}</div>
    <section class="brand-bottom"><div><p class="eyebrow">ACOMPANHE SUA EVOLUÇÃO</p><h2>Consistência gera resultado.</h2><p>Revise seu histórico, identifique pontos de melhoria e mantenha o foco no que importa.</p></div><a class="brand-cta" href="#/painel">Abrir painel <span>↗</span></a></section><div class="brand-data-note">${dataNote}</div><div class="section-head"><h2>Ferramentas</h2><a href="#/painel">Painel completo ↗</a></div><div class="actions"><button type="button" class="ghost" id="export">Exportar progresso</button><button type="button" class="ghost" id="import">Importar progresso</button></div>`;
  document.querySelector("#export").addEventListener("click", exportProgress);
  document.querySelector("#import").addEventListener("click", importProgress);
}

function renderSubject(index) {
  const subject = SUBJECTS.find((item) => item.id === index.id);
  main.innerHTML = `<p class="crumbs"><a href="#/">Início</a> · ${escapeHtml(subject.name)}</p>
    <div class="section-head"><h2>${escapeHtml(subject.name)}</h2></div>
    <input class="search" id="busca" type="search" placeholder="Buscar aula" aria-label="Buscar aula">
    <div id="aulas"></div>`;
  const box = document.querySelector("#aulas");
  const draw = () => {
    const query = document.querySelector("#busca").value.trim().toLocaleLowerCase("pt-BR");
    box.innerHTML = index.aulas.filter((aula) => {
      const hay = `${aula.n} ${aula.title}`.toLocaleLowerCase("pt-BR");
      return !query || hay.includes(query);
    }).map((aula) => {
      const stats = tally(`${index.id}:${aula.slug}:`, aula.count);
      const disabled = aula.count === 0;
      const href = disabled ? "#/" : `#/${index.id}/${aula.slug}`;
      return `<a class="aula${disabled ? " disabled" : ""}" href="${href}">
        <span class="num">${String(aula.n).padStart(2, "0")}</span>
        <strong>${escapeHtml(aula.title)}</strong>
        <span class="meta">${disabled ? "Sem questões no material" : `${formatInt(stats.done)}/${formatInt(aula.count)} · ${formatPct(stats.accuracy)}`}</span>
        <span class="wide">${bar(aula.count ? (stats.done / aula.count) * 100 : 0, aula.title)}</span>
      </a>`;
    }).join("") || `<p class="empty">Nenhuma aula com esse nome.</p>`;
  };
  document.querySelector("#busca").addEventListener("input", draw);
  draw();
}

function renderPainel(indexes) {
  const blocks = SUBJECTS.map((subject) => {
    const index = indexes[subject.id];
    const total = sumAulas(index);
    const stats = tally(`${subject.id}:`, total);
    const rows = index.aulas.map((aula) => {
      const aulaStats = tally(`${subject.id}:${aula.slug}:`, aula.count);
      const href = aula.count ? `#/${subject.id}/${aula.slug}` : "#/painel";
      return `<a class="row ${tone(subject.id)}" href="${href}">
        <strong>${String(aula.n).padStart(2, "0")} · ${escapeHtml(aula.title)}</strong>
        <span>${formatInt(aulaStats.done)}/${formatInt(aula.count)}</span>
        <span class="wide">${bar(aula.count ? (aulaStats.done / aula.count) * 100 : 0, aula.title)}</span>
      </a>`;
    }).join("");
    return `<section class="panel" style="padding:16px">
      <p class="eyebrow">${escapeHtml(subject.name)}</p>
      <h2 style="font-family:var(--serif);margin:0 0 8px">${formatInt(stats.done)} de ${formatInt(total)}</h2>
      <p class="meta">Acurácia ${formatPct(stats.accuracy)} · ${formatInt(stats.wrong)} erros · ${formatInt(stats.pending)} em aberto</p>
      ${bar(total ? (stats.done / total) * 100 : 0, subject.name)}
      <div class="dash-list">${rows}</div>
    </section>`;
  }).join("");
  const grandTotal = SUBJECTS.reduce((sum, subject) => sum + sumAulas(indexes[subject.id]), 0);
  const grand = tally("", grandTotal);
  main.innerHTML = `<p class="crumbs"><a href="#/">Início</a> · Painel</p>
    <div class="section-head"><h2>Painel</h2></div>
    <div class="stats-row">
      <div class="stat"><b>${formatInt(grand.done)}</b><span>estudadas</span></div>
      <div class="stat"><b>${formatPct(grand.accuracy)}</b><span>acurácia</span></div>
      <div class="stat"><b>${formatInt(grand.correct)}</b><span>acertos</span></div>
    </div>
    <p class="meta">${formatInt(grand.wrong)} erros · ${formatInt(grand.pending)} ainda não estudadas · ${formatInt(grandTotal)} no material</p>
    <div class="dash-grid">${blocks}</div>
    <div class="actions" style="margin-top:14px">
      <button type="button" class="ghost" id="export">Exportar progresso</button>
      <button type="button" class="ghost" id="import">Importar progresso</button>
    </div>`;
  document.querySelector("#export").addEventListener("click", exportProgress);
  document.querySelector("#import").addEventListener("click", importProgress);
}

function optionButton(question, alt, record) {
  const picked = record && record.choice === alt.id;
  const show = record && (record.choice || record.revealed);
  const classes = ["opt"];
  if (picked) classes.push("is-picked");
  if (show && question.scorable && alt.id === question.gabarito) classes.push("is-right");
  if (show && question.scorable && picked && record.correct === false) classes.push("is-wrong");
  const text = alt.text ? `<div class="otxt">${richHtml(alt.text)}</div>` : "";
  const pressed = picked ? "true" : "false";
  return `<button type="button" class="${classes.join(" ")}" data-choice="${escapeHtml(alt.id)}" aria-pressed="${pressed}" ${show ? "disabled" : ""}>
    <span class="lid">${escapeHtml(alt.id === "CERTO" ? "C" : alt.id === "ERRADO" ? "E" : alt.id)}</span>
    ${text || (alt.id === "CERTO" || alt.id === "ERRADO" ? `<span class="otxt">${escapeHtml(alt.text || alt.id)}</span>` : "")}
  </button>`;
}

function figuresHtml(figures) {
  if (!figures || !figures.length) return "";
  return figures
    .map(
      (fig) => `<figure class="q-figure">
        <a href="${escapeHtml(fig.src)}" target="_blank" rel="noopener" aria-label="Abrir a figura em tamanho maior"><img src="${escapeHtml(fig.src)}" alt="${escapeHtml(fig.alt || "Figura")}" loading="lazy" decoding="async"></a>
        ${fig.caption ? `<figcaption>${escapeHtml(fig.caption)}</figcaption>` : ""}
      </figure>`
    )
    .join("");
}

function resultBlock(question, record) {
  if (!record || (!record.choice && !record.revealed)) {
    if (!question.scorable) {
      return `<div class="actions"><button type="button" class="primary" id="reveal">Ver gabarito e comentário</button></div>`;
    }
    return "";
  }
  let title = "Registrada";
  if (question.scorable && record.correct === true) title = "Certa";
  if (question.scorable && record.correct === false) title = "Incorreta";
  if (!question.scorable) title = "Sem pontuação";
  return `<div class="result" aria-live="polite">
    <h2 tabindex="-1" id="result-title">${title}</h2>
    <div class="gab"><span class="eyebrow">Gabarito</span><br><b>${escapeHtml(question.gabaritoRaw || "—")}</b></div>
    <div class="comment">${commentHtml(question.comment)}${figuresHtml(question.commentFigures)}</div>
    <div class="actions">
      <button type="button" class="text-btn" id="retry">Responder de novo</button>
    </div>
  </div>`;
}

function renderComplete(subject, aula, questions, route, picked) {
  const lastHref = `#/${route.subject}/${route.aula}/${picked.n}`;
  const firstHref = `#/${route.subject}/${route.aula}/${picked.first}`;
  main.innerHTML = `${quizChrome(subject, aula, questions)}
    <article class="qcard">
      <h2 class="q-title" tabindex="-1" id="q-title">Aula concluída</h2>
      <p>Não há questão pendente neste filtro.</p>
      <div class="actions">
        <a class="primary" href="${lastHref}">Ver a última questão</a>
        <a class="ghost text-btn" href="${firstHref}">Rever do início</a>
      </div>
    </article>`;
  document.querySelector("#q-title").focus({ preventScroll: true });
  bindQuizChrome(route, questions);
}

function renderQuiz(pack, route) {
  const questions = pack.questions;
  const subject = SUBJECTS.find((item) => item.id === route.subject);
  const aula = pack;
  let list = visibleQuestions(questions);
  if (!route.n) {
    const picked = pickResume(questions, route);
    list = picked.list;
    if (picked.mode === "empty") {
      main.innerHTML = quizChrome(subject, aula, questions) + `<p class="empty">Nenhuma questão neste filtro.</p>`;
      bindQuizChrome(route, questions);
      return;
    }
    if (picked.mode === "complete") {
      renderComplete(subject, aula, questions, route, picked);
      return;
    }
    route = { ...route, n: picked.n };
    history.replaceState(null, "", `#/${route.subject}/${route.aula}/${picked.n}`);
  }
  if (!list.length) {
    main.innerHTML = quizChrome(subject, aula, questions) + `<p class="empty">Nenhuma questão neste filtro.</p>`;
    bindQuizChrome(route, questions);
    return;
  }
  let index = 0;
  if (route.n) {
    const found = list.findIndex((question) => question.n === route.n);
    index = found >= 0 ? found : 0;
  }
  const question = list[index];
  if (route.n !== question.n) {
    history.replaceState(null, "", `#/${route.subject}/${route.aula}/${question.n}`);
  }
  const record = answerOf(question.id);
  const slideClass = slide === "prev" ? "slide-prev" : "slide-next";
  const statement = question.imageOnly
    ? `<p class="image-note">${escapeHtml(question.imageNote || question.statement)}</p>`
    : `<div class="statement">${richHtml(question.statement)}</div>`;
  const base = question.textoBase
    ? `<details class="texto" open><summary>Texto-base · Questão ${question.textoBase.questao}</summary><div class="texto-body">${richHtml(question.textoBase.text)}</div></details>`
    : "";
  main.innerHTML = `${quizChrome(subject, aula, questions)}
    <article class="qcard ${slideClass}" id="card">
      <p class="q-kicker"><span>Questão ${question.n} de ${questions.length}</span><span>${index + 1}/${list.length} no filtro</span></p>
      <h2 class="q-title" id="q-title" tabindex="-1">${escapeHtml(question.source || subject.name)}</h2>
      ${base}
      ${statement}
      ${figuresHtml(question.figures)}
      ${question.figureNote ? `<p class="figure-note">${escapeHtml(question.figureNote)}</p>` : ""}
      <div class="options" role="group" aria-label="Alternativas">
        ${question.alternatives.map((alt) => optionButton(question, alt, record)).join("")}
      </div>
      ${resultBlock(question, record)}
    </article>
    <div class="nav">
      <button type="button" class="nav-btn" id="prev" ${index === 0 ? "disabled" : ""}>Anterior</button>
      <button type="button" class="nav-btn" id="jump">Ir para</button>
      <button type="button" class="nav-btn" id="next" ${index === list.length - 1 ? "disabled" : ""}>Próxima</button>
    </div>`;
  const focusTarget = document.querySelector("#result-title") || document.querySelector("#q-title");
  focusTarget?.focus({ preventScroll: true });
  bindQuizChrome(route, questions);
  document.querySelectorAll(".opt").forEach((button) => {
    button.addEventListener("click", () => choose(question, button.dataset.choice, route));
  });
  const reveal = document.querySelector("#reveal");
  if (reveal) reveal.addEventListener("click", () => revealOnly(question, route));
  const retry = document.querySelector("#retry");
  if (retry) retry.addEventListener("click", () => retryQuestion(question, route));
  document.querySelector("#prev").addEventListener("click", () => move(list, index, -1, route));
  document.querySelector("#next").addEventListener("click", () => move(list, index, 1, route));
  document.querySelector("#jump").addEventListener("click", () => openJump(list, question, route));
  rememberPlace(route.subject, route.aula, question.n);
  const card = document.querySelector("#card");
  card.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  card.addEventListener("touchend", (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.x;
    const dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    move(list, index, dx < 0 ? 1 : -1, route);
  }, { passive: true });
}

function quizChrome(subject, aula, questions) {
  const stats = tally(`${subject.id}:${aula.slug}:`, questions.length);
  const mode = filterMode();
  const chip = (id, label) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="${mode === id}">${label}</button>`;
  return `<div class="quiz-head">
    <p class="crumbs"><a href="#/">Início</a> · <a href="#/${subject.id}">${escapeHtml(subject.name)}</a></p>
    <h1>Aula ${String(aula.aula).padStart(2, "0")} · ${escapeHtml(aula.title)}</h1>
    ${bar(questions.length ? (stats.done / questions.length) * 100 : 0, "Progresso da aula")}
    <p class="meta">${formatInt(stats.done)}/${formatInt(questions.length)} · acurácia ${formatPct(stats.accuracy)}</p>
    <div class="filters" role="group" aria-label="Filtro">
      ${chip("todas", "Todas")}
      ${chip("abertas", "Não respondidas")}
      ${chip("erros", "Só erros")}
    </div>
    <div class="actions">
      <button type="button" class="text-btn" id="reset">Zerar esta aula</button>
    </div>
  </div>`;
}

function bindQuizChrome(route, questions) {
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      sessionStorage.setItem(FILTER_KEY, button.dataset.filter);
      slide = "next";
      render();
    });
  });
  const reset = document.querySelector("#reset");
  if (reset) {
    reset.addEventListener("click", () => confirmReset(route, questions.length));
  }
}

function move(list, index, delta, route) {
  const next = list[index + delta];
  if (!next) return;
  slide = delta > 0 ? "next" : "prev";
  goHash(`#/${route.subject}/${route.aula}/${next.n}`);
}

async function choose(question, choice, route) {
  const record = answerOf(question.id);
  if (record && (record.choice || record.revealed)) return;
  const correct = question.scorable ? choice === question.gabarito : null;
  state.answers[question.id] = {
    choice,
    correct,
    scorable: Boolean(question.scorable),
    at: Date.now(),
    attemptId: newAttemptId(),
  };
  cloudHook("attempt", question.id, state.answers[question.id]);
  saveState();
  slide = "next";
  await render();
  if (correct === true) celebrate();
}

function revealOnly(question, route) {
  state.answers[question.id] = {
    choice: null,
    correct: null,
    scorable: false,
    revealed: true,
    at: Date.now(),
    attemptId: newAttemptId(),
  };
  cloudHook("attempt", question.id, state.answers[question.id]);
  saveState();
  render();
}

function retryQuestion(question) {
  delete state.answers[question.id];
  cloudHook("clearQuestion", question.id);
  saveState();
  render();
}

function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.querySelector("#confetti");
  const colors = ["#0f6b56", "#e3b15a", "#8d3d32", "#f4efe4", "#1c6b9a"];
  for (let i = 0; i < 18; i += 1) {
    const piece = document.createElement("i");
    piece.style.setProperty("--x", `${20 + Math.random() * 60}%`);
    piece.style.setProperty("--r", `${Math.random() * 80 - 40}deg`);
    piece.style.setProperty("--c", colors[i % colors.length]);
    root.appendChild(piece);
    setTimeout(() => piece.remove(), 900);
  }
}

function openJump(list, current, route) {
  const buttons = list.map((question) => {
    const record = answerOf(question.id);
    const klass = [
      question.n === current.n ? "now" : "",
      record && record.correct === true ? "ok" : "",
      record && record.correct === false ? "bad" : "",
    ].filter(Boolean).join(" ");
    return `<button type="button" class="${klass}" data-n="${question.n}">${question.n}</button>`;
  }).join("");
  dialog.innerHTML = `<h2>Ir para a questão</h2>
    <form method="dialog" id="jump-form">
      <label>Número <input class="search" id="jump-num" inputmode="numeric" value="${current.n}"></label>
      <div class="jump-grid">${buttons}</div>
      <div class="actions">
        <button type="submit" class="ghost" value="cancel">Fechar</button>
        <button type="submit" class="primary" value="go">Ir</button>
      </div>
    </form>`;
  dialog.showModal();
  dialog.querySelectorAll("[data-n]").forEach((button) => {
    button.addEventListener("click", () => {
      slide = button.dataset.n > current.n ? "next" : "prev";
      dialog.close();
      goHash(`#/${route.subject}/${route.aula}/${button.dataset.n}`);
    });
  });
  dialog.querySelector("#jump-form").addEventListener("submit", (event) => {
    if (event.submitter && event.submitter.value !== "go") return;
    const number = Number(dialog.querySelector("#jump-num").value);
    if (list.some((question) => question.n === number)) {
      slide = number >= current.n ? "next" : "prev";
      goHash(`#/${route.subject}/${route.aula}/${number}`);
    }
  });
}

function confirmReset(route, total) {
  dialog.innerHTML = `<h2>Zerar esta aula?</h2>
    <p>As respostas das ${formatInt(total)} questões desta aula saem deste aparelho.</p>
    <form method="dialog" class="actions">
      <button type="submit" class="ghost" value="cancel">Cancelar</button>
      <button type="submit" class="danger" value="ok">Zerar</button>
    </form>`;
  dialog.showModal();
  dialog.querySelector("form").addEventListener("close", () => {});
  dialog.addEventListener("close", function onClose() {
    dialog.removeEventListener("close", onClose);
    if (dialog.returnValue !== "ok") return;
    const prefix = `${route.subject}:${route.aula}:`;
    Object.keys(state.answers).forEach((id) => {
      if (id.startsWith(prefix)) delete state.answers[id];
    });
    cloudHook("clearLesson", route.subject, route.aula);
    saveState();
    render();
  }, { once: true });
}

function exportProgress() {
  const payload = {
    app: "Aprova360",
    legacyApp: "PorFarRev",
    version: 1,
    exportedAt: new Date().toISOString(),
    answers: state.answers,
    last: state.last,
    resume: state.resume,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "aprova360-progresso.json";
  link.click();
  URL.revokeObjectURL(url);
}

function importProgress() {
  if (cloudHook("beforeImport") === false) return;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (error) {
      showNote("Não foi possível ler o arquivo.");
      return;
    }
    if (!data || !(data.app === "Aprova360" || data.app === "PorFarRev") || !data.answers || typeof data.answers !== "object") {
      showNote("Este arquivo não é um progresso do Aprova360.");
      return;
    }
    const guard = window.AprovadoProgressGuard;
    if (!guard) {
      showNote("Não foi possível validar o arquivo.");
      return;
    }
    const clean = guard.sanitizeProgress(data);
    dialog.innerHTML = `<h2>Substituir o progresso deste aparelho?</h2>
      <p>O arquivo traz ${formatInt(Object.keys(clean.answers).length)} respostas válidas.</p>
      <form method="dialog" class="actions">
        <button type="submit" class="ghost" value="cancel">Cancelar</button>
        <button type="submit" class="primary" value="ok">Importar</button>
      </form>`;
    dialog.showModal();
    dialog.addEventListener("close", function onClose() {
      dialog.removeEventListener("close", onClose);
      if (dialog.returnValue !== "ok") return;
      state.answers = clean.answers;
      state.last = clean.last;
      state.resume = clean.resume;
      normalizeResume(state);
      saveState();
      render();
    }, { once: true });
  });
  input.click();
}

function showNote(message) {
  dialog.innerHTML = `<h2>Aprova360</h2><p>${escapeHtml(message)}</p>
    <form method="dialog"><button type="submit" class="primary" value="ok">Ok</button></form>`;
  dialog.showModal();
}

function clearConfetti() {
  document.querySelector("#confetti").replaceChildren();
}

let renderToken = 0;

async function render() {
  const token = ++renderToken;
  clearConfetti();
  const route = parseRoute();
  window.scrollTo(0, 0);
  main.innerHTML = `<p class="meta">Carregando…</p>`;
  try {
    if (route.name === "home" || route.name === "painel") {
      const indexes = {};
      await Promise.all(SUBJECTS.map(async (subject) => {
        indexes[subject.id] = await subjectIndex(subject.id);
      }));
      if (token !== renderToken) return;
      if (route.name === "painel") renderPainel(indexes);
      else await renderHome(indexes, token);
      return;
    }
    if (route.name === "subject") {
      renderSubject(await subjectIndex(route.subject));
      return;
    }
    const pack = await aulaData(route.subject, route.aula);
    renderQuiz(pack, route);
  } catch (error) {
    main.innerHTML = `<p class="empty">Não foi possível abrir esta parte. Volte ao <a href="#/">início</a>.</p>`;
  }
}

function themeColor() {
  const palette = state.palette || "blue";
  if (palette === "graphite") return document.documentElement.dataset.theme === "dark" ? "#09090b" : "#f4f4f5";
  if (palette === "emerald") return document.documentElement.dataset.theme === "dark" ? "#061c16" : "#ecfdf5";
  return document.documentElement.dataset.theme === "dark" ? "#0b1728" : "#eff6ff";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  state.theme = theme;
  saveState();
  cloudHook("preferencesChanged");
  themeBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  themeBtn.setAttribute("aria-label", theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = themeColor();
}

function applyPalette(palette) {
  const allowed = ["blue", "graphite", "emerald"];
  state.palette = allowed.includes(palette) ? palette : "blue";
  document.documentElement.dataset.palette = state.palette;
  saveState();
  cloudHook("preferencesChanged");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = themeColor();
}

function openAppearance() {
  const current = state.palette || "blue";
  dialog.innerHTML = `<h2>Aparência</h2>
    <p class="appearance-help">Escolha uma paleta. O modo claro/escuro continua independente e a preferência fica salva neste dispositivo.</p>
    <div class="appearance-field">
      <label for="palette-select">Paleta de cores</label>
      <select id="palette-select">
        <option value="blue" ${current === "blue" ? "selected" : ""}>Azul institucional</option>
        <option value="graphite" ${current === "graphite" ? "selected" : ""}>Grafite</option>
        <option value="emerald" ${current === "emerald" ? "selected" : ""}>Esmeralda</option>
      </select>
    </div>
    <div class="palette-preview" aria-hidden="true">
      <i style="background:#102a43"></i><i style="background:#1d4ed8"></i><i style="background:#93c5fd"></i>
      <i style="background:#18181b"></i><i style="background:#71717a"></i><i style="background:#d4d4d8"></i>
      <i style="background:#064e3b"></i><i style="background:#047857"></i><i style="background:#6ee7b7"></i>
    </div>
    <div class="actions">
      <button type="button" class="ghost" id="close-appearance">Fechar</button>
      <button type="button" class="primary" id="save-appearance">Aplicar paleta</button>
    </div>`;
  dialog.showModal();
  dialog.querySelector("#close-appearance").addEventListener("click", () => dialog.close());
  dialog.querySelector("#save-appearance").addEventListener("click", () => {
    applyPalette(dialog.querySelector("#palette-select").value);
    dialog.close();
  });
}

function installedApp() {
  return matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function updateInstall() {
  if (installedApp()) {
    installBtn.hidden = true;
    return;
  }
  if (deferredPrompt) {
    installBtn.hidden = false;
    installBtn.dataset.mode = "native";
    return;
  }
  if (isIos()) {
    installBtn.hidden = false;
    installBtn.dataset.mode = "ios";
    return;
  }
  installBtn.hidden = true;
}

installBtn.addEventListener("click", async () => {
  if (installBtn.dataset.mode === "native" && deferredPrompt) {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    updateInstall();
    return;
  }
  showNote("No Safari: Compartilhar > Adicionar à Tela de Início.");
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  updateInstall();
});
window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  updateInstall();
});

appearanceBtn.addEventListener("click", openAppearance);

themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
});

document.addEventListener("keydown", (event) => {
  if (event.target.matches("input, textarea")) return;
  if (dialog.open) return;
  const route = parseRoute();
  if (route.name !== "quiz") return;
  if (event.key === "ArrowRight") document.querySelector("#next")?.click();
  if (event.key === "ArrowLeft") document.querySelector("#prev")?.click();
});

window.addEventListener("hashchange", () => {
  clearConfetti();
  render();
});

function loadStoredState(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    data.v = 1;
    data.answers = data.answers && typeof data.answers === "object" ? data.answers : {};
    return normalizeResume(data);
  } catch (error) {
    return null;
  }
}

function switchState(nextKey, nextState) {
  if (typeof nextKey !== "string" || !nextKey) return;
  const next = normalizeResume(nextState && typeof nextState === "object" ? nextState : {});
  next.v = 1;
  next.answers = next.answers && typeof next.answers === "object" ? next.answers : {};
  next.theme = next.theme === "dark" || next.theme === "light"
    ? next.theme
    : (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  next.palette = ["blue", "graphite", "emerald"].includes(next.palette)
    ? next.palette
    : (["blue", "graphite", "emerald"].includes(state.palette) ? state.palette : "blue");
  storageKey = nextKey;
  state = next;
  saveState();
  applyPalette(state.palette);
  applyTheme(state.theme);
  render();
}

function setArchivedQuestionIds(ids) {
  if (!Array.isArray(ids)) return;
  const next = new Set(ids.filter((id) => typeof id === "string"));
  let changed = next.size !== archivedQuestionIds.size;
  if (!changed) {
    for (const id of next) {
      if (!archivedQuestionIds.has(id)) {
        changed = true;
        break;
      }
    }
  }
  archivedQuestionIds = next;
  try {
    localStorage.setItem(ARCHIVED_STORAGE_KEY, JSON.stringify([...next]));
  } catch (error) {}
  if (changed) render();
}

// Ponte usada pelo script de nuvem (carregado somente quando há um backend
// configurado em config.js). O estado local continua sendo a fonte para o modo
// offline; a nuvem troca de escopo por conta, nunca por userId enviado ao servidor.
window.AprovadoApp = {
  getState: () => state,
  getStorageKey: () => storageKey,
  loadStoredState,
  switchState,
  setArchivedQuestionIds,
  getArchivedQuestionIds: () => [...archivedQuestionIds],
  saveState,
  render,
  guestStorageKey: STORAGE_KEY,
};

applyPalette(state.palette || document.documentElement.dataset.palette || "blue");
applyTheme(document.documentElement.dataset.theme || "light");
updateInstall();
render();

if ("serviceWorker" in navigator) {
  const version = self.APROVA360_VERSION || "dev";
  navigator.serviceWorker.register(`sw.js?v=${encodeURIComponent(version)}`).catch(() => {});
}
