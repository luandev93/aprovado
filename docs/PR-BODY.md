# Fundação de autenticação e persistência individual com Convex

## Base e dependências

Branch de trabalho: `feat/auth-convex-persistence-2026-12`.

Esta PR está empilhada sobre a PR #10 (`feat/aprovado-brand-home-2026-12`), que depende da PR #9 (`feat/aprova360-foundation-2026-12`). O alvo correto é a branch da PR #10 para que o diff contenha apenas infraestrutura, autenticação e persistência, sem misturar as mudanças visuais das PRs anteriores. `main` não foi alterada.

## Resumo

- Backend Convex real: Convex Auth v2 (nome de usuário + senha), progresso individual, preferências, ponto de retomada, histórico de tentativas, arquivamento lógico e base de simulados.
- Sincronização idempotente e offline-first: fila persistente, chaves de tentativa, confirmação do servidor, retentativas e isolamento por conta.
- Migração explícita e confirmada do progresso local, preservando o progresso do aparelho e impedindo que outra conta herde dados.
- Frontend vanilla mantido, com botão de conta e bundle da nuvem carregados somente quando `public/config.js` tem URL do Convex. Sem backend configurado, o GitHub Pages continua sendo a PWA estática.
- Arquivamento sem exclusão física, filtragem no frontend e bloqueio de questões arquivadas em novos simulados.
- Correções editoriais da PR #9 preservadas pelo parser por meio de overlay restrito, com teste de reprodutibilidade.
- Testes unitários, de navegador, de integração Convex real e E2E da nuvem; CI atualizada para validar PRs empilhadas, tipos, bundle e testes.

## Segurança

- Nenhuma função pública aceita `userId`; a identidade é derivada da sessão no servidor.
- `correct` é calculado no servidor a partir do catálogo de gabaritos.
- Papel administrativo só é alterado por função interna (`users:setRole`), com trava de produção no helper de CLI.
- Nenhum segredo foi adicionado. `.env.local` e `.convex/` ficam fora do git; `public/config.js` contém apenas a URL pública do deployment, vazia por padrão.
- Sem login fictício, sem deployment simulado e sem deploy de produção.

## Testes executados

- `npm test` — 20/20 (contrato de sync, integridade dos 9.203 itens, 50 correções no overlay, 9 pendências de imagem, figuras referenciadas, cache e reprodutibilidade integral do parser).
- `npm run test:browser` — 6/6 (UI local, tema/paleta, teclado, skip link, responsividade sem backend, axe A/AA e service worker offline).
- `npm run test:convex` — 11/11 etapas contra backend Convex local real (auth, isolamento A/B, idempotência, limpeza lógica, arquivamento/restauração, simulado).
- `npm run test:cloud-e2e` — 10/10 etapas no navegador (cadastro real, migração confirmada, sync online, reload, fila offline com reconexão, isolamento entre duas contas, nova entrada).
- `npm run typecheck` — aprovado.

Detalhes em `docs/RELATORIO-PREPARACAO-2026-12.md`.

## Dívida e pendências

- O deployment Convex ainda não existe; a integração real fica pendente de criação de projeto/deployment, seed, `public/config.js`, admin inicial, backup e revisão.
- A importação de JSON fica bloqueada durante sessão autenticada; não há substituição atômica do progresso da conta.
- Não há OAuth, recuperação de senha, exclusão de conta, painel administrativo nem UI de simulados.
- Dívida visual herdada da PR #10, fora do escopo: contraste de `#brand-date`/nota de dados e overflow de 2 px em `.stats-row` a 360 px com respostas. O botão de conta e o diálogo foram testados sem overflow.

## Próximos passos do proprietário

1. Criar o deployment Convex e seguir `docs/OPERACAO-CONVEX.md`.
2. Definir o primeiro admin via `users:setRole`.
3. Revisar e aprovar a PR. Manter em Draft até a decisão.
4. Publicar o GitHub Pages somente após o merge, manualmente.
