// The server's file list as this tab first saw it. It lasts as long as the tab.
let listAtStart: string | undefined;

// A deploy changes the names of the built files. A newer version is out when
// the list has changed since this tab started, or when a script the tab is
// running is no longer on it (the page itself came from a saved, older copy).
export async function isNewBuildDeployed() {
  try {
    const response = await fetch("/precache.json", { cache: "no-store" });
    if (!response.ok) return false;

    const { assets } = (await response.json()) as { assets: string[] };
    if (assets.length === 0) return false;

    listAtStart ??= assets.join();
    const current = new Set(assets);

    return (
      assets.join() !== listAtStart ||
      runningScripts().some((script) => !current.has(script))
    );
  } catch {
    // Offline: asked again later.
    return false;
  }
}

function runningScripts() {
  return Array.from(document.scripts)
    .filter((script) => script.src)
    .map((script) => decodeURIComponent(new URL(script.src).pathname))
    .filter((path) => path.startsWith("/_next/static/"));
}
