// The little markdown Quizzy Dock questions use: headings, lists, code, bold and inline code.
import type { ReactNode } from "react";

const inline = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
      <code key={i} style={{ fontFamily: "ui-monospace, Menlo, monospace", background: "#eef0ff", color: "#4f46e5", borderRadius: 4, padding: "0 4px" }}>{part.slice(1, -1)}</code>
    ) : part.startsWith("**") && part.endsWith("**") && part.length > 3 ? (
      <strong key={i}>{inline(part.slice(2, -2))}</strong>
    ) : (
      part
    ),
  );

/** Splits into blocks: a fenced piece of code, a heading, a list, or a paragraph. */
export function blocksOf(source: string): string[] {
  const out: string[] = [];
  let current: string[] = [];
  let fence = false;
  const close = () => {
    if (current.length) out.push(current.join("\n"));
    current = [];
  };
  for (const line of source.replace(/\r/g, "").split("\n")) {
    const mark = line.trim().startsWith("```");
    if (fence) {
      current.push(line);
      if (mark) {
        fence = false;
        close();
      }
    } else if (mark) {
      close();
      current.push(line);
      fence = true;
    } else if (!line.trim()) close();
    else if (/^#{1,4}\s/.test(line)) {
      close();
      out.push(line);
    } else {
      const item = /^\s*([-*]|\d+\.)\s/.test(line);
      if (current.length && item !== /^\s*([-*]|\d+\.)\s/.test(current[0])) close();
      current.push(line);
    }
  }
  close();
  return out;
}

function Block({ text }: { text: string }) {
  if (text.trim().startsWith("```"))
    return (
      <pre style={{ margin: 0, padding: "10px 12px", background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 8, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13.5, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
        {text.trim().replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, "")}
      </pre>
    );
  const heading = /^#{1,4}\s+(.*)$/.exec(text);
  if (heading) return <div style={{ fontWeight: 800, fontSize: 16 }}>{inline(heading[1])}</div>;
  if (/^\s*([-*]|\d+\.)\s/.test(text))
    return (
      <ul style={{ margin: 0, paddingLeft: 20, listStyle: "disc" }}>
        {text.split("\n").map((l, i) => (
          <li key={i}>{inline(l.replace(/^\s*([-*]|\d+\.)\s+/, ""))}</li>
        ))}
      </ul>
    );
  return <p style={{ margin: 0, whiteSpace: "pre-line" }}>{inline(text)}</p>;
}

export default function Markdown({ text }: { text: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {blocksOf(text).map((b, i) => (
        <Block key={i} text={b} />
      ))}
    </div>
  );
}
