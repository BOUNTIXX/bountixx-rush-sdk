import type { CommunityRushActivity, ResultAttestation, RushManifest, VaultCampaignView } from "./types.js";

/** A published Rush as the public Bountixx API returns it. */
export interface PublishedRush {
  id: string;
  slug: string;
  name: string;
  community: string;
  summary: string;
  status: "published";
  verification: "standard" | "verified";
  manifest: RushManifest;
  manifestHash: string | null;
  activities: CommunityRushActivity[];
  publishedAt: string | null;
  attestations?: ResultAttestation[];
}

export class RushClientError extends Error {
  override name = "RushClientError";
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export interface RushClientOptions {
  /** The address of a Bountixx deployment, such as "https://bountixx.example". */
  baseUrl: string;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}

/**
 * A read-only client for proof pages and community embeds. It sends no
 * credentials, so it only ever sees published campaigns.
 */
export function createRushClient({ baseUrl, fetcher = fetch, timeoutMs = 10_000 }: RushClientOptions) {
  const root = baseUrl.replace(/\/+$/, "");

  async function read<T>(path: string, key: string): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(`${root}${path}`, {
        headers: { accept: "application/json" },
        credentials: "omit",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new RushClientError("Bountixx could not be reached.");
    }
    const body = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok) {
      throw new RushClientError(typeof body?.error === "string" ? body.error : `Bountixx answered HTTP ${response.status}.`, response.status);
    }
    if (!body || body[key] === undefined) throw new RushClientError("Bountixx sent an unexpected answer.", response.status);
    return body[key] as T;
  }

  return {
    listRushes: () => read<PublishedRush[]>("/api/rushes", "campaigns"),
    getRush: (slug: string) => read<PublishedRush>(`/api/rushes/${encodeURIComponent(slug)}`, "campaign"),
    getProofMarks: (slug: string) => read<ResultAttestation[]>(`/api/rushes/${encodeURIComponent(slug)}/attestations`, "attestations"),
    getVault: (slug: string) => read<VaultCampaignView>(`/api/rushes/${encodeURIComponent(slug)}/vault`, "vault"),
  };
}
