// JSON for the social post screens. Loaded only by the Vite dev server (see plugin.ts), never built.
import { groupsFor } from "../post-day-groups";
import { QD_COLUMNS } from "../qd-columns";
import { COURSES } from "../social-courses";
import { approve, approveDays, countWaiting, fillDays, readBatch, replace } from "./post-store";
import { isQd, qdQuestion } from "./qd";
import { saveImages, saveVideo } from "./save-images";
import { getQuestion, weekDays } from "./social";

// in the order the two tables show them
const APPS = [...Object.keys(COURSES), ...Object.keys(QD_COLUMNS)];

export class NotFound extends Error {}

const weekOf = (v: unknown) => Math.min(3, Math.max(0, Number(v) || 0));

async function batch(week: number) {
  const days = weekDays(week);
  const rows = await readBatch();
  const groups = Object.fromEntries(days.flatMap((d) => APPS.map((a) => [`${d}|${a}`, groupsFor(a, d)])));
  return { days, batch: rows, groups };
}

async function question(app: string, id: string, kind: string, key: string) {
  const qd = isQd(app);
  if (!qd && !COURSES[app]) throw new NotFound("Unknown course");
  const data = qd ? null : await getQuestion(app, kind === "pyq" ? "pyq" : "test", id);
  const quiz = qd ? await qdQuestion(id) : null;
  if (!data && !quiz) throw new NotFound("Question not found, or the course server did not answer.");
  const slot = key ? (await readBatch())[key] : undefined;
  const inBatch = slot && slot.id === id ? slot : null;
  return { data, quiz, slot: inBatch, waiting: inBatch ? await countWaiting(app) : 0, groups: inBatch ? groupsFor(app, key.split("|")[0]) : [] };
}

/** `path` is what follows /social-api/. */
export async function handle(method: string, path: string, query: URLSearchParams, body: Record<string, unknown>) {
  if (method === "GET" && path === "batch") return batch(weekOf(query.get("week")));
  if (method === "GET" && path === "question") return question(query.get("app") ?? "", query.get("id") ?? "", query.get("kind") ?? "", query.get("key") ?? "");
  if (method !== "POST") throw new NotFound("Unknown address");

  if (path === "save-images") return { folder: await saveImages(String(body.app), String(body.day), String(body.topic ?? ""), body.images) };
  if (path === "save-video") return { folder: await saveVideo(String(body.app), String(body.day), String(body.topic ?? ""), body.images) };
  const week = weekOf(body.week);
  const key = String(body.key ?? "");
  const [day, app] = key.split("|");
  if (path === "fill") await fillDays(weekDays(week), APPS);
  else if (path === "approve-week") await approveDays(weekDays(week));
  else if (path === "approve") {
    await approve(app, day, String(body.id));
    // the next one waiting in this week: down the day, then the following days
    const rows = await readBatch();
    const keys = weekDays(week).flatMap((d) => APPS.map((a) => `${d}|${a}`));
    const from = keys.indexOf(key) + 1;
    const next = [...keys.slice(from), ...keys.slice(0, from)].find((k) => rows[k]?.status === "review");
    return { next: next ? { app: next.split("|")[1], id: rows[next].id, key: next } : null };
  } else if (path === "replace") {
    if (!APPS.includes(app)) throw new NotFound("Unknown course");
    return { id: await replace(app, day, String(body.id)) };
  } else throw new NotFound("Unknown address");
  return {};
}
