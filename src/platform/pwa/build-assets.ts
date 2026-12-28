import { readdir } from "node:fs/promises";
import path from "node:path";

// Every script, style and font of one build, as the addresses they are served at.
export async function listBuildAssets(staticDir: string) {
  const entries = await readdir(staticDir, {
    recursive: true,
    withFileTypes: true,
  }).catch(() => []);

  return entries
    .filter((entry) => entry.isFile() && /\.(js|css|woff2)$/.test(entry.name))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      const relative = path.relative(staticDir, file).split(path.sep).join("/");
      return `/_next/static/${relative}`;
    })
    .sort();
}
