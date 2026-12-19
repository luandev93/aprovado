/*
 * Carrega a integração com Convex somente quando public/config.js define uma
 * URL válida. Sem backend, o carregador não faz nada e a PWA continua estática.
 */
(function () {
  "use strict";
  var config = window.APROVADO_CLOUD_CONFIG;
  if (!config || typeof config.convexUrl !== "string" || !config.convexUrl.trim()) {
    return;
  }
  var url;
  try {
    url = new URL(config.convexUrl.trim());
  } catch (error) {
    console.error("[APROVADO] convexUrl inválida em config.js.");
    return;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    console.error("[APROVADO] convexUrl deve usar http(s).");
    return;
  }
  var script = document.createElement("script");
  script.src = "js/cloud.bundle.js";
  script.async = true;
  script.dataset.aprovadoCloud = "bundle";
  script.onerror = function () {
    console.error("[APROVADO] Não foi possível carregar a integração com a nuvem.");
  };
  document.head.appendChild(script);
})();
