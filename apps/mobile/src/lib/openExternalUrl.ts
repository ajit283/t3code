import { openInSafari, webLinkUrl } from "@t3tools/shared/url";
import * as Schema from "effect/Schema";
import { Linking, Platform } from "react-native";

const ExternalUrlTarget = Schema.Literals([
  "file-preview",
  "markdown-link",
  "pull-request",
  "provider-auth",
  "mcp-app",
  "secret-request",
  "external-link",
]);

export type ExternalUrlTarget = typeof ExternalUrlTarget.Type;

export class ExternalUrlOpenError extends Schema.TaggedError<ExternalUrlOpenError>()(
  "ExternalUrlOpenError",
  {
    target: ExternalUrlTarget,
    scheme: Schema.String,
    host: Schema.optional(Schema.String),
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to open ${this.target} URL with the ${this.scheme} scheme.`;
  }
}

function externalUrlMetadata(url: string): { readonly scheme: string; readonly host?: string } {
  try {
    const parsed = new URL(url);
    return {
      scheme: parsed.protocol.replace(/:$/, "") || "unknown",
      host: parsed.hostname || undefined,
    };
  } catch {
    return {
      scheme: /^([a-z][a-z\d+.-]*):/i.exec(url)?.[1]?.toLowerCase() ?? "unknown",
    };
  }
}

export async function tryOpenExternalUrl(
  url: string,
  target: ExternalUrlTarget = "external-link",
): Promise<boolean> {
  try {
    if (
      Platform.OS === "ios" &&
      (target === "external-link" || target === "markdown-link" || target === "pull-request")
    ) {
      return await openInSafari(url, (href) => Linking.openURL(href));
    }
    await Linking.openURL(url);
    return true;
  } catch (cause) {
    const error = new ExternalUrlOpenError({ target, ...externalUrlMetadata(url), cause });
    console.error(error.message, {
      _tag: error._tag,
      target: error.target,
      scheme: error.scheme,
      host: error.host,
      stack: error.stack,
    });
    return false;
  }
}

/**
 * For a link in rendered text, such as a pull request body: opens web, mail and phone links
 * only.
 */
export async function tryOpenWebLink(
  url: string,
  target: ExternalUrlTarget = "external-link",
): Promise<boolean> {
  const href = Platform.OS === "ios" ? (webLinkUrl(url) ?? url) : url;
  return /^(?:https?|mailto|tel):/i.test(href) && (await tryOpenExternalUrl(href, target));
}

/** True when iOS takes the tap and the caller should skip its in-app preview. */
export function openWebLinkOnIOS(url: string | null | undefined): boolean {
  const web = Platform.OS === "ios" ? webLinkUrl(url) : null;
  if (!web) return false;
  void tryOpenExternalUrl(web);
  return true;
}
