# Production deployment

## Recommended topology

- Next.js application: Vercel, or another Node.js 20+ host.
- PostgreSQL 15+: managed PostgreSQL with TLS, automated backups, point-in-time recovery, and a connection pooler.
- Images: Vercel Blob.
- Email: Resend with a verified sending domain.
- Worker: a scheduled or continuously running Node.js process executing `npm run jobs:work`.

The web application and worker must use the same release, database, encryption key, and environment configuration.

## Required production configuration

Configure these in the host's secret manager, not in committed files:

| Variable | Production requirement |
| --- | --- |
| `DATABASE_URL` | TLS-enabled, least-privileged PostgreSQL application connection. Use a pooled URL if required by the host. |
| `AUTH_SECRET` | At least 32 random characters; generate independently for production. |
| `AUTH_TRUST_HOST` | `true` when deployed behind the trusted platform proxy. |
| `RESEND_API_KEY` | Domain-restricted sending key. |
| `EMAIL_FROM` | Address on the verified Resend domain. |
| `ADMIN_NOTIFICATION_EMAIL` | Monitored operations inbox. |
| `SUBMISSION_HASH_SECRET` | Independent random secret of at least 32 characters. |
| `PROVIDER_ENCRYPTION_KEY` | Exactly 32 random bytes, base64 encoded. Back this up separately. |
| `APP_URL` | Canonical HTTPS origin without a trailing path. |
| `BLOB_READ_WRITE_TOKEN` | Production Vercel Blob read/write token. |

Do not configure `SEED_ADMIN_PASSWORD` or `SEED_PROVIDER_PASSWORD` in production unless intentionally running the development seed, which is not recommended.

## Release procedure

1. Provision PostgreSQL, Blob, Resend, DNS, and HTTPS.
2. Configure production environment variables.
3. Run `npm ci` and `npm run build` in CI.
4. Back up the database before schema changes.
5. Run `npx prisma migrate deploy` once as a release step, not concurrently in every application instance.
6. Run `npm run db:airports` for a new database or whenever the reviewed airport snapshot changes.
7. Deploy the web release.
8. Deploy or schedule the worker with `npm run jobs:work`.
9. Verify `GET /api/health`, sign-in, request submission, provider access, and a secure comparison link.
10. Confirm email delivery and inspect `EmailLog`, failed jobs, and provider integration events.

## Vercel notes

Set all secrets separately for Production and Preview. Do not connect preview deployments to the production database. The database worker needs a scheduler or separate service because a web deployment alone does not continuously drain the durable queue. Schedule it frequently enough for the expected delivery latency and alert when queued work ages beyond that interval.

## Scheduling the database worker

`npm run jobs:work` is a one-shot process: it claims queued rows safely, processes up to 50 available jobs, records retries or dead-letter failures, disconnects from PostgreSQL, and exits. Deploy it from the same repository and commit as the web application.

For Railway or Render:

1. Create a second service from this repository; do not expose it as a web service.
2. Use `npm ci` as the build command and `npm run jobs:work` as the run/start command.
3. Copy the same production environment variables used by the web app. At minimum the worker needs the production database and application secrets; provider delivery also needs the email, URL, and provider-encryption configuration.
4. Set the UTC cron schedule to `*/5 * * * *` to drain jobs every five minutes.
5. Trigger it manually once and confirm it exits successfully.
6. Verify `/api/health` reports no growing queue or dead-letter jobs, and configure platform alerts for failed runs.

The worker uses PostgreSQL row locks and idempotency keys, but overlapping schedules should still be avoided. If more than 50 jobs routinely accumulate in five minutes, run it more frequently on a platform that permits that interval or convert it to a continuously running worker loop with graceful shutdown and monitoring.

Vercel Cron invokes HTTP functions rather than shell commands. The current repository intentionally does not expose the worker through an HTTP route, so use a separate scheduled service for the existing implementation. Adding a Vercel cron endpoint later requires `CRON_SECRET` authentication, function-duration review, and concurrency controls.

## Rollback

Application rollback and database rollback are separate decisions. Prefer forward-compatible migrations and roll the application back only when the previous release supports the migrated schema. Never edit an already-applied migration. For a destructive schema incident, stop writes, restore to a separate database, validate it, then switch the connection string during a controlled maintenance window.

## Launch gates

- Replace all development/test accounts and review administrative access.
- Configure external error monitoring by implementing the `ErrorMonitor` interface in `server/monitoring/service.ts`.
- Connect a malware-scanning provider; uploads currently record `NOT_CONFIGURED`.
- Establish an operational cadence for reviewing and refreshing the OurAirports snapshot; it is not authoritative navigation data.
- Complete legal review for broker/operator disclosures, privacy, terms, insurance, taxes, and applicable charter regulations.
- Perform a real-device accessibility and browser review.
