import type { Group } from "../post-groups";

/** Numbered links to the groups of the day. */
export default function GroupLinks({ groups, named }: { groups: Group[]; named?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: named ? "column" : "row", justifyContent: "center", gap: named ? 6 : 6 }}>
      {groups.map((g, i) => (
        <a key={g.url} href={g.url} target="_blank" rel="noreferrer" title={g.name} style={{ color: "#1668c4", fontWeight: 700, fontSize: named ? 15 : 13, textDecoration: "none", background: named ? "none" : "#eef4fc", borderRadius: 6, padding: named ? 0 : "2px 10px" }}>
          {named ? `${i + 1}. ${g.name}` : i + 1}
        </a>
      ))}
    </div>
  );
}
