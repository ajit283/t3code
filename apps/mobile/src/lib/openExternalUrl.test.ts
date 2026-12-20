import { Linking } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { openWebLinkOnIOS, tryOpenExternalUrl, tryOpenWebLink } from "./openExternalUrl";

const platform = vi.hoisted(() => ({ OS: "ios" }));
vi.mock("react-native", () => ({
  Linking: { openURL: vi.fn() },
  Platform: platform,
}));

const openURL = vi.mocked(Linking.openURL);

beforeEach(() => {
  platform.OS = "ios";
  openURL.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("tryOpenExternalUrl", () => {
  it("keeps provider sign-in URLs unchanged and out of failure logs", async () => {
    const url =
      "https://accounts.google.com/o/oauth2/v2/auth?state=private-state&code_challenge=private-challenge&redirect_uri=http%3A%2F%2F127.0.0.1%3A43123%2F";
    openURL.mockRejectedValue(new Error(`Cannot open ${url}`));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(tryOpenExternalUrl(url, "provider-auth")).resolves.toBe(false);

    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(url);
    const diagnostics = JSON.stringify(consoleError.mock.calls);
    expect(diagnostics).toContain("accounts.google.com");
    expect(diagnostics).not.toContain("private-state");
    expect(diagnostics).not.toContain("private-challenge");
    expect(diagnostics).not.toContain("43123");
  });
});

describe("opening links on iOS", () => {
  it.each([
    "github.com/org/repo/pull/22/files?diff=split#discussion_r42",
    "git.example/group/sub/repo/-/merge_requests/9#note_123",
    "github.com/org/repo/issues/23",
    "docs.example.org/file%20name.pdf?a=%2F&b=2#page=8",
  ])("opens %s directly in Safari, preserving the complete destination", (address) => {
    expect(openWebLinkOnIOS(`https://${address}`)).toBe(true);
    expect(openURL.mock.calls).toEqual([[`x-safari-https://${address}`]]);
  });

  it("retries the original URL if the Safari scheme is unavailable", async () => {
    const url = "https://git.example/repo/pull/17#diff-abc";
    openURL.mockRejectedValueOnce(new Error("Scheme unavailable"));
    await expect(tryOpenWebLink(url, "pull-request")).resolves.toBe(true);
    expect(openURL.mock.calls).toEqual([[`x-safari-${url}`], [url]]);
  });

  it("leaves HTTP and custom apps intact and ignores non-web targets", async () => {
    const app = "folio://open/project/src/file.swift#L34";
    for (const href of [app, "src/file.swift", "javascript:alert(1)", "mailto:a@example.com"]) {
      expect(openWebLinkOnIOS(href)).toBe(false);
    }
    expect(openWebLinkOnIOS("http://forgejo.test:3000/org/repo/pulls/3")).toBe(true);
    await tryOpenExternalUrl(app, "markdown-link");
    await tryOpenWebLink("//example.com/page");
    expect(openURL.mock.calls).toEqual([
      ["http://forgejo.test:3000/org/repo/pulls/3"],
      [app],
      ["x-safari-https://example.com/page"],
    ]);
  });

  it("leaves Android routing alone", async () => {
    platform.OS = "android";
    const url = "https://github.com/org/repo/pull/22";
    expect(openWebLinkOnIOS(url)).toBe(false);
    await tryOpenWebLink(url);
    expect(openURL.mock.calls).toEqual([[url]]);
  });
});

describe("tryOpenWebLink", () => {
  it("opens web, mail and phone links only", async () => {
    openURL.mockResolvedValue(undefined);
    for (const url of ["https://example.com/a", "HTTP://example.com", "mailto:a@example.com"]) {
      await expect(tryOpenWebLink(url, "pull-request")).resolves.toBe(true);
    }
    for (const url of ["otherapp://open", "intent://x#Intent;end", "/owner/repo", ""]) {
      await expect(tryOpenWebLink(url, "pull-request")).resolves.toBe(false);
    }
    expect(openURL).toHaveBeenCalledTimes(3);
  });
});
