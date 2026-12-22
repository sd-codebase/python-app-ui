import { useState } from "react";

/** A text to paste into Facebook, with its Copy button. */
export default function CopyBox({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: 14, maxWidth: 640, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{title}</strong>
        <button type="button" onClick={copy} style={{ borderRadius: 10, padding: "8px 14px", fontWeight: 700, border: 0, cursor: "pointer", background: "#161c26", color: "#fff" }}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div style={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: "22px", overflowWrap: "anywhere" }}>{text}</div>
    </div>
  );
}
