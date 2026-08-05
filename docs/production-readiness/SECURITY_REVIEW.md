# Security Review

Status: approved for Phase 21 after the recorded validation gate.

## Controls

- Every feature repository verifies project/workspace membership server-side.
- FastAPI trusts only the internal application identity header and uses
  constant-time secret comparison.
- Per-actor/per-route sliding-window rate limiting returns `429` and
  `Retry-After`.
- Signed upload grants expire, bind size and SHA-256, and finalize once.
- Uploads enforce extension, MIME, signature, size, archive expansion,
  compression, path, macro, binary/null, encoding, and EICAR scanning checks.
- Provider endpoints/models/credentials are server controlled; credentials use
  authenticated encryption and raw rows never enter prompts.
- Provider use requires explicit consent, and numerical claims must equal
  deterministic evidence.
- Browser mutations enforce same-origin checks. Authentication cookies use the
  managed SSR flow; internal API credentials never reach the browser.
- Development accepts `localhost`, `127.0.0.1`, and IPv6 loopback as equivalent
  only when the request URL is also loopback and protocol and port match.
  Production retains exact-origin matching; external hosts, different ports,
  protocol changes, missing origins, and malformed origins fail closed.
- Web and API responses set CSP/anti-framing, MIME-sniffing, referrer, and
  permissions headers. API responses include request IDs.
- Workspace activity and deletion audits are durable and contain no raw data.
- Project owners configure retention and can irreversibly delete a project only
  with exact typed confirmation.

## Residual operational requirements

Production must terminate TLS, set unique 32+ character application secrets,
rotate the provider encryption key through a managed secret store, aggregate
rate limits and logs across replicas, and connect an approved malware scanning
service for defense beyond the in-process signature gate.
