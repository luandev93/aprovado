# Entrega do APROVADO ao ChatGPT

Data desta auditoria: 19/12/2026 (America/Fortaleza).  
Repositório: `luandev93/aprovado`.  
Branch de trabalho: `feat/auth-convex-persistence-2026-12`.  
PR: [#11 — Fundação de autenticação e persistência individual com Convex](https://github.com/luandev93/aprovado/pull/11).

Este é o documento de passagem para a continuidade técnica. Ele registra o estado real do repositório, o que foi validado, o que depende do proprietário e o que ainda não existe.

## 1. Arquitetura atual

O APROVADO continua sendo uma PWA estática em HTML, CSS e JavaScript vanilla, publicável no GitHub Pages. A nuvem é opcional e só é carregada quando `public/config.js` contém `convexUrl`.

```text
Navegador
  public/index.html + public/js/app.js (modo local, sem backend)
  public/js/cloud-loader.js -> public/js/cloud.bundle.js (somente com convexUrl)
       |-- ConvexClient (convex/browser)
       |-- AuthClient SPA (@convex-dev/auth/browser)
       |-- fila local persistente + escopo por conta
       v
Convex deployment
  Convex Auth v2 (username + password)
  users, userPreferences, userStudyState
  userQuestionProgress, userLessonStates, answerAttempts
  questions (catálogo derivado), questionArchives, questionArchiveEvents
  simulations, simulationAnswers
```

- **Conteúdo pedagógico:** permanece versionado em `public/data/`, com IDs estáveis `disciplina:aula:n`. O Convex guarda um catálogo derivado (`questions`) com gabarito e alternativas para corrigir no servidor; o conteúdo completo não é duplicado no banco.
- **Correção no servidor:** o cliente envia escolha, nunca `correct`; o servidor calcula o acerto com o catálogo.
- **Histórico:** `answerAttempts` é append-only e idempotente por `attemptKey`; `userQuestionProgress` é apenas a projeção atual. Limpar uma questão/aula desativa a projeção, sem apagar tentativas.
- **Sincronização:** fila persistente por conta, lotes de até 100 operações em `progress:syncProgress`, confirmação por `ackedOpKeys`, retentativas e uso offline. `progress:getMyState` é paginado.
- **Arquivamento:** lógico, com motivo, data, ator e trilha (`questionArchiveEvents`). Nunca há exclusão física. Questões arquivadas não entram em novos simulados; referências históricas permanecem.
- **Autenticação:** Convex Auth v2 com os componentes `auth`, `authPassword` e `authUsername`; identidade derivada no servidor por `getAuthUserId`.
- **Carregamento opcional da nuvem:** o bundle só é carregado quando `public/config.js` tem `convexUrl`; sem backend, o site continua local e o botão de conta não aparece.

Fontes de detalhe: [CONVEX-AUTENTICACAO-PROGRESSO.md](CONVEX-AUTENTICACAO-PROGRESSO.md), [OPERACAO-CONVEX.md](OPERACAO-CONVEX.md), [RELATORIO-PREPARACAO-2026-12.md](RELATORIO-PREPARACAO-2026-12.md) e [AGENTS.md](../AGENTS.md).

## 2. Branch e commit final

- Branch: `feat/auth-convex-persistence-2026-12`.
- Base da PR: `feat/aprovado-brand-home-2026-12` (PR #10). A PR não mira `main`.
- Dependências preservadas: PR #9 (`feat/aprova360-foundation-2026-12`) → PR #10 → PR #11.
- Último commit de implementação antes deste documento: `6aac2e80e96a50e8f278c7c244b365acd8e15cd0`.
- O commit que adiciona este arquivo é o commit de entrega/documentação no topo da branch. O SHA exato do HEAD após o push aparece no cabeçalho da PR #11 e em `git log -1 --oneline`.
- `main` permanece em `bcbfb9818eb700e9595ff0708f73974213626fc1`.
- A branch local e a remota estavam sincronizadas em `6aac2e8` no início desta auditoria; não havia commits locais pendentes de código.

Commits da PR #11:

| Commit | Assunto |
| --- | --- |
| `25bb8e4` | chore(repo): add Node, Convex and test tooling |
| `95ea9e6` | feat(convex): add auth, per-user progress and logical archiving |
| `c105194` | fix(editorial): preserve validated answer corrections in parser |
| `e159324` | feat(cloud): add optional account auth and offline sync to PWA |
| `d07330f` | test(ci): cover frontend, backend and parser regressions |
| `6aac2e8` | docs: document Convex architecture, operation and handoff |
| commit de entrega | docs: add ChatGPT delivery handoff (este arquivo) |

## 3. PR atualizada

- PR: **#11**, aberta em **Draft**, sem merge.
- URL: https://github.com/luandev93/aprovado/pull/11
- Base: `feat/aprovado-brand-home-2026-12`.
- Head: `feat/auth-convex-persistence-2026-12`.
- Corpo da PR: [PR-BODY.md](PR-BODY.md).
- No commit `6aac2e8`, os checks do GitHub Actions estavam aprovados (2 execuções `validate`). O push deste documento dispara uma nova validação; consulte a PR para o resultado mais recente.
- Nenhum merge foi feito, nenhuma branch `main` foi alterada e nenhum deploy foi executado.

## 4. Arquivos relevantes

**Backend**
- `convex/schema.ts` — tabelas e índices.
- `convex/auth.config.ts`, `convex/auth.ts`, `convex/convex.config.ts` — autenticação.
- `convex/users.ts` — `me`, `createUser` (interna) e `setRole` (interna).
- `convex/progress.ts` — sincronização, projeção, histórico.
- `convex/questions.ts` — arquivamento, restauração e auditoria.
- `convex/simulations.ts` — simulados e histórico.
- `convex/lib/` — helpers de autorização, questões e validadores.
- `convex/_generated/` — código gerado, versionado.

**Frontend e bundle**
- `public/js/app.js` — aplicação local e ponte de hooks com a nuvem.
- `frontend/sync-core.js`, `frontend/cloud-runtime.js`, `frontend/cloud-main.js` — fontes do bundle.
- `public/js/cloud.bundle.js` — bundle gerado, versionado.
- `public/config.js` — URL pública do deployment; atualmente com `convexUrl: ""`.
- `public/js/cloud-loader.js`, `public/css/auth.css`, `public/sw.js`, `public/version.js`, `public/data/precache.json`.
- `scripts/build-cloud.mjs` — build do bundle.

**Conteúdo, seed e administração**
- `scripts/parse_questions.py` e `scripts/editorial_overrides.json` — parser e 50 correções editoriais preservadas.
- `scripts/prepare-convex-questions.mjs` e `scripts/seed-convex-questions.mjs` — catálogo derivado.
- `scripts/convex-set-role.mjs` — papel administrativo via função interna.

**Testes**
- `tests/frontend/` — 4 arquivos, 20 testes.
- `tests/browser/static-ui.test.mjs` — 6 testes de navegador.
- `scripts/test-convex-local.mjs` — integração real com Convex local.
- `scripts/test-cloud-e2e.mjs` — E2E de autenticação/sincronização no navegador.

**Documentação**
- [CONVEX-AUTENTICACAO-PROGRESSO.md](CONVEX-AUTENTICACAO-PROGRESSO.md) — arquitetura e decisões.
- [OPERACAO-CONVEX.md](OPERACAO-CONVEX.md) — operação, produção, admin e fluxo com agentes.
- [PR-BODY.md](PR-BODY.md) — corpo da PR #11.
- [RELATORIO-PREPARACAO-2026-12.md](RELATORIO-PREPARACAO-2026-12.md) — auditoria anterior.
- [ENTREGA-CHATGPT-APROVADO.md](ENTREGA-CHATGPT-APROVADO.md) — este documento.

## 5. Funcionalidades já implementadas

- Autenticação real por nome de usuário e senha, com cadastro, login, logout, sessão persistente, refresh token e rate limiting do componente de senha.
- Isolamento de dados por usuário em consultas e mutações; `userId` nunca é aceito do cliente.
- Persistência de progresso por questão, alternativas, acertos/erros, preferências, ponto de retomada e histórico de tentativas.
- Migração explícita e confirmada do progresso local para a conta; preservação do progresso local; isolamento local entre contas.
- Fila offline persistente, sincronização incremental idempotente, retentativa e status de sincronização.
- Filtro de questões arquivadas no frontend e bloqueio de arquivadas em novos simulados.
- APIs de arquivamento/restauração com auditoria administrativa.
- Base de simulados com início, respostas, conclusão, histórico e isolamento por conta.
- Correções editoriais da PR #9 preservadas contra regeneração do parser.
- PWA com service worker; o bundle da nuvem só é carregado quando há deployment configurado.
- Fallback offline via service worker e modo local sem autenticação.

## 6. Testes executados e resultados

Ambiente desta auditoria: Windows, Node `v26.13.0`, npm `11.20.0`, Python `3.13.17`, Edge/Chromium headless, backend Convex **local anônimo** em `http://127.0.0.1:3210`. O catálogo local foi importado com `npm run cloud:seed:questions` (9.203 documentos).

| Comando | Resultado |
| --- | --- |
| `npm ci` | Passou; 45 pacotes, 0 vulnerabilidades, árvore Git limpa. |
| `npm run typecheck` | Passou (exit 0). |
| `npm test` | **20/20** testes passaram. |
| `npm run test:browser` | **6/6** testes passaram. |
| `npm run test:convex` | **1ª execução falhou** na etapa de cadastro: `Function execution timed out (maximum duration: 1s)` em `auth:signUpWithUsernamePassword`. **2ª execução passou 11/11**. |
| `npm run test:cloud-e2e` | **10/10** etapas passaram. |
| `npm run cloud:build` | Passou; o bundle regenerado não produziu diff. |
| `npx convex login status` | Exit 1: `No Convex account token found` / `Not logged in`. |
| `npx convex dev` local | Backend local anônimo iniciou e ficou disponível durante os testes. |

### Sobre a falha transitória do `test:convex`

A primeira execução parou no cadastro inicial, antes de qualquer asserção funcional, porque a mutação de cadastro do Convex Auth excedeu o limite de 1 segundo do backend local. A execução imediata seguinte passou todas as 11 etapas, incluindo cadastro/login, isolamento A/B, idempotência, arquivamento e simulados. Não houve alteração de código entre as duas execuções.

Não é possível concluir por essa única amostra que o comportamento ocorrerá em produção; no ambiente local ele aparenta ser uma falha de aquecimento/desempenho do backend anônimo. Para continuidade: rode `npm run test:convex` novamente se a primeira execução falhar nesse mesmo ponto e registre o resultado. A CI, que usa Node 22 em Linux, passou no commit `6aac2e8`; ela não executa os testes de integração Convex/E2E de nuvem, apenas typecheck, bundle, JSON, auditoria/parser e `npm test`.

### O que os testes cobrem

- `npm test`: fila e contrato de sincronização, sanitização de estado local, integridade dos 9.203 itens, 50 correções no overlay, 9 pendências de imagem, figuras, service worker/precache, manifest e reprodução integral do parser em diretório temporário.
- `test:browser`: carregamento sem backend, quiz, tema/paleta, navegação por teclado, skip link, responsividade em 360/390/768/1280 px no modo sem dados, axe-core A/AA com linha de base de contraste e service worker offline.
- `test:convex`: cadastro/login reais, senha errada, username duplicado, rejeição de `userId` extra, isolamento entre contas, acerto calculado no servidor, idempotência, limpeza lógica sem apagar histórico, arquivamento/restauração, auditoria, simulados e histórico.
- `test:cloud-e2e`: cadastro real no navegador, migração confirmada, sincronização online, reload com sessão, queda de conexão/fila offline/reconexão, isolamento de duas contas, saída e nova entrada, além de axe nos diálogos.

### Testes não executados nesta etapa

- Testes de integração/E2E contra um deployment Convex remoto: **não há deployment remoto vinculado** (ver seção 9).
- Testes contra o site publicado no GitHub Pages com backend real: depende do deployment e de `public/config.js` preenchido.
- Workflow de CI para o novo commit desta documentação: foi disparado pelo push; o resultado mais recente deve ser consultado na PR #11. Não há como executá-lo localmente.
- Testes de produção, backup/restauração e exclusão de conta: funcionalidades não implementadas ou não configuradas.

### Dívida visual herdada

- Contraste AA insuficiente em `#brand-date` e `.brand-data-note` na home (e `#brand-date` nas demais páginas), herdado da PR #10.
- Overflow horizontal de aproximadamente 2 px em `.stats-row` a 360 px quando a home tem respostas.
- Esses pontos estão fora do escopo da branch de infraestrutura; o teste de navegador usa uma linha de base explícita para o contraste e falha se houver violação séria nova. A correção deve ocorrer em PR visual separada.

## 7. Estado da autenticação

- Implementada e testada **somente contra Convex local**.
- Convex Auth v2, método username + password. Nenhum login fictício, mock ou usuário hardcoded.
- O formulário do frontend usa o `AuthClient` oficial e framework-agnóstico; não há React.
- Segredos ficam no deployment/auth components. Nenhum segredo de auth está no repositório.
- Não implementados: OAuth, passkeys, magic link, recuperação de senha, MFA, exclusão de conta e painel administrativo.
- Bootstrap do primeiro admin: função interna `users:setRole` via `node scripts/convex-set-role.mjs <USER_ID> admin`; em produção exige `CONVEX_ALLOW_PROD_ROLE=1` e comando manual.
- Estado remoto: não há autenticação GitHub/Convex para executar login real na nuvem; nenhum projeto Convex remoto está vinculado.

## 8. Estado da persistência individual

- Implementada e testada contra Convex local: questões, alternativas, acertos/erros, preferências, ponto de retomada, histórico e isolamento por conta.
- Histórico de tentativas é append-only; “responder de novo” e “zerar aula” preservam tentativas.
- A sincronização usa fila local persistente e idempotência por `attemptKey`.
- O progresso local do convidado é preservado; migração só é marcada como concluída após confirmação do servidor.
- O frontend usa escopo local por conta (`aprovado-account-v1:<userId>`) e outbox por conta; outra conta no mesmo aparelho não herda o progresso.
- Em produção, a persistência depende do deployment Convex real, autenticação do proprietário, importação do catálogo e `public/config.js` apontando para a URL correta.

## 9. Estado do Convex remoto

**Não existe projeto/deployment Convex remoto vinculado a este workspace.**

Evidências:

- `.env.local` (ignorado pelo Git) aponta apenas para o deployment local anônimo:
  - `CONVEX_DEPLOYMENT=anonymous:anonymous-aprovado`;
  - `CONVEX_URL=http://127.0.0.1:3210`;
  - `CONVEX_SITE_URL=http://127.0.0.1:3211`.
- `npx convex login status` retornou exit 1: nenhum token de conta Convex em `C:\Users\FARMACIA\.convex\config.json`.
- `public/config.js` versionado está com `convexUrl: ""`.
- Nenhuma variável `CONVEX_DEPLOY_KEY` está definida neste ambiente.
- Não foi enviado nenhum dado de usuário/questão para ambiente remoto; os testes usaram somente o backend local anônimo.

O que falta para ativar a nuvem:

1. O proprietário autenticar a própria conta Convex (`npx convex login`, pelo navegador).
2. Criar/associar um projeto Convex com deployments de desenvolvimento e produção (autorização do proprietário; nenhum projeto pago deve ser criado por conta própria).
3. Importar o catálogo no deployment escolhido.
4. Definir o primeiro admin.
5. Preencher `public/config.js` com a URL pública do deployment e regenerar bundle/cache.
6. Validar auth/sincronização contra o deployment real e só depois considerar produção.

## 10. Variáveis de ambiente necessárias (sem revelar segredos)

**Já geradas pelo `npx convex dev` local, em `.env.local` (arquivo ignorado):**

| Variável | Uso |
| --- | --- |
| `CONVEX_DEPLOYMENT` | Identifica o deployment local/anon ou de nuvem selecionado. |
| `CONVEX_URL` | URL do deployment usada pelo cliente e pelos testes. |
| `CONVEX_SITE_URL` | URL de HTTP actions do deployment. |

**Para nuvem/produção, quando autorizado pelo proprietário:**

| Variável | Uso | Observação |
| --- | --- | --- |
| `CONVEX_DEPLOY_KEY` | Deploy/CLI em CI sem login interativo. | Segredo; nunca commitar. |
| `CONVEX_SEED_ALLOW_PROD=1` | Liberar manualmente o seed de questões em produção. | Usar só no comando pontual; nunca commitar. |
| `CONVEX_ALLOW_PROD_ROLE=1` | Liberar manualmente `convex-set-role` em produção. | Usar só no comando pontual; nunca commitar. |
| `BROWSER_PATH` | Caminho de Chromium/Edge/Chrome nos testes de navegador. | Opcional; não é segredo. |

**Configuração pública do frontend:**

- `public/config.js`: `window.APROVADO_CLOUD_CONFIG.convexUrl`. Contém apenas a URL pública do deployment; não é segredo. Hoje está vazio.
- Não há `AUTH_SECRET`, token ou chave de provedor no repositório. O Convex Auth v2 gerencia sua própria configuração no deployment.

## 11. Pendências reais

1. **Proprietário:** autenticar no Convex e criar/vincular o projeto e os deployments; importar o catálogo; definir o admin; preencher `public/config.js`.
2. **Proprietário:** revisar e aprovar a pilha de PRs #9 → #10 → #11; fazer o merge somente após revisão. A PR #11 deve continuar em Draft até essa decisão.
3. **Proprietário:** executar `npx convex deploy` (produção) e publicar o frontend manualmente no GitHub Pages somente depois das validações reais.
4. **Proprietário:** configurar backup/exportação, retenção, privacidade e política de exclusão de conta.
5. **Produto:** definir se serão adicionados OAuth/passkeys/recuperação de senha, painel administrativo, UI de simulados, importação autenticada segura e exclusão de conta.
6. **Qualidade visual:** corrigir o contraste herdado e o overflow de `.stats-row` a 360 px em PR visual separada.
7. **Qualidade local:** acompanhar a falha transitória de timeout de 1 s na primeira execução do cadastro no backend anônimo; se repetir, reexecutar `npm run test:convex` e investigar aquecimento do backend local.
8. **CI:** verificar o resultado da nova execução disparada pelo commit deste documento.

## 12. Próximos passos para concluir o projeto

```powershell
# 1. Revisar a PR #11 e o estado da pilha
gh pr view 11 --json url,title,isDraft,state,baseRefName,headRefName,commits

# 2. Autenticar no Convex (ação do proprietário, pelo navegador)
cd C:\Users\FARMACIA\Documents\deepseek-harness\default-workspace\aprovado
npx convex login

# 3. Criar/selecionar um deployment de desenvolvimento na nuvem
npx convex dev

# 4. Importar o catálogo no deployment de desenvolvimento
npm run cloud:seed:questions

# 5. Obter o id do usuário e definir o primeiro admin
npx convex data users
node scripts/convex-set-role.mjs <USER_ID> admin

# 6. Testar localmente contra o deployment de desenvolvimento antes de produção
#    (configurar convexUrl de desenvolvimento em public/config.js apenas para o teste)
npm run test:convex
npm run test:cloud-e2e
```

Depois de revisão e autorização explícita, e somente então:

```powershell
# Produção — não executar sem autorização do proprietário
npx convex deploy

$env:CONVEX_SEED_ALLOW_PROD = "1"
npm run cloud:seed:questions -- --prod
Remove-Item Env:CONVEX_SEED_ALLOW_PROD
```

Para conceder admin em produção, a função interna exige a trava explícita:

```powershell
$env:CONVEX_ALLOW_PROD_ROLE = "1"
node scripts/convex-set-role.mjs <USER_ID> admin --prod
Remove-Item Env:CONVEX_ALLOW_PROD_ROLE
```

O deploy do frontend continua manual, pelo workflow **Deploy GitHub Pages** (`workflow_dispatch` em `main`). Nenhum deploy, merge ou alteração de `main` foi realizado nesta entrega.

Para detalhes operacionais, consulte [OPERACAO-CONVEX.md](OPERACAO-CONVEX.md). Para decisões de arquitetura, consulte [CONVEX-AUTENTICACAO-PROGRESSO.md](CONVEX-AUTENTICACAO-PROGRESSO.md).
