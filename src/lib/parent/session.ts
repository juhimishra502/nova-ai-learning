/**
 * Parent Mode local session + failed-attempt cooldown.
 *
 * This is a LOCAL DEMO gate, not production authentication. The session lives in
 * sessionStorage (cleared when the browser tab closes) and stores ONLY the
 * parent id and timestamps — never the PIN or PIN hash. Client-side rate
 * limiting (the cooldown) is a convenience, not strong security.
 *
 * Functions take a Storage-like object (dependency injection) so they are
 * testable with an in-memory fake and never touch a global directly.
 */
import type { StorageLike } from "@/lib/data/storage";

export const PARENT_SESSION_KEY = "nova.parent.session.v1";
export const PARENT_COOLDOWN_KEY = "nova.parent.cooldown.v1";

/** Auto-lock after 10 minutes of inactivity. */
export const IDLE_LIMIT_MS = 10 * 60 * 1000;
/** Cooldown after too many failed attempts. */
export const COOLDOWN_MS = 30 * 1000;
export const MAX_ATTEMPTS = 5;

export interface ParentSession {
  parentId: string;
  unlockedAt: number;
  lastActivityAt: number;
}

interface CooldownState {
  attempts: number;
  cooldownUntil: number;
}

function safeRead<T>(storage: StorageLike, key: string): T | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// --- Session ----------------------------------------------------------------

export function readParentSession(storage: StorageLike): ParentSession | null {
  const s = safeRead<ParentSession>(storage, PARENT_SESSION_KEY);
  if (
    !s ||
    typeof s.parentId !== "string" ||
    typeof s.unlockedAt !== "number" ||
    typeof s.lastActivityAt !== "number"
  ) {
    return null;
  }
  return s;
}

export function startParentSession(
  storage: StorageLike,
  parentId: string,
  now = Date.now(),
): ParentSession {
  const session: ParentSession = { parentId, unlockedAt: now, lastActivityAt: now };
  try {
    storage.setItem(PARENT_SESSION_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
  return session;
}

/** Update the last-activity time (call on valid interaction). */
export function touchParentSession(
  storage: StorageLike,
  now = Date.now(),
): ParentSession | null {
  const s = readParentSession(storage);
  if (!s) return null;
  const next = { ...s, lastActivityAt: now };
  try {
    storage.setItem(PARENT_SESSION_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function clearParentSession(storage: StorageLike): void {
  try {
    storage.removeItem(PARENT_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function isSessionExpired(
  session: ParentSession,
  now = Date.now(),
  idleMs = IDLE_LIMIT_MS,
): boolean {
  return now - session.lastActivityAt > idleMs;
}

/**
 * Resolve the currently valid session for a parent, or null. A session that has
 * expired is cleared and treated as absent.
 */
export function validParentSession(
  storage: StorageLike,
  now = Date.now(),
): ParentSession | null {
  const s = readParentSession(storage);
  if (!s) return null;
  if (isSessionExpired(s, now)) {
    clearParentSession(storage);
    return null;
  }
  return s;
}

// --- Cooldown ---------------------------------------------------------------

function readCooldown(storage: StorageLike): CooldownState {
  const c = safeRead<CooldownState>(storage, PARENT_COOLDOWN_KEY);
  if (!c || typeof c.attempts !== "number" || typeof c.cooldownUntil !== "number") {
    return { attempts: 0, cooldownUntil: 0 };
  }
  return c;
}

function writeCooldown(storage: StorageLike, c: CooldownState): void {
  try {
    storage.setItem(PARENT_COOLDOWN_KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

export interface CooldownStatus {
  active: boolean;
  remainingMs: number;
  attemptsLeft: number;
}

export function cooldownStatus(
  storage: StorageLike,
  now = Date.now(),
): CooldownStatus {
  const c = readCooldown(storage);
  const active = c.cooldownUntil > now;
  return {
    active,
    remainingMs: active ? c.cooldownUntil - now : 0,
    attemptsLeft: Math.max(0, MAX_ATTEMPTS - c.attempts),
  };
}

/** Record a failed attempt. After MAX_ATTEMPTS, start a cooldown (attempts
 *  reset so the parent is never permanently locked out). */
export function recordFailedAttempt(
  storage: StorageLike,
  now = Date.now(),
): CooldownStatus {
  const c = readCooldown(storage);
  const attempts = c.attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    writeCooldown(storage, { attempts: 0, cooldownUntil: now + COOLDOWN_MS });
  } else {
    writeCooldown(storage, { attempts, cooldownUntil: c.cooldownUntil });
  }
  return cooldownStatus(storage, now);
}

/** Clear cooldown + attempts (call after a successful unlock). */
export function clearCooldown(storage: StorageLike): void {
  try {
    storage.removeItem(PARENT_COOLDOWN_KEY);
  } catch {
    /* ignore */
  }
}
