
// One 1080x1920 post image: an iPhone holding one part of the question.
import StatusIcons from "./status-icons";
import PauseHint from "./pause-hint";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { makeTheme, mix } from "@web/app/v2/theme";
import { parseSolution, type Section } from "@web/app/v2/solution-parse";
import { AnswerBar, ComingSoon, NoteBlock, OptionBlock, PassageBlock, QuestionBlock, SolutionBlocks } from "@web/app/v2/blocks";
import { COURSES, type PostData } from "../social-courses";
import AppCard from "./app-card";
import { TITLE_FONT } from "./title-font";

export type Screen = "question" | "concept" | "answer" | "whynot" | "app";

// Which parts of the solution each image after the question carries.
const PARTS = { concept: ["concept", "given"], answer: ["solution"], whynot: ["whynot", "shortcut", "remember"] };

/** The images of one question, in posting order. A part the solution does not have gets no image. */
export function screensOf(data: PostData): Screen[] {
  const parsed = data.solution ? parseSolution(data.solution) : null;
  const has = (screen: "concept" | "whynot") => !!parsed && !parsed.plain && parsed.sections.some((s) => PARTS[screen].includes(s.key));
  return ["question", ...(has("concept") ? ["concept" as const] : []), "answer", ...(has("whynot") ? ["whynot" as const] : []), "app"] as Screen[];
}

const HEAD = {
  en: { question: "Question of the day", concept: "Concept and given", answer: "Answer", whynot: "Why not the others?" },
  mr: { question: "आजचा प्रश्न", concept: "संकल्पना", answer: "उत्तर", whynot: "इतर पर्याय का चुकीचे?" },
};

const VISIBLE_BOTTOM = 848; // points from the top of the phone screen to just above the home indicator
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.35;

export default function PostImage({ app, data, screen }: { app: string; data: PostData; screen: Screen }) {
  return screen === "app" ? <AppCard app={app} /> : <PhoneImage app={app} data={data} screen={screen} />;
}

function PhoneImage({ app, data, screen }: { app: string; data: PostData; screen: Exclude<Screen, "app"> }) {
  const course = COURSES[app];
  const T = useMemo(() => makeTheme(course.color, false), [course.color]);
  const parsed = useMemo(() => (data.solution ? parseSolution(data.solution) : null), [data.solution]);
  const text = HEAD[course.marathi ? "mr" : "en"];
  const keys = Object.keys(data.options || {});
  const title = screen === "concept" && !course.marathi && !parsed?.sections.some((s) => s.key === "given") ? "Concept" : text[screen];

  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<"measuring" | "ok" | "tooLong">("measuring");

  // Text size is chosen so the content fills the screen: large for short questions, smaller for long ones.
  useLayoutEffect(() => {
    const el = box.current!;
    let stopped = false;
    const measure = () => {
      if (stopped) return;
      let lo = MIN_ZOOM;
      let hi = MAX_ZOOM;
      // The heading can take one line or two, so the room left is measured, not assumed.
      el.style.setProperty("zoom", "1");
      const room = VISIBLE_BOTTOM - el.offsetTop;
      const fits = (z: number) => {
        el.style.setProperty("zoom", String(z));
        // A wide equation must fit too: it would be cut off in a picture, where nobody can scroll.
        const wide = Array.from(el.querySelectorAll<HTMLElement>("div")).some((d) => d.scrollWidth - d.clientWidth > 2 && getComputedStyle(d).overflowX !== "visible");
        return !wide && el.scrollHeight * z <= room;
      };
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      setFit(fits(lo) ? "ok" : "tooLong");
    };
    // Maths and pictures arrive after the first paint.
    const observer = new MutationObserver(() => measure());
    observer.observe(el, { childList: true, subtree: true });
    el.addEventListener("load", measure, true);
    document.fonts.ready.then(measure);
    const timers = [100, 600, 1500].map((ms) => setTimeout(measure, ms));
    return () => {
      stopped = true;
      observer.disconnect();
      el.removeEventListener("load", measure, true);
      timers.forEach(clearTimeout);
    };
  }, [screen, data.id]);

  // Same blocks, order and spacing as the renderer the web and mobile apps show (app/v2/render-client).
  const blocks = (sections: Section[], answer: boolean) => (
    <SolutionBlocks
      T={T}
      parsed={{ sections, plain: false, answerLabel: answer ? parsed?.answerLabel ?? null : null, answerValue: answer ? parsed?.answerValue || data.answer : null }}
      raw=""
      resourceUrl={data.resourceUrl}
    />
  );

  let body: React.ReactNode;
  if (screen === "question") {
    body = (
      <>
        {data.paragraph?.content ? <PassageBlock T={T} exp={data.paragraph.content} resourceUrl={data.resourceUrl} /> : null}
        <QuestionBlock T={T} exp={data.question.replaceAll("{{INTEGER_ANSWER}}", ".......")} resourceUrl={data.resourceUrl} pyo={data.pyo} />
        {keys.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {keys.map((k) => (
              <OptionBlock key={k} T={T} label={k} exp={String(data.options[k] ?? "")} resourceUrl={data.resourceUrl} />
            ))}
          </div>
        ) : null}
      </>
    );
  } else if (screen === "answer") {
    body = (
      <>
        {data.answer_note ? <NoteBlock T={T} note={data.answer_note} /> : null}
        {!parsed || parsed.plain ? (
          <>
            <AnswerBar T={T} label="ANSWER" value={data.answer} />
            {parsed ? <SolutionBlocks T={T} parsed={parsed} raw={data.solution as string} resourceUrl={data.resourceUrl} /> : <ComingSoon T={T} />}
          </>
        ) : (
          blocks(parsed.sections.filter((s) => PARTS.answer.includes(s.key)), true)
        )}
      </>
    );
  } else {
    body = blocks((parsed?.sections ?? []).filter((s) => PARTS[screen].includes(s.key)), false);
  }

  return (
    <div data-post-ready={fit === "measuring" ? undefined : "1"} data-too-long={fit === "tooLong" ? "1" : undefined} style={{ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: `linear-gradient(160deg, #${course.color}, ${mix(course.color, "000000", 0.55)})`, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif", textAlign: "left" }}>
      <style>{"[data-post-box] *{scrollbar-width:none}[data-post-box] *::-webkit-scrollbar{display:none}"}</style>
      <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: TITLE_FONT, fontSize: 80, whiteSpace: "nowrap", fontWeight: 800 }}>{title}</div>
      <PauseHint marathi={!!COURSES[app].marathi} />
      <div style={{ position: "absolute", left: 146, top: 220, width: 426, height: 898, transform: "scale(1.85)", transformOrigin: "top left", background: "#15161a", borderRadius: 68, padding: 12, boxSizing: "border-box" }}>
        <div style={{ position: "relative", width: 402, height: 874, borderRadius: 56, overflow: "hidden", background: T.bg, color: T.text }}>
          <div style={{ height: 62, boxSizing: "border-box", padding: "19px 0 0 46px", fontSize: 17, lineHeight: "20px", fontWeight: 700 }}>9:41</div>
          <StatusIcons />
          {/* the home indicator */}
          <div style={{ position: "absolute", left: 134, bottom: 8, width: 134, height: 5, borderRadius: 3, background: T.text }} />
          <div style={{ position: "absolute", left: 138, top: 13, width: 126, height: 36, borderRadius: 18, background: "#000" }} />
          <div style={{ padding: "4px 14px 0" }}>
            <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 800 }}>
              {course.label}
              {data.subject ? ` · ${data.subject}` : ""}
            </div>
            <div style={{ fontSize: 14, lineHeight: "20px", color: T.sub, marginBottom: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{data.chapter ?? " "}</div>
            <div ref={box} data-post-box="" style={{ display: "flex", flexDirection: "column", gap: 24 }}>{body}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
