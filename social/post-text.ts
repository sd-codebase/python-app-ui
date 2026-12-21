// The words that go with each post: the caption above the photos and the one comment under it.
// Change the wording or the links here.
import { QD_COLUMNS, type QdData } from "./qd-columns";
import { COURSES, type PostData } from "./social-courses";

/** Name of the course in its links, where it differs from the tool's own name for it. */
const PATH: Record<string, string> = { jeemains: "jeemain" };

export function caption(app: string, data: PostData | null, quiz: QdData | null): string {
  if (quiz) {
    const type = QD_COLUMNS[app].type;
    if (type === "interview") return `${quiz.subject} interview question of the day.\nHow would you answer this in an interview?`;
    const ask = type === "output" ? "Guess the output before you open the next photo, and comment your answer." : "Guess the answer before you open the next photo, and comment your choice.";
    return `${quiz.subject} question of the day.\n${ask}`;
  }
  const course = COURSES[app];
  const about = [data!.subject, data!.chapter].filter(Boolean).join(", ");
  // Marathi courses: the second line is added once the owner approves the Marathi wording
  if (course.marathi) return `आजचा प्रश्न: ${about}`;
  return `${course.label} question of the day: ${about}.\nPick your option before you open the next photo. Comment a, b, c or d.`;
}

export function comment(app: string): string {
  if (QD_COLUMNS[app]) return "Download the app for FREE: https://www.quizzydock.com/get";
  const path = PATH[app] ?? app;
  return `Download the app for FREE: https://entrancemocktest.in/get/${path}\nPractise on the web: https://entrancemocktest.in/${path}`;
}
