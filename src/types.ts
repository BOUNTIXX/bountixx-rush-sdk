export type RushChallengeType =
  | "coding"
  | "trivia"
  | "logic"
  | "math"
  | "writing"
  | "design"
  | "meme"
  | "mixed";

export type RushStatus = "draft" | "scheduled" | "live" | "settled" | "cancelled";

/** Activity primitives that can be composed into an organiser-led Community Rush. */
export type CommunityRushActivityType = "arena" | "quest" | "workshop" | "bounty";

export interface CommunityRushActivity {
  kind: CommunityRushActivityType;
  title: string;
  description: string;
  time: string;
  points: number;
}

/**
 * Public campaign metadata only. This is safe to display in web clients and
 * embeds; it deliberately excludes signer material and wallet credentials.
 */
export interface CommunityRushProgram {
  slug: string;
  name: string;
  community: string;
  status: "preview" | "live" | "upcoming";
  startsAt: string;
  endsAt: string;
  summary: string;
  rewardLabel: string;
  verification: "Bountixx score" | "Verified Rush";
  tracks: CommunityRushActivity[];
}

export interface RushManifest {
  campaignId: string;
  arenaId: string;
  title: string;
  challengeType: RushChallengeType;
  rulesVersion: 1;
  scoringMethod: string;
  startsAt: string;
  endsAt: string;
  prize: {
    asset: "XLM" | "USDC" | string;
    amount: string;
    network: "TESTNET" | "PUBLIC";
  };
  payout: "winner-takes-all" | "ranked";
  resultPolicy: "deterministic" | "organizer-reviewed";
}

export type RushManifestValidationIssue = {
  field: keyof RushManifest | "prize.amount";
  message: string;
};

export interface ResultAttestation {
  version: 1;
  manifestHash: string;
  campaignId: string;
  arenaId: string;
  winnerAddress: string;
  resultHash: string;
  issuedAt: string;
  verifierKeyId: string;
  signature: string;
}

/** What the Rush Vault contract says about one campaign. */
export type VaultCampaignStatus = "unfunded" | "funded" | "settled" | "refunded";

/**
 * A read-only view of one campaign in the Testnet Rush Vault. Everything except
 * `status` and the IDs is missing until a sponsor funds the campaign.
 */
export interface VaultCampaignView {
  vaultId: string;
  network: "TESTNET";
  /** The 32-byte key, as hex, that `vaultCampaignId()` derives. */
  vaultCampaignId: string;
  status: VaultCampaignStatus;
  sponsor?: string;
  verifier?: string;
  token?: string;
  /** The locked amount in stroops, as a string so that it never loses precision. */
  amountStroops?: string;
  manifestHash?: string;
  deadlineLedger?: number;
  /** The on-chain manifest hash equals the published one. */
  manifestMatches?: boolean;
  /** The locked token is native Testnet XLM, not a look-alike asset. */
  tokenIsNativeXlm?: boolean;
  /** The locked amount equals the published prize. */
  amountMatches?: boolean;
}
