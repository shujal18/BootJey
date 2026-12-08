// GitHub Pages serves 404.html for unknown paths. Shipping a copy of
// index.html lets the SPA router take over on deep links.
import { copyFile, access } from "node:fs/promises";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");
const index = join(dist, "index.html");

await access(index);
await copyFile(index, join(dist, "404.html"));
console.log("SPA fallback written to dist/404.html");
