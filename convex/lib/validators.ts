import { v, type Infer } from "convex/values";

export const roleValidator = v.union(v.literal("student"), v.literal("admin"));
export const themeValidator = v.union(v.literal("light"), v.literal("dark"));
export const paletteValidator = v.union(
  v.literal("blue"),
  v.literal("graphite"),
  v.literal("emerald"),
);

export const preferencesValidator = v.object({
  theme: themeValidator,
  palette: paletteValidator,
});

export const locationValidator = v.object({
  subject: v.string(),
  aula: v.string(),
  n: v.number(),
});

export const studyStateValidator = v.object({
  current: v.union(locationValidator, v.null()),
  byAula: v.record(v.string(), v.number()),
  bySubject: v.record(v.string(), locationValidator),
  last: v.record(v.string(), v.object({ aula: v.string(), n: v.number() })),
});

export type StudyState = Infer<typeof studyStateValidator>;
export type Preferences = Infer<typeof preferencesValidator>;
export type Location = Infer<typeof locationValidator>;

export const storedPreferencesValidator = v.object({
  theme: themeValidator,
  palette: paletteValidator,
});

export const choiceValidator = v.union(v.string(), v.null());
export const nullableBoolean = v.union(v.boolean(), v.null());

export const attemptSourceValidator = v.union(
  v.literal("web"),
  v.literal("migration"),
  v.literal("simulation"),
);

export const progressOpValidator = v.union(
  v.object({
    kind: v.literal("attempt"),
    key: v.string(),
    attemptKey: v.string(),
    questionId: v.string(),
    choice: choiceValidator,
    revealed: v.boolean(),
    answeredAt: v.number(),
    source: v.optional(attemptSourceValidator),
  }),
  v.object({
    kind: v.literal("clearQuestion"),
    key: v.string(),
    questionId: v.string(),
    at: v.number(),
  }),
  v.object({
    kind: v.literal("clearLesson"),
    key: v.string(),
    subject: v.string(),
    aula: v.string(),
    at: v.number(),
  }),
);

export const archivedQuestionPageValidator = v.object({
  page: v.array(v.string()),
  isDone: v.boolean(),
  continueCursor: v.string(),
});

export const currentAnswerValidator = v.object({
  questionId: v.string(),
  choice: choiceValidator,
  correct: nullableBoolean,
  scorable: v.boolean(),
  revealed: v.boolean(),
  answeredAt: v.number(),
  latestAttemptKey: v.optional(v.string()),
});

export const progressPageValidator = v.object({
  page: v.array(currentAnswerValidator),
  isDone: v.boolean(),
  continueCursor: v.string(),
});

export const attemptHistoryItemValidator = v.object({
  id: v.string(),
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
});

export const simulationSummaryValidator = v.object({
  simulationId: v.id("simulations"),
  title: v.optional(v.string()),
  status: v.union(
    v.literal("in_progress"),
    v.literal("completed"),
    v.literal("abandoned"),
  ),
  questionCount: v.number(),
  answeredCount: v.number(),
  correctCount: v.number(),
  wrongCount: v.number(),
  startedAt: v.number(),
  durationMinutes: v.optional(v.number()),
  deadlineAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
});

export const simulationAnswerValidator = v.object({
  questionId: v.string(),
  order: v.number(),
  choice: choiceValidator,
  correct: nullableBoolean,
  answeredAt: v.number(),
  updatedAt: v.number(),
});
