import { createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { getAudioTracks } from "./scripts/audio-catalog.mjs";
import { getImageFiles } from "./scripts/image-catalog.mjs";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT ?? 3000);
const contentTypes = new Map([
  [".avif", "image/avif"],
  [".bmp", "image/bmp"],
  [".gif", "image/gif"],
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".mp3", "audio/mpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
]);

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  if (pathname === "/public/audio/manifest.json") {
    try {
      const tracks = await getAudioTracks(join(root, "public", "audio"));
      const manifest = JSON.stringify(tracks);
      response.writeHead(200, {
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(manifest),
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : manifest);
    } catch (error) {
      console.error("Unable to refresh the audio manifest:", error);
      response.writeHead(500).end("Unable to refresh the audio manifest");
    }
    return;
  }

  if (pathname === "/public/images/manifest.json") {
    try {
      const imageFiles = await getImageFiles(join(root, "public", "images"));
      const manifest = JSON.stringify(imageFiles);
      response.writeHead(200, {
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(manifest),
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : manifest);
    } catch (error) {
      console.error("Unable to refresh the slideshow image list:", error);
      response.writeHead(500).end("Unable to refresh the slideshow image list");
    }
    return;
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const filePath = resolve(root, relativePath);
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  try {
    await access(filePath);
    const fileInfo = await stat(filePath);
    if (!fileInfo.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }

    let start = 0;
    let end = fileInfo.size - 1;
    let statusCode = 200;
    const headers = {
      "Accept-Ranges": "bytes",
      "Content-Length": fileInfo.size,
      "Content-Type": contentTypes.get(extname(filePath).toLowerCase()) ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    };

    if (request.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
      if (!match || fileInfo.size === 0) {
        response.writeHead(416, { "Content-Range": `bytes */${fileInfo.size}` }).end();
        return;
      }

      if (match[1] === "") {
        const suffixLength = Number(match[2]);
        if (suffixLength <= 0) {
          response.writeHead(416, { "Content-Range": `bytes */${fileInfo.size}` }).end();
          return;
        }
        start = Math.max(fileInfo.size - suffixLength, 0);
      } else {
        start = Number(match[1]);
        end = match[2] === "" ? fileInfo.size - 1 : Number(match[2]);
      }

      if (start >= fileInfo.size || end < start) {
        response.writeHead(416, { "Content-Range": `bytes */${fileInfo.size}` }).end();
        return;
      }
      end = Math.min(end, fileInfo.size - 1);
      statusCode = 206;
      headers["Content-Length"] = end - start + 1;
      headers["Content-Range"] = `bytes ${start}-${end}/${fileInfo.size}`;
    }

    response.writeHead(statusCode, headers);
    if (request.method === "HEAD" || fileInfo.size === 0) {
      response.end();
      return;
    }
    createReadStream(filePath, { start, end }).on("error", (error) => {
      console.error(`Unable to read ${pathname}:`, error);
      response.destroy(error);
    }).pipe(response);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      response.writeHead(404).end("Not found");
      return;
    }
    console.error(`Unable to serve ${pathname}:`, error);
    response.writeHead(500).end("Internal server error");
  }
});

server.listen(port, () => {
  console.log(`Digital Jon Radio is ready at http://localhost:${port}`);
});
