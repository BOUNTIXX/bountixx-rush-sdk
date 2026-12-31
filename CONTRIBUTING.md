# Contributing to bountixx-rush-sdk

The public TypeScript package that the app, the verifier and outside sites share.

## Setup and checks

```bash
npm ci
npm test      # builds, then runs the tests
```

The SDK has no runtime dependencies and runs in browsers, workers and Node 22.
Please keep both of those true. `canonicalize()` and `vaultCampaignId()` decide
hashes that are already stored on-chain, so their output must never change.

## Ground rules

- Read `PROJECT_CONTEXT.md` before changing behaviour.
- Never commit secrets: no Stellar secret keys, PEM private keys, Bearer
  secrets, or database URLs. Use `.env.example` for variable names only.
- Stellar **Testnet only**. Do not add Mainnet configuration.
- Keep the trust model honest. The verifier is the authorised attester; do not
  describe results as trustless or fully on-chain.
- One focused change per pull request, with tests for new behaviour.

## Drips Wave contributors

Issues labelled for a Drips Wave program are scoped so they can be completed
within one Wave. Please:

- Apply through the Drips Wave app and wait to be assigned before starting.
- Ask questions on the issue if the scope is unclear, rather than guessing.
- Submit work you understand and have tested yourself. Untested or
  copy-pasted generated code, and trivial PRs made to farm points, will be
  closed.
