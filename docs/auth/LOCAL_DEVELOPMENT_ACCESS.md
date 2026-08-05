# Local Development Access

## Purpose

Charto can use five credentialed workspace-owner accounts for a demonstration
on one developer PC. This is an explicit local provider, not a production
authentication method or a global administration system.

The existing email/password form remains in place. When the local provider is
disabled, Charto continues to use Supabase Auth.

## Private credentials

This PC's generated usernames and passwords are stored in:

```text
.local/LOCAL_ADMIN_CREDENTIALS.txt
```

The `.local` directory and active `.env` are ignored by Git and excluded from
the portable source archive. Do not paste the passwords into source files,
documentation, screenshots, tickets, or a public deployment.

Each account has:

- a unique email, password, and stable UUID;
- its own automatically provisioned personal workspace;
- the normal application role `owner`;
- no separate `template_admins` grant.

## Enable

The ignored local `.env` needs:

```dotenv
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
CHARTO_LOCAL_DEV_AUTH=1
CHARTO_LOCAL_DEV_SESSION_SECRET=<private-random-secret>
CHARTO_LOCAL_DEV_USERS_B64=<private-encoded-user-records>
```

Restart the frontend after changing `.env`, open
`http://localhost:3000/login`, and enter one of the private account pairs.
Opening `http://127.0.0.1:3000/login` is also supported. In development, Charto
treats these two loopback names as equivalent for protected data mutations only
when their protocol and port match. This prevents an upload opened through the
bound `127.0.0.1` address from conflicting with the configured `localhost`
address without allowing a public or cross-port origin.

The encoded user records contain UUIDs, salts, and PBKDF2-SHA256 password
hashes—not plaintext passwords. The separate signing secret protects local
session cookies.

## Safety boundary

Local authentication activates only when all of these conditions are true:

1. `CHARTO_LOCAL_DEV_AUTH` is exactly `1`;
2. `NODE_ENV` is exactly `development`;
3. the app URL, request URL, and `Host` header are loopback;
4. the user configuration is valid and the signing secret is at least 32
   characters;
5. the Next.js development server is bound to `127.0.0.1`.

Passwords use unique salts and PBKDF2-SHA256 with 210,000 iterations. Successful
login creates an HMAC-SHA256 signed, HttpOnly, SameSite=Lax cookie that expires
after eight hours. A changed or removed user record revokes that user's session.
Invalid passwords, modified cookies, malformed configuration, public hosts, and
production mode fail closed.

This limits exposure but does not turn a development provider into a public
identity service. Use Supabase Auth for real users, password recovery, and any
deployment beyond this PC.

## Disable

Set the following value and restart the frontend:

```dotenv
CHARTO_LOCAL_DEV_AUTH=0
```

Configure real Supabase values and create a separate Supabase account for each
person before testing staging or production. The local credential file cannot
recover a Supabase password.
