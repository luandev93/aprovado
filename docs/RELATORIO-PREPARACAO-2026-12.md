# Relatório de preparação técnica — APROVADO + Convex

Data: 17/12/2026 (America/Fortaleza).  
Repositório: `luandev93/aprovado`.  
Branch: `feat/auth-convex-persistence-2026-12`, criada a partir de `feat/aprovado-brand-home-2026-12` (`85d97bb`, PR #10), que depende de `feat/aprova360-foundation-2026-12` (PR #9).  
`main` permaneceu em `bcbfb98` e não foi alterada.

## 1. Diagnóstico inicial

- O frontend era uma PWA estática em HTML/CSS/JS vanilla, sem `package.json`, sem autenticação e com todo o progresso em `localStorage["porfarrev-progress-v1"]`.
- Havia 5 disciplinas, 95 aulas e 9.203 questões em `public/data/`, com IDs estáveis no formato `disciplina:aula:n`, alternativas e gabaritos. O estado local guardava uma resposta atual por questão.
- As PRs #9 e #10 estavam abertas como rascunho. A #10 altera identidade visual e página inicial e está empilhada sobre a #9. A base escolhida foi o topo da #10 para que o diff desta entrega contenha apenas infraestrutura, sem misturar as mudanças visuais já empilhadas.
- A PR #9 recuperou 48 gabaritos e marcou 2 itens como anulados, mas as correções estavam apenas nos JSON gerados. O parser (`scripts/parse_questions.py`), executado também pelo workflow de Pages, não conhecia essas correções e as desfazia na próxima regeneração. Os 9 itens dependentes de imagem continuavam pendentes.
- O workflow de validação só disparava para PRs com base em `main`; uma PR empilhada sobre a #10 não seria validada.
- Havia divergências de documentação: README e `serve.py` ainda usavam `/Aprova360/`, enquanto o manifest da #10 já usava `/aprovado/`; o plano técnico anterior previa PostgreSQL, agora substituído por Convex pelo proprietário.
- O link “Ir para o conteúdo” usava `#conteudo`, que colidia com o roteador por hash do app e podia voltar para a home em vez de focar o conteúdo.
- Não havia testes automatizados, bundle de nuvem, schema/funções Convex, seed de catálogo, histórico de tentativas nem arquivamento lógico.

## 2. Decisões e alterações realizadas

### Backend Convex
- Adicionado Convex Auth v2 com nome de usuário e senha reais, componentes `auth`, `authPassword` e `authUsername`.
- Identidade derivada no servidor por `getAuthUserId`; nenhuma função pública aceita `userId`. Papel `admin` só é alterado pela função interna `users:setRole`.
- Schema com usuários, preferências, ponto de retomada, projeção de progresso, histórico append-only de tentativas, estados de limpeza por aula, catálogo e arquivamento de questões, eventos de auditoria, simulados e respostas de simulados.
- `progress:syncProgress` em lote, idempotente por `attemptKey`, corrige escolhas no servidor e confirma operações por chave. `progress:getMyState` é paginado; `getMyHistory` expõe o histórico.
- `questions:archive`/`restore`/`archiveHistory` com motivo, data, ator e trilha imutável; nunca há exclusão física. `questions:listArchived` é público e serve ao filtro do frontend.
- `simulations:start` rejeita questões arquivadas; histórico de simulado preserva os IDs.
- Scripts de geração/importação do catálogo derivado (9.203 registros) e de papel administrativo, com travas explícitas para produção.

### Frontend
- Bundle opcional carregado só quando `public/config.js` contém `convexUrl`. Sem URL, nenhum botão, CSS ou script de nuvem é carregado.
- Login e cadastro reais via formulários vanilla e `AuthClient` oficial; nenhum React, nenhum login simulado.
- Escopo local por conta (`aprovado-account-v1:<userId>`), fila persistente por conta, estado offline, retentativas e reconexão via estado de conexão do Convex.
- Migração explícita do progresso de convidado, em lotes, só marcada como concluída após confirmação do servidor. O progresso local original é preservado e não é automaticamente importado por outra conta.
- Filtro de questões arquivadas, importação JSON bloqueada durante sessão autenticada (modo local inalterado), skip link corrigido e UI de conta/status acessível.
- Bundle gerado versionado em `public/js/cloud.bundle.js`; assets adicionados ao precache e versão do service worker recalculada.

### Editorial e parser
- `scripts/editorial_overrides.json` contém somente as 50 correções validadas da PR #9 (48 gabaritos recuperados + 2 anulações), todas dentro do escopo de marcadores explícitos.
- O parser aplica esse overlay; regenerar os JSON não perde mais as correções. Índices e relatório foram atualizados para refletir os acertos reais.
- O hash de versão normaliza quebras de linha de arquivos de texto e ordena caminhos em formato POSIX, evitando divergência Windows/Linux no service worker.
- Nenhum enunciado ou alternativa foi reescrito. As 9 pendências de imagem continuam sem gabarito inventado.

### Testes, CI e documentação
- Testes Node para sync-core, integridade dos dados/editoria, cache/ativos e reprodutibilidade integral do parser.
- Testes de navegador para UI, tema/paleta, teclado, skip link, viewports, axe A/AA e service worker offline.
- Testes reais contra Convex local para auth, isolamento, idempotência, arquivamento, simulados e histórico.
- E2E de nuvem no navegador para cadastro real, migração confirmada, sync online, reload, perda de conexão, fila offline, isolamento entre duas contas e nova entrada.
- CI atualizada para validar PRs empilhadas, tipos, bundle atualizado, JSON, auditoria e `npm test`.
- Documentação de arquitetura, operação, decisões, PR e este relatório.

## 3. Commits de implementação

Antes do commit de documentação que adiciona este relatório:

| Commit | Assunto |
| --- | --- |
| `25bb8e4` | `chore(repo): add Node, Convex and test tooling` |
| `95ea9e6` | `feat(convex): add auth, per-user progress and logical archiving` |
| `c105194` | `fix(editorial): preserve validated answer corrections in parser` |
| `e159324` | `feat(cloud): add optional account auth and offline sync to PWA` |
| `d07330f` | `test(ci): cover frontend, backend and parser regressions` |

O commit seguinte é o de documentação, contendo este arquivo, README, AGENTS, PR body e os documentos técnicos.

## 4. Branch, push e PR

- Branch local criada e commitada: `feat/auth-convex-persistence-2026-12`.
- Base correta da PR: `feat/aprovado-brand-home-2026-12` (não `main`), para manter o diff isolado de infraestrutura.
- **A PR ainda não foi criada e a branch não foi enviada ao GitHub.** O ambiente não tinha GitHub CLI, credenciais SSH/Git configuradas nem permissão para usar credenciais pessoais; a regra da missão proíbe usar credenciais pessoais. Nenhuma credencial foi criada ou solicitada.
- Corpo de PR pronto em [`docs/PR-BODY.md`](PR-BODY.md). Após configurar GitHub CLI (ou usar a interface web):

```powershell
cd C:\caminho\para\aprovado
git push -u origin feat/auth-convex-persistence-2026-12
gh pr create --draft `
  --base feat/aprovado-brand-home-2026-12 `
  --head feat/auth-convex-persistence-2026-12 `
  --title "Fundação de autenticação e persistência individual com Convex" `
  --body-file docs/PR-BODY.md
```

Alternativa sem `gh`: abrir `https://github.com/luandev93/aprovado/compare/feat/aprovado-brand-home-2026-12...feat/auth-convex-persistence-2026-12?expand=1` e selecionar **Draft pull request**, colando o corpo.

## 5. Testes executados (resultados reais)

Executados em 17/12/2026 neste workspace, com Node 26.13.0, Python e Edge headless; o backend Convex era um deployment local anônimo (`http://127.0.0.1:3210`) e o catálogo tinha 9.203 questões.

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou |
| `node --check` em `public/js/app.js`, `brand.js`, `cloud-loader.js`, `cloud.bundle.js`, `config.js` e `sw.js` | Passou |
| `python -m py_compile` nos scripts Python | Passou |
| `python scripts/audit_question_completeness.py` | 0 marcadores sem resposta, 9 pendências de imagem, 0 JSON inválido |
| `npm test` | **20/20** testes; inclui a reprodução integral do parser em diretório temporário |
| `npm run test:browser` | **6/6** testes |
| `npm run test:convex` | **11/11** etapas |
| `npm run test:cloud-e2e` | **10/10** etapas |
| `node scripts/convex-set-role.mjs` (local, no-op) | Passou; travas de produção e uso inválido retornam código 1 |

### Cobertura relevante

- `npm test`: contrato de geração de chaves, fila idempotente, sanitização de preferências/estudo, projeção remota, 9.203 IDs únicos, 95 aulas, 50 overrides aplicados, 9 pendências de imagem, figuras, precache, service worker, manifest e reprodução total dos ativos pelo parser.
- `test:browser`: carregamento sem backend, quiz, persistência de tema/paleta, teclado, skip link, 360/390/768/1280 px sem rolagem horizontal no modo sem dados, axe-core A/AA (linha de base de contraste) e abertura offline via service worker.
- `test:convex`: cadastro/login reais, senha errada, username duplicado, rejeição de `userId` extra, isolamento A/B, cálculo de acerto no servidor, reenvio idempotente, limpeza de questão/aula sem apagar histórico, bloqueio de tentativa antiga, arquivamento/restauração com auditoria, rejeição de questão arquivada em simulado, isolamento de simulado e histórico.
- `test:cloud-e2e`: cadastro real no navegador, migração local confirmada pelo servidor com preservação do armazenamento local, sincronização online, reload com sessão, fechamento de WebSocket/fila offline e reconexão, cabeçalho/diálogo em 360 px, logout, segunda conta sem herdar dados, nova entrada na primeira conta com recuperação da nuvem e axe nos diálogos.

## 6. Acessibilidade e responsividade

- Diálogos de autenticação, conta e migração passaram no axe-core sem violações sérias/críticas próprias.
- O botão de conta e o cabeçalho foram validados em 360, 390, 768 e 1280 px.
- O skip link foi corrigido para focar `#conteudo` sem acionar o roteador.
- **Dívida visual herdada da PR #10, fora do escopo desta branch de infraestrutura:**
  - contraste AA insuficiente em `#brand-date` e `.brand-data-note` na home (e `#brand-date` nas demais páginas);
  - overflow horizontal de cerca de 2 px em `.stats-row` a 360 px quando a home tem respostas (não ocorre sem dados).
- Esses itens não foram corrigidos para não misturar mudanças visuais com infraestrutura. O teste de navegador usa uma linha de base explícita para o contraste herdado e falha se surgir violação séria nova.

## 7. Pendências do proprietário

1. Revisar e aprovar as PRs #9, #10 e esta (quando criada), mantendo o empilhamento.
2. Criar o projeto e os deployments Convex dev/produção e fazer login com a própria conta.
3. Importar o catálogo nos deployments: `npm run cloud:seed:questions` (dev/local) e `--prod` com trava para produção.
4. Definir o primeiro admin via `users:setRole`.
5. Preencher `public/config.js` com a URL do deployment escolhido e regenerar cache/versão.
6. Configurar backup/exportação, retenção, privacidade e exclusão de conta.
7. Fazer o merge e a publicação manual do GitHub Pages.
8. Decidir sobre OAuth/passkeys/recuperação de senha, painel administrativo, UI de simulados e importação autenticada segura.
9. Corrigir a dívida visual herdada em uma PR visual separada.
10. Publicar as skills oficiais do Convex/MCP na ferramenta do agente, se desejado (comandos em `docs/OPERACAO-CONVEX.md`).

## 8. Dependências que só podem ser concluídas após criar o Convex

- Existência real de `CONVEX_URL` de desenvolvimento e produção.
- Deploy do schema, componentes de auth e funções (`npx convex deploy`).
- Seed do catálogo no deployment real.
- `users:setRole` em produção.
- Teste do login/cadastro/sincronização contra a nuvem real e a origem do GitHub Pages.
- Configuração de backup, alertas, limites de uso e environment de produção.
- Para OAuth: credenciais e origens do provedor; nada disso foi criado.

## 9. O que já está pronto e o que ainda não pode ser executado

### Pronto para continuar
- Código de backend, schema, funções, cliente vanilla, bundle, testes, scripts de seed/admin, documentação e PR body.
- Testes locais reais de autenticação, isolamento, migração, arquivamento, simulados e offline.
- Base empilhada correta para revisão.

### Bloqueado / não pode ser executado agora
- Push, abertura da PR e verificação da CI no GitHub (sem credenciais neste ambiente).
- Login em nuvem, criação de deployments, seed/deploy em produção e promoção de admin em produção.
- Testes contra origem real do GitHub Pages ou deployment Convex real (eles ainda não existem).
- Qualquer integração que exija credenciais de terceiros (OAuth, e-mail etc.).
- Exclusão de conta, restauração de backup e importação autenticada segura, que dependem de decisões de produto.

## 10. Comandos exatos para continuar (PowerShell)

```powershell
# 1) Preparar dependências
cd C:\caminho\para\aprovado
npm ci

# 2) Trabalhar localmente com Convex real, sem conta
npx convex dev                 # manter aberto; escolher "start without an account"
# Em outro terminal:
npm run cloud:seed:questions
npm test
npm run test:browser
npm run test:convex
npm run test:cloud-e2e

# 3) Confirmar que o bundle e os ativos gerados estão em dia
npm run typecheck
npm run cloud:build
python scripts/parse_questions.py

# 4) Publicar a branch e abrir a PR em Draft (após autenticar o GitHub CLI)
git push -u origin feat/auth-convex-persistence-2026-12
gh pr create --draft `
  --base feat/aprovado-brand-home-2026-12 `
  --head feat/auth-convex-persistence-2026-12 `
  --title "Fundação de autenticação e persistência individual com Convex" `
  --body-file docs/PR-BODY.md
```

Não inclua `npx convex deploy`, importação `--prod` nem publicação do Pages nessa rotina sem uma decisão explícita. Os passos de criação do projeto/cloud e produção estão em [`docs/OPERACAO-CONVEX.md`](OPERACAO-CONVEX.md).

## 11. Fluxo recomendado para gastar menos tokens com Convex

1. Trabalhar contra o deployment **local anônimo** para código, tipos e testes; não precisa de login nem gasta cota da nuvem.
2. Ler apenas a documentação da versão instalada: `node_modules/convex/docs/what-to-use-when.md` e a página específica necessária, orientada pelo `AGENTS.md`.
3. Gerar tipos com `npx convex dev --once`/`convex codegen` e usar `api`/`internal` gerados, em vez de reescrever contratos.
4. Manter poucos endpoints e operações em lote: `progress:syncProgress` (até 100 operações) + `progress:getMyState` paginado. Evitar uma mutação por resposta.
5. Preferir os testes reais (`npm run test:convex`, `npm run test:cloud-e2e`) à inspeção manual de tabelas.
6. Usar as skills oficiais e o MCP do Convex quando a ferramenta suportar:

   ```powershell
   npx skills add convex/agent-skills --all
   npx -y convex@latest mcp start
   ```

   Manter o MCP sem permissão de produção por padrão.
7. Não carregar `llms-full.txt` inteiro; usar `llms.txt` como índice e páginas `.md` específicas.

## 12. Arquivos e natureza das mudanças

- **Criados (principais):** `package.json`, `package-lock.json`, `tsconfig.json`, `.nvmrc`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`, todo `convex/` (schema, auth, progresso, questões, simulados, gerados), `frontend/` (sync-core, cloud-runtime, cloud-main), `public/config.js`, `public/js/cloud-loader.js`, `public/js/cloud.bundle.js`, `public/css/auth.css`, `scripts/build-cloud.mjs`, `scripts/prepare-convex-questions.mjs`, `scripts/seed-convex-questions.mjs`, `scripts/convex-set-role.mjs`, `scripts/editorial_overrides.json`, `scripts/test-convex-local.mjs`, `scripts/test-cloud-e2e.mjs`, `tests/frontend/` (4 arquivos), `tests/browser/static-ui.test.mjs`, `docs/CONVEX-AUTENTICACAO-PROGRESSO.md`, `docs/OPERACAO-CONVEX.md`, `docs/PR-BODY.md`, `docs/RELATORIO-PREPARACAO-2026-12.md`.
- **Alterados:** `README.md`, `.github/workflows/validate.yml`, `docs/IMPLEMENTACAO-APROVA360.md`, `public/index.html`, `public/js/app.js`, `public/sw.js`, `public/version.js`, `public/data/precache.json`, índices de disciplina e `public/data/relatorio.json`, `scripts/parse_questions.py`, `scripts/audit_question_completeness.py`, `scripts/serve.py`.
- **Removidos:** nenhum arquivo funcional do repositório. Apenas artefatos temporários de teste usados localmente (scripts `tmp-*`, capturas e `__pycache__`) foram descartados e nunca entraram no git. `main` e as branches das PRs #9/#10 não foram modificadas.

## 13. Critério de conclusão

O frontend continua funcionando sem backend e com o comportamento anterior preservado; a fundação de autenticação real, persistência individual, migração confirmada, fila offline, arquivamento lógico e base de simulados está implementada e testada localmente com Convex real. O que impede a ativação em produção é exclusivamente a criação do deployment e as decisões/credenciais do proprietário, não uma simulação de backend. Nenhum deploy, merge ou publicação foi realizado.
