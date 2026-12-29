/**
 * The link that hands a page of this site to the installed app. Call it in the
 * browser only.
 *
 * Android Chrome keeps a site's own https links in the tab, but not an
 * `intent:` link, which it passes to the app that handles the address. On a
 * computer it is a new window that gets handed over.
 */
export function appLink(path: string) {
  if (!/android/i.test(window.navigator.userAgent)) {
    return { href: path, rel: "noopener", target: "_blank" };
  }

  // Anything after "#" is where the intent's own settings go.
  const page = path.split("#")[0];
  const { host, origin, protocol } = window.location;

  return {
    href: [
      `intent://${host}${page}#Intent`,
      `scheme=${protocol.slice(0, -1)}`,
      "action=android.intent.action.VIEW",
      "category=android.intent.category.BROWSABLE",
      // Without the app, stay on the web.
      `S.browser_fallback_url=${encodeURIComponent(origin + page)}`,
      "end",
    ].join(";"),
  };
}
