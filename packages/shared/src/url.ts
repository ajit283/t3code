// `URL.parse` and `URL.canParse` are missing before Safari 17/18, and client code ships unpolyfilled.
export function parseUrl(value: string, base?: string): URL | null {
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

/** Standalone links have no document scheme to inherit. Keep non-web targets local. */
export function webLinkUrl(value: string | null | undefined): string | null {
  if (!value || !/^(?:https?:)?\/\/[^/\\\s]/i.test(value)) return null;
  return value.startsWith("//") ? `https:${value}` : value;
}

/**
 * A normal HTTPS handoff can activate a site's installed app. Try Safari first for
 * user-tapped links, preserving the exact path, query and fragment. Callers must
 * keep sign-in flows on the system handoff.
 */
export async function openInSafari(
  url: string,
  open: (url: string) => Promise<void | boolean>,
): Promise<boolean> {
  const web = /^https:\/\//i.test(url) ? parseUrl(url) : null;
  if (web?.hostname && !web.username && !web.password) {
    // React Native rejects a failed open, while Nitro resolves it with false.
    const opened = await open(`x-safari-https:${url.slice("https:".length)}`).catch(() => false);
    if (opened !== false) return true;
  }
  return (await open(url)) !== false;
}
