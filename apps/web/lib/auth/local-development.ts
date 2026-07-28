export const LOCAL_DEVELOPMENT_SESSION_COOKIE = "charto_local_session";

const PASSWORD_ITERATIONS = 210_000;
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface LocalDevelopmentIdentity {
  email: string;
  userId: string;
}

interface LocalDevelopmentUser extends LocalDevelopmentIdentity {
  passwordHash: string;
  salt: string;
}

export interface LocalDevelopmentEnvironment {
  CHARTO_LOCAL_DEV_AUTH?: string;
  CHARTO_LOCAL_DEV_SESSION_SECRET?: string;
  CHARTO_LOCAL_DEV_USERS_B64?: string;
  NEXT_PUBLIC_APP_URL?: string;
  NODE_ENV?: string;
}

interface LocalSessionPayload extends LocalDevelopmentIdentity {
  expiresAt: number;
  issuedAt: number;
  version: 1;
}

const loopbackHosts = new Set(["127.0.0.1", "::1", "[::1]", "localhost"]);
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function currentEnvironment(): LocalDevelopmentEnvironment {
  return {
    CHARTO_LOCAL_DEV_AUTH: process.env.CHARTO_LOCAL_DEV_AUTH,
    CHARTO_LOCAL_DEV_SESSION_SECRET:
      process.env.CHARTO_LOCAL_DEV_SESSION_SECRET,
    CHARTO_LOCAL_DEV_USERS_B64: process.env.CHARTO_LOCAL_DEV_USERS_B64,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

function base64UrlToBytes(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) return null;

  try {
    const padded = value
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(Math.ceil(value.length / 4) * 4, "=");
    return Uint8Array.from(atob(padded), (character) =>
      character.charCodeAt(0),
    );
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy.buffer;
}

function parseUsers(encodedUsers: string | undefined): LocalDevelopmentUser[] {
  if (!encodedUsers) return [];
  const bytes = base64UrlToBytes(encodedUsers);
  if (!bytes) return [];

  try {
    const value: unknown = JSON.parse(textDecoder.decode(bytes));
    if (!Array.isArray(value) || value.length === 0) return [];

    const users = value.filter(
      (candidate): candidate is LocalDevelopmentUser =>
        typeof candidate === "object" &&
        candidate !== null &&
        typeof candidate.email === "string" &&
        candidate.email.includes("@") &&
        typeof candidate.userId === "string" &&
        uuidPattern.test(candidate.userId) &&
        typeof candidate.salt === "string" &&
        (base64UrlToBytes(candidate.salt)?.length ?? 0) >= 16 &&
        typeof candidate.passwordHash === "string" &&
        (base64UrlToBytes(candidate.passwordHash)?.length ?? 0) === 32,
    );
    const normalized = users.map((user) => ({
      ...user,
      email: user.email.trim().toLowerCase(),
    }));
    const emails = new Set(normalized.map((user) => user.email));
    const userIds = new Set(normalized.map((user) => user.userId));

    return normalized.length === value.length &&
      emails.size === normalized.length &&
      userIds.size === normalized.length
      ? normalized
      : [];
  } catch {
    return [];
  }
}

async function importPasswordKey(password: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
}

async function derivePasswordHash(
  password: string,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const key = await importPasswordKey(password);
  const bits = await crypto.subtle.deriveBits(
    {
      hash: "SHA-256",
      iterations: PASSWORD_ITERATIONS,
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
    },
    key,
    256,
  );
  return new Uint8Array(bits);
}

async function importSessionKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign", "verify"],
  );
}

export function isLoopbackHostname(hostname: string): boolean {
  return loopbackHosts.has(hostname.trim().toLowerCase());
}

export function isLoopbackHostHeader(hostHeader: string | null): boolean {
  if (!hostHeader) return false;

  try {
    return isLoopbackHostname(new URL(`http://${hostHeader}`).hostname);
  } catch {
    return false;
  }
}

export function isLocalDevelopmentAuthEnabled(
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
): boolean {
  if (environment.CHARTO_LOCAL_DEV_AUTH !== "1") return false;
  if (environment.NODE_ENV !== "development") return false;
  if ((environment.CHARTO_LOCAL_DEV_SESSION_SECRET?.length ?? 0) < 32) {
    return false;
  }
  if (parseUsers(environment.CHARTO_LOCAL_DEV_USERS_B64).length === 0) {
    return false;
  }

  try {
    const appUrl = new URL(
      environment.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    );
    return isLoopbackHostname(appUrl.hostname);
  } catch {
    return false;
  }
}

export function isLocalDevelopmentAuthRequest(
  requestUrl: string,
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
): boolean {
  if (!isLocalDevelopmentAuthEnabled(environment)) return false;

  try {
    return isLoopbackHostname(new URL(requestUrl).hostname);
  } catch {
    return false;
  }
}

export async function hashLocalDevelopmentPassword(
  password: string,
  salt: Uint8Array,
): Promise<string> {
  return bytesToBase64Url(await derivePasswordHash(password, salt));
}

export async function authenticateLocalDevelopmentUser(
  email: string,
  password: string,
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
): Promise<LocalDevelopmentIdentity | null> {
  if (!isLocalDevelopmentAuthEnabled(environment)) return null;

  const user = parseUsers(environment.CHARTO_LOCAL_DEV_USERS_B64).find(
    (candidate) => candidate.email === email.trim().toLowerCase(),
  );
  if (!user) return null;

  const salt = base64UrlToBytes(user.salt);
  const expected = base64UrlToBytes(user.passwordHash);
  if (!salt || !expected) return null;

  const actual = await derivePasswordHash(password, salt);
  if (actual.length !== expected.length) return null;

  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual[index]! ^ expected[index]!;
  }
  return difference === 0 ? { email: user.email, userId: user.userId } : null;
}

export async function createLocalDevelopmentSession(
  identity: LocalDevelopmentIdentity,
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
  now = Date.now(),
): Promise<string | null> {
  if (!isLocalDevelopmentAuthEnabled(environment)) return null;
  const configured = parseUsers(environment.CHARTO_LOCAL_DEV_USERS_B64).some(
    (user) => user.email === identity.email && user.userId === identity.userId,
  );
  if (!configured) return null;

  const payload: LocalSessionPayload = {
    ...identity,
    expiresAt: now + SESSION_DURATION_SECONDS * 1000,
    issuedAt: now,
    version: 1,
  };
  const encodedPayload = bytesToBase64Url(
    textEncoder.encode(JSON.stringify(payload)),
  );
  const key = await importSessionKey(
    environment.CHARTO_LOCAL_DEV_SESSION_SECRET!,
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(encodedPayload),
  );
  return `${encodedPayload}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

export async function verifyLocalDevelopmentSession(
  token: string | undefined,
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
  now = Date.now(),
): Promise<LocalDevelopmentIdentity | null> {
  if (!token || !isLocalDevelopmentAuthEnabled(environment)) return null;
  const [encodedPayload, encodedSignature, extra] = token.split(".");
  if (!encodedPayload || !encodedSignature || extra) return null;

  const signature = base64UrlToBytes(encodedSignature);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!signature || !payloadBytes) return null;

  const key = await importSessionKey(
    environment.CHARTO_LOCAL_DEV_SESSION_SECRET!,
  );
  const validSignature = await crypto.subtle.verify(
    "HMAC",
    key,
    toArrayBuffer(signature),
    textEncoder.encode(encodedPayload),
  );
  if (!validSignature) return null;

  try {
    const payload = JSON.parse(
      textDecoder.decode(payloadBytes),
    ) as Partial<LocalSessionPayload>;
    const validLifetime =
      payload.version === 1 &&
      typeof payload.issuedAt === "number" &&
      typeof payload.expiresAt === "number" &&
      payload.issuedAt <= now &&
      payload.expiresAt > now &&
      payload.expiresAt - payload.issuedAt === SESSION_DURATION_SECONDS * 1000;
    if (
      !validLifetime ||
      typeof payload.email !== "string" ||
      typeof payload.userId !== "string"
    ) {
      return null;
    }

    const payloadEmail = payload.email;
    const payloadUserId = payload.userId;
    const configured = parseUsers(environment.CHARTO_LOCAL_DEV_USERS_B64).find(
      (user) =>
        user.email === payloadEmail.toLowerCase() &&
        user.userId === payloadUserId,
    );
    return configured
      ? { email: configured.email, userId: configured.userId }
      : null;
  } catch {
    return null;
  }
}

export function localDevelopmentSessionCookieOptions() {
  return {
    httpOnly: true,
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
    sameSite: "lax" as const,
    secure: false,
  };
}
