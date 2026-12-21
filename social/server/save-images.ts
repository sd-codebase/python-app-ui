// Puts a post's images in Downloads on the external drive:
//   social-posts/<date>/<course or quizzydock>[/<column>]/1.png, 2.png, ...
import { execFile } from "node:child_process";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { QD_COLUMNS } from "../qd-columns";
import { COURSES } from "../social-courses";

const ROOT = () => process.env.SOCIAL_DOWNLOADS || "/Volumes/DevStorage/Downloads";

const PNG = "data:image/png;base64,";
const decode = (data: string) => Buffer.from(data.slice(PNG.length), "base64");

async function folderFor(app: string, day: string, images: unknown): Promise<{ dir: string; pictures: string[] }> {
  const qd = QD_COLUMNS[app];
  if (!qd && !COURSES[app]) throw new Error("Unknown course");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Unknown date");
  if (!Array.isArray(images) || !images.length || images.some((i) => typeof i !== "string" || !i.startsWith(PNG))) throw new Error("No images to save");
  // a missing drive must not quietly become a folder on the internal disk
  await readdir(ROOT()).catch(() => Promise.reject(new Error(`Folder not found: ${ROOT()}. Is the external drive connected?`)));
  const dir = path.join(ROOT(), "social-posts", day, ...(qd ? ["quizzydock", app.slice(2)] : [app]));
  await mkdir(dir, { recursive: true });
  return { dir, pictures: images as string[] };
}

export async function saveImages(app: string, day: string, images: unknown): Promise<string> {
  const { dir, pictures } = await folderFor(app, day, images);
  // a replaced question must not leave the old one's extra pictures or video behind
  for (const name of await readdir(dir)) if (/^\d+\.png$/.test(name) || name === "video.mp4") await rm(path.join(dir, name));
  await Promise.all(pictures.map((data, i) => writeFile(path.join(dir, `${i + 1}.png`), decode(data))));
  return dir;
}

// Every video is 30 seconds: the app screen closes it for 3, the other 27 are shared by the screens before it.
const APP_SECONDS = 3;
const CONTENT_SECONDS = 27;
// the question's share, by the number of screens that follow it; they split what is left equally
const QUESTION_SECONDS = [27, 15, 13, 12, 11];
const FADE = 0.4;

export function videoSeconds(screens: number): number[] {
  const after = screens - 2; // not the question, not the app
  const question = QUESTION_SECONDS[after] ?? 9;
  return [question, ...Array.from({ length: after }, () => (CONTENT_SECONDS - question) / after), APP_SECONDS];
}

export async function saveVideo(app: string, day: string, images: unknown): Promise<string> {
  const { dir, pictures } = await folderFor(app, day, images);
  if (pictures.length < 2) throw new Error("No images to save");
  const seconds = videoSeconds(pictures.length);
  // the frames live beside the video, on the external drive, only while it is made
  const frames = path.join(dir, ".video-frames");
  await mkdir(frames, { recursive: true });
  try {
    const inputs: string[] = [];
    for (const [i, data] of pictures.entries()) {
      const file = path.join(frames, `${i}.png`);
      await writeFile(file, decode(data));
      const length = seconds[i] + (i < pictures.length - 1 ? FADE : 0);
      inputs.push("-loop", "1", "-t", String(length), "-i", file);
    }
    // the countdown bar under the phone, while the question is up
    const think = seconds[0];
    const bar = (colour: string) => ["-f", "lavfi", "-t", String(think + FADE), "-i", `color=c=${colour}:s=700x12:r=30`];
    const n = pictures.length;
    const filters = [
      `[${n + 1}]scale=w='max(2,min(700,700*t/${think}))':h=12:eval=frame[fill]`,
      `[0]fps=30[q];[q][${n}]overlay=190:1900:shortest=1[track];[track][fill]overlay=190:1900:eval=frame:shortest=1,format=yuv420p,settb=AVTB[v0]`,
      ...pictures.slice(1).map((_, i) => `[${i + 1}]fps=30,format=yuv420p,settb=AVTB[v${i + 1}]`),
    ];
    let offset = 0;
    let last = "v0";
    for (let i = 1; i < n; i++) {
      offset += seconds[i - 1];
      filters.push(`[${last}][v${i}]xfade=transition=slideleft:duration=${FADE}:offset=${offset}[x${i}]`);
      last = `x${i}`;
    }
    const file = path.join(dir, "video.mp4");
    await promisify(execFile)("ffmpeg", ["-y", "-v", "error", ...inputs, ...bar("0x3b3566"), ...bar("0xa5b4fc"), "-filter_complex", filters.join(";"), "-map", `[${last}]`, "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", file]).catch((e) => {
      console.error(e);
      throw new Error("The video could not be made. See the terminal running the tool.");
    });
    return file;
  } finally {
    await rm(frames, { recursive: true, force: true });
  }
}
