import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Write a SHA-256 manifest for release installers.
 *
 * Usage: node desktop/scripts/checksums.mjs <bundle-dir> <output-file>
 *
 * Works the same on Windows, macOS, and Linux so the release workflow does not
 * depend on platform-specific checksum tools. Missing bundle directories are an
 * error: a release with no installers should fail loudly, not publish an empty
 * manifest.
 */

const INSTALLER_EXTENSIONS = new Set([
  ".exe",
  ".msi",
  ".dmg",
  ".pkg",
  ".appimage",
  ".deb",
  ".rpm",
]);

const [root, output] = process.argv.slice(2);
if (!root || !output) {
  console.error("usage: node desktop/scripts/checksums.mjs <bundle-dir> <output-file>");
  process.exit(2);
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

async function sha256(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) {
    hash.update(chunk);
  }
  return hash.digest("hex");
}

const files = (await walk(root))
  .filter((file) => INSTALLER_EXTENSIONS.has(path.extname(file).toLowerCase()))
  .sort((a, b) => a.localeCompare(b));

if (files.length === 0) {
  console.error(`No installers found under ${root}`);
  process.exit(1);
}

const lines = [];
for (const file of files) {
  const digest = await sha256(file);
  const line = `${digest}  ${path.basename(file)}`;
  lines.push(line);
  // Publish a sidecar too, so the website can link a checksum next to each
  // installer without parsing the combined manifest.
  await writeFile(`${file}.sha256`, `${line}\n`, "utf8");
}

await writeFile(output, `${lines.join("\n")}\n`, "utf8");
console.log(lines.join("\n"));
