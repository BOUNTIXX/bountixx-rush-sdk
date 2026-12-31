import type { ResultAttestation } from "./types.js";

/** Stable JSON for hashes and signatures. Keep this format backwards compatible. */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`)
    .join(",")}}`;
}

export function unsignedAttestation(attestation: Omit<ResultAttestation, "signature">): string {
  return canonicalize(attestation);
}
