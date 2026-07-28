# Phase 3 Authentication

## Scope

Phase 3 adds managed email/password authentication with Supabase Auth while
keeping authentication separate from the future workspace and product
features. The implementation uses `@supabase/ssr` so browser sessions are held
in secure provider cookies and refreshed at the Next.js request boundary.

No service-role key or database credential is exposed to the browser.

## Configuration

Set these public provider values for the web application:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The publishable key identifies the public Supabase project; it is not an admin
secret. Never configure a service-role key in a `NEXT_PUBLIC_` variable.

For password recovery, add the deployed callback URL to the provider's allowed
redirect URLs:

```text
https://your-domain.example/auth/callback?next=/reset-password/update
```

The local equivalent is
`http://localhost:3000/auth/callback?next=/reset-password/update`.

## Local development access

Five credentialed local-only owner identities are available for demonstrations
that do not need real Supabase login:

```dotenv
CHARTO_LOCAL_DEV_AUTH=1
```

The existing login form verifies salted PBKDF2 password hashes and issues
signed, HttpOnly, eight-hour sessions. It is enabled only in development when
configuration, the incoming request, and the Host header use loopback. The
private credential list is kept in the ignored `.local` directory. Production
and non-loopback requests fail closed through the normal managed-authentication
boundary. See `docs/auth/LOCAL_DEVELOPMENT_ACCESS.md` for the limits,
enable/disable steps, and security controls.

## Routes

| Route                    | Access           | Behavior                                                                    |
| ------------------------ | ---------------- | --------------------------------------------------------------------------- |
| `/login`                 | Public           | Email/password sign-in; authenticated sessions go to `/workspace`.          |
| `/forgot-password`       | Public           | Sends a password recovery message without revealing account existence.      |
| `/auth/callback`         | Public callback  | Exchanges a one-time PKCE code, then permits only a safe internal redirect. |
| `/reset-password/update` | Recovery session | Accepts and confirms a replacement password.                                |
| `/workspace`             | Protected        | Minimal Phase 3 boundary; unauthenticated requests redirect to login.       |

Authenticated users who request a public auth page are redirected to
`/workspace`. Phase 4 owns the actual workspace and Brand Pack Setup; the Phase
3 route intentionally contains no product state or persistence.

## Security behavior

- The Proxy refreshes the managed session before a protected page is rendered.
- Server code verifies claims with Supabase rather than trusting browser state.
- Redirect targets accept only same-origin absolute paths beginning with one
  slash; protocol-relative and external targets are rejected.
- Password recovery uses a generic success response to avoid account
  enumeration.
- Login and password validation execute on the server through Zod schemas.
- Auth callback, actions, and protected responses are not cached as public
  content.
- Missing provider configuration fails closed for `/workspace` and directs the
  operator to configure managed auth.
- Supabase provider errors are converted to user-safe messages; credentials and
  raw provider responses are not logged.

## Loading and error states

The auth route group supplies loading and error boundaries. Every form exposes
pending, validation, provider-error, and success states through accessible
status messages and disables duplicate submission while pending.

## Validation

The test suite covers route classification and safe redirects, validation
schemas, provider service calls, form states, proxy session behavior, and the
unauthenticated protected-route redirect. Browser tests cover login rendering,
reduced motion, and route protection against a production build.

Run:

```text
corepack pnpm --filter @charto/web test
corepack pnpm --filter @charto/web test:visual
```

The automated provider tests use a controlled Supabase client contract and do
not require real user credentials. Before a production release, configure the
deployment project and perform the normal operational smoke check: create a
test user, sign in, request recovery, exchange the callback code, update the
password, sign out, and confirm that `/workspace` is protected again.
