# APROVADO

PWA estática para estudar questões de **Farmácia**, **Português**, **Informática**, **Raciocínio Lógico** e **Harrison (Autoavaliação)** para concursos públicos. A interface é em português (pt-BR), funciona no celular e pode ser instalada como aplicativo.

Endereço publicado: [https://luandev93.github.io/aprovado/](https://luandev93.github.io/aprovado/).

O frontend continua em HTML, CSS e JavaScript vanilla. A autenticação real e a sincronização individual por conta usam **Convex + Convex Auth**, mas são **opcionais**: sem deployment configurado, o site funciona como PWA e o progresso fica somente neste dispositivo.

## Estado atual

- Frontend APROVADO preservado, com correções editoriais de gabarito da PR #9.
- Autenticação real por nome de usuário e senha (Convex Auth v2), sem login simulado.
- Progresso individual por conta, preferências, ponto de retomada e histórico de tentativas.
- Migração confirmada do progresso local para a conta, fila offline e sincronização idempotente.
- Arquivamento lógico de questões, com motivo, data, ator e trilha de auditoria.
- Base para histórico de simulados com referências preservadas.
- Testes unitários, de integridade editorial, de navegador, de integração Convex e E2E da nuvem.

O deploy de produção, o merge em `main` e a publicação continuam sendo ações manuais e exclusivas do proprietário. Nada disso foi executado na preparação.

## Estrutura

```text
public/                  frontend estático (o que vai para o GitHub Pages)
  js/app.js              aplicação local (sem dependência de backend)
  js/cloud-loader.js     carrega a nuvem só quando config.js tem convexUrl
  js/cloud.bundle.js     bundle gerado de frontend/ (Convex + Convex Auth + sync)
  css/auth.css           estilos da conta, carregados só com backend
  config.js              URL pública do deployment (vazia por padrão)
  data/                  JSONs das questões, índices, relatório e precache
  sw.js / manifest.json  PWA e cache
convex/                  backend Convex (schema, auth, progresso, questões, simulados)
  _generated/            código gerado pelo Convex (versionado)
frontend/                fontes ESM do bundle de nuvem e helpers puros de sync
scripts/                 parser, build do bundle, seed, auditoria, testes e servidor local
tests/frontend/          testes Node sem backend
tests/browser/           testes de navegador sem backend
docs/                    decisões, operação, relatório e documento histórico
```

## Rodar localmente

Requisitos: Node.js 22.12+, Python 3.11+ e, para os testes de navegador, Chromium/Edge/Chrome.

```powershell
npm ci
python scripts/serve.py
```

Abra [http://127.0.0.1:4173/aprovado/](http://127.0.0.1:4173/aprovado/). Com `public/config.js` vazio, o modo é somente local.

## Conteúdo e editoria

As questões vêm dos arquivos em `sources/`. O parser gera um JSON por aula em `public/data/`:

```powershell
python scripts/parse_questions.py
```

As 50 correções editoriais já validadas ficam em `scripts/editorial_overrides.json` e são aplicadas pelo parser, de modo que regenerar os JSON não desfaz os gabaritos recuperados. As 9 pendências dependentes de imagem do PDF original continuam explicitamente sem resposta inventada. A auditoria editorial pode ser executada com:

```powershell
python scripts/audit_question_completeness.py
```

## Backend Convex

### Modo local (sem conta Convex)

Em um terminal:

```powershell
npx convex dev
```

Na primeira vez, escolha iniciar sem conta. Em outro terminal, importe o catálogo derivado de questões:

```powershell
npm run cloud:seed:questions
```

Para usar o site local contra esse backend, coloque `http://127.0.0.1:3210` em `public/config.js` e sirva o site com `python scripts/serve.py`. O arquivo versionado deve permanecer com `convexUrl: ""`; a URL local é apenas para QA.

### Testes

```powershell
npm test                 # contrato de sync, integridade editorial, cache, reprodutibilidade do parser
npm run test:browser     # UI, acessibilidade, responsividade e service worker offline
npm run typecheck        # TypeScript do backend
```

Com o Convex local rodando e o catálogo importado:

```powershell
npm run test:convex      # autenticação, isolamento, idempotência, arquivamento e simulados
npm run test:cloud-e2e   # cadastro, migração, sincronização offline e troca de contas no navegador
```

Os testes de integração e E2E só aceitam `CONVEX_URL` em localhost. Eles não usam credenciais pessoais nem a nuvem.

### Nuvem e produção

A criação do projeto/deployment Convex, o login, o seed em produção e o deploy são ações do proprietário. O passo a passo, incluindo travas de produção e papel administrativo, está em [`docs/OPERACAO-CONVEX.md`](docs/OPERACAO-CONVEX.md).

Resumo do fluxo futuro:

1. Criar o deployment Convex (desenvolvimento e produção).
2. Importar o catálogo de questões no deployment escolhido.
3. Definir a URL do deployment em `public/config.js`.
4. Definir o primeiro admin por `users:setRole` (função interna).
5. Revisar a PR, fazer merge e publicar o GitHub Pages manualmente.

Nenhum segredo deve ser colocado em `public/config.js`: apenas a URL pública do deployment. Credenciais e chaves ficam fora do repositório.

## Segurança e limites conhecidos

- Nenhuma função pública aceita `userId` do cliente; a identidade vem da sessão Convex Auth.
- Senhas e sessões são geridas pelo Convex Auth, com rate limiting do componente de senha. Não há autenticação simulada.
- A importação de arquivo JSON é bloqueada durante uma sessão autenticada; o modo local continua com exportar/importar. Uma substituição atômica do progresso da conta ainda precisa ser desenhada.
- A sincronização usa fila persistente e chaves idempotentes; só marca operações como confirmadas após a resposta do servidor.
- A dívida visual herdada da PR #10 (contraste de `#brand-date`/nota de dados e overflow de 2 px em `.stats-row` a 360 px com respostas) não foi alterada nesta branch de infraestrutura. O detalhe está no relatório de preparação.

## Documentação

- [`docs/CONVEX-AUTENTICACAO-PROGRESSO.md`](docs/CONVEX-AUTENTICACAO-PROGRESSO.md) — arquitetura, modelo de dados, sync, autorização, decisões e pendências.
- [`docs/OPERACAO-CONVEX.md`](docs/OPERACAO-CONVEX.md) — comandos para desenvolvimento local, nuvem, produção, admin, backup e fluxo com agentes.
- [`docs/RELATORIO-PREPARACAO-2026-12.md`](docs/RELATORIO-PREPARACAO-2026-12.md) — auditoria inicial, alterações, testes executados e o que falta.
- [`docs/IMPLEMENTACAO-APROVA360.md`](docs/IMPLEMENTACAO-APROVA360.md) — plano histórico das etapas anteriores.
- [`AGENTS.md`](AGENTS.md) — orientações curtas para agentes de código.
