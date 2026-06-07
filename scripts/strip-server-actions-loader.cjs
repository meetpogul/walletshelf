module.exports = function (source) {
  // Find all matches of exported async functions
  const matches = [
    ...source.matchAll(/export\s+async\s+function\s+([a-zA-Z0-9_]+)/g),
  ];
  const functionNames = matches.map((m) => m[1]);

  if (functionNames.length === 0) {
    return source;
  }

  let newSource = `// Mocked Server Actions for Static Export\n`;
  for (const name of functionNames) {
    newSource += `export async function ${name}(...args) {\n  return { ok: false, error: "Server actions not supported in static export" };\n}\n`;
  }
  return newSource;
};
