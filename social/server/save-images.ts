// Puts a post's images in Downloads on the external drive:
//   social-posts/<date>/<course or quizzydock>[/<column>]/<subject-topic>/1.png, 2.png, ..., video.mp4
import { execFile } from "node:child_process";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { QD_COLUMNS } from "../qd-columns";
import { COURSES } from "../social-courses";

const ROOT = () => process.env.SOCIAL_DOWNLOADS || "/Volumes/DevStorage/Downloads";

const PNG = "data:image/png;base64,";
const decode = (data: string) => Buffer.from(data.slice(PNG.length), "base64");

// keeps Marathi letters and their vowel signs
const slug = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").slice(0, 80).replace(/^-+|-+$/g, "");

async function folderFor(app: string, day: string, topic: string, images: unknown): Promise<{ dir: string; pictures: string[] }> {
  const qd = QD_COLUMNS[app];
  if (!qd && !COURSES[app]) throw new Error("Unknown course");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Unknown date");
  if (!slug(topic)) throw new Error("Unknown topic");
  if (!Array.isArray(images) || !images.length || images.some((i) => typeof i !== "string" || !i.startsWith(PNG))) throw new Error("No images to save");
  // a missing drive must not quietly become a folder on the internal disk
  await readdir(ROOT()).catch(() => Promise.reject(new Error(`Folder not found: ${ROOT()}. Is the external drive connected?`)));
  const dir = path.join(ROOT(), "social-posts", day, ...(qd ? ["quizzydock", app.slice(2)] : [app]), slug(topic));
  await mkdir(dir, { recursive: true });
  return { dir, pictures: images as string[] };
}

export async function saveImages(app: string, day: string, topic: string, images: unknown): Promise<string> {
  const { dir, pictures } = await folderFor(app, day, topic, images);
  // a replaced question must not leave the old one's extra pictures or video behind
  for (const name of await readdir(dir)) if (/^\d+\.png$/.test(name) || name === "video.mp4") await rm(path.join(dir, name));
  await Promise.all(pictures.map((data, i) => writeFile(path.join(dir, `${i + 1}.png`), decode(data))));
  return dir;
}

// The video's progress bar: under the title, as wide as the phone, rounded, in the app's own colour
// inside a light tint of it. It fills while its screen is up; the app screen has none.
const BAR = { x: 126, y: 134, width: 828, height: 24, inset: 4 };
const QD_BAR = { fill: "6366f1", track: "e0e7ff" };

const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tint = (hex: string) => rgb(hex).map((c) => Math.round(c + (255 - c) * 0.8).toString(16).padStart(2, "0")).join("");

// ffmpeg draws it pixel by pixel: how much of each pixel a rounded pill covers
const pill = (left: string, width: string, height: number) => {
  const r = height / 2;
  return `clip(${r + 0.5}-hypot(max(max(${left}+${r}-X,X-(${left}+${width}-${r})),0),Y-${(BAR.height - 1) / 2}),0,1)`;
};

function progressBar(app: string, seconds: number): string {
  const colors = COURSES[app] ? { fill: COURSES[app].color, track: tint(COURSES[app].color) } : QD_BAR;
  const inner = BAR.height - 2 * BAR.inset;
  const filled = `(${inner}+${BAR.width - 2 * BAR.inset - inner}*min(T/${seconds},1))`;
  const track = rgb(colors.track);
  const fill = rgb(colors.fill);
  const covered = pill(String(BAR.inset), filled, inner);
  const channel = (i: number) => `${track[i]}+(${fill[i] - track[i]})*${covered}`;
  return `color=c=black:s=${BAR.width}x${BAR.height}:r=30,format=rgba,geq=r='${channel(0)}':g='${channel(1)}':b='${channel(2)}':a='255*${pill("0", String(BAR.width), BAR.height)}'`;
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

export async function saveVideo(app: string, day: string, topic: string, images: unknown): Promise<string> {
  const { dir, pictures } = await folderFor(app, day, topic, images);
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
    const n = pictures.length;
    const filters = pictures.map((_, i) => {
      const screen = `[${i}]fps=30`;
      const end = `format=yuv420p,settb=AVTB[v${i}]`;
      if (i === n - 1) return `${screen},${end}`;
      return `${progressBar(app, seconds[i])}[bar${i}];${screen}[s${i}];[s${i}][bar${i}]overlay=${BAR.x}:${BAR.y}:shortest=1,${end}`;
    });
    let offset = 0;
    let last = "v0";
    for (let i = 1; i < n; i++) {
      offset += seconds[i - 1];
      filters.push(`[${last}][v${i}]xfade=transition=slideleft:duration=${FADE}:offset=${offset}[x${i}]`);
      last = `x${i}`;
    }
    const file = path.join(dir, "video.mp4");
    await promisify(execFile)("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", filters.join(";"), "-map", `[${last}]`, "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", file]).catch((e) => {
      console.error(e);
      throw new Error("The video could not be made. See the terminal running the tool.");
    });
    return file;
  } finally {
    await rm(frames, { recursive: true, force: true });
  }
}
