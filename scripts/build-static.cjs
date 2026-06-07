const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

function getFilesWithExtension(dir, ext, files = []) {
  if (!fs.existsSync(dir)) return files;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      getFilesWithExtension(filePath, ext, files);
    } else if (file.endsWith(ext)) {
      files.push(filePath);
    }
  }
  return files;
}

const appDir = path.resolve(__dirname, "../src/app");

// 1. Self-healing: Restore any backup files first
const existingBaks = getFilesWithExtension(appDir, ".bak");
if (existingBaks.length > 0) {
  console.log(
    `Self-healing: Found ${existingBaks.length} leftover backup files. Restoring...`,
  );
  for (const bakFile of existingBaks) {
    const original = bakFile.substring(0, bakFile.length - 4);
    fs.renameSync(bakFile, original);
  }
  console.log("Self-healing complete.");
}

// 2. Find all route files
const routeFiles = getFilesWithExtension(appDir, "route.ts").concat(
  getFilesWithExtension(appDir, "route.js"),
);

const renamed = [];
let exitCode = 0;

console.log(`Found ${routeFiles.length} route files to hide.`);

try {
  for (const file of routeFiles) {
    const bak = file + ".bak";
    fs.renameSync(file, bak);
    renamed.push({ original: file, bak });
  }

  console.log(
    `Temporarily hid ${renamed.length} route files for static export.`,
  );

  // Run next build with webpack option
  const result = spawnSync("pnpm", ["exec", "next", "build", "--webpack"], {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, NEXT_EXPORT: "true" },
  });

  if (result.status !== 0) {
    console.error("Build failed.");
    exitCode = result.status || 1;
  }
} catch (error) {
  console.error("An error occurred during the build process:", error);
  exitCode = 1;
} finally {
  // Always restore the files
  let restoredCount = 0;
  for (const { original, bak } of renamed) {
    if (fs.existsSync(bak)) {
      fs.renameSync(bak, original);
      restoredCount++;
    }
  }
  console.log(`Restored ${restoredCount} route files.`);

  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}
