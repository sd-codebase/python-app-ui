
// The last image of every post: the course's app and website, with where to get them.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { mix } from "@web/app/v2/theme";
import { COURSES } from "../social-courses";
import { TITLE_FONT } from "./title-font";

// The website's path for each course (web app and download page).
const SITE: Record<string, string> = { neet: "neet", jeemains: "jeemain", jeeadvanced: "jeeadvanced", mhtcetpcm: "mhtcetpcm", mhtcetpcb: "mhtcetpcb", mpscgs: "mpscgs", policebharti: "policebharti" };

const TEXT = {
  en: { head: "Practise more", before: "Download now for ", free: "FREE", after: "" },
  mr: { head: "अधिक सराव करा", before: "आत्ताच ", free: "मोफत", after: " download करा" },
};

// What the course's store feature graphic says (store-builds/assets-2026-12), drawn here so it stays sharp.
const FACTS: Record<string, { questions: string; papers: string; byTopic?: boolean; exams?: string[] }> = {
  neet: { questions: "1,65,000", papers: "50+" },
  jeemains: { questions: "1,80,000", papers: "175+" },
  jeeadvanced: { questions: "65,000", papers: "40+" },
  mhtcetpcm: { questions: "1,75,000", papers: "110+" },
  mhtcetpcb: { questions: "1,70,000", papers: "15+" },
  mpscgs: { questions: "1,05,000", papers: "250+", byTopic: true, exams: ["Rajyaseva", "Group B", "Group C", "Talathi"] },
  policebharti: { questions: "65,000", papers: "70+", byTopic: true },
};

const stroke = (d: ReactNode, color: string) => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const ICONS = [
  <path key="day" d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4" />,
  <path key="paper" d="M6 4h12v16H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10" />,
  <path key="mock" d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" />,
  <path key="layers" d="M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4" />,
  <path key="pen" d="M4 20l4-1L19 8l-3-3L5 16zM13 20h7" />,
];

export const PlayMark = () => (
  <svg width="58" height="64" viewBox="0 0 58 64">
    <path d="M2 2l31 30L2 62z" fill="#00d7fe" />
    <path d="M2 2l42 23-11 7z" fill="#00f076" />
    <path d="M2 62l42-23-11-7z" fill="#ff3a44" />
    <path d="M44 25l12 7-12 7-11-7z" fill="#ffc900" />
  </svg>
);
export const AppleMark = () => (
  <svg width="58" height="68" viewBox="0 0 384 512" fill="#fff">
    <path d="M318.7 268.7c-.2-36.700 16.400-64.400 50-84.800-18.800-26.900-47.200-41.700-84.700-44.600-35.500-2.800-74.300 20.700-88.500 20.700-15 0-49.400-19.700-76.400-19.700C63.300 141.200 4 184.800 4 273.5q0 39.300 14.400 81.2c12.800 36.7 59 126.7 107.2 125.200 25.2-.6 43-17.900 75.8-17.900 31.800 0 48.300 17.900 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zM262.1 104.5c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
  </svg>
);

export function Badge({ mark, small, big, width, height = 128 }: { mark: ReactNode; small: string; big: string; width: number; height?: number }) {
  return (
    <div style={{ width, height, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", gap: 22, background: "#000", border: "2px solid rgba(255,255,255,.45)", borderRadius: 24, color: "#fff", textAlign: "left" }}>
      {mark}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 24, fontWeight: 500, letterSpacing: 0.5 }}>{small}</span>
        <span style={{ fontSize: 46, lineHeight: 1.1, fontWeight: 700, whiteSpace: "nowrap" }}>{big}</span>
      </div>
    </div>
  );
}

// Both badges on every image, also ahead of a store release: the address below them opens whatever is live.
export function Stores({ app, color, height, children }: { app: string; color: string; height?: number; children?: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex", gap: 24 }}>
        <Badge mark={<PlayMark />} small="GET IT ON" big="Google Play" width={440} height={height} />
        <Badge mark={<AppleMark />} small="Download on the" big="App Store" width={440} height={height} />
      </div>
      {children}
      <div style={{ position: "absolute", bottom: 210, background: "#fff", color, borderRadius: 999, padding: "14px 44px", fontSize: 48, lineHeight: "60px", fontWeight: 800, whiteSpace: "nowrap" }}>entrancemocktest.in/get/{SITE[app]}</div>
    </div>
  );
}

export default function AppCard({ app }: { app: string }) {
  const course = COURSES[app];
  const facts = FACTS[app];
  const text = TEXT[course.marathi ? "mr" : "en"];
  const color = `#${course.color}`;
  const rows = ["Daily practice test", `${facts.papers} previous year papers`, "Full-length mock tests", facts.byTopic ? "Subject & topic tests" : "Subject & chapter tests", "Unlimited custom mock tests"];

  // "ready" tells the export script the pictures have arrived.
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stopped = false;
    const images = Array.from(box.current!.querySelectorAll("img"));
    Promise.all(images.map((i) => i.decode())).then(() => !stopped && setReady(true), () => {});
    return () => {
      stopped = true;
    };
  }, [app]);

  return (
    <div ref={box} data-post-ready={ready ? "1" : undefined} style={{ position: "relative", width: 1080, height: 1920, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", color: "#fff", background: `linear-gradient(160deg, ${color}, ${mix(course.color, "000000", 0.55)})`, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif" }}>
      {/* the same title bar as the other images */}
      <div style={{ flex: "none", height: 168, display: "flex", alignItems: "center", fontFamily: TITLE_FONT, fontSize: 88, fontWeight: 800 }}>{text.head}</div>
      <img src={`/post-logo/${app}.png`} alt="" width={300} height={300} style={{ flex: "none", marginTop: 0, borderRadius: 70, border: "6px solid rgba(255,255,255,.9)", boxSizing: "border-box", boxShadow: "0 16px 40px rgba(0,0,0,.35)" }} />
      <div style={{ flex: 1, width: "100%", boxSizing: "border-box", padding: "0 60px 320px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          {facts.exams ? (
            <div style={{ display: "flex", gap: 14 }}>
              {facts.exams.map((e) => (
                <span key={e} style={{ background: "#fff", color, borderRadius: 14, padding: "8px 20px", fontSize: 30, fontWeight: 800 }}>{e}</span>
              ))}
            </div>
          ) : null}
          <div style={{ fontSize: 92, lineHeight: 1.05, fontWeight: 800 }}>{facts.questions}</div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>practice questions</div>
          {course.marathi ? <div style={{ marginTop: 6, background: "rgba(255,255,255,.18)", borderRadius: 999, padding: "8px 30px", fontSize: 32, fontWeight: 700 }}>मराठी मध्ये प्रश्न</div> : null}
        </div>

        <div style={{ alignSelf: "stretch", background: "#fff", color: "#161c26", borderRadius: 40, padding: 18, boxShadow: "0 24px 60px rgba(0,0,0,.35)", textAlign: "left", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ border: `3px solid ${color}`, background: mix(course.color, "ffffff", 0.9), borderRadius: 24, padding: "14px 24px", fontSize: 34, fontWeight: 800 }}>Every solution in one clear format</div>
          {rows.map((row, i) => (
            <div key={row} style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <span style={{ width: 50, height: 50, borderRadius: 18, background: mix(course.color, "ffffff", 0.9), display: "flex", alignItems: "center", justifyContent: "center" }}>{stroke(ICONS[i], color)}</span>
              <span style={{ fontSize: 33, fontWeight: 700 }}>{row}</span>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 46, fontWeight: 800, whiteSpace: "pre" }}>
            {text.before}
            <span style={{ background: "#ffd54f", color: "#161c26", borderRadius: 16, padding: "0 22px", fontSize: 60, fontWeight: 900 }}>{text.free}</span>
            {text.after}
          </div>
          <Stores app={app} color={color} height={112}>
            <Badge mark={<img src="/post-logo/web.svg" alt="" width={72} height={72} />} small="PRACTISE ON THE" big="Web" width={440} height={112} />
          </Stores>
        </div>
      </div>
    </div>
  );
}
