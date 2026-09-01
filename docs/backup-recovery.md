# Backup and recovery

## Backup policy

Use managed PostgreSQL automated backups plus point-in-time recovery. A practical starting policy is daily backups retained for 30 days and point-in-time logs retained for at least 7 days; adjust for contractual and privacy requirements. Enable provider-side encryption and restrict restore access.

The `PROVIDER_ENCRYPTION_KEY` is not stored in PostgreSQL. Back it up in a separate secrets manager with version history and break-glass access. A database restore without the matching key cannot decrypt provider credentials. Vercel Blob objects require their own retention/deletion policy because database backups contain only object references.

## Recovery objectives

Define and approve an RPO (acceptable data loss) and RTO (acceptable recovery time) before launch. Test restores at least quarterly and after material infrastructure changes.

## Restore drill

1. Create a new isolated database; do not overwrite production during validation.
2. Restore the selected snapshot or point in time.
3. Configure a temporary application with the restored database and the matching encryption key.
4. Run `npx prisma migrate status` and `GET /api/health`.
5. Verify recent requests, quotes, audit logs, customer interactions, email logs, and provider credential decryption.
6. Reconcile Blob references and verify representative aircraft images.
7. Record duration, data-loss window, failures, and corrective actions.
8. For a real incident, freeze writes and switch production only after business and technical approval.

## Incident priorities

Preserve audit evidence, revoke exposed credentials, rotate affected secrets, invalidate customer/provider access tokens, notify stakeholders under the applicable incident plan, and avoid logging raw credentials or customer access links.

