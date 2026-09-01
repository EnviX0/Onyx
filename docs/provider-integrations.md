# Provider API and webhook integration guide

Phase 7 exposes generic, configuration-driven adapters. It does not claim compatibility with a provider until that provider's documented contract has been configured and tested.

## Outbound requests

API integrations receive an HTTPS `POST` at the configured base URL and request endpoint. Webhook integrations receive an HTTPS `POST` at the configured webhook URL. Redirects, private network destinations, metadata endpoints, embedded URL credentials, and non-HTTPS production destinations are blocked.

Every request includes an `Idempotency-Key` and `X-Onyx-Event-Id`. Webhooks additionally include:

- `X-Onyx-Timestamp`
- `X-Onyx-Signature: sha256=<hex digest>`

The webhook signature is HMAC SHA-256 over `timestamp.eventId.rawBody` using the saved webhook secret.

Request templates are JSON. Strings beginning with `$.` read a value from the internal safe provider payload, for example:

```json
{
  "request_ref": "$.request.requestNumber",
  "passengers": "$.request.totalPassengers",
  "legs": "$.request.flightLegs",
  "callback_path": "$.callbacks.quoteSubmissionPath"
}
```

Missing mapped values fail the delivery. Customer names, email addresses, and phone numbers are not present in the mapping source.

## Quote callbacks

Submit JSON to:

```text
POST /api/provider-integrations/{integrationId}/quotes
```

Required headers:

- `X-Provider-Timestamp`: current Unix timestamp in seconds
- `X-Provider-Event-Id`: unique provider event identifier
- `X-Provider-Signature`: HMAC SHA-256 over `timestamp.eventId.rawBody`
- `Idempotency-Key`: unique retry-safe identifier

Callbacks more than five minutes old fail authentication. Reusing an idempotency key with the same body returns the original processing status; reuse with different content returns HTTP 409.

The configured response mapping must provide every required quote field. Missing values are rejected and are never invented. Use the administrator's integration-test page to preview mappings with synthetic data and review event history.
