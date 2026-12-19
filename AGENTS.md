<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

# APROVADO — instruções do projeto

## Escopo e proteção

- O frontend é uma PWA estática em `public/` (HTML/CSS/JS vanilla). Não migre para Next.js nem introduza React sem pedido explícito.
- Não altere `main`, não faça merge e não execute deploy/publicação. A branch de preparação é `feat/auth-convex-persistence-2026-12`, empilhada sobre a PR #10 (`feat/aprovado-brand-home-2026-12`), que por sua vez depende da PR #9.
- Não use credenciais pessoais, não crie contas pagas e não commite `.env.local`, `.convex/` nem segredos.
- Mudanças visuais não pertencem a esta branch de infraestrutura. A dívida visual herdada (contraste e `.stats-row` a 360 px) está registrada no relatório.

## Arquitetura em uma tela

- `convex/schema.ts`: tabelas e índices. Leia antes de alterar qualquer função.
- `convex/auth.config.ts`, `convex/auth.ts`, `convex/convex.config.ts`: Convex Auth v2 (username + password).
- `convex/users.ts`: `me`, `createUser` (interna) e `setRole` (interna; única forma de virar admin).
- `convex/progress.ts`: `syncProgress` (lote idempotente), `getMyState`, `getMyHistory`.
- `convex/questions.ts`: catálogo derivado, arquivamento/restauração e auditoria.
- `convex/simulations.ts`: simulados e histórico.
- `frontend/`: fontes ESM do bundle de nuvem. Helpers puros em `frontend/sync-core.js`; UI/sync em `frontend/cloud-main.js`; cliente Convex/Auth em `frontend/cloud-runtime.js`.
- `public/js/app.js`: frontend local. Ele expõe `window.AprovadoApp` e chama hooks de `window.AprovadoCloudHooks`.
- `public/config.js`: URL pública do deployment; vazia = modo local. Nunca coloque segredos aqui.
- `public/js/cloud.bundle.js` é gerado por `npm run cloud:build` (fonte em `frontend/`); não edite o bundle à mão.
- `scripts/editorial_overrides.json` + `scripts/parse_questions.py`: preservam as 50 correções editoriais. Não remova o overlay. As 9 pendências de imagem ficam sem gabarito.

## Regras de segurança que não podem regredir

- Funções públicas nunca aceitam `userId` do cliente. A identidade vem de `getAuthUserId(ctx, components.auth)` e o usuário é carregado de `users`.
- `correct` é calculado no servidor a partir de `questions.answerKey`; o cliente só envia `choice`.
- `answerAttempts` e `questionArchiveEvents` são históricos append-only. Nada de apagar respostas, tentativas ou questões.
- Arquivar = `questionArchives` + evento; novos simulados rejeitam arquivadas; histórico antigo continua referenciando IDs.
- Toda tentativa precisa de `attemptKey` idempotente. Limpezas não podem ressuscitar projeções antigas.
- A migração do progresso local só é marcada como concluída depois de `syncProgress` confirmar todos os lotes.
- Ações admin: `questions:archive`, `questions:restore`, `questions:archiveHistory`. Bootstrap somente via `users:setRole` interna/CLI.
- O importador de arquivo JSON fica bloqueado quando há sessão autenticada; não reative sem desenhar uma operação de substituição segura.

## Comandos (PowerShell, na raiz)

```powershell
npm ci
npx convex dev                    # local anônimo; manter aberto para testes
npm run cloud:seed:questions      # catálogo derivado (somente local/dev por padrão)
npm test
npm run typecheck
npm run test:browser
npm run test:convex
npm run test:cloud-e2e
npm run cloud:build               # regenerar public/js/cloud.bundle.js
python scripts/parse_questions.py # regenerar dados/cache (preserva o overlay)
```

- Os testes de integração/E2E exigem `CONVEX_URL` em localhost e o catálogo importado.
- `npm run cloud:seed:questions -- --prod` e `node scripts/convex-set-role.mjs ... --prod` exigem travas explícitas de ambiente e autorização do proprietário.
- `npx convex deploy` e `npm run cloud:deploy:prod` são ações de produção. Não execute sem o proprietário pedir explicitamente.

## Fluxo com menos tokens (Convex)

1. Use o deployment local anônimo para codificar, gerar tipos e testar; não precisa de login nem gasta cota da nuvem.
2. Leia a documentação da versão instalada: primeiro `node_modules/convex/docs/what-to-use-when.md`, depois só a página necessária. Não carregue `llms-full.txt` inteiro.
3. Rode `npm run cloud:codegen`/`npx convex dev --once` para tipos em vez de reescrevê-los à mão.
4. Prefira o endpoint em lote `progress:syncProgress` e uma consulta paginada `progress:getMyState`. Não crie uma mutação por resposta.
5. Use os testes reais (`npm run test:convex`, `npm run test:cloud-e2e`) em vez de inspecionar estado manualmente.
6. Se a ferramenta suportar, instale as skills oficiais (`npx skills add convex/agent-skills --all`) e/ou configure o MCP (`npx -y convex@latest mcp start`). Não habilite production deploy no MCP.
7. Consulte `docs/CONVEX-AUTENTICACAO-PROGRESSO.md` e `docs/OPERACAO-CONVEX.md` antes de mudanças estruturais.

## Antes de encerrar uma tarefa

- Rode `npm run typecheck`, `npm test` e os testes de integração/E2E afetados.
- Se mudar `frontend/` ou `public/`, rode `npm run cloud:build` e, em seguida, `python scripts/parse_questions.py`; confirme que `npm test` (que inclui a reprodutibilidade do parser) passa.
- Se mudar schema/funções, commite `convex/_generated/` atualizado.
- Atualize os documentos afetados e registre decisões e pendências.
- A PR deve continuar em Draft, sem merge, com base na branch da PR #10 até que a pilha #9 → #10 seja integrada.

