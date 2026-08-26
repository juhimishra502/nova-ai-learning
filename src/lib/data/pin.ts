/**
 * Parent Mode PIN hashing.
 *
 * DEMO CONVENIENCE ONLY — not production security. The PIN gates a local
 * Parent Mode on one device. It is never stored in plain text: we derive a
 * salted PBKDF2-SHA-256 hash with the Web Crypto API (available in browsers
 * and in Node 20+), and store only the hash + salt on the ParentProfile.
 *
 * A 4-digit PIN has only 10k combinations, so this is not resistant to a
 * determined attacker with local storage access. It exists to keep a child
 * out of Parent Mode, nothing more. See docs for the stated limitation.
 */

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

export interface PinCredential {
  /** Base64 PBKDF2 hash. */
  hash: string;
  /** Base64 salt. */
  salt: string;
}

/** A 4-digit numeric PIN. */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function getCrypto(): Crypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.subtle) {
    throw new Error("Web Crypto (crypto.subtle) is not available.");
  }
  return c;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function derive(pin: string, salt: Uint8Array): Promise<Uint8Array> {
  const crypto = getCrypto();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

/**
 * Hash a PIN. Generates a fresh random salt unless one is supplied (supplying
 * the stored salt is how {@link verifyPin} reproduces the same hash).
 */
export async function hashPin(
  pin: string,
  saltB64?: string,
): Promise<PinCredential> {
  const salt = saltB64
    ? base64ToBytes(saltB64)
    : getCrypto().getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(pin, salt);
  return { hash: bytesToBase64(hash), salt: bytesToBase64(salt) };
}

/** Constant-time-ish comparison of two base64 strings of equal length. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Verify a candidate PIN against a stored credential. */
export async function verifyPin(
  pin: string,
  credential: PinCredential,
): Promise<boolean> {
  if (!isValidPinFormat(pin)) return false;
  const { hash } = await hashPin(pin, credential.salt);
  return safeEqual(hash, credential.hash);
}
