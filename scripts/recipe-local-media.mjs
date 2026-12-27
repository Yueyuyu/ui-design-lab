import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";

const MIME_TYPES = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

const EXT_PRIORITY = [".mp4", ".webm", ".mov", ".gif", ".webp", ".png", ".jpg", ".jpeg"];
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

function isLoopback(address) {
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address);
}

function scanLocalMedia(root) {
  if (!existsSync(root)) return {};
  const map = {};
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = extname(entry.name).toLowerCase();
    if (!MIME_TYPES[ext]) continue;
    const id = entry.name.slice(0, -ext.length);
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) continue;
    const current = map[id];
    const rank = EXT_PRIORITY.indexOf(ext);
    if (!current || rank < current.rank) {
      const stats = statSync(resolve(root, entry.name));
      map[id] = {
        rank,
        fileName: entry.name,
        kind: ext === ".mp4" || ext === ".webm" || ext === ".mov" ? "video" : "image",
        url: `/__recipe-media__/${encodeURIComponent(entry.name)}?v=${Math.round(stats.mtimeMs)}`
      };
    }
  }
  return Object.fromEntries(
    Object.entries(map).map(([id, { fileName, kind, url }]) => [id, { fileName, kind, url }])
  );
}

function removeExistingForId(root, id, keepName = null) {
  if (!existsSync(root)) return;
  for (const ext of EXT_PRIORITY) {
    const candidate = `${id}${ext}`;
    if (candidate === keepName) continue;
    const fullPath = resolve(root, candidate);
    if (fullPath.startsWith(root + sep) && existsSync(fullPath)) {
      rmSync(fullPath, { force: true });
    }
  }
}

// 本机灵感动图/无声视频仅通过 .local-cache/recipe-media/ 在本机预览提供，不随 Git 或组件包分发。
export function recipeLocalMedia() {
  const root = resolve(".local-cache/recipe-media");

  return {
    name: "recipe-local-media",
    configureServer(server) {
      server.middlewares.use("/__recipe-media__", (request, response) => {
        if (!isLoopback(request.socket.remoteAddress)) {
          response.writeHead(404);
          response.end();
          return;
        }

        const method = (request.method || "GET").toUpperCase();
        const pathname = decodeURIComponent((request.url || "").split("?")[0]);

        if (method === "GET" && pathname === "/index.json") {
          const payload = JSON.stringify(scanLocalMedia(root));
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(payload);
          return;
        }

        if (method === "PUT") {
          const match = /^\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(\.(?:mp4|webm|mov|gif|webp|png|jpg|jpeg))$/i.exec(pathname);
          if (!match) {
            response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
            response.end(JSON.stringify({ error: "不支持的文件名或格式" }));
            return;
          }
          const recipeId = match[1];
          const ext = match[2].toLowerCase();
          const fileName = `${recipeId}${ext}`;
          mkdirSync(root, { recursive: true });
          const target = resolve(root, fileName);
          if (!target.startsWith(root + sep)) {
            response.writeHead(403);
            response.end();
            return;
          }

          let received = 0;
          let aborted = false;
          const out = createWriteStream(target);

          request.on("data", (chunk) => {
            received += chunk.length;
            if (received > MAX_UPLOAD_BYTES && !aborted) {
              aborted = true;
              out.destroy();
              rmSync(target, { force: true });
              response.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
              response.end(JSON.stringify({ error: "文件超过 50MB 限制" }));
            }
          });

          request.pipe(out);
          out.on("finish", () => {
            if (aborted) return;
            removeExistingForId(root, recipeId, fileName);
            const stats = statSync(target);
            response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            response.end(
              JSON.stringify({
                fileName,
                kind: ext === ".mp4" || ext === ".webm" || ext === ".mov" ? "video" : "image",
                url: `/__recipe-media__/${encodeURIComponent(fileName)}?v=${Math.round(stats.mtimeMs)}`
              })
            );
          });
          out.on("error", () => {
            if (aborted) return;
            response.writeHead(500);
            response.end();
          });
          return;
        }

        if (method === "DELETE") {
          const match = /^\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/.exec(pathname);
          if (!match) {
            response.writeHead(400);
            response.end();
            return;
          }
          removeExistingForId(root, match[1]);
          response.writeHead(204);
          response.end();
          return;
        }

        const target = resolve(root, "." + pathname);
        const ext = extname(target).toLowerCase();
        if (
          method !== "GET" ||
          !target.startsWith(root + sep) ||
          !/^\/[a-z0-9][a-z0-9.-]*\.(?:mp4|webm|mov|gif|webp|png|jpg|jpeg)$/i.test(pathname) ||
          !MIME_TYPES[ext] ||
          !existsSync(target)
        ) {
          response.writeHead(404);
          response.end();
          return;
        }

        const stats = statSync(target);
        const total = stats.size;
        const mime = MIME_TYPES[ext];
        response.setHeader("Content-Type", mime);
        response.setHeader("Accept-Ranges", "bytes");
        response.setHeader("Cache-Control", "no-store");

        const range = request.headers.range;
        if (range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(range);
          if (!match) {
            response.writeHead(416, { "Content-Range": `bytes */${total}` });
            response.end();
            return;
          }
          const start = match[1] ? Number(match[1]) : 0;
          const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
          if (start >= total || start > end) {
            response.writeHead(416, { "Content-Range": `bytes */${total}` });
            response.end();
            return;
          }
          response.writeHead(206, {
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Content-Length": String(end - start + 1)
          });
          createReadStream(target, { start, end }).pipe(response);
          return;
        }

        response.writeHead(200, { "Content-Length": String(total) });
        createReadStream(target).pipe(response);
      });
    }
  };
}
