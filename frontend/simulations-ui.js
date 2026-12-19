/**
 * Central de simulados do APROVADO.
 * O catálogo pedagógico permanece estático; identidade, correção e histórico
 * são responsabilidade exclusiva do Convex.
 */
const SUBJECTS = [
  ["farmacia", "Farmácia"],
  ["portugues", "Português"],
  ["informatica", "Informática"],
  ["raciocinio", "Raciocínio Lógico"],
  ["harrison", "Harrison (Autoavaliação)"],
];

const $ = (tag, attrs = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "className") node.className = value;
    else if (key === "onClick") node.addEventListener("click", value);
    else if (key === "disabled") node.disabled = Boolean(value);
    else node.setAttribute(key, value);
  }
  if (text !== "") node.textContent = text;
  return node;
};

const fmtDate = (value) => new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short",
}).format(new Date(value));

function injectStyles() {
  if (document.getElementById("aprovado-sim-style")) return;
  const style = $("style", { id: "aprovado-sim-style" });
  style.textContent = `
    .sim-wrap{max-width:900px;margin:0 auto;padding:12px 0 36px}
    .sim-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .sim-panel{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;margin:14px 0;box-shadow:var(--shadow)}
    .sim-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
    .sim-field{display:grid;gap:6px}.sim-field label{font-weight:650;font-size:.9rem}
    .sim-field select,.sim-field input{width:100%;min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:8px 10px}
    .sim-muted{color:var(--muted);font-size:.9rem}.sim-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
    .sim-question{font-size:1.12rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;margin:14px 0}
    .sim-option{width:100%;display:flex;gap:10px;text-align:left;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);margin:8px 0;min-height:48px}
    .sim-option:disabled{cursor:default;opacity:1}.sim-option.is-right{border-color:var(--good);background:var(--good-soft)}.sim-option.is-wrong{border-color:var(--bad);background:var(--bad-soft)}
    .sim-option b{flex:0 0 24px}.sim-progress{height:8px;background:var(--bg-accent);border-radius:9px;overflow:hidden}.sim-progress i{display:block;height:100%;background:var(--farm)}
    .sim-kpis{display:flex;gap:12px;flex-wrap:wrap}.sim-kpis span{padding:8px 12px;border-radius:10px;background:var(--bg-accent)}
    .sim-error{color:var(--bad);font-weight:650}.sim-list{display:grid;gap:8px}.sim-history{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px}
    .sim-note{padding:10px 12px;border-left:3px solid var(--info);background:var(--bg-accent);border-radius:8px}
    @media(max-width:480px){.sim-panel{padding:14px}.sim-history{align-items:flex-start;flex-direction:column}}
  `;
  document.head.append(style);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function mountSimulationCenter({ runtime, getArchivedIds = () => [] }) {
  if (!runtime || document.getElementById("aprovado-sim-button")) return;
  injectStyles();
  const top = document.querySelector(".top");
  const main = document.querySelector("#conteudo");
  if (!top || !main) return;

  const button = $("button", {
    id: "aprovado-sim-button",
    type: "button",
    className: "icon-btn",
    title: "Simulados",
    "aria-label": "Abrir simulados",
  }, "Prova");
  button.style.width = "auto";
  button.style.padding = "0 12px";
  const accountButton = document.getElementById("cloud-account-button");
  if (accountButton?.parentNode) accountButton.parentNode.insertBefore(button, accountButton);
  else top.append(button);

  let report = null;
  let catalog = [];
  let active = null;
  let timerId = null;
  let deadline = null;
  let currentIndex = 0;
  let answers = new Map();
  let busy = false;
  let previousHash = "";

  const setMain = (node) => {
    main.replaceChildren(node);
    window.scrollTo(0, 0);
  };
  const shell = (title, subtitle = "") => {
    const wrap = $("section", { className: "sim-wrap", "aria-labelledby": "sim-title" });
    const head = $("div", { className: "sim-head" });
    const titleNode = $("h1", { id: "sim-title" }, title);
    head.append(titleNode, $("button", { type: "button", className: "ghost", onClick: close }, "Voltar ao início"));
    wrap.append(head);
    if (subtitle) wrap.append($("p", { className: "sim-muted" }, subtitle));
    return wrap;
  };
  const showError = (parent, message) => parent.append($("p", { className: "sim-error", role: "alert" }, message));
  const loadReport = async () => {
    if (report) return report;
    const response = await fetch("data/relatorio.json", { cache: "force-cache" });
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo de disciplinas.");
    report = await response.json();
    return report;
  };
  const loadTopic = async (subject, aulaNumber) => {
    const slug = String(aulaNumber).padStart(2, "0");
    const key = subject + ":" + slug;
    if (catalog.some((q) => q.topicKey === key)) return;
    const response = await fetch(`data/${encodeURIComponent(subject)}/aula-${slug}.json`, { cache: "force-cache" });
    if (!response.ok) throw new Error("Não foi possível carregar o assunto selecionado.");
    const pack = await response.json();
    const entry = (report || []).find((item) => item.subject === subject);
    const topic = entry?.aulas?.find((item) => item.n === aulaNumber);
    for (const question of pack.questions || []) {
      if (!question.scorable || !Array.isArray(question.alternatives) || question.alternatives.length < 2) continue;
      catalog.push({
        ...question,
        subject,
        subjectName: pack.name || subject,
        aula: pack.slug || slug,
        aulaNumber,
        topicTitle: pack.title || topic?.title || `Aula ${slug}`,
        topicKey: key,
      });
    }
  };
  const loadSelectedTopics = async (subjectFilter, topicFilter) => {
    const data = await loadReport();
    const tasks = [];
    for (const subject of data.filter((item) => subjectFilter === "all" || item.subject === subjectFilter)) {
      for (const topic of subject.aulas || []) {
        const key = subject.subject + ":" + String(topic.n).padStart(2, "0");
        if (topicFilter !== "all" && key !== topicFilter) continue;
        tasks.push(loadTopic(subject.subject, topic.n));
      }
    }
    await Promise.all(tasks);
  };
  const close = () => {
    if (timerId) clearInterval(timerId);
    timerId = null;
    active = null;
    answers = new Map();
    deadline = null;
    if (previousHash && location.hash !== previousHash) location.hash = previousHash;
    else if (window.AprovadoApp?.render) window.AprovadoApp.render();
  };
  const selectField = (label, options, value, id) => {
    const field = $("div", { className: "sim-field" });
    field.append($("label", { for: id }, label));
    const select = $("select", { id });
    for (const option of options) {
      const opt = $("option", { value: String(option.value) }, option.label);
      if (String(option.value) === String(value)) opt.selected = true;
      select.append(opt);
    }
    field.append(select);
    return { field, select };
  };
  const showHome = async () => {
    if (!runtime.getAuthState().isAuthenticated) {
      const wrap = shell("Simulados", "Entre na sua conta para iniciar e salvar simulados.");
      wrap.append($("p", { className: "sim-note" }, "O histórico e os resultados são individuais e ficam vinculados à sua conta."));
      setMain(wrap);
      return;
    }
    const wrap = shell("Central de simulados", "Monte uma prova com questões ativas do catálogo APROVADO.");
    const form = $("div", { className: "sim-panel" });
    const grid = $("div", { className: "sim-grid" });
    form.append($("h2", {}, "Configurar prova"));
    form.append($("p", { className: "sim-muted" }, "As questões são selecionadas aleatoriamente dentro dos filtros escolhidos."));
    try {
      const data = await loadReport();
      const subjectOptions = [{ value: "all", label: "Todas as disciplinas" }, ...data.map((item) => ({ value: item.subject, label: item.name }))];
      const subject = selectField("Disciplina", subjectOptions, "all", "sim-subject");
      const topic = selectField("Assunto", [{ value: "all", label: "Todos os assuntos" }], "all", "sim-topic");
      const quantity = selectField("Quantidade", [5,10,15,20,30,40,50,60,80,100,150,200].map((n) => ({ value: n, label: `${n} questões` })), 20, "sim-quantity");
      const duration = selectField("Tempo de prova", [0,30,45,60,90,120,180].map((n) => ({ value: n, label: n ? `${n} minutos` : "Sem limite de tempo" })), 60, "sim-duration");
      const refreshTopics = () => {
        const selected = subject.select.value;
        topic.select.replaceChildren($("option", { value: "all" }, "Todos os assuntos"));
        for (const item of data.filter((row) => selected === "all" || row.subject === selected)) {
          for (const aula of item.aulas || []) {
            const opt = $("option", { value: item.subject + ":" + String(aula.n).padStart(2, "0") }, `${item.name} · ${aula.title}`);
            topic.select.append(opt);
          }
        }
      };
      subject.select.addEventListener("change", refreshTopics);
      refreshTopics();
      grid.append(subject.field, topic.field, quantity.field, duration.field);
      form.append(grid);
      form.append($("p", { className: "sim-note" }, "Classificação de dificuldade (fácil/média/difícil) ainda não existe nos metadados do banco de questões. Por isso, esta versão não inventa níveis nem afirma cumprir a distribuição editorial 30/40/30."));
      const error = $("div");
      const startButton = $("button", { type: "button", className: "primary", onClick: async () => {
        if (busy) return;
        busy = true; startButton.disabled = true; startButton.textContent = "Preparando questões…"; error.replaceChildren();
        try {
          await loadSelectedTopics(subject.select.value, topic.select.value);
          const archived = new Set(getArchivedIds());
          let pool = catalog.filter((q) => !archived.has(q.id));
          if (subject.select.value !== "all") pool = pool.filter((q) => q.subject === subject.select.value);
          if (topic.select.value !== "all") pool = pool.filter((q) => q.topicKey === topic.select.value);
          const count = Number(quantity.select.value);
          if (pool.length < count) throw new Error(`Há apenas ${pool.length} questões ativas neste filtro; reduza a quantidade.`);
          const picked = shuffle(pool).slice(0, count);
          const durationMinutes = Number(duration.select.value);
          const started = await runtime.startSimulation({
            title: "Simulado personalizado",
            questionIds: picked.map((q) => q.id),
            durationMinutes,
          });
          active = {
            id: started.simulationId,
            questions: picked,
            startedAt: started.startedAt,
            duration: durationMinutes,
          };
          answers = new Map(); currentIndex = 0;
          deadline = started.deadlineAt ?? null;
          showQuestion();
        } catch (error) { showError(form, error.message || "Não foi possível iniciar o simulado."); }
        finally { busy = false; startButton.disabled = false; startButton.textContent = "Iniciar simulado"; }
      }}, "Iniciar simulado");
      form.append(error, $("div", { className: "sim-actions" }, ""), startButton);
      wrap.append(form);
      const historyPanel = $("section", { className: "sim-panel" });
      historyPanel.append($("h2", {}, "Meu histórico"));
      const historyList = $("div", { className: "sim-list", "aria-live": "polite" });
      historyPanel.append(historyList);
      const history = await runtime.listMySimulations(20);
      if (!history.length) historyList.append($("p", { className: "sim-muted" }, "Você ainda não realizou simulados."));
      for (const item of history) {
        const row = $("div", { className: "sim-history" });
        const info = $("div");
        info.append($("strong", {}, item.title || "Simulado"), $("div", { className: "sim-muted" }, `${fmtDate(item.startedAt)} · ${item.answeredCount}/${item.questionCount} respondidas`));
        const result = item.status === "completed" ? `${item.correctCount} acertos · ${Math.round(item.correctCount / Math.max(1,item.questionCount) * 100)}%` : item.status === "in_progress" ? "Em andamento" : "Abandonado";
        row.append(info, $("strong", {}, result));
        if (item.status === "in_progress") {
          row.append($("button", { type: "button", className: "ghost", onClick: () => { void resumeSimulation(item); } }, "Retomar"));
        }
        historyList.append(row);
      }
      wrap.append(historyPanel);
    } catch (error) { showError(wrap, error.message || "Falha ao carregar os simulados."); }
    setMain(wrap);
  };

  const showQuestion = () => {
    if (!active) return;
    const question = active.questions[currentIndex];
    const wrap = shell("Simulado em andamento", `${question.subjectName} · ${question.topicTitle}`);
    const panel = $("article", { className: "sim-panel" });
    const answered = answers.size;
    const header = $("div", { className: "sim-kpis" });
    header.append($("span", {}, `Questão ${currentIndex + 1} de ${active.questions.length}`), $("span", { id: "sim-clock" }, ""));
    panel.append(header);
    const progress = $("div", { className: "sim-progress" });
    const bar = $("i"); bar.style.width = (answered / active.questions.length * 100) + "%"; progress.append(bar); panel.append(progress);
    panel.append($("p", { className: "sim-muted" }, question.source || question.subjectName));
    panel.append($("div", { className: "sim-question" }, question.statement || question.imageNote || "Enunciado indisponível."));
    const options = $("div", { role: "group", "aria-label": "Alternativas" });
    const saved = answers.get(question.id);
    for (const alt of question.alternatives) {
      const option = $("button", { type: "button", className: "sim-option", disabled: Boolean(saved), onClick: async () => {
        if (busy || answers.has(question.id)) return;
        busy = true;
        for (const node of options.querySelectorAll("button")) node.disabled = true;
        try {
          const result = await runtime.submitSimulationAnswer({
            simulationId: active.id,
            questionId: question.id,
            choice: alt.id,
            attemptKey: "sim:" + active.id + ":" + question.id + ":" + Date.now().toString(36),
            answeredAt: Date.now(),
          });
          answers.set(question.id, { choice: alt.id, correct: result.correct });
          for (const node of options.querySelectorAll("button")) {
            if (node.dataset.choice === question.gabarito) node.classList.add("is-right");
            else if (node.dataset.choice === alt.id && !result.correct) node.classList.add("is-wrong");
          }
          const feedback = $("p", { className: "sim-note", role: "status" }, result.correct ? "Resposta correta." : "Resposta incorreta. A correção foi confirmada pelo servidor.");
          panel.append(feedback);
          updateProgress();
          if (answers.size === active.questions.length) setTimeout(() => { void finishSimulation(); }, 0);
        } catch (error) {
          showError(panel, error.message || "Não foi possível registrar a resposta. Tente novamente.");
          for (const node of options.querySelectorAll("button")) node.disabled = false;
        } finally { busy = false; }
      }});
      option.dataset.choice = alt.id;
      option.append($("b", {}, alt.id), $("span", {}, alt.text || ""));
      if (saved) {
        option.disabled = true;
        if (alt.id === question.gabarito) option.classList.add("is-right");
        else if (alt.id === saved.choice && !saved.correct) option.classList.add("is-wrong");
      }
      options.append(option);
    }
    panel.append(options);
    const nav = $("div", { className: "sim-actions" });
    nav.append(
      $("button", { type: "button", className: "ghost", disabled: currentIndex === 0, onClick: () => { currentIndex -= 1; showQuestion(); } }, "Anterior"),
      $("button", { type: "button", className: "ghost", disabled: currentIndex >= active.questions.length - 1, onClick: () => { currentIndex += 1; showQuestion(); } }, "Próxima"),
      $("button", { type: "button", className: "primary", onClick: finishSimulation }, "Finalizar prova"),
    );
    wrap.append(panel, nav);
    setMain(wrap);
    updateClock();
    if (deadline && !timerId) timerId = setInterval(updateClock, 1000);
  };
  const resumeSimulation = async (summary) => {
    if (busy) return;
    busy = true;
    try {
      const detail = await runtime.getMySimulation(summary.simulationId);
      if (!detail) throw new Error("Este simulado não está disponível nesta conta.");
      const topicKeys = [...new Set(detail.questionIds.map((id) => {
        const parts = id.split(":");
        return parts.length >= 3 ? parts[0] + ":" + parts[1] : "";
      }).filter(Boolean))];
      await Promise.all(topicKeys.map((key) => {
        const [subject, aula] = key.split(":");
        return loadTopic(subject, Number(aula));
      }));
      const questions = detail.questionIds.map((id) => catalog.find((question) => question.id === id));
      if (questions.some((question) => !question)) throw new Error("Não foi possível reconstruir todas as questões deste simulado.");
      active = {
        id: summary.simulationId,
        questions,
        startedAt: summary.startedAt,
        duration: detail.simulation.durationMinutes ?? 0,
      };
      answers = new Map(detail.answers.map((answer) => [answer.questionId, {
        choice: answer.choice,
        correct: answer.correct,
      }]));
      currentIndex = Math.max(0, questions.findIndex((question) => !answers.has(question.id)));
      deadline = detail.simulation.deadlineAt ?? null;
      showQuestion();
      updateClock();
    } catch (error) {
      showError(document.querySelector(".sim-wrap") || main, error.message || "Não foi possível retomar o simulado.");
    } finally {
      busy = false;
    }
  };

  const updateProgress = () => {
    const node = document.querySelector(".sim-progress i");
    if (node) node.style.width = (answers.size / active.questions.length * 100) + "%";
  };
  const updateClock = () => {
    if (!active) return;
    const node = document.getElementById("sim-clock");
    if (!deadline) { if (node) node.textContent = "Sem limite de tempo"; return; }
    const left = Math.max(0, deadline - Date.now());
    if (node) node.textContent = "Tempo: " + String(Math.floor(left / 60000)).padStart(2,"0") + ":" + String(Math.floor(left % 60000 / 1000)).padStart(2,"0");
    if (left === 0) void finishSimulation();
  };
  const finishSimulation = async () => {
    if (!active || busy) return;
    busy = true;
    try {
      const result = await runtime.finishSimulation(active.id);
      if (timerId) clearInterval(timerId);
      timerId = null;
      const wrap = shell("Resultado do simulado", "Resultado calculado e persistido pelo servidor.");
      const panel = $("section", { className: "sim-panel" });
      const accuracy = Math.round(result.correctCount / Math.max(1, result.questionCount) * 100);
      const kpis = $("div", { className: "sim-kpis" });
      kpis.append(
        $("span", {}, `${result.correctCount} acertos`),
        $("span", {}, `${result.wrongCount} erros`),
        $("span", {}, `${result.answeredCount}/${result.questionCount} respondidas`),
        $("span", {}, `${accuracy}% de aproveitamento`),
      );
      panel.append(kpis);
      panel.append($("p", { className: "sim-muted" }, "As tentativas e o histórico foram preservados na sua conta."));
      wrap.append(panel, $("button", { type: "button", className: "primary", onClick: () => { active = null; showHome(); } }, "Voltar à central"));
      active = null; answers = new Map(); deadline = null;
      setMain(wrap);
    } catch (error) { showError(document.querySelector(".sim-wrap"), error.message || "Não foi possível finalizar."); }
    finally { busy = false; }
  };
  const open = async () => {
    previousHash = location.hash;
    if (!runtime.getAuthState().isAuthenticated) {
      const wrap = shell("Simulados", "Entre na sua conta pelo botão de conta para iniciar provas e salvar seu histórico.");
      setMain(wrap);
      return;
    }
    await showHome();
  };
  button.addEventListener("click", () => { void open(); });
}
