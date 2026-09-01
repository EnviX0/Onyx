# Database migration operations

Prisma migrations in `prisma/migrations` are the authoritative schema history. Production uses `npx prisma migrate deploy`; `prisma migrate dev` is only for local migration authoring.

## Creating a migration

1. Change `prisma/schema.prisma` on a development branch.
2. Run `npx prisma migrate dev --name descriptive_name` against an isolated development database.
3. Review the generated SQL for table rewrites, locks, destructive operations, defaults, and backfills.
4. Run unit and integration tests against a newly migrated database.
5. Commit the schema and generated migration together.

## Applying a production migration

1. Confirm a current recoverable backup and point-in-time recovery window.
2. Review database capacity and long-running transactions.
3. Put destructive or long-locking changes behind a maintenance window.
4. Run `npx prisma migrate status`.
5. Run `npx prisma migrate deploy` from one controlled release process.
6. Verify `GET /api/health`, migration status, and critical workflows.

Never use `prisma db push`, `migrate reset`, or development seeding against production. Never modify migration SQL after it has been applied. Use an additive corrective migration.

## Zero-downtime pattern

Use expand-and-contract changes: add nullable columns/tables first, deploy code that supports both shapes, backfill in bounded batches, enforce constraints later, and remove old fields only after every running release no longer depends on them.

