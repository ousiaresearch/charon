# Maintaining Charon

Ousia Research owns maintenance of this fork. Use [GitHub issues](https://github.com/ousiaresearch/charon/issues) for bugs or questions. For a reproducible report, include the npm package version, Node.js version, Kafka version and server mode if known, and the smallest example that shows what went wrong. Keep credentials and production data out of reports.

Report potential vulnerabilities through [GitHub's private reporting form](https://github.com/ousiaresearch/charon/security/advisories/new), not a public issue.

## What we check

CI runs lint, TypeScript declarations, and the protocol and utility tests on Node.js 22. A separate job starts a pinned Apache Kafka 3.9.2 broker and uses Charon to create a topic, send two records, receive them in order, and read back the committed consumer offset. These are the baseline checks, not a certification for every Kafka release, hosted service, authentication method, or topology. Contributions for broader coverage are welcome.

## How we triage

- Start with install and upgrade regressions, delivery and offset correctness, then compatibility and new features.
- Reproduce a report on the tagged npm package when possible, then on `main`. Keep the two results separate.
- For changes to authentication, wire behavior, or offsets, ask for a focused regression and a test against the affected broker or service before merging. Existing behavior and limitations belong in the docs.
- Old issues imported from KafkaJS are leads, not confirmed Charon defects. Reproduce or mark their status before treating them as release blockers.

## Before a release

1. Confirm the exact commit passed CI and run the relevant broker or service checks.
2. Run `npm pack --dry-run`; check the public entry points and install the packed artifact in a clean project.
3. Update the changelog with verified behavior, compatibility limits, and any migration steps.
4. Review the intended npm dist-tag explicitly. Keep prereleases separate from stable releases. A `v*` Git tag triggers the existing publish workflow, so do not create one just to test CI.

The repository and npm names are intentionally stable: **Charon** and `@ousiaresearch/kafkajs`.
