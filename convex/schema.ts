import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  attemptSourceValidator,
  choiceValidator,
  locationValidator,
  nullableBoolean,
  paletteValidator,
  roleValidator,
  themeValidator,
} from "./lib/validators";

/**
 * O APROVADO mantém o conteúdo pedagógico versionado em public/data. A tabela
 * `questions` é um catálogo derivado usado para validar tentativas e aplicar a
 * política de arquivamento sem duplicar enunciados no banco.
 *
 * Regras de histórico:
 * - `answerAttempts`, `questionArchiveEvents` e `simulations` são append-only
 *   em termos de produto: não há função que os apague.
 * - Arquivar altera apenas `questionArchives` (status) e registra um evento.
 * - `questionArchives` é a fonte de verdade do arquivamento; recriar o catálogo
 *   derivado não restaura questões arquivadas.
 */
export default defineSchema({
  users: defineTable({
    role: roleValidator,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_role", ["role"]),

  questions: defineTable({
    questionId: v.string(),
    subject: v.string(),
    aula: v.string(),
    n: v.number(),
    scorable: v.boolean(),
    answerKey: v.union(v.string(), v.null()),
    alternativeIds: v.array(v.string()),
  })
    .index("by_question_id", ["questionId"])
    .index("by_subject_aula", ["subject", "aula"]),

  questionArchives: defineTable({
    questionId: v.string(),
    subject: v.string(),
    aula: v.string(),
    n: v.number(),
    status: v.union(v.literal("archived"), v.literal("active")),
    archivedAt: v.optional(v.number()),
    archivedBy: v.optional(v.id("users")),
    archiveReason: v.optional(v.string()),
    restoredAt: v.optional(v.number()),
    restoredBy: v.optional(v.id("users")),
    restoredReason: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_question_id", ["questionId"])
    .index("by_status", ["status"]),

  questionArchiveEvents: defineTable({
    questionId: v.string(),
    action: v.union(v.literal("archived"), v.literal("restored")),
    reason: v.string(),
    actorId: v.id("users"),
    at: v.number(),
  })
    .index("by_question", ["questionId", "at"])
    .index("by_actor", ["actorId", "at"]),

  userPreferences: defineTable({
    userId: v.id("users"),
    theme: themeValidator,
    palette: paletteValidator,
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  userStudyState: defineTable({
    userId: v.id("users"),
    current: v.union(locationValidator, v.null()),
    byAula: v.record(v.string(), v.number()),
    bySubject: v.record(v.string(), locationValidator),
    last: v.record(v.string(), v.object({ aula: v.string(), n: v.number() })),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  /**
   * Projeção do estado atual de cada questão para o usuário. O histórico
   * completo fica em `answerAttempts`; "responder de novo" ou "zerar a aula"
   * apenas desativa a projeção (active=false), sem apagar tentativas.
   */
  userQuestionProgress: defineTable({
    userId: v.id("users"),
    questionId: v.string(),
    subject: v.string(),
    aula: v.string(),
    n: v.number(),
    active: v.boolean(),
    choice: choiceValidator,
    correct: nullableBoolean,
    scorable: v.boolean(),
    revealed: v.boolean(),
    answeredAt: v.number(),
    stateAt: v.number(),
    latestAttemptKey: v.optional(v.string()),
    clearedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user_question", ["userId", "questionId"])
    .index("by_user_active", ["userId", "active"])
    .index("by_user_lesson", ["userId", "subject", "aula"]),

  /**
   * Marca o maior instante de "zerar aula" por usuário/aula. Impede que uma
   * tentativa antiga, sincronizada depois, ressuscite a projeção atual. O
   * histórico de tentativas é preservado de qualquer forma.
   */
  userLessonStates: defineTable({
    userId: v.id("users"),
    subject: v.string(),
    aula: v.string(),
    clearedAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user_lesson", ["userId", "subject", "aula"]),

  answerAttempts: defineTable({
    userId: v.id("users"),
    attemptKey: v.string(),
    questionId: v.string(),
    subject: v.string(),
    aula: v.string(),
    n: v.number(),
    choice: choiceValidator,
    correct: nullableBoolean,
    scorable: v.boolean(),
    revealed: v.boolean(),
    answeredAt: v.number(),
    recordedAt: v.number(),
    source: attemptSourceValidator,
    simulationId: v.optional(v.id("simulations")),
  })
    .index("by_user_attempt", ["userId", "attemptKey"])
    .index("by_user_answered", ["userId", "answeredAt"])
    .index("by_user_question", ["userId", "questionId", "answeredAt"])
    .index("by_simulation", ["simulationId", "answeredAt"]),

  simulations: defineTable({
    userId: v.id("users"),
    title: v.optional(v.string()),
    status: v.union(
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("abandoned"),
    ),
    questionIds: v.array(v.string()),
    questionCount: v.number(),
    answeredCount: v.number(),
    correctCount: v.number(),
    wrongCount: v.number(),
    startedAt: v.number(),
    durationMinutes: v.optional(v.number()),
    deadlineAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user_started", ["userId", "startedAt"])
    .index("by_user_status", ["userId", "status"]),

  simulationAnswers: defineTable({
    simulationId: v.id("simulations"),
    userId: v.id("users"),
    questionId: v.string(),
    order: v.number(),
    choice: choiceValidator,
    correct: nullableBoolean,
    answeredAt: v.number(),
    latestAttemptKey: v.string(),
    updatedAt: v.number(),
  })
    .index("by_simulation_question", ["simulationId", "questionId"])
    .index("by_simulation_order", ["simulationId", "order"]),
});
