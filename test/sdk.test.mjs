import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import {
  attestationMatchesManifest, canonicalize, createRushClient, hashManifest, isStellarAccountAddress,
  RushClientError, stroopsToXlm, unsignedAttestation, validateRushManifest, vaultCampaignId, verifyAttestation, xlmToStroops,
} from "../dist/index.js";

const manifest = {
  campaignId: "campaign-1", arenaId: "arena-1", title: "Builder Rush", challengeType: "coding", rulesVersion: 1,
  scoringMethod: "Published tests", startsAt: "2026-12-01T00:00:00.000Z", endsAt: "2026-12-08T00:00:00.000Z",
  prize: { asset: "XLM", amount: "25", network: "TESTNET" }, payout: "winner-takes-all", resultPolicy: "deterministic",
};

test("canonical JSON does not depend on key order", () => {
  assert.equal(canonicalize({ b: [1, { d: null, c: "x" }], a: true }), '{"a":true,"b":[1,{"c":"x","d":null}]}');
  assert.equal(canonicalize({ a: 1, b: 2 }), canonicalize({ b: 2, a: 1 }));
});

test("manifest hash equals a plain SHA-256 of the canonical JSON", async () => {
  assert.equal(await hashManifest(manifest), createHash("sha256").update(canonicalize(manifest)).digest("hex"));
  assert.notEqual(await hashManifest(manifest), await hashManifest({ ...manifest, title: "Other" }));
});

test("the vault campaign key is stable", async () => {
  // A changed value here would orphan every funded campaign.
  assert.equal(await vaultCampaignId("campaign-1"), createHash("sha256").update("bountixx:rush-vault:v1:campaign-1").digest("hex"));
  await assert.rejects(vaultCampaignId("  "));
});

test("manifest validation names the broken field", () => {
  assert.deepEqual(validateRushManifest(manifest), []);
  const fields = (change) => validateRushManifest({ ...manifest, ...change }).map((issue) => issue.field);
  assert.deepEqual(fields({ title: " " }), ["title"]);
  assert.deepEqual(fields({ endsAt: manifest.startsAt }), ["endsAt"]);
  assert.deepEqual(fields({ startsAt: "soon" }), ["startsAt"]);
  for (const amount of ["0", "0.00", "-1", "1e3", "01", ""]) {
    assert.deepEqual(fields({ prize: { ...manifest.prize, amount } }), ["prize.amount"], amount);
  }
});

test("manifest validation covers every field it checks", () => {
  const badCases = [
    ["an empty campaign id", { campaignId: "" }, "campaignId"],
    ["a whitespace-only arena id", { arenaId: "  " }, "arenaId"],
    ["an empty title", { title: "" }, "title"],
    ["a whitespace-only scoring method", { scoringMethod: " " }, "scoringMethod"],
    ["a rules version other than 1", { rulesVersion: 2 }, "rulesVersion"],
    ["a start time that is not a date", { startsAt: "next week" }, "startsAt"],
    ["an end time that is not a date", { endsAt: "whenever" }, "endsAt"],
    ["an end time before the start time", { endsAt: "2026-11-30T00:00:00.000Z" }, "endsAt"],
    ["an end time equal to the start time", { endsAt: manifest.startsAt }, "endsAt"],
    ["a prize amount of zero", { prize: { ...manifest.prize, amount: "0.0" } }, "prize.amount"],
    ["a prize amount with a leading plus", { prize: { ...manifest.prize, amount: "+25" } }, "prize.amount"],
    ["a prize amount with a trailing dot", { prize: { ...manifest.prize, amount: "25." } }, "prize.amount"],
    ["a missing reward asset", { prize: { ...manifest.prize, asset: "" } }, "prize"],
    ["a whitespace-only reward asset", { prize: { ...manifest.prize, asset: " " } }, "prize"],
  ];
  for (const [name, change, field] of badCases) {
    const issues = validateRushManifest({ ...manifest, ...change });
    assert.deepEqual(issues.map((issue) => issue.field), [field], name);
    assert.ok(issues[0].message.length > 0, name);
  }

  const goodCases = [
    ["the example manifest", {}],
    ["a fractional prize amount", { prize: { ...manifest.prize, amount: "0.5" } }],
    ["a prize amount with cents", { prize: { ...manifest.prize, amount: "10.25" } }],
    ["a different reward asset", { prize: { ...manifest.prize, asset: "USDC" } }],
    ["a one-second campaign", { endsAt: "2026-12-01T00:00:01.000Z" }],
  ];
  for (const [name, change] of goodCases) {
    assert.deepEqual(validateRushManifest({ ...manifest, ...change }), [], name);
  }

  // Several broken fields are all reported, not just the first.
  const several = validateRushManifest({ ...manifest, title: "", rulesVersion: 2, endsAt: "whenever" });
  assert.deepEqual(several.map((issue) => issue.field), ["title", "rulesVersion", "endsAt"]);
});

test("XLM amounts convert both ways without losing a stroop", () => {
  for (const [stroops, xlm] of [["0", "0"], ["1", "0.0000001"], ["15000000", "1.5"], ["250000000", "25"], ["9223372036854775807", "922337203685.4775807"]]) {
    assert.equal(stroopsToXlm(stroops), xlm);
    assert.equal(xlmToStroops(xlm).toString(), stroops);
  }
  assert.equal(stroopsToXlm(-15_000_000n), "-1.5");
  for (const bad of ["1.00000001", "-1", "abc", "", "1."]) assert.throws(() => xlmToStroops(bad), undefined, bad);
  assert.throws(() => stroopsToXlm("1.5"));
});

test("account addresses are checked with their checksum", () => {
  const good = "GDXT6YL4T2D6D6NGGCR2FUS2C5TU4S7CEMGN56PQFXKCF5FPYXAPIUVF";
  assert.equal(isStellarAccountAddress(good), true);
  assert.equal(isStellarAccountAddress(good.replace("6YL4", "6YL5")), false);
  assert.equal(isStellarAccountAddress(good.toLowerCase()), false);
  assert.equal(isStellarAccountAddress("CCPJVD6QMCJPD7XX6TE6GTTKOS3FOWWFGAMBZDPA2AHDWW5VOJVI6OF2"), false);
  assert.equal(isStellarAccountAddress(""), false);
});

test("a Proof Mark verifies only when nothing was changed", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const pem = publicKey.export({ type: "spki", format: "pem" });
  const unsigned = {
    version: 1, manifestHash: await hashManifest(manifest), campaignId: "campaign-1", arenaId: "arena-1",
    winnerAddress: "GDXT6YL4T2D6D6NGGCR2FUS2C5TU4S7CEMGN56PQFXKCF5FPYXAPIUVF", resultHash: "a".repeat(64),
    issuedAt: "2026-12-08T00:00:01.000Z", verifierKeyId: "key-1",
  };
  const attestation = { ...unsigned, signature: sign(null, Buffer.from(unsignedAttestation(unsigned)), privateKey).toString("base64url") };

  assert.equal(await verifyAttestation(attestation, pem), true);
  assert.equal(await verifyAttestation({ ...attestation, winnerAddress: "someone-else" }, pem), false);
  assert.equal(await verifyAttestation({ ...attestation, signature: "nonsense" }, pem), false);
  assert.equal(await verifyAttestation(attestation, "not a key"), false);
  const other = generateKeyPairSync("ed25519").publicKey.export({ type: "spki", format: "pem" });
  assert.equal(await verifyAttestation(attestation, other), false);

  assert.equal(await attestationMatchesManifest(attestation, manifest), true);
  assert.equal(await attestationMatchesManifest(attestation, { ...manifest, title: "Edited rules" }), false);
});

test("the client reads public data and explains failures", async () => {
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push(url);
    assert.equal(init.credentials, "omit");
    if (url.endsWith("/vault")) return Response.json({ vault: { status: "funded" } });
    if (url.endsWith("/api/rushes")) return Response.json({ campaigns: [] });
    return Response.json({ error: "Community Rush not found." }, { status: 404 });
  };
  const client = createRushClient({ baseUrl: "https://bountixx.example/", fetcher });
  assert.deepEqual(await client.listRushes(), []);
  assert.equal((await client.getVault("a b")).status, "funded");
  assert.equal(seen[1], "https://bountixx.example/api/rushes/a%20b/vault");
  await assert.rejects(client.getRush("missing"), (error) => error instanceof RushClientError && error.status === 404);

  const offline = createRushClient({ baseUrl: "https://bountixx.example", fetcher: async () => { throw new Error("down"); } });
  await assert.rejects(offline.listRushes(), /could not be reached/);
});
