# Onyx Jets

Production-hardening foundation for the complete Onyx Jets MVP. It includes the request, provider, quote-review, and customer-comparison workflows plus automated verification, health reporting, security headers, accessible loading/error states, and deployment and recovery runbooks.

## Architecture

- `app/` — Next.js App Router pages, actions, and API routes
- `components/` — interactive user-interface components
- `lib/` — environment and database infrastructure
- `server/` — server-only authorization and future services
- `prisma/` — normalized schema, migrations, and development seed
- `types/` — framework type augmentation

Auth.js uses server-validated credentials and JWT sessions; authorization is enforced server-side. PostgreSQL is the system of record through Prisma. `Job` is the durable queue foundation; a worker and application jobs arrive in Phase 5.

Airport lookup uses a PostgreSQL-backed, replaceable `AirportService` populated with 34,991 deduplicated operational facilities from the public-domain OurAirports global dataset. Route distance uses great-circle coordinates, and flight durations are explicitly estimates; this lookup data is not authoritative navigation or live operational data. See `data/airports-source.md` for provenance and refresh instructions.

Transactional messages use Resend when `RESEND_API_KEY` is configured. Otherwise development uses `DevelopmentConsoleTransport`, which logs only recipient and subject and does not claim delivery.

Provider credentials use AES-256-GCM authenticated encryption. Set `PROVIDER_ENCRYPTION_KEY` to exactly 32 random bytes encoded as base64. Losing or changing this key makes saved credentials unreadable; manage and back it up through a production secret manager.

Run queued matching and provider-delivery work with `npm run jobs:work`. The command safely claims available jobs with PostgreSQL row locks and exits when the queue is empty, making it suitable for a scheduled worker. Continuous production worker hosting and alert delivery are completed during deployment hardening.

Aircraft images use Vercel Blob when `BLOB_READ_WRITE_TOKEN` is configured. Development otherwise stores images under ignored `public/uploads`; production fails closed without the Blob token. The malware-scanner interface records `NOT_CONFIGURED` until a scanning provider is connected and must be reviewed before launch.

## Local setup

Prerequisites: Node.js 20+, npm, and PostgreSQL 15+.

1. Copy `.env.example` to `.env` and replace every placeholder.
2. Create the PostgreSQL database named in `DATABASE_URL`.
3. Run `npm install`.
4. Run `npm run db:migrate`.
5. Run `npm run db:seed`.
6. Run `npm run dev`, then visit `http://localhost:3000`.

Test accounts are `admin@example.test`, `provider1@example.test`, and `provider2@example.test`, using only the development passwords supplied in the environment. Every seeded organization and user is labeled as test data.

## Verification

Run `npm test`, `npm run test:integration`, `npm run lint`, `npm run typecheck`, and `npm run build`. After deployment, verify `GET /api/health` and the main workflow using isolated test records.

## Security and launch note

Do not use seed credentials in production. Secrets are excluded from version control. Aviation disclosures, terms, privacy language, insurance, broker licensing, taxes, payments, and jurisdiction-specific obligations require review by qualified professionals before launch; technical preparation does not establish legal compliance.

## Production operations

See `docs/deployment.md`, `docs/database-migrations.md`, `docs/backup-recovery.md`, `docs/security-accessibility-review.md`, and `docs/provider-integrations.md`. Deployment still requires external infrastructure, production secrets, operational alerting, malware scanning, a complete airport dataset, and legal review; source-code completion does not perform those external launch steps.
