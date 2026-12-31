# Showing a Community Rush on your own site

## The four things to match

1. **The manifest** is the readable rules document. `hashManifest(manifest)` gives its
   fingerprint: SHA-256 over JSON with sorted keys.
2. **The vault record** on Stellar holds that same fingerprint, the prize and the
   sponsor. Its key is `vaultCampaignId(manifest.campaignId)`.
3. **The Proof Mark** (`ResultAttestation`) is the verifier's signed statement of who
   won. It names the same fingerprint, campaign and arena.
4. **The payout** is a transaction on the vault contract.

If the fingerprint differs between any two of them, treat the result as unverified.

## Reading

`createRushClient({ baseUrl })` reads the public routes of a Bountixx site. It sends
no credentials, so it only sees published campaigns.

`getVault(slug)` returns the live vault record. Show a prize as locked only when
`status` is `"funded"` and `manifestMatches`, `tokenIsNativeXlm` and `amountMatches`
are all true. A record that fails one of them was funded with different rules, a
different token or a different amount.

## Checking a signature

Get the verifier's public key from someone you trust, not from the same page that
shows the result. `verifyAttestation` returns `false` for anything malformed.
It needs Ed25519 in Web Crypto, which current browsers and Node 22 have.

## Words

The first release relies on one authorized verifier. Do not call a result trustless,
permissionless or fully decentralized. Say "sponsor-funded prize". Prizes are Testnet
XLM and have no cash value.
