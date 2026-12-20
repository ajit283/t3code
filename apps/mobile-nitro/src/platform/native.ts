import { T3Platform } from "app-t3platform";
import { openInSafari, webLinkUrl } from "@t3tools/shared/url";
import { Platform } from "nitro-ui-core";

let instance: T3Platform | undefined;

/** The app's native platform module, created on first use. */
export function t3Platform(): T3Platform {
  instance ??= new T3Platform();
  return instance;
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength &&
    bytes.buffer instanceof ArrayBuffer
    ? bytes.buffer
    : bytes.slice().buffer;
}

/** A v4 UUID from the platform CSPRNG. */
export function randomUUID(): `${string}-${string}-${string}-${string}-${string}` {
  const bytes = new Uint8Array(t3Platform().randomBytes(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const clipboardWriteListeners = new Set<() => void>();

/** Subscribes to clipboard writes so pending async copies can cancel before overwriting newer ones. */
export function subscribeClipboardWriteStart(listener: () => void): () => void {
  clipboardWriteListeners.add(listener);
  return () => {
    clipboardWriteListeners.delete(listener);
  };
}

export function notifyClipboardWriteStart(): void {
  for (const listener of clipboardWriteListeners) {
    listener();
  }
}

/** Copies `text` with a success haptic, like apps/mobile's copyTextWithHaptic. */
export function copyText(text: string): void {
  notifyClipboardWriteStart();
  t3Platform().copyText(text);
}

/** Sign-in and secret requests must use their original system handoff. */
export function openSystemUrl(url: string): void {
  void t3Platform().openURL(url);
}

/** True when iOS takes the tap and the caller should skip its in-app preview. */
export function openWebLinkOnIOS(url: string | null | undefined): boolean {
  const web = Platform.OS === "ios" ? webLinkUrl(url) : null;
  if (!web) return false;
  void openInSafari(web, (href) => t3Platform().openURL(href));
  return true;
}

export function openUrl(url: string): void {
  if (!openWebLinkOnIOS(url)) openSystemUrl(url);
}
