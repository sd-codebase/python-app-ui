// Quizzy Dock questions, read from its public addresses. Server only.
// A question id is type_topic_question, so the queue keeps nothing but ids.
import { QD_COLUMNS, type QdData, type QdType } from "../qd-columns";

const BASE = process.env.QD_BASE || "https://www.quizzydock.com";

interface Topic { id: string; subject: string; topic: string }
interface Raw { _id: string; question: string; options?: string[]; correct_answer?: number; output?: string; answer?: string; explanation: string }

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store", signal: AbortSignal.timeout(20000) }).catch(() => null);
  return res?.ok ? ((await res.json()) as T) : null;
}

let cache: { at: number; topics: Promise<Topic[]> } | undefined;

/** Every sub-topic of every active subject, remembered for an hour. */
function topics(): Promise<Topic[]> {
  if (cache && Date.now() - cache.at < 3600_000) return cache.topics;
  const load = async () => {
    const subjects = (await get<{ data: { name: string; shortName: string; status?: string }[] }>("/api/subjects"))?.data ?? [];
    const lists = await Promise.all(
      subjects
        .filter((s) => s.status !== "inactive")
        .map(async (s) => {
          const tree = await get<{ topics?: Tree; data?: { topics?: Tree } }>(`/api/subjects/by-shortname?shortname=${encodeURIComponent(s.shortName)}`);
          return (tree?.topics ?? tree?.data?.topics ?? []).flatMap((t) => t.subtopics.map((st) => ({ id: st.id, subject: s.name, topic: st.name })));
        }),
    );
    const all = lists.flat();
    if (!all.length) throw new Error("Quizzy Dock did not answer");
    return all;
  };
  cache = { at: Date.now(), topics: load() };
  cache.topics.catch(() => (cache = undefined));
  return cache.topics;
}
type Tree = { subtopics: { id: string; name: string }[] }[];

const questions = async (type: QdType, topic: string) => (await get<{ data: Raw[] }>(`/api/questions/${type}?topicId=${topic}`))?.data ?? [];

const lines = (s: string) => s.trim().split("\n").length;
const plain = (s: string) => !/!\[|<img|<table|^\s*\|.*\|/m.test(s);

/** Short enough to read on a phone picture. */
function fits(type: QdType, q: Raw): boolean {
  if (!q.question || !plain(q.question) || !plain(q.explanation ?? "")) return false;
  if (type === "mcq")
    return q.question.length <= 260 && lines(q.question) <= 10 && q.options?.length === 4 && q.options.every((o) => typeof o === "string" && o.length <= 90) && q.options[q.correct_answer ?? -1] !== undefined;
  if (type === "output") return q.question.length <= 520 && lines(q.question) <= 18 && !!q.output && lines(q.output) <= 10 && (q.explanation?.length ?? 0) <= 300;
  return q.question.length <= 150 && !!q.answer && q.answer.length <= 900 && plain(q.answer);
}

const shuffle = <T>(list: T[]) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

/** Up to `count` new ids of one type, taking the subjects in turn and a different sub-topic each time. */
export async function qdPick(type: QdType, count: number, had: Set<string>, subjects?: string[]): Promise<string[]> {
  const bySubject = new Map<string, Topic[]>();
  for (const t of shuffle((await topics()).filter((t) => !subjects || subjects.includes(t.subject)))) bySubject.set(t.subject, [...(bySubject.get(t.subject) ?? []), t]);
  const lists = shuffle([...bySubject.values()]);
  const order: Topic[] = [];
  for (let i = 0; lists.some((l) => l[i]); i++) for (const l of lists) if (l[i]) order.push(l[i]);

  const picked: string[] = [];
  for (let at = 0; at < order.length && picked.length < count; ) {
    const group = order.slice(at, at + Math.min(10, count - picked.length));
    at += group.length;
    const found = await Promise.all(
      group.map(async (t) => shuffle((await questions(type, t.id)).filter((q) => fits(type, q)).map((q) => `${type}_${t.id}_${q._id}`)).find((id) => !had.has(id))),
    );
    for (const id of found) if (id) picked.push(id);
  }
  return picked;
}

/** The first of these ids whose subject is one of `subjects`. */
export async function qdFirstOf(ids: string[], subjects: string[]): Promise<string | undefined> {
  const subject = new Map((await topics()).map((t) => [t.id, t.subject]));
  return ids.find((id) => subjects.includes(subject.get(id.split("_")[1]) ?? ""));
}

export async function qdQuestion(id: string): Promise<QdData | null> {
  const m = /^(mcq|output|interview)_([a-zA-Z0-9-]+)_([a-f0-9]{24})$/.exec(id);
  if (!m) return null;
  const [, type, topicId, qid] = m as unknown as [string, QdType, string, string];
  const [list, all] = await Promise.all([questions(type, topicId), topics()]);
  const q = list.find((x) => x._id === qid);
  if (!q) return null;
  const where = all.find((t) => t.id === topicId);
  return { id, type, subject: where?.subject ?? "", topic: where?.topic ?? "", question: q.question, options: q.options, correct: q.correct_answer, output: q.output, answer: q.answer, explanation: q.explanation };
}

export const isQd = (app: string) => Object.hasOwn(QD_COLUMNS, app);
