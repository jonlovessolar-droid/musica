import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { getAudioTracks } from "./audio-catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const audioDirectory = join(root, "public", "audio");
const tracks = await getAudioTracks(audioDirectory);
const manifestPath = join(audioDirectory, "manifest.json");

await writeFile(manifestPath, `${JSON.stringify(tracks, null, 2)}\n`);
console.log(`Generated ${manifestPath} with ${tracks.length} MP3 track(s).`);
