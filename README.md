# Bountixx Rush SDK

[![CI](https://github.com/BOUNTIXX/bountixx-rush-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/BOUNTIXX/bountixx-rush-sdk/actions/workflows/ci.yml)

One small TypeScript package that lets the Bountixx app, its verifier and any other
site agree on the rules of a Community Rush, check who won, and see whether the prize
was really locked and paid on Stellar Testnet.

It has no runtime dependencies, holds no keys, and runs in browsers, workers and
Node 22 or newer.

## Use it

It is not on npm yet. Clone it next to your project, build it, and add it as a local
dependency:

```bash
git clone https://github.com/BOUNTIXX/bountixx-rush-sdk.git
(cd bountixx-rush-sdk && npm ci && npm run build)
npm install ./bountixx-rush-sdk
```

Check a result without trusting the page that shows it:

```ts
import { attestationMatchesManifest, createRushClient, verifyAttestation } from "@bountixx/rush-sdk";

const rush = createRushClient({ baseUrl: "https://your-bountixx-site.example" });
const { manifest } = await rush.getRush("builder-rush");
const [proof] = await rush.getProofMarks("builder-rush");

const signed = await verifyAttestation(proof, VERIFIER_PUBLIC_KEY_PEM);
const sameRules = await attestationMatchesManifest(proof, manifest);
```

## What is in it

| Need | Use |
| --- | --- |
| The rules of a Rush | `RushManifest`, `validateRushManifest` |
| The fingerprint of those rules | `canonicalize`, `hashManifest` |
| The ID a vault uses for a campaign | `vaultCampaignId` |
| Check a signed result | `verifyAttestation`, `attestationMatchesManifest` |
| XLM amounts without rounding | `xlmToStroops`, `stroopsToXlm` |
| Check an address for typing mistakes | `isStellarAccountAddress` |
| Read published campaigns, results and vaults | `createRushClient` |

[docs/INTEGRATION.md](docs/INTEGRATION.md) explains how the pieces fit together.

## What a check proves

A valid signature proves that the authorized verifier stands behind a result, and
that nobody changed it afterwards. It does not prove that the scoring itself was
right. Please say so wherever you show a result.

## The other repositories

| Repository | What it does |
| --- | --- |
| [bountixx-app](https://github.com/BOUNTIXX/bountixx-app) | The website: live Arenas, Community Rush pages, prize funding |
| [bountixx-rush-contracts](https://github.com/BOUNTIXX/bountixx-rush-contracts) | The Soroban vault that holds and pays a prize |
| [bountixx-rush-verifier](https://github.com/BOUNTIXX/bountixx-rush-verifier) | Signs the result and tells the vault to pay |
| [bountixx-rush-sdk](https://github.com/BOUNTIXX/bountixx-rush-sdk) | Shared types, hashing and checks for all three, and for other sites |

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). MIT licensed.
