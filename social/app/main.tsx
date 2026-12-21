// The social post screens: the week's two tables, one question with its images, one image at full size.
import { StrictMode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Group } from "../post-groups";
import { QD_COLUMNS, type QdData } from "../qd-columns";
import { COURSES, type PostData } from "../social-courses";
import { caption, comment } from "../post-text";
import CopyBox from "./copy-box";
import GroupLinks from "./group-links";
import PostFull from "./post-full";
import PostPreview from "./post-preview";

type Rows = Record<string, { id: string; status: "review" | "approved" }>;
interface Batch { days: string[]; batch: Rows; groups: Record<string, Group[]> }
interface Question { data: PostData | null; quiz: QdData | null; slot: Rows[string] | null; waiting: number; groups: Group[] }

async function call<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`/social-api/${path}`, body ? { method: "POST", headers: { "x-social": "1" }, body: JSON.stringify(body) } : undefined);
  const value = await res.json();
  if (!res.ok) throw new Error(value.error);
  return value as T;
}

const dayName = (d: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

const pill: React.CSSProperties = { display: "block", borderRadius: 10, padding: "14px 6px", textAlign: "center", fontSize: 14, fontWeight: 700, textDecoration: "none" };
const button: React.CSSProperties = { borderRadius: 12, padding: "12px 18px", fontSize: 15, fontWeight: 700, border: 0, cursor: "pointer" };

const link = (app: string, id: string, key: string, week: number) => `#/q/${app}/${id}?key=${encodeURIComponent(key)}&week=${week}`;

/** Loads `path`; `run` does one change, shows its error, and loads again. */
function useLoad<T>(path: string) {
  const [value, setValue] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => call<T>(path).then(setValue, (e: Error) => setError(e.message)), [path]);
  useEffect(() => {
    setValue(null);
    setError("");
    load();
  }, [load]);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { value, error, busy, run };
}

const Problem = ({ text }: { text: string }) => (text ? <p role="alert" style={{ color: "#8e1c1c", fontWeight: 700 }}>{text}</p> : null);

function Table({ title, columns, week, data }: { title: string; columns: string[][]; week: number; data: Batch }) {
  return (
    <section style={{ background: "#fff", borderRadius: 18, padding: 16, overflowX: "auto" }}>
      <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>{title}</h2>
      <div style={{ display: "grid", gridTemplateColumns: `120px repeat(${columns.length}, minmax(100px, 1fr))`, gap: 8, alignItems: "center", minWidth: 900 }}>
        <div />
        {columns.map(([a, label]) => (
          <div key={a} style={{ fontSize: 14, fontWeight: 800, textAlign: "center" }}>{label}</div>
        ))}
        {data.days.map((d) => (
          <div key={d} style={{ display: "contents" }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{dayName(d)}</div>
            {columns.map(([a]) => {
              const key = `${d}|${a}`;
              const slot = data.batch[key];
              const ok = slot?.status === "approved";
              return (
                <div key={a} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {slot ? (
                    <a href={link(a, slot.id, key, week)} style={{ ...pill, background: ok ? "#dff0e0" : "#fdefc8", color: ok ? "#1b5e20" : "#6b4700" }}>
                      {ok ? "Approved" : "To review"}
                    </a>
                  ) : (
                    <span style={{ ...pill, background: "#f0f1f5", color: "#6b7280" }}>Empty</span>
                  )}
                  <GroupLinks groups={data.groups[key] ?? []} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function Week({ week }: { week: number }) {
  const { value, error, busy, run } = useLoad<Batch>(`batch?week=${week}`);
  return (
    <div style={{ maxWidth: 1340, margin: "0 auto", padding: "20px", display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>Posts for the next four weeks</h1>
          <p style={{ margin: "4px 0 0", color: "#4f566b" }}>Open a cell to see its images, then approve it or go to the next question.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button disabled={busy} onClick={() => run(() => call("fill", { week }))} style={{ ...button, background: "#fff", color: "#161c26" }}>
            {busy ? "Working…" : "Pick questions"}
          </button>
          <button disabled={busy} onClick={() => run(() => call("approve-week", { week }))} style={{ ...button, background: "#1668c4", color: "#fff" }}>Approve week</button>
        </div>
      </div>
      <nav style={{ display: "flex", gap: 8 }}>
        {[0, 1, 2, 3].map((w) => (
          <a key={w} href={`#/?week=${w}`} style={{ ...button, background: w === week ? "#161c26" : "#fff", color: w === week ? "#fff" : "#161c26", textDecoration: "none" }}>
            Week {w + 1}
          </a>
        ))}
      </nav>
      <Problem text={error} />
      {value ? (
        <>
          <Table title="Entrance courses" columns={Object.entries(COURSES).map(([a, c]) => [a, c.label])} week={week} data={value} />
          <Table title="Quizzy Dock" columns={Object.entries(QD_COLUMNS).map(([a, c]) => [a, c.label])} week={week} data={value} />
        </>
      ) : null}
    </div>
  );
}

function One({ app, id, params }: { app: string; id: string; params: URLSearchParams }) {
  const key = params.get("key") ?? "";
  const week = Number(params.get("week")) || 0;
  const kind = params.get("kind") === "pyq" ? "pyq" : "test";
  const { value, error, busy, run } = useLoad<Question>(`question?${new URLSearchParams({ app, id, key, kind })}`);

  const approve = () =>
    run(async () => {
      const { next } = await call<{ next: { app: string; id: string; key: string } | null }>("approve", { key, id, week });
      location.hash = next ? link(next.app, next.id, next.key, week) : `#/?week=${week}`;
    });
  const replace = () =>
    run(async () => {
      const kept = await call<{ id: string }>("replace", { key, id, week });
      location.hash = link(app, kept.id, key, week);
    });

  const back = <a href={`#/?week=${week}`} style={{ color: "#1668c4", fontWeight: 700 }}>All posts</a>;
  if (!value) return <div style={{ padding: 20 }}>{back}<Problem text={error} />{error ? null : <p>Loading…</p>}</div>;
  const { data, quiz, slot, waiting, groups } = value;
  const title = quiz ? ["Quizzy Dock", QD_COLUMNS[app].label, quiz.subject, quiz.topic] : [COURSES[app].label, data!.subject, data!.chapter];
  return (
    <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 16 }}>
      {back}
      <h1 style={{ margin: 0, fontSize: 24 }}>{title.filter(Boolean).join(" · ")}</h1>
      <Problem text={error} />
      {slot ? (
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <strong>{key.split("|")[0]}: {slot.status === "approved" ? "Approved" : "To review"}</strong>
          <button disabled={busy} onClick={approve} style={{ ...button, background: "#1668c4", color: "#fff" }}>Approve</button>
          <button disabled={busy} onClick={replace} style={{ ...button, background: "#fff", color: "#161c26" }}>Next question</button>
          <span style={{ color: "#4f566b" }}>{waiting} more in the {quiz ? `Quizzy Dock ${QD_COLUMNS[app].label}` : COURSES[app].label} queue</span>
        </div>
      ) : null}
      {/* the images first; what gets pasted sits beside them (below, in a narrow window) */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 640px", minWidth: 0 }}>
          <PostPreview key={id} day={key.split("|")[0] || new Date().toLocaleDateString("en-CA")} app={app} data={data} quiz={quiz} query={kind === "pyq" ? "?kind=pyq" : ""} />
        </div>
        <aside style={{ flex: "0 1 360px", display: "flex", flexDirection: "column", gap: 14, position: "sticky", top: 16 }}>
          {slot ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <strong>Post in these groups</strong>
              <GroupLinks named groups={groups} />
            </div>
          ) : null}
          <CopyBox key={`c${id}`} title="Caption (with the photos)" text={caption(app, data, quiz)} />
          <CopyBox key={`m${id}`} title="Comment (after posting)" text={comment(app)} />
        </aside>
      </div>
    </div>
  );
}

function Full({ app, id, n, params }: { app: string; id: string; n: number; params: URLSearchParams }) {
  const { value, error } = useLoad<Question>(`question?${new URLSearchParams({ app, id, kind: params.get("kind") ?? "" })}`);
  if (!value) return <Problem text={error} />;
  return <PostFull app={app} data={value.data ?? undefined} quiz={value.quiz ?? undefined} n={n} />;
}

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const changed = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener("hashchange", changed);
    return () => removeEventListener("hashchange", changed);
  }, []);
  const [route, query] = hash.replace(/^#\/?/, "").split("?");
  const params = new URLSearchParams(query);
  const [page, app, id, n] = route.split("/");
  if (page === "q") return <One key={hash} app={app} id={id} params={params} />;
  if (page === "full") return <Full app={app} id={id} n={Number(n)} params={params} />;
  return <Week week={Math.min(3, Math.max(0, Number(params.get("week")) || 0))} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
