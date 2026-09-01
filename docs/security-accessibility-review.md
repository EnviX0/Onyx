# Security and accessibility review

## Implemented controls

- Server-side role authorization for administrator and provider routes.
- Hashed, expiring, revocable provider and customer tokens.
- AES-256-GCM provider credential encryption.
- HMAC callback authentication, replay controls, idempotency, SSRF protection, and rate limiting.
- Explicit customer-safe quote serialization.
- Zod validation, parameterized Prisma access, audit records, and secret-safe structured errors.
- Content security, frame, content-type, referrer, permissions, and opener headers.
- Keyboard skip navigation, semantic navigation landmarks, visible focus, live regions, reduced-motion support, responsive layouts, and route error/loading states.

## Pre-launch manual review

- Test keyboard-only operation for request, provider quote, admin review, comparison, selection, and callback workflows.
- Test VoiceOver and NVDA announcements, form errors, labels, table headings, dialogs, and status changes.
- Confirm text and focus contrast against WCAG 2.2 AA using an automated scanner and manual inspection.
- Test 200% and 400% zoom and phone widths without loss of functionality.
- Review aircraft image alternative text and meaningful link/button names with real content.
- Run dependency, SAST, and secret scans in CI; remediate high/critical findings.
- Perform an authenticated penetration test covering broken access control, token leakage, CSRF, callback replay, SSRF, upload handling, and rate-limit bypass.

## Known launch blockers

- The monitoring interface currently uses structured console output; connect Sentry or an equivalent production implementation.
- File validation is present, but malware scanning remains `NOT_CONFIGURED`.
- Legal and regulatory language requires qualified professional review.
- CSP currently permits inline scripts/styles for Next.js compatibility; migrate to nonce-based CSP as part of further hardening.

