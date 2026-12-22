// Social posts, server side: the calls to the local course servers.
import { COURSES, type PostData } from "../social-courses";

const baseUrl = (app: string) => process.env[`SOCIAL_BASE_${app.toUpperCase()}`] || COURSES[app].base;

export async function backend<T>(app: string, pathAndQuery: string): Promise<T | null> {
  const res = await fetch(`${baseUrl(app)}/api/social${pathAndQuery}`, {
    headers: { "X-Social-Key": process.env.POST_SOCIAL_KEY! },
    cache: "no-store",
  }).catch(() => null);
  if (!res || !res.ok) return null;
  return (await res.json()).data as T;
}

export async function getQuestion(app: string, kind: string, id: string): Promise<PostData | null> {
  if (!COURSES[app] || !["test", "pyq"].includes(kind) || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  const data = await backend<PostData>(app, `/question/${kind}/${id}`);
  if (!data) return null;
  return { ...data, resourceUrl: `${COURSES[app].base}/resources-data/${app}/${data.resources_directory}` };
}

/** Posting days (Sunday to Friday; Saturday is off) of one week, counted from today in India. */
export function weekDays(week: number): string[] {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const days: string[] = [];
  const d = new Date(`${today}T00:00:00Z`);
  while (days.length < (week + 1) * 6) {
    if (d.getUTCDay() !== 6) days.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days.slice(week * 6);
}
