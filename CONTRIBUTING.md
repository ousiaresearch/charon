# Contributing to Charon

Thanks for helping with Charon, Ousia Research's fork of KafkaJS. The
[maintenance notes](MAINTAINING.md) explain what we test and how we handle releases.

## Getting started

```bash
# Clone and install
git clone https://github.com/ousiaresearch/charon.git
cd charon
yarn install --frozen-lockfile
```

**Requirements:**
- Node.js 22 for the same baseline as CI
- Yarn Classic (1.22.22 in CI)
- A disposable Kafka broker for the broker smoke; Docker Compose v2 for the legacy fixture files

## Running tests

### Unit tests

```bash
# The CI protocol and utility suite; no broker needed
node_modules/.bin/jest --ci --runInBand --no-watchman 'src/(protocol|utils)/'
```

### Lint

```bash
yarn lint
```

### Type checks

```bash
yarn test:types
```

### Broker smoke (disposable local Kafka)

The smoke creates and deletes its own randomly named topic and commits an offset for its own consumer group. Do not point it at a development or production broker you need to keep unchanged.

```bash
docker run --rm -d --name charon-smoke-kafka -p 127.0.0.1:9092:9092 apache/kafka:3.9.2
# Wait for Kafka to start, then:
CHARON_SMOKE_BROKER=127.0.0.1:9092 node scripts/smoke-broker.js
docker stop charon-smoke-kafka
```

### Legacy integration fixtures

These exercise additional broker-specific behavior. They are not the current CI baseline; their old Docker images and versions are not necessarily still supported.

```bash
# Start Kafka 2.4
docker compose -f docker-compose.2_4.yml up -d

# Run integration tests
yarn jest --testPathPattern='src/.*/__tests__/.*\.spec\.js$' --forceExit

# Stop Kafka when done
docker compose -f docker-compose.2_4.yml down
```

Other Kafka versions available:
- `docker-compose.2_2.yml` — Kafka 2.2
- `docker-compose.2_3.yml` — Kafka 2.3
- `docker-compose.2_4_oauthbearer.yml` — Kafka 2.4 + OAuth

## Project structure

```
src/
├── index.js           # Public API surface
├── admin/             # Topic/partition/ACL management
├── broker/            # Broker connection + request dispatch
├── cluster/           # Cluster discovery + metadata
├── consumer/          # Consumer groups, fetch manager, offset management
│   └── assigners/     # Partition assignment strategies
├── producer/          # Message production, batching, compression
│   └── partitioners/  # Default, Java-compatible, murmur2
├── protocol/          # Kafka wire protocol encoding/decoding
│   ├── requests/      # Request builders
│   ├── message/       # Message format v0/v1
│   ├── messageSet/    # Message set encoding
│   ├── recordBatch/   # Record batch v2 (Kafka 0.11+)
│   └── sasl/          # SASL authentication
├── network/           # TCP connection pool, request queue
├── retry/             # Exponential backoff
├── loggers/           # Pluggable logging
├── instrumentation/   # Event emitters for metrics
└── utils/             # Shared utilities
```

## Pull request process

1. **Open an issue first** unless it's a trivial fix
2. **Write tests** — all PRs need passing tests
3. **Run lint + types** — `yarn lint && yarn test:types`
4. **Keep it focused** — one concern per PR
5. **Update docs** if you change the public API
6. **Be patient** — this is volunteer-maintained

## Commit conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add KRaft support for Kafka 3.3+
fix: prevent consumer crash on rebalance timeout
perf: optimize metadata refresh path
docs: update migration guide for v3
chore: update dev dependencies
```

## Code style

- Prettier for formatting (`yarn format`)
- ESLint for linting (`yarn lint`)
- Existing patterns are law — match what's there
- No `console.log` — use the logger (`this.logger.debug(...)`)

## Questions?

[Open a discussion](https://github.com/ousiaresearch/charon/discussions) or
[file an issue](https://github.com/ousiaresearch/charon/issues/new).
