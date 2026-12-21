export interface Course {
  label: string;
  color: string;
  base: string;
  marathi?: boolean;
}

export const COURSES: Record<string, Course> = {
  neet: { label: "NEET", color: "388e3c", base: "https://neet.entrancemocktest.in" },
  jeemains: { label: "JEE Main", color: "1976d2", base: "https://jeemain.entrancemocktest.in" },
  jeeadvanced: { label: "JEE Advanced", color: "7b1fa2", base: "https://jeeadvanced.entrancemocktest.in" },
  mhtcetpcm: { label: "MHT-CET Engineering", color: "00838f", base: "https://mhtcetpcm.entrancemocktest.in" },
  mhtcetpcb: { label: "MHT-CET Medical", color: "ad1457", base: "https://mhtcetpcb.entrancemocktest.in" },
  mpscgs: { label: "MPSC", color: "e65100", base: "https://mpscgs.entrancemocktest.in", marathi: true },
  policebharti: { label: "पोलीस भरती", color: "7a5c2e", base: "https://policebharti.entrancemocktest.in", marathi: true },
};

export interface PostData {
  id: string;
  question: string;
  options: Record<string, unknown>;
  paragraph: { content: string } | null;
  solution: string | null;
  answer: string;
  subject: string | null;
  chapter: string | null;
  pyo: string | null;
  answer_note?: { kind: "dispute" | "no_key"; answer_key: string | null; model_answer: string } | null;
  resources_directory: string | null;
  resourceUrl: string;
}
