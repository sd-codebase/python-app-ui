
import type { PostData } from "../social-courses";
import PostImage, { screensOf } from "./post-image";
import type { QdData } from "../qd-columns";
import QdImage, { qdScreens } from "./qd-image";

function Full({ app, data, quiz, n }: { app: string; data?: PostData; quiz?: QdData; n: number }) {
  let image: React.ReactNode = null;
  if (quiz) {
    const screen = qdScreens(quiz)[n - 1];
    if (screen) image = <QdImage data={quiz} screen={screen} />;
  } else {
    const screen = screensOf(data!)[n - 1];
    if (screen) image = <PostImage app={app} data={data!} screen={screen} />;
  }
  return image ? <div style={{ position: "fixed", top: 0, left: 0, zIndex: 1 }}>{image}</div> : <p>No image {n} for this question.</p>;
}

export default Full;
