
import { useEffect, useRef, useState } from "react";
import type { PostData } from "../social-courses";
import { toPng } from "html-to-image";
import PostImage, { screensOf, type Screen } from "./post-image";
import type { QdData } from "../qd-columns";
import QdImage, { qdScreens } from "./qd-image";

const SCALE = 0.28;
const BUTTON = { borderRadius: 12, padding: "12px 18px", fontSize: 15, fontWeight: 700, border: 0, cursor: "pointer", background: "#161c26", color: "#fff" } as const;
const LABEL: Record<Screen, string> = { question: "Question", concept: "Concept and given", answer: "Solution and answer", whynot: "Why not the others", app: "App and website" };

const QD_LABEL = { question: "Question", answer: "Answer", more: "Answer, continued", app: "App" };

function Card({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tooLong, setTooLong] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const check = () => setTooLong(!!el.querySelector("[data-too-long]"));
    const observer = new MutationObserver(check);
    observer.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-too-long"] });
    check();
    return () => observer.disconnect();
  }, []);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div ref={ref} style={{ width: 1080 * SCALE, height: 1920 * SCALE, overflow: "hidden", borderRadius: 14 }}>
        <div style={{ transform: `scale(${SCALE})`, transformOrigin: "top left", width: 1080, height: 1920 }}>
          {children}
        </div>
      </div>
      <a href={href} target="_blank" style={{ fontWeight: 700, color: "#1668c4" }}>
        {label} (full size)
      </a>
      {tooLong ? <span role="alert" style={{ color: "#8e1c1c", fontWeight: 700 }}>Too long to fit. Press Next question.</span> : null}
    </div>
  );
}

function Cards({ app, data, quiz, query, day }: { app: string; data: PostData | null; quiz: QdData | null; query: string; day: string }) {
  const images: [Screen | keyof typeof QD_LABEL, string, React.ReactNode][] = quiz
    ? qdScreens(quiz).map((s) => [s, QD_LABEL[s], <QdImage key={s} data={quiz} screen={s} />])
    : screensOf(data!).map((s) => [s, LABEL[s], <PostImage key={s} app={app} data={data!} screen={s} />]);
  // each image is drawn at its full 1080x1920, whatever size it is shown at
  const all = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState<"" | "images" | "video">("");
  const [saved, setSaved] = useState("");
  const download = async (kind: "images" | "video") => {
    setSaving(kind);
    setSaved("");
    const topic = quiz ? `${quiz.subject} ${quiz.topic}` : `${data!.subject} ${data!.chapter}`;
    try {
      const nodes = Array.from(all.current!.querySelectorAll<HTMLElement>("[data-post-ready]"));
      const files: string[] = [];
      // a video is not swiped, so it leaves that line out
      const filter = (n: HTMLElement) => !(kind === "video" && n.hasAttribute?.("data-swipe"));
      for (const node of nodes) files.push(await toPng(node, { width: 1080, height: 1920, pixelRatio: 1, filter }));
      if (files.length !== images.length) throw new Error("The images are still loading. Try again.");
      const res = await fetch(`/social-api/save-${kind}`, { method: "POST", headers: { "x-social": "1" }, body: JSON.stringify({ app, day, topic, images: files }) });
      const value = await res.json();
      if (!res.ok) throw new Error(value.error);
      setSaved(`Saved in ${value.folder}`);
    } catch (e) {
      setSaved(`Not saved: ${(e as Error).message || "a picture could not be drawn"}`);
    } finally {
      setSaving("");
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
      <div style={{ display: "flex", gap: 10 }}>
        <button type="button" onClick={() => download("images")} disabled={!!saving} style={BUTTON}>
          {saving === "images" ? "Saving…" : `Download ${images.length} images`}
        </button>
        <button type="button" onClick={() => download("video")} disabled={!!saving} style={BUTTON}>
          {saving === "video" ? "Making video…" : "Download video"}
        </button>
      </div>
      {saved ? <span role="status" style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{saved}</span> : null}
    <div ref={all} style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
      {images.map(([key, label, image], i) => (
        <Card key={key} href={`#/full/${app}/${(quiz ?? data!).id}/${i + 1}${query}`} label={`Image ${i + 1}: ${label}`}>
          {image}
        </Card>
      ))}
    </div>
    </div>
  );
}

export default Cards;
