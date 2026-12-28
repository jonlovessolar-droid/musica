import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { getImageFiles } from "./image-catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const imageDirectory = join(root, "public", "images");
const imageFiles = await getImageFiles(imageDirectory);
const manifestPath = join(imageDirectory, "manifest.json");

await writeFile(manifestPath, `${JSON.stringify(imageFiles, null, 2)}\n`);
console.log(`Generated ${manifestPath} with ${imageFiles.length} slideshow image(s).`);
