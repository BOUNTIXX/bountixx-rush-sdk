import { canonicalize } from "./canonical.js";
import type { RushManifest } from "./types.js";

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** SHA-256 of a UTF-8 string, as lowercase hex. Uses Web Crypto, so it runs in browsers and Node. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}

/** The digest recorded when a manifest is published, signed in a Proof Mark, and locked in the vault. */
export function hashManifest(manifest: RushManifest): Promise<string> {
  return sha256Hex(canonicalize(manifest));
}

/**
 * The 32-byte key of a campaign inside the Rush Vault, as hex. The prefix keeps
 * it apart from every other hash in the system. Changing it orphans funded
 * campaigns, so treat it as permanent.
 */
export function vaultCampaignId(campaignId: string): Promise<string> {
  if (!campaignId.trim()) return Promise.reject(new Error("A campaign ID is required."));
  return sha256Hex(`bountixx:rush-vault:v1:${campaignId}`);
}
