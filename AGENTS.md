# Project notes for AI assistants

- Node 24 LTS (`.nvmrc`); package manager is **npm** (not yarn). Run commands after `source ~/.nvm/nvm.sh && nvm use`.
- Checks before committing: `npm run typecheck && npm test && scripts/check-secrets.sh`.
- Ingestion uses **Jetstream** (`src/util/jetstream.ts`), not the CBOR firehose. The 2023 `@atproto/*` firehose code could not parse the current relay and was removed.
- `src/lexicon/` is generated code from 2023, used only to serve `getFeedSkeleton`/`describeFeedGenerator`. Don't hand-edit it.
- Pinned on purpose: `kysely` stays on 0.28.x (0.29 is ESM-only and this project is CommonJS); `@atproto/*` stays on its old versions until there's a deliberate migration. The remaining `npm audit` zod advisory comes from those packages; inbound data is small, size-limited XRPC params.
- DB changes: add a new numbered migration in `src/db/migrations.ts` and update `src/db/schema.ts`. Never edit existing migrations, because production data depends on them.
- Never commit `.env`, `data/`, or backups. Never print secrets.
- Deployment is Docker Compose + Caddy on a droplet; see `docs/deploy.md`.
