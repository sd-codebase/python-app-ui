
// One 1080x1920 Quizzy Dock image, in the app's own colours: purple gradient with white cards.
import StatusIcons from "./status-icons";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { QdData } from "../qd-columns";
import { AppleMark, Badge, PlayMark } from "./app-card";
import Markdown, { blocksOf } from "./qd-markdown";
import { TITLE_FONT } from "./title-font";

export type QdScreen = "question" | "answer" | "more" | "app";

const BACKGROUND = "linear-gradient(135deg, #0f0a2e, #1a1340 50%, #2d1b52)";
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

/** A long interview answer is shown over two images, split between blocks. */
function answerParts(data: QdData): string[] {
  const answer = data.answer ?? "";
  if (answer.length <= 450 && answer.split("\n").length <= 16) return [answer];
  const blocks = blocksOf(answer);
  if (blocks.length < 2) return [answer];
  let at = 1;
  let size = blocks[0].length;
  while (at < blocks.length - 1 && size < answer.length / 2) size += blocks[at++].length;
  if (/^#{1,4}\s/.test(blocks[at - 1]) && at > 1) at--; // a heading stays with what it introduces
  return [blocks.slice(0, at).join("\n\n"), blocks.slice(at).join("\n\n")];
}

export function qdScreens(data: QdData): QdScreen[] {
  return data.type === "interview" && answerParts(data).length > 1 ? ["question", "answer", "more", "app"] : ["question", "answer", "app"];
}

const TITLE = {
  mcq: { question: "Question of the day", answer: "Answer" },
  output: { question: "Guess the output", answer: "Output" },
  interview: { question: "Interview question", answer: "Answer" },
};

const Card = ({ children, style }: { children: ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: "#fff", color: "#1f2937", borderRadius: 12, padding: 16, ...style }}>{children}</div>
);
const Label = ({ children }: { children: ReactNode }) => (
  <div style={{ color: "#a5b4fc", fontSize: 13, fontWeight: 800, letterSpacing: 0.8, marginBottom: -4 }}>{children}</div>
);

function body(data: QdData, screen: Exclude<QdScreen, "app">): ReactNode {
  if (screen === "question")
    return (
      <>
        <Card style={data.type === "interview" ? { fontSize: 22, lineHeight: 1.45, fontWeight: 700 } : { fontWeight: 600 }}>
          <Markdown text={data.question} />
        </Card>
        {data.type === "mcq"
          ? data.options!.map((o, i) => (
              <Card key={i} style={{ border: "2px solid #e5e7eb", borderRadius: 10, padding: "12px 14px", display: "flex", gap: 12 }}>
                <strong style={{ color: "#4f46e5" }}>{"ABCD"[i]}</strong>
                <Markdown text={o} />
              </Card>
            ))
          : null}
        <div data-swipe style={{ color: "#a5b4fc", textAlign: "center", fontWeight: 700, marginTop: 8 }}>Swipe for the answer</div>
      </>
    );
  const insight = (
    <Card style={{ background: "#e0e7ff" }}>
      <Markdown text={data.explanation} />
    </Card>
  );
  if (data.type === "mcq")
    return (
      <>
        <Card style={{ background: "#d1fae5", border: "2px solid #10b981", color: "#059669", fontWeight: 700, display: "flex", gap: 10 }}>
          <span style={{ flex: "none", whiteSpace: "nowrap" }}>✓ {"ABCD"[data.correct!]}</span>
          <Markdown text={data.options![data.correct!]} />
        </Card>
        <Label>EXPLANATION</Label>
        <Card>
          <Markdown text={data.explanation} />
        </Card>
      </>
    );
  if (data.type === "output")
    return (
      <>
        <Label>OUTPUT</Label>
        <Card>
          <Markdown text={data.output!.includes("```") ? data.output! : "```\n" + data.output + "\n```"} />
        </Card>
        <Label>WHY</Label>
        <Card>
          <Markdown text={data.explanation} />
        </Card>
      </>
    );
  const parts = answerParts(data);
  const part = screen === "more" ? 1 : 0;
  return (
    <>
      <Card>
        <Markdown text={parts[part]} />
      </Card>
      {part === parts.length - 1 ? insight : null}
    </>
  );
}

const VISIBLE_BOTTOM = 848;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.3;

function Phone({ data, screen }: { data: QdData; screen: Exclude<QdScreen, "app"> }) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<"measuring" | "ok" | "tooLong">("measuring");
  useLayoutEffect(() => {
    const el = box.current!;
    let stopped = false;
    const measure = () => {
      if (stopped) return;
      let lo = MIN_ZOOM;
      let hi = MAX_ZOOM;
      el.style.setProperty("zoom", "1");
      const room = VISIBLE_BOTTOM - el.offsetTop;
      const fits = (z: number) => {
        el.style.setProperty("zoom", String(z));
        return el.scrollHeight * z <= room;
      };
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      setFit(fits(lo) ? "ok" : "tooLong");
    };
    document.fonts.ready.then(measure);
    const timer = setTimeout(measure, 400);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [screen, data.id]);

  const title = TITLE[data.type][screen === "question" ? "question" : "answer"];
  return (
    <div data-post-ready={fit === "measuring" ? undefined : "1"} data-too-long={fit === "tooLong" ? "1" : undefined} style={{ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: BACKGROUND, fontFamily: FONT, textAlign: "left" }}>
      <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: TITLE_FONT, fontSize: 80, fontWeight: 800, whiteSpace: "nowrap" }}>{title}</div>
      <div style={{ position: "absolute", left: 125, top: 132, width: 426, height: 898, transform: "scale(1.95)", transformOrigin: "top left", background: "#000", borderRadius: 68, padding: 12, boxSizing: "border-box", boxShadow: "0 0 0 3.5px #c3c6d4, 0 0 0 5px #4a4d5c, 0 14px 44px rgba(0,0,0,0.65)" }}>
        {[[-8, 150, 34], [-8, 212, 64], [-8, 288, 64], [429, 240, 96]].map(([left, top, height]) => (
          <div key={top} style={{ position: "absolute", left, top, width: 5, height, borderRadius: 3, background: "#c3c6d4" }} />
        ))}
        <div style={{ position: "relative", width: 402, height: 874, borderRadius: 56, overflow: "hidden", background: BACKGROUND, color: "#fff" }}>
          <div style={{ height: 62, boxSizing: "border-box", padding: "19px 0 0 46px", fontSize: 17, lineHeight: "20px", fontWeight: 700 }}>9:41</div>
          <StatusIcons />
          {/* the home indicator */}
          <div style={{ position: "absolute", left: 134, bottom: 8, width: 134, height: 5, borderRadius: 3, background: "#fff" }} />
          <div style={{ position: "absolute", left: 138, top: 13, width: 126, height: 36, borderRadius: 18, background: "#000" }} />
          <div style={{ padding: "4px 14px 0" }}>
            <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 800 }}>
              {data.subject}
              {screen === "more" ? " · 2 of 2" : ""}
            </div>
            <div style={{ fontSize: 14, lineHeight: "20px", color: "#a5b4fc", marginBottom: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{data.topic}</div>
            <div ref={box} style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 16, lineHeight: 1.5 }}>{body(data, screen)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// The last image. Only Quizzy Dock's own name, logo and address appear on it.
function QdApp() {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stopped = false;
    Promise.all(Array.from(box.current!.querySelectorAll("img")).map((i) => i.decode())).then(() => !stopped && setReady(true), () => {});
    return () => {
      stopped = true;
    };
  }, []);
  return (
    <div ref={box} data-post-ready={ready ? "1" : undefined} style={{ position: "relative", width: 1080, height: 1920, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", color: "#fff", background: BACKGROUND, fontFamily: FONT }}>
      <div style={{ height: 168, display: "flex", alignItems: "center", fontFamily: TITLE_FONT, fontSize: 88, fontWeight: 800 }}>Practise more</div>
      <img src="/post-logo/quizzydock.png" alt="Quizzy Dock" width={500} height={500} style={{ marginTop: 8, borderRadius: 114, border: "6px solid rgba(255,255,255,.9)", boxSizing: "border-box" }} />
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 1.1, marginTop: 36 }}>1,00,000+</div>
      <div style={{ fontSize: 40, fontWeight: 600 }}>coding questions</div>
      <div style={{ width: 900, marginTop: 30, background: "#fff", color: "#1f2937", borderRadius: 32, padding: "20px 44px", boxSizing: "border-box", textAlign: "left", fontSize: 38, lineHeight: 1.75, fontWeight: 700 }}>
        {["MCQ tests", "Output prediction", "Interview questions", "JavaScript, Python, Java and more"].map((row) => (
          <div key={row}>
            <span style={{ color: "#4f46e5", marginRight: 22 }}>✓</span>
            {row}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", fontSize: 46, fontWeight: 800, whiteSpace: "pre", marginTop: 56 }}>
        Download now for <span style={{ background: "#ffd54f", color: "#161c26", borderRadius: 16, padding: "0 22px", fontSize: 60, fontWeight: 900 }}>FREE</span>
      </div>
      <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
        <Badge mark={<PlayMark />} small="GET IT ON" big="Google Play" width={440} height={112} />
        <Badge mark={<AppleMark />} small="Download on the" big="App Store" width={440} height={112} />
      </div>
      <div style={{ position: "absolute", bottom: 34, background: "#fff", color: "#2d1b52", borderRadius: 999, padding: "10px 40px", fontSize: 34, lineHeight: "44px", fontWeight: 800 }}>quizzydock.com/get</div>
    </div>
  );
}

export default function QdImage({ data, screen }: { data: QdData; screen: QdScreen }) {
  return screen === "app" ? <QdApp /> : <Phone data={data} screen={screen} />;
}
