# Aprova360 — plano de implementação e decisões técnicas

> **Revisão de escopo (17/12/2026):** o proprietário alterou a decisão de banco desta etapa para **Convex**. O plano PostgreSQL abaixo fica registrado como histórico das etapas 1–3 e dos requisitos que continuam válidos (isolamento, arquivamento lógico, histórico, acessibilidade e release manual). A arquitetura e a operação atuais estão em [`CONVEX-AUTENTICACAO-PROGRESSO.md`](CONVEX-AUTENTICACAO-PROGRESSO.md) e [`OPERACAO-CONVEX.md`](OPERACAO-CONVEX.md). O nome do produto no frontend atual é APROVADO.

## Estado e proteção
- Branch de trabalho: `feat/aprova360-foundation-2026-12`.
- `main` e GitHub Pages de produção não devem ser alterados durante o desenvolvimento.
- Publicação exclusivamente manual por `workflow_dispatch`; nenhum deploy será disparado por esta branch.
- Não realizar merge, migração de banco ou provisionamento de credenciais sem validação e autorização específicas.

## Requisitos funcionais consolidados
1. Três paletas selecionáveis: Azul Institucional, Grafite e Esmeralda, cada uma em modo claro e escuro.
2. Textos longos (enunciados, textos-base, comentários e justificativas) justificados; títulos, alternativas curtas, tabelas, indicadores e navegação mantêm alinhamento adequado à leitura.
3. Corrigir exclusivamente questões cujo campo de resposta esteja explicitamente marcado como não encontrado/não explicitado. Recuperar o gabarito da fonte ou da resolução já existente; não revisar comentários de questões que já possuem resposta.
4. Login multiusuário com conta master reservada `APROVA360`, painel administrativo, permissões por módulo e auditoria.
5. PostgreSQL como persistência oficial de progresso, identidade estável das questões e versões editoriais; progresso não pode depender do dispositivo.
6. Arquivamento lógico de questões. Nunca apagar respostas, versões ou resultados históricos em cascata.
7. Nenhuma alteração de conteúdo pode zerar ou recalcular resultados históricos sem política explícita.

## Arquitetura-alvo
- Frontend PWA: manter HTML/CSS/JavaScript vanilla na primeira etapa; modularizar gradualmente.
- API: autenticação e autorização exclusivamente no servidor; sessão segura, rate limiting e trilha de auditoria.
- Banco: PostgreSQL com migrações versionadas, constraints e isolamento por `user_id`.
- Conteúdo: IDs estáveis por questão, tabela de versões e revisões editoriais; separar conteúdo publicado do progresso individual.
- Offline: cache de leitura e fila de sincronização; servidor é a fonte oficial após autenticação.
- Senhas: hash Argon2id (ou algoritmo equivalente aprovado), nunca armazenar nem exibir senha em texto puro.

## Modelo de dados inicial
- `users`, `user_module_permissions`
- `questions`, `question_versions`, `content_revisions`
- `user_question_progress`, `user_favorites`, `user_notes`
- `user_simulations`, `user_activity`, `user_preferences`

## Política de arquivamento
Arquivar com `deleted_at`, `deleted_by`, `deletion_reason` e `status`. Questão arquivada não aparece em novas aulas/simulados, mas continua acessível para histórico e auditoria. Administrador autorizado pode restaurar.

## Etapas e critérios de aceite
1. Fundação visual e proteção de release: temas, acessibilidade, justificativa, cache isolado por namespace; sem publicação automática.
2. Correção pontual de gabaritos: localizar apenas marcadores explícitos de resposta não encontrada/não explicitada, recuperar a resposta com base na fonte ou resolução existente e manter pendente qualquer caso sem evidência suficiente.
3. Testes e integridade: validação JSON, parser, IDs estáveis, referências e regressões.
4. API e autenticação: contas, master protegida, permissões por módulo, sessões, rate limiting e auditoria.
5. PostgreSQL: progresso multiusuário, versões, migrações, backup/restore e sincronização offline.
6. Painel administrativo e gestão editorial: CRUD, arquivamento/restauração e trilha de auditoria.
7. E2E, segurança, revisão manual e release manual.

## Pendências que exigem configuração/decisão antes da etapa de backend
- Provedor/ambiente PostgreSQL e credenciais de homologação.
- Forma segura de provisionar a conta master (secret de ambiente ou bootstrap de uso único).
- Domínio/API e origem CORS para o frontend GitHub Pages.
- Política de retenção, backup e recuperação de dados.
- A política de arquivamento já está definida; nenhuma exclusão física em cascata será implementada.

## Regra de release
CI pode validar branches e PRs. Publicação deve ocorrer somente por acionamento manual consciente a partir da referência aprovada. Não usar `push` para `main` como gatilho de deploy.

## Correção pontual de respostas não encontradas — 17/12/2026

O inventário identificou 59 questões com marcador explícito de gabarito não encontrado/não explicitado.

Resultado na branch:
- **48 gabaritos recuperados**, a partir de comentários existentes, cálculos demonstráveis ou gabaritos oficiais/localizados.
- **2 questões anuladas** identificadas pela própria justificativa; permanecem sem pontuação e foram marcadas como `ANULADA`.
- **9 questões foram excluídas do catálogo publicado**, pois enunciado e alternativas dependiam de imagens do PDF original indisponíveis no repositório. Não foi inventada resposta para esses itens.

IDs removidos do catálogo ativo:
- `informatica:11:21`
- `portugues:01:21`, `portugues:08:3`, `portugues:09:22`
- `raciocinio:00:32`, `raciocinio:01:28`, `raciocinio:06:13`, `raciocinio:06:20`, `raciocinio:06:21`

O parser exclui esses IDs na geração do catálogo, os JSON publicados e os índices foram atualizados, e os testes verificam que nenhum dos nove aparece no catálogo ativo. Os arquivos-fonte consolidados permanecem no repositório como material bruto de referência, mas esses registros não são disponibilizados aos usuários.

Respostas oficiais externas utilizadas para conferir casos específicos:
- Farmácia, IADES 2022, Tipo U, questão 24: alternativa E.
- Farmácia, FCC/PM-AP 2018, Tipo 1, questão 34: alternativa E.
- Farmácia, FGV/PC-AM 2022, questão sobre morfina: alternativa D.
- Raciocínio, VUNESP/São Bernardo do Campo 2023, questão de razão entre matrículas: alternativa E.

O script `scripts/audit_question_completeness.py` verifica exclusivamente esses marcadores. Ele separa itens efetivamente sem resposta recuperada das exceções cuja fonte é uma imagem do PDF original. A CI falha para novos marcadores não resolvidos ou JSON inválido; as 9 exceções de imagem ficam registradas no relatório, sem serem declaradas como respondidas.

Nenhum enunciado ou alternativa foi reescrito. Comentários só receberam complemento nos itens em que isso era necessário para explicar a resposta recuperada ou sinalizar conflito com o gabarito oficial.

## Correções do QA de 21/12/2026

- O parser passou a separar alternativas grudadas, corrigir letra repetida no lugar da ausente, aceitar blocos f)–j), escolher o bloco final de alternativas quando o enunciado traz lista a)–e) e reconhecer "C) Certo." com ponto. Alternativas embaralhadas pela extração do PDF ficam em `scripts/alternative_layout_overrides.json`, com conferência de que o texto é idêntico ao da fonte. Nenhum gabarito foi alterado.
- **21 questões foram excluídas do catálogo publicado** por não terem alternativas em texto na fonte (18 só em imagem, 2 com o gabarito numa alternativa ausente, 1 com comentário e outra questão misturados). A lista, com o motivo de cada uma, está em `scripts/excluded_questions.json`; o parser se recusa a excluir uma questão pontuável. O catálogo passa de 9.194 para 9.173 questões.
- `public/js/app.js` deixou de usar `EDITORIAL_ARCHIVED_IDS` (inexistente) e a importação de progresso passa por `public/js/progress-guard.js`.
- Pendente de conferência editorial (RT): gabaritos conflitantes em Raciocínio aula 04 (66–85 × 46–65) e Farmácia 18:26 × 19:39 e 18:37 × 19:47.
