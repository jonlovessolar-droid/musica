import { readdir } from "node:fs/promises";
import { extname } from "node:path";

const supportedImageExtensions = new Set([
  ".avif",
  ".bmp",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".webp",
]);

export async function getImageFiles(imageDirectory) {
  const entries = await readdir(imageDirectory, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && supportedImageExtensions.has(extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }));
}
