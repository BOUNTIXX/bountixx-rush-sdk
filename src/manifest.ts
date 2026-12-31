import type { RushManifest, RushManifestValidationIssue } from "./types.js";

/**
 * Validates the publishable manifest invariants shared by the app and the
 * verifier. This does not decide whether a challenge is objectively scoreable:
 * verifier-specific scoring checks belong in bountixx-rush-verifier.
 */
export function validateRushManifest(manifest: RushManifest): RushManifestValidationIssue[] {
  const issues: RushManifestValidationIssue[] = [];
  const requiredText: Array<[keyof RushManifest, string]> = [
    ["campaignId", manifest.campaignId],
    ["arenaId", manifest.arenaId],
    ["title", manifest.title],
    ["scoringMethod", manifest.scoringMethod],
  ];

  for (const [field, value] of requiredText) {
    if (!value.trim()) issues.push({ field, message: "Must not be empty." });
  }

  if (manifest.rulesVersion !== 1) {
    issues.push({ field: "rulesVersion", message: "Only rules version 1 is currently supported." });
  }

  const startsAt = Date.parse(manifest.startsAt);
  const endsAt = Date.parse(manifest.endsAt);
  if (Number.isNaN(startsAt)) issues.push({ field: "startsAt", message: "Must be a valid ISO date-time." });
  if (Number.isNaN(endsAt)) issues.push({ field: "endsAt", message: "Must be a valid ISO date-time." });
  if (!Number.isNaN(startsAt) && !Number.isNaN(endsAt) && endsAt <= startsAt) {
    issues.push({ field: "endsAt", message: "Must be after startsAt." });
  }

  const amount = manifest.prize.amount.trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(amount) || /^0(?:\.0+)?$/.test(amount)) {
    issues.push({ field: "prize.amount", message: "Must be a positive decimal string." });
  }
  if (!manifest.prize.asset.trim()) {
    issues.push({ field: "prize", message: "A reward asset is required." });
  }

  return issues;
}
