// Puts a post's images in Downloads on the external drive:
//   social-posts/<date>/<course or quizzydock>[/<column>]/1.png, 2.png, ...
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { QD_COLUMNS } from "../qd-columns";
import { COURSES } from "../social-courses";

const ROOT = () => process.env.SOCIAL_DOWNLOADS || "/Volumes/DevStorage/Downloads";

export async function saveImages(app: string, day: string, images: unknown): Promise<string> {
  const qd = QD_COLUMNS[app];
  if (!qd && !COURSES[app]) throw new Error("Unknown course");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Unknown date");
  const png = "data:image/png;base64,";
  if (!Array.isArray(images) || !images.length || images.some((i) => typeof i !== "string" || !i.startsWith(png))) throw new Error("No images to save");
  // a missing drive must not quietly become a folder on the internal disk
  await readdir(ROOT()).catch(() => Promise.reject(new Error(`Folder not found: ${ROOT()}. Is the external drive connected?`)));
  const dir = path.join(ROOT(), "social-posts", day, ...(qd ? ["quizzydock", app.slice(2)] : [app]));
  await mkdir(dir, { recursive: true });
  // a replaced question must not leave the old one's extra pictures behind
  for (const name of await readdir(dir)) if (/^\d+\.png$/.test(name)) await rm(path.join(dir, name));
  await Promise.all((images as string[]).map((data, i) => writeFile(path.join(dir, `${i + 1}.png`), Buffer.from(data.slice(png.length), "base64"))));
  return dir;
}
