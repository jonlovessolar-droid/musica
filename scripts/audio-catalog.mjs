import { readdir } from "node:fs/promises";
import { extname } from "node:path";

const knownTitles = new Map([
  ["409-preclean-dj-extended-mix.mp3", "409 — PreClean"],
  ["beach-holiday-nights.mp3", "Beach Holiday Nights"],
  ["movin-and-groovin.mp3", "Movin’ & Groovin’"],
]);
const excludedFilenames = new Set(["306 You're the Dog.mp3"]);

function titleFromFilename(filename) {
  const stem = filename.replace(/\.[^.]+$/, "");
  return stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim()
    .replace(/\b[a-z]/gi, (letter) => letter.toUpperCase());
}

export async function getAudioTracks(audioDirectory) {
  const entries = await readdir(audioDirectory, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile()
      && extname(entry.name).toLowerCase() === ".mp3"
      && !excludedFilenames.has(entry.name))
    .map((entry) => ({
      filename: entry.name,
      title: knownTitles.get(entry.name) ?? titleFromFilename(entry.name),
      src: `./public/audio/${encodeURIComponent(entry.name)}`,
    }))
    .sort((a, b) => a.filename.localeCompare(b.filename, "en", { numeric: true, sensitivity: "base" }));
}
