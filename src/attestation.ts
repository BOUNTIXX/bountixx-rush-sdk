import { unsignedAttestation } from "./canonical.js";
import { hashManifest } from "./hash.js";
import type { ResultAttestation, RushManifest } from "./types.js";

function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/**
 * Checks that a Proof Mark was signed by the holder of a verifier's Ed25519 key.
 * `publicKeyPem` is the verifier's published "PUBLIC KEY" PEM. It returns false
 * for any malformed input rather than throwing.
 *
 * A valid signature means the authorized verifier stands behind this result. It
 * does not prove that the scoring itself was right.
 */
export async function verifyAttestation(attestation: ResultAttestation, publicKeyPem: string): Promise<boolean> {
  try {
    const { signature, ...unsigned } = attestation;
    const der = decodeBase64(publicKeyPem.replace(/-----(?:BEGIN|END) PUBLIC KEY-----|\s/g, ""));
    const key = await globalThis.crypto.subtle.importKey("spki", der, { name: "Ed25519" }, false, ["verify"]);
    const message = new TextEncoder().encode(unsignedAttestation(unsigned));
    return await globalThis.crypto.subtle.verify({ name: "Ed25519" }, key, decodeBase64(signature), message);
  } catch {
    return false;
  }
}

/** Checks that a Proof Mark belongs to exactly this manifest: same rules, campaign and arena. */
export async function attestationMatchesManifest(attestation: ResultAttestation, manifest: RushManifest): Promise<boolean> {
  return attestation.campaignId === manifest.campaignId
    && attestation.arenaId === manifest.arenaId
    && attestation.manifestHash === await hashManifest(manifest);
}
