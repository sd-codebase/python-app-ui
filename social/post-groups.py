# Writes social/post-groups.ts from facebook-pages/FACEBOOK-WEEKLY-SCHEDULE.md (run again after the schedule changes).
import json, pathlib, re

# A Quizzy Dock group gets only the subjects its own name covers: a Python question never reaches a JavaScript group.
WORDS = {r"javascript": ["JavaScript"], r"typescript": ["TypeScript"], r"html": ["HTML"], r"css": ["CSS", "SASS"], r"react": ["ReactJS"],
         r"angular": ["Angular"], r"\bvue": ["VueJS"], r"\bnode": ["Node.js"], r"\bjava\b": ["Core Java", "Advanced Java", "Spring Boot"],
         r"spring": ["Spring Boot"], r"python": ["Python", "Django", "FastAPI"]}
TOPICS = {"JavaScript / TypeScript": ["JavaScript", "TypeScript"], "HTML / CSS / SASS": ["HTML", "CSS", "SASS"],
          "React / Angular / Vue / Node.js": ["ReactJS", "Angular", "VueJS", "Node.js"], "Java / Spring Boot": ["Core Java", "Advanced Java", "Spring Boot"],
          "Python / Django / FastAPI": ["Python", "Django", "FastAPI"]}


def subjects(name, topic):
    """The name decides; the day's topic narrows it. Empty (any subject) only for a general coding group."""
    named = [s for word, list_ in WORDS.items() if re.search(word, name, re.I) for s in list_]
    named = list(dict.fromkeys(named))
    if not named and topic != "Interview questions":
        raise SystemExit(f"Cannot tell which subjects suit the group: {name}")
    return [s for s in named if s in TOPICS.get(topic, [])] or named


root = pathlib.Path(__file__).resolve().parent
apps = {"JEE Main": "jeemains", "JEE Advanced": "jeeadvanced", "NEET": "neet", "MHT-CET Engineering": "mhtcetpcm",
        "MHT-CET Medical": "mhtcetpcb", "MPSC": "mpscgs", "Police Bharti": "policebharti", "Quizzy Dock": "quizzydock"}
days, day = {}, None
for line in (root.parent.parent / "facebook-pages/FACEBOOK-WEEKLY-SCHEDULE.md").read_text(encoding="utf-8").splitlines():
    heading = re.match(r"## (\w+day)", line)
    if heading:
        day = heading.group(1)
    row = re.match(r"\| ([^|]+) \| \[(.+?)\]\((https://[^)]+)\) \| ([^|]+) \|", line)
    if row and day:
        app, name, url, topic = (x.strip() for x in row.groups())
        group = {"name": name, "url": url, "topic": topic}
        if app == "Quizzy Dock":
            group["subjects"] = subjects(name, topic)
        days.setdefault(day, {}).setdefault(apps[app], []).append(group)
# Owner's rule: a group may repeat in a week, but never on two posting days in a row (Sunday follows Saturday's break).
week = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
for before, after in zip(week, week[1:]):
    used = lambda d: {g["url"] for gs in days.get(d, {}).values() for g in gs}
    if both := used(before) & used(after):
        raise SystemExit(f"Same group on {before} and {after}: {', '.join(sorted(both))}")

(root / "post-groups.ts").write_text(
    "// Made by scripts/post-groups.py from the weekly schedule. Do not edit by hand.\n"
    "export interface Group { name: string; url: string; topic: string; subjects?: string[] }\n\n"
    f"export const GROUPS: Record<string, Record<string, Group[]>> = {json.dumps(days, ensure_ascii=False, indent=1)};\n",
    encoding="utf-8")
print({d: sum(len(v) for v in a.values()) for d, a in days.items()})
