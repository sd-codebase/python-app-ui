// Serves the social post tool from the dev server only. `vite build` never runs this, so none of it
// can reach production. Settings: .env.social.local (written by scripts/social.sh).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadEnv, type Plugin } from "vite";

export function socialPosts(): Plugin {
  return {
    name: "social-posts",
    apply: "serve",
    configureServer(server) {
      const root = server.config.root;
      Object.assign(process.env, loadEnv("social", root, ["POST_", "SOCIAL_", "QD_"]));

      server.middlewares.use("/post-logo", (req, res, next) => {
        const file = path.join(root, "social/post-logo", path.basename((req.url ?? "").split("?")[0]));
        if (!existsSync(file)) return next();
        res.setHeader("Content-Type", file.endsWith(".svg") ? "image/svg+xml" : "image/png");
        res.end(readFileSync(file));
      });

      server.middlewares.use("/social-api", async (req, res) => {
        const send = (status: number, value: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(value));
        };
        try {
          // only this computer, and a change needs a header another website cannot send
          if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "")) return send(403, { error: "Local use only" });
          if (req.method === "POST" && req.headers["x-social"] !== "1") return send(403, { error: "Missing header" });
          const url = new URL(req.url ?? "/", "http://localhost");
          let text = "";
          for await (const chunk of req) text += chunk;
          const api = await server.ssrLoadModule("/social/server/api.ts");
          send(200, await api.handle(req.method, url.pathname.slice(1), url.searchParams, text ? JSON.parse(text) : {}));
        } catch (e) {
          const error = e as Error;
          if (error.name !== "Error") console.error(error);
          send(500, { error: error.message });
        }
      });
    },
  };
}
