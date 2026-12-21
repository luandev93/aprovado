// Validação do progresso importado de arquivo (e do salvo no aparelho).
// Um arquivo de progresso é dado de terceiros: só passam IDs de disciplina
// conhecidos, aulas com dois dígitos e números inteiros; o resto é descartado
// antes de chegar a qualquer href ou innerHTML.
(function (root) {
  const SUBJECT_IDS = ["farmacia", "portugues", "informatica", "raciocinio", "harrison"];
  const AULA_RE = /^\d{2}$/;
  const QUESTION_ID_RE = /^(farmacia|portugues|informatica|raciocinio|harrison):\d{2}:\d{1,4}$/;
  const CHOICE_RE = /^(?:[A-J]|CERTO|ERRADO)$/;
  const ATTEMPT_RE = /^[A-Za-z0-9_-]{1,64}$/;

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function validSubject(value) {
    return typeof value === "string" && SUBJECT_IDS.includes(value);
  }

  function validAula(value) {
    return typeof value === "string" && AULA_RE.test(value);
  }

  function validN(value) {
    return Number.isInteger(value) && value > 0 && value < 100000;
  }

  function cleanPlace(subject, place) {
    if (!isPlainObject(place) || !validSubject(subject)) return null;
    if (!validAula(place.aula) || !validN(place.n)) return null;
    return { subject, aula: place.aula, n: place.n };
  }

  function cleanAnswers(answers) {
    const out = {};
    if (!isPlainObject(answers)) return out;
    for (const [id, record] of Object.entries(answers)) {
      if (!QUESTION_ID_RE.test(id) || !isPlainObject(record)) continue;
      const choice = typeof record.choice === "string" && CHOICE_RE.test(record.choice) ? record.choice : null;
      const revealed = record.revealed === true;
      if (!choice && !revealed) continue;
      const clean = {
        choice,
        correct: typeof record.correct === "boolean" ? record.correct : null,
        scorable: record.scorable === true,
        at: Number.isFinite(record.at) ? record.at : Date.now(),
      };
      if (revealed) clean.revealed = true;
      if (typeof record.attemptId === "string" && ATTEMPT_RE.test(record.attemptId)) {
        clean.attemptId = record.attemptId;
      }
      out[id] = clean;
    }
    return out;
  }

  function cleanLast(last) {
    const out = {};
    if (!isPlainObject(last)) return out;
    for (const [subject, info] of Object.entries(last)) {
      const place = cleanPlace(subject, info);
      if (place) out[subject] = { aula: place.aula, n: place.n };
    }
    return out;
  }

  function cleanResume(resume) {
    const out = { current: null, byAula: {}, bySubject: {} };
    if (!isPlainObject(resume)) return out;
    if (isPlainObject(resume.byAula)) {
      for (const [key, n] of Object.entries(resume.byAula)) {
        const [subject, aula, extra] = key.split(":");
        if (extra === undefined && validSubject(subject) && validAula(aula) && validN(n)) {
          out.byAula[key] = n;
        }
      }
    }
    if (isPlainObject(resume.bySubject)) {
      for (const [subject, info] of Object.entries(resume.bySubject)) {
        const place = cleanPlace(subject, info);
        if (place) out.bySubject[subject] = place;
      }
    }
    if (isPlainObject(resume.current)) {
      out.current = cleanPlace(resume.current.subject, resume.current);
    }
    return out;
  }

  /** Devolve só os campos de progresso válidos; nunca lança erro. */
  function sanitizeProgress(data) {
    const source = isPlainObject(data) ? data : {};
    return {
      answers: cleanAnswers(source.answers),
      last: cleanLast(source.last),
      resume: cleanResume(source.resume),
    };
  }

  root.AprovadoProgressGuard = { sanitizeProgress, validSubject, validAula, validN };
})(typeof window !== "undefined" ? window : globalThis);
