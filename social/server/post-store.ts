// Which questions are lined up, planned, approved or dropped: collection `post_queue` in the web database.
// Only question ids are kept here; the questions stay in each course's own database.
import { MongoClient, type Collection } from "mongodb";
import { subjectsFor } from "../post-day-groups";
import { isQd, qdFirstOf, qdPick } from "./qd";
import { QD_COLUMNS } from "../qd-columns";
import { backend } from "./social";

/** One question of one course. It stays here for good, so it is never offered twice. */
interface Entry {
  _id: string; // app:questionId
  app: string;
  qid: string;
  order: number;
  status: "queued" | "review" | "approved" | "skipped";
  day?: string; // YYYY-MM-DD it is planned for
}

export type Batch = Record<string, { id: string; status: "review" | "approved" }>; // key: YYYY-MM-DD|app

const QUEUE_SIZE = 2000; // every course question is an MCQ

const g = globalThis as unknown as { _postMongo?: Promise<Collection<Entry>> };

// The local database on this computer.
function queue(): Promise<Collection<Entry>> {
  const url = process.env.POST_MONGODB_URL;
  if (!url) throw new Error("POST_MONGODB_URL is not set");
  g._postMongo ??= new MongoClient(url, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 }).connect().then(async (client) => {
    const c = client.db().collection<Entry>("post_queue");
    await c.createIndex({ app: 1, status: 1, order: 1 });
    await c.createIndex({ day: 1, app: 1 }, { unique: true, partialFilterExpression: { day: { $exists: true } } });
    return c;
  });
  g._postMongo.catch(() => (g._postMongo = undefined));
  return g._postMongo;
}

// One change at a time (one dev server).
let last: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(work: () => Promise<T>): Promise<T> {
  const run = last.then(work);
  last = run.catch(() => {});
  return run;
}

// Quizzy Dock's line for each type, shared by that type's columns.
const QD_PER_TYPE = { mcq: 2000, output: 1000, interview: 1000 };

const qdHad = async (c: Collection<Entry>) =>
  new Set((await c.find({ app: { $in: Object.keys(QD_COLUMNS) } }, { projection: { qid: 1 } }).toArray()).map((e) => e.qid));

/** Only what is needed right now, so the page answers quickly; topUpQd builds the long line behind it. */
async function refillQd(c: Collection<Entry>, app: string, needed: number) {
  const waiting = await c.countDocuments({ app, status: "queued" });
  if (waiting >= needed) return;
  await add(c, app, await qdPick(QD_COLUMNS[app].type, needed - waiting, await qdHad(c)));
}

let toppingUp = false;

/** Runs in the background, a hundred at a time. A column is filled again once it is under three quarters. */
async function topUpQd(c: Collection<Entry>) {
  if (toppingUp) return;
  toppingUp = true;
  try {
    for (const [app, { type }] of Object.entries(QD_COLUMNS)) {
      const target = Math.ceil(QD_PER_TYPE[type] / Object.values(QD_COLUMNS).filter((q) => q.type === type).length);
      let waiting = await c.countDocuments({ app, status: "queued" });
      if (waiting >= target * 0.75) continue;
      while (waiting < target) {
        const ids = await qdPick(type, Math.min(100, target - waiting), await qdHad(c));
        if (!ids.length) break;
        await oneAtATime(async () => {
          const had = await qdHad(c); // another column may have taken one meanwhile
          await add(c, app, ids.filter((id) => !had.has(id)));
        });
        waiting = await c.countDocuments({ app, status: "queued" });
      }
    }
  } finally {
    toppingUp = false;
  }
}

async function add(c: Collection<Entry>, app: string, ids: string[]) {
  if (!ids.length) return;
  const end = (await c.find({ app }).sort({ order: -1 }).limit(1).next())?.order ?? 0;
  await c.insertMany(ids.map((qid, i): Entry => ({ _id: `${app}:${qid}`, app, qid, order: end + i + 1, status: "queued" })));
}

/** Tops the course's line up to QUEUE_SIZE with ids it has never had, including newly added questions. */
async function refill(c: Collection<Entry>, app: string, needed: number) {
  if (isQd(app)) return refillQd(c, app, needed);
  const waiting = await c.countDocuments({ app, status: "queued" });
  if (waiting >= needed && waiting >= QUEUE_SIZE / 2) return;
  const had = new Set((await c.find({ app }, { projection: { qid: 1 } }).toArray()).map((e) => e.qid));
  const data = await backend<{ ids: string[] }>(app, `/queue?count=${QUEUE_SIZE}`);
  const fresh = (data?.ids ?? []).filter((id) => !had.has(id)).slice(0, QUEUE_SIZE - waiting);
  await add(c, app, fresh);
}

const take = (c: Collection<Entry>, filter: object, day: string) =>
  c.findOneAndUpdate({ ...filter, status: "queued" }, { $set: { status: "review", day } }, { sort: { order: 1 }, returnDocument: "after" });

/** The next question in line. A Quizzy Dock column takes the next one that suits that day's group. */
async function claim(c: Collection<Entry>, app: string, day: string) {
  const subjects = isQd(app) ? subjectsFor(app, day) : undefined;
  if (!subjects) return take(c, { app }, day);
  const line = async () => (await c.find({ app, status: "queued" }).sort({ order: 1 }).toArray()).map((e) => e.qid);
  let qid = await qdFirstOf(await line(), subjects);
  if (!qid) {
    await add(c, app, await qdPick(QD_COLUMNS[app].type, 1, await qdHad(c), subjects));
    qid = await qdFirstOf(await line(), subjects);
  }
  return qid ? take(c, { app, qid }, day) : null;
}

export async function readBatch(): Promise<Batch> {
  const rows = await (await queue()).find({ day: { $exists: true } }).toArray();
  return Object.fromEntries(rows.map((e) => [`${e.day}|${e.app}`, { id: e.qid, status: e.status as "review" | "approved" }]));
}

export const countWaiting = async (app: string) => (await queue()).countDocuments({ app, status: "queued" });

/** Gives every empty day of every course the next question in line. */
export function fillDays(days: string[], apps: string[]) {
  return oneAtATime(async () => {
    const c = await queue();
    const fill = async (app: string) => {
        const taken = new Set((await c.find({ app, day: { $in: days } }).toArray()).map((e) => e.day));
        const empty = days.filter((d) => !taken.has(d));
        if (!empty.length && isQd(app)) return;
        await refill(c, app, empty.length);
        for (const day of empty) await claim(c, app, day);
    };
    // one course at a time: all of them together is what overloaded the live server
    for (const app of apps.filter((a) => !isQd(a))) await fill(app);
    // one column after another, so two columns never pick the same question
    for (const app of apps.filter(isQd)) await fill(app);
    if (apps.some(isQd)) void topUpQd(c).catch((e) => console.error("Quizzy Dock queue:", e.message));
  });
}

export async function approve(app: string, day: string, qid: string) {
  await (await queue()).updateOne({ app, day, qid }, { $set: { status: "approved" } });
}

export async function approveDays(days: string[]) {
  await (await queue()).updateMany({ day: { $in: days } }, { $set: { status: "approved" } });
}

/** Drops the question shown for good and puts the next one in its place. Returns the id now planned. */
export function replace(app: string, day: string, qid: string): Promise<string> {
  return oneAtATime(async () => {
    const c = await queue();
    const current = await c.findOne({ app, day });
    // a second click from an already replaced page must not burn another question
    if (!current || current.qid !== qid) return current?.qid ?? qid;
    await refill(c, app, 1);
    if (!(await c.countDocuments({ app, status: "queued" }))) return qid;
    await c.updateOne({ _id: current._id }, { $set: { status: "skipped" }, $unset: { day: "" } });
    return (await claim(c, app, day))?.qid ?? qid;
  });
}
