const fs = require("fs");
const path = require("path");

const serverUrl = process.env.CAP_SERVER_URL?.trim();

if (!serverUrl) {
  console.error(
    "CAP_SERVER_URL is required. Point it at the deployed Next.js app so native server actions and API routes remain available.",
  );
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(serverUrl);
} catch {
  console.error("CAP_SERVER_URL must be a valid absolute URL.");
  process.exit(1);
}

if (!["http:", "https:"].includes(parsed.protocol)) {
  console.error("CAP_SERVER_URL must use HTTP or HTTPS.");
  process.exit(1);
}

if (parsed.protocol !== "https:") {
  console.warn(
    "CAP_SERVER_URL is using cleartext HTTP. Keep this limited to local Android development.",
  );
}

const outDir = path.resolve(__dirname, "../out");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "index.html"),
  [
    "<!doctype html>",
    '<html lang="en">',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    "<title>Expense Manager</title>",
    "<body>",
    "<p>Expense Manager needs a network connection for its first launch.</p>",
    "</body>",
    "</html>",
  ].join(""),
);
