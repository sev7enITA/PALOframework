# PALO n8n node tooling

Private, non-publishable build toolchain for `../n8n-nodes-palo-ai`.

The official n8n community-node validator forbids dependency overrides in the published node manifest. The installed node uses the workflow API supplied by its n8n host. The private development copy uses Zod 4.6.7 for [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). `run-bin.mjs` applies a version-checked migration of the workflow package's legacy IP and record schemas before exposing that copy to the build. Host installations manage their own dependencies.

The pinned CLI supports the authoring commands used by this project and predates its AI scaffolding dependencies. The ESLint bridge retains the official community-node rules for TypeScript, package metadata and node metadata.

Node.js 24 is required for clean installation and verification. CI must install both lockfiles, run `npm run security:audit` from the community-node directory and only then run the package verification and publication gates.
