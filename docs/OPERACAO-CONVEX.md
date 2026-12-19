# Operação do Convex — desenvolvimento, testes e publicação

Este documento parte da raiz do repositório (`aprovado`). Nada aqui deve ser executado em produção sem revisão e autorização do proprietário.

## Pré-requisitos

- Node.js 22.12 ou superior (o Convex instalado exige `>=22`).
- Python 3.11+ (parser, auditoria editorial e servidor local).
- PowerShell 5.1 ou PowerShell 7 no Windows.
- Navegador Chromium/Edge/Chrome apenas para os testes de navegador.

```powershell
cd C:\caminho\para\aprovado
npm ci
npm run typecheck
```

> **Windows:** o backend local do Convex é um binário que depende do Microsoft Visual C++ Redistributable (x64). Se aparecer erro de DLL ausente ao iniciá-lo, instale o [Visual C++ Redistributable mais recente (x64)](https://aka.ms/vs/17/release/vc_redist.x64.exe) e tente novamente.
>
> Se o backend local não for necessário, `npm ci`, `npm test`, `npm run typecheck` e `npm run test:browser` continuam funcionando sem Convex.

## 1. Desenvolvimento local (sem conta Convex)

O modo recomendado para trabalhar e testar é um deployment local anônimo. Ele não cria projeto na nuvem e não usa credenciais pessoais.

### 1.1 Criar/ativar o deployment local

Na primeira vez, em um terminal:

```powershell
npx convex dev
```

Na primeira execução interativa, escolha **Start without an account** (iniciar sem conta). Em ambiente não interativo, o comando usa o deployment local automaticamente. Mantenha esse terminal aberto: o backend local roda como subprocesso dele.

Para apenas inicializar/gerar os tipos e sair (sem manter o servidor):

```powershell
npx convex dev --once
```

O Convex grava `.env.local`, `.convex/` e `convex/_generated/`. Apenas `convex/_generated/` é versionado; `.env.local` e `.convex/` estão no `.gitignore`.

Se for preciso alternar explicitamente:

```powershell
npx convex deployment select local
npx convex deployment select dev
```

### 1.2 Importar o catálogo de questões

Com o `npx convex dev` rodando em outro terminal:

```powershell
npm run cloud:seed:questions
```

O comando gera `.convex/seed/questions.jsonl` a partir de `public/data/` e importa a tabela derivada `questions` (9.203 registros). A importação usa `--replace` **apenas** na tabela derivada `questions`; `questionArchives`, `questionArchiveEvents`, tentativas, progresso, preferências e simulados não são tocados. Isso torna o catálogo reconstruível sem perder arquivamentos ou histórico.

### 1.3 Apontar o servidor local para o navegador

Em `public/config.js`, defina a URL do deployment local:

```js
window.APROVADO_CLOUD_CONFIG = {
  convexUrl: "http://127.0.0.1:3210",
};
```

O arquivo versionado deve continuar com `convexUrl: ""`; essa alteração serve apenas para QA local e não deve ser commitada.

Sirva o site e abra no navegador:

```powershell
python scripts/serve.py
# http://127.0.0.1:4173/aprovado/
```

Sem `convexUrl`, o botão de conta, o bundle da nuvem e a folha `css/auth.css` não são carregados; o site continua sendo a PWA estática do GitHub Pages.

### 1.4 Testes locais

Com o `npx convex dev` ativo e o catálogo importado:

```powershell
npm run test:convex       # backend real: auth, isolamento, idempotência, arquivamento, simulados
npm run test:cloud-e2e    # navegador real: cadastro, migração, offline, duas contas
```

Os dois testes se recusam a rodar se `CONVEX_URL` não apontar para localhost.

Testes que não dependem do Convex:

```powershell
npm test                  # 20 testes: contrato de sync, integridade editorial, cache e reprodutibilidade do parser
npm run test:browser      # 6 testes com navegador: UI, tema, teclado, responsividade, axe, service worker offline
npm run typecheck
```

Os testes de navegador procuram um Chromium/Edge/Chrome instalado; defina `BROWSER_PATH` se necessário:

```powershell
$env:BROWSER_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run test:browser
```

## 2. Deployment de desenvolvimento na nuvem (quando o proprietário quiser)

Isto exige uma conta Convex do proprietário. Não é necessário para o trabalho local.

```powershell
npx convex login
npx convex dev
```

Escolha um projeto existente ou crie um novo. O `npx convex dev` passa a apontar o `.env.local` para o deployment de desenvolvimento na nuvem. Em seguida:

```powershell
npm run cloud:seed:questions
```

Para usar o site local contra esse deployment, coloque a URL `https://<seu-dev>.convex.cloud` em `public/config.js` durante o teste. Não faça commit de URLs de desenvolvimento se não quiser que o site as use.

## 3. Produção (somente proprietário, após revisão e merge)

**Não execute estes passos durante a preparação.** Eles alteram infraestrutura real.

1. Garanta que a branch escolhida foi revisada e integrada a `main`.
2. Crie/defina o deployment de produção do projeto Convex.
3. Publique o backend a partir de `main`:

   ```powershell
   git switch main
   git pull
   npx convex deploy
   ```

   `npx convex deploy` é a ação de produção; o script local correspondente é `npm run cloud:deploy:prod`. Ele não é executado por nenhum workflow deste repositório.

4. Importe o catálogo no deployment de produção, com a trava explícita:

   ```powershell
   $env:CONVEX_SEED_ALLOW_PROD = "1"
   npm run cloud:seed:questions -- --prod
   Remove-Item Env:CONVEX_SEED_ALLOW_PROD
   ```

5. Determine o `userId` do proprietário em `users` (dashboard do Convex ou `npx convex data users`) e conceda o papel administrativo:

   ```powershell
   $env:CONVEX_ALLOW_PROD_ROLE = "1"
   node scripts/convex-set-role.mjs <USER_ID> admin --prod
   Remove-Item Env:CONVEX_ALLOW_PROD_ROLE
   ```

   O comando usa a função interna `users:setRole`; não há rota pública para virar admin.

6. Coloque a URL do deployment de produção em `public/config.js`:

   ```js
   window.APROVADO_CLOUD_CONFIG = {
     convexUrl: "https://<seu-projeto>.convex.cloud",
   };
   ```

7. Regenere os ativos determinísticos e o cache (o `config.js` entra no hash do service worker):

   ```powershell
   npm run cloud:build
   python scripts/parse_questions.py
   npm test
   ```

8. Faça o commit e abra a PR. A publicação do frontend continua sendo manual, pelo workflow **Deploy GitHub Pages** (`workflow_dispatch` em `main`). Nenhum deploy é disparado por push.

> O `convex deploy` e os imports de produção não estão automatizados neste repositório. Se quiser automação futura, prefira um workflow manual com `CONVEX_DEPLOY_KEY` restrito ao deployment de produção e aprovação de environment.

## 4. Rotina de uma migração de esquema

- Nunca apague tabelas ou campos usados por histórico (`answerAttempts`, `questionArchiveEvents`, simulados).
- Prefira campos opcionais e backfill em lote; o Convex aceita deploy com validação de schema em etapas.
- Faça `npx convex export` antes de mudanças de dados e teste o restore num deployment de preview/local.
- A tabela `questions` é derivada; `questionArchives` é a fonte de verdade do arquivamento e nunca deve ser reconstruída por import.
- Depois de qualquer mudança de função ou schema, rode `npm run cloud:codegen` (ou `npx convex dev --once`) e commite `convex/_generated/`.

## 5. Acesso administrativo e auditoria

- O papel `admin` fica em `users.role` e é lido no servidor a cada chamada.
- `questions.archive`, `questions.restore` e `questions.archiveHistory` exigem admin.
- Arquivar registra `archivedAt`, `archivedBy`, `archiveReason` e um evento imutável em `questionArchiveEvents`. Restaurar apenas altera a projeção atual e registra novo evento.
- O catálogo `questions` não guarda o arquivamento; essa projeção fica em `questionArchives`. Por isso o seed do catálogo pode ser reexecutado sem reativar questões arquivadas. Ainda assim, o seed não é um mecanismo de exclusão de questões da aplicação.

## 6. Armazenamento e backups

- O frontend guarda, por escopo local: progresso local (convidado), progresso por conta, fila de sincronização e cache da lista de questões arquivadas.
- O servidor é a fonte oficial depois do login; o frontend mantém cópia local para leitura e uso offline.
- Configure backup/exportação periódica no Convex antes de uso real e teste o restore. Nada foi configurado nesta preparação.
- A retenção de dados, política de privacidade e exclusão de conta ainda precisam ser definidas pelo proprietário. Não há função de exclusão de conta/anonimização implementada.

## 7. Checklist de go-live (pendente)

- [ ] Deployment Convex de produção criado e com backup configurado.
- [ ] `auth.config.ts` validado no deployment de produção (issuer/JWKS gerados pelo Convex Auth).
- [ ] Origem do site (GitHub Pages) testada contra o deployment de produção.
- [ ] Catálogo de questões importado e conferido (9.203 questões).
- [ ] Admin inicial definido via `users:setRole`.
- [ ] `public/config.js` com a URL de produção e cache regenerado.
- [ ] Testes `npm test`, `npm run test:convex`, `npm run test:browser`, `npm run test:cloud-e2e` executados no candidato a release.
- [ ] Revisão de acessibilidade visual (dívida herdada listada em `docs/RELATORIO-PREPARACAO-2026-12.md`).
- [ ] Política de privacidade/retenção e fluxo de exclusão de conta decididos.
- [ ] Deploy manual do frontend pelo responsável.
- [ ] Publicação assistida do primeiro login real.

## 8. Trabalho com agentes gastando menos tokens

A combinação adotada neste repositório, que também é a recomendação oficial para agentes Convex, é:

1. **Deployment local anônimo** para codificação, geração de tipos e testes. Não exige login, não consome cota da nuvem e permite testes reais (`npm run test:convex`).
2. **Documentação da versão instalada** em `node_modules/convex/docs/`. Antes de escrever uma API, leia `what-to-use-when.md` e, só quando a tarefa exigir, a página específica. O `AGENTS.md` gerado aponta para esses arquivos.
3. **Geração de código** (`convex/_generated/` / `convex codegen`) em vez de reescrever tipos ou referências manualmente. O frontend estático usa o bundle gerado; o backend usa `api`/`internal` tipados.
4. **Poucos endpoints e chamadas em lote**: a sincronização usa uma única mutação em lote (`progress:syncProgress`) com até 100 operações por chamada, além de uma consulta paginada (`progress:getMyState`). Não crie uma mutação por alternativa.
5. **Testes que leem o estado real** em vez de descrevê-lo: `npm run test:convex` e `npm run test:cloud-e2e` substituem inspeções manuais demoradas.
6. **Skills oficiais e MCP**, quando a ferramenta do agente suportar. Para instalar as skills oficiais no projeto:

   ```powershell
   npx skills add convex/agent-skills --all
   ```

   Elas criam `.agents/skills/` e são lidas sob demanda pelas ferramentas compatíveis. O MCP oficial do Convex pode ser configurado na ferramenta do agente:

   ```powershell
   npx -y convex@latest mcp start
   ```

   O MCP usa o deployment selecionado no diretório do projeto. Não habilite `--prod`/`--dangerously-enable-production-deployments` sem necessidade e autorização. Ele é opcional para o funcionamento do projeto.

7. **`AGENTS.md` curto e específico**: comandos, restrições e mapa dos arquivos. Histórico longo fica nos documentos técnicos, não no prompt.
8. **Não usar `llms-full.txt` como leitura padrão**: use `https://docs.convex.dev/llms.txt` como índice e baixe apenas a página `.md` necessária.
9. **Um comando, um alvo explícito.** Em especial, nunca rode `npx convex deploy` sem intenção; prefira `npx convex dev --once` para validar localmente.

### Erros comuns e como evitar

- **Convex Auth v2 exige `convex/auth.config.ts` com `convexAuthProvider()`** e os componentes `auth`, `authPassword` e `authUsername` registrados em `convex/convex.config.ts`. O frontend usa `@convex-dev/auth/browser` (AuthClient); os hooks React não são usados.
- **Não adicione `userId` como argumento de função pública.** A identidade vem de `getAuthUserId(ctx, components.auth)`. O teste de integração envia um `userId` extra e espera rejeição do validador.
- **Toda tentativa precisa de uma chave idempotente** (`attemptKey`). Reenvios após queda de conexão não podem criar respostas duplicadas.
- **A projeção e o histórico são separados.** “Zerar aula” e “responder de novo” desativam a projeção atual; nunca apague `answerAttempts`.
- **Questões arquivadas não entram em novos simulados**, mas referências e tentativas antigas continuam válidas. O catálogo derivado pode ser reconstruído; o arquivamento não.
- **Não use `.env.local` nem `.convex/` em commits.** O deploy de produção e o `--prod` do seed exigem travas manuais.
