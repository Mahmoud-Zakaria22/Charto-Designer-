# Local Development Access

## Purpose

Charto can bypass Supabase only for a local development demonstration. This is
an explicit opt-in convenience for one developer PC, not a production
authentication method or a global administration system.

## Local identity

- Email/label: `local-admin@charto.local`
- Password: none
- Application role: owner of its automatically provisioned personal workspace
- Stable local UUID: `00000000-0000-4000-8000-00000000a001`

The identity can use normal owner-authorized product features. It does not
receive the separate `template_admins` grant used by the low-level PowerPoint
template-import administration API.

## Enable

Set this server-only value in the ignored local `.env` file:

```dotenv
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
CHARTO_LOCAL_DEV_AUTH=1
```

Restart the frontend after changing `.env`, then open:

```text
http://localhost:3000/workspace
```

The login page redirects directly to the local workspace. No email or password
form is submitted.

## Safety boundary

The bypass activates only when all of these conditions are true:

1. `CHARTO_LOCAL_DEV_AUTH` is exactly `1`;
2. `NODE_ENV` is exactly `development`;
3. `NEXT_PUBLIC_APP_URL` has a loopback hostname;
4. the incoming request URL and `Host` header use `localhost`, `127.0.0.1`, or
   IPv6 loopback;
5. the Next.js development server binds to `127.0.0.1`, not the LAN interface.

Production mode, staging/public URLs, malformed configuration, non-loopback
requests, and every value other than the explicit `1` fail closed and continue
through normal managed authentication.

The setting has no `NEXT_PUBLIC_` prefix and is not exposed as browser
configuration. `.env.example` keeps it disabled by default, and the portable
source ZIP excludes the active `.env`.

## Disable

Change the local setting and restart the frontend:

```dotenv
CHARTO_LOCAL_DEV_AUTH=0
```

Configure real Supabase values and create real users before testing genuine
email/password login or deploying Charto beyond localhost.
