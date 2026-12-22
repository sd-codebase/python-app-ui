// Quizzy Dock posts: seven a day, one per column. Safe to import on both sides.
export type QdType = "mcq" | "output" | "interview";

export const QD_COLUMNS: Record<string, { type: QdType; label: string }> = {
  qdmcq1: { type: "mcq", label: "MCQ 1" },
  qdmcq2: { type: "mcq", label: "MCQ 2" },
  qdmcq3: { type: "mcq", label: "MCQ 3" },
  qdout1: { type: "output", label: "Output 1" },
  qdout2: { type: "output", label: "Output 2" },
  qdint1: { type: "interview", label: "Interview 1" },
  qdint2: { type: "interview", label: "Interview 2" },
};

export interface QdData {
  id: string;
  type: QdType;
  subject: string;
  topic: string;
  question: string;
  options?: string[];
  correct?: number;
  output?: string;
  answer?: string;
  explanation: string;
}
