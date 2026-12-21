// Under the video's progress bar: how to keep a screen up for longer.
export default function PauseHint({ marathi }: { marathi?: boolean }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 168, height: 40, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, color: "rgba(255,255,255,.92)", fontSize: 30, fontWeight: 600 }}>
      <svg width="22" height="26" viewBox="0 0 22 26" fill="currentColor">
        <rect x="1" width="7" height="26" rx="2.5" />
        <rect x="14" width="7" height="26" rx="2.5" />
      </svg>
      {marathi ? "पूर्ण वाचण्यासाठी pause करा" : "Pause to read fully"}
    </div>
  );
}
