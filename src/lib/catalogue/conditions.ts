export type Condition = "neuf" | "tres_bon" | "bon" | "correct";

export const CONDITION_LABELS: Record<Condition, string> = {
  neuf: "Neuf",
  tres_bon: "Très bon état",
  bon: "Bon état",
  correct: "État correct",
};
