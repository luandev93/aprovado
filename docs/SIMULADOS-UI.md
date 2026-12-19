# Central de simulados — implementação inicial

## Escopo entregue nesta branch

- Interface de configuração com filtros por disciplina e assunto.
- Quantidade configurável de questões (5 a 200) e duração (sem limite, 30 a 180 minutos).
- Seleção aleatória sem reposição dentro do filtro.
- Questões carregadas do catálogo estático versionado em `public/data`.
- Questões arquivadas são removidas da seleção usando a lista sincronizada pelo backend.
- Respostas enviadas individualmente ao Convex; o cliente não envia o gabarito nem calcula a correção.
- Conclusão e resumo consultados do servidor.
- Histórico de simulados da conta autenticada.
- A central só aparece quando a integração Convex está configurada; a PWA sem backend permanece inalterada.

## Limitação editorial conhecida

O catálogo atual não contém metadados confiáveis de dificuldade por questão. Portanto, a interface não simula níveis fácil/médio/difícil e não afirma cumprir a distribuição 30%/40%/30%. Para habilitar essa distribuição, é necessário classificar editorialmente as questões e versionar esse metadado no catálogo e no backend. A seleção atual é aleatória dentro dos filtros.

## Validações pendentes antes de considerar pronta

1. Executar `npm ci`, `npm run typecheck`, `npm test`, `npm run test:browser` e `npm run cloud:build` em ambiente local.
2. Atualizar e versionar `public/js/cloud.bundle.js` com o resultado do build.
3. Testar cadastro/login, início, respostas, conclusão e histórico contra Convex local.
4. Testar responsividade, teclado, leitor de tela e estados de erro/offline.
5. Testar com deployment remoto somente após o proprietário configurar e autorizar o ambiente.

## Segurança e operação

- Não aceita `userId` do navegador; o backend identifica a sessão autenticada.
- O gabarito oficial usado na correção é o catálogo do Convex.
- Tentativas ficam preservadas no histórico append-only.
- Não altera `main`, não faz merge e não executa deploy.
