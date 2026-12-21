// Which groups one post goes to on one day. Safe to import on both sides.
import { GROUPS, type Group } from "./post-groups";
import { QD_COLUMNS } from "./qd-columns";

const weekday = (day: string) => new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** A course goes to its two groups of the day. Each Quizzy Dock column has one group, interview groups first served by the interview columns. */
export function groupsFor(app: string, day: string): Group[] {
  const today = GROUPS[weekday(day)] ?? {};
  if (!Object.hasOwn(QD_COLUMNS, app)) return today[app] ?? [];
  const columns = Object.keys(QD_COLUMNS);
  const interview = columns.filter((c) => QD_COLUMNS[c].type === "interview");
  const groups = [...(today.quizzydock ?? [])];
  const assigned: Record<string, Group> = {};
  for (const column of interview) {
    const at = groups.findIndex((g) => g.topic === "Interview questions");
    if (at >= 0) assigned[column] = groups.splice(at, 1)[0];
  }
  for (const column of columns) if (!assigned[column] && groups.length) assigned[column] = groups.shift()!;
  return assigned[app] ? [assigned[app]] : [];
}

/** The only subjects a Quizzy Dock column may post that day; undefined (any) is for a general coding group. */
export function subjectsFor(app: string, day: string): string[] | undefined {
  const subjects = groupsFor(app, day)[0]?.subjects;
  return subjects?.length ? subjects : undefined;
}
