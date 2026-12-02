import type { AppLockPasswordHash } from '../types/chat';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const LOCAL_LOCK_STORAGE_PREFIX = 'haven_app_lock_v1_';

export function loadLocalCachedAppLock(uid: string): AppLockPasswordHash | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_LOCK_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppLockPasswordHash>;
    if (
      typeof parsed.hash === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.iterations === 'number'
    ) {
      return {
        hash: parsed.hash,
        salt: parsed.salt,
        iterations: parsed.iterations,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalCachedAppLock(
  uid: string,
  lock: AppLockPasswordHash | null
): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    const key = `${LOCAL_LOCK_STORAGE_PREFIX}${uid}`;
    if (!lock) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(lock));
    }
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export async function createAppLockPasswordHash(
  password: string
): Promise<AppLockPasswordHash> {
  const clean = password;
  if (clean.length < 4 || clean.length > 128) {
    throw new Error('كلمة المرور يجب أن تكون بين 4 و 128 حرفاً.');
  }
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 150000;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(clean),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    hash: bytesToBase64(new Uint8Array(derived)),
    salt: bytesToBase64(saltBytes),
    iterations,
  };
}

export async function verifyAppLockPasswordHash(
  candidate: string,
  stored: AppLockPasswordHash
): Promise<boolean> {
  if (!candidate || !stored?.hash || !stored?.salt) return false;
  try {
    const saltBytes = base64ToBytes(stored.salt);
    const expectedBytes = base64ToBytes(stored.hash);
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(candidate),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes.buffer as ArrayBuffer,
        iterations: stored.iterations || 150000,
        hash: 'SHA-256',
      },
      keyMaterial,
      expectedBytes.length * 8
    );
    const actualBytes = new Uint8Array(derived);
    if (actualBytes.length !== expectedBytes.length) return false;
    let diff = 0;
    for (let i = 0; i < actualBytes.length; i++) {
      diff |= actualBytes[i] ^ expectedBytes[i];
    }
    return diff === 0;
  } catch {
    return false;
  }
}

/**
 * Triggers callback reliably when an element is clicked/tapped twice in a row,
 * supporting both mobile rapid two-tap touchscreens and desktop mouse double-clicks.
 */
export function createDoubleTapDetector(
  onDoubleTap: () => void,
  windowMs = 600
): () => void {
  let lastTapMs = 0;
  return () => {
    const now = Date.now();
    if (lastTapMs > 0 && now - lastTapMs <= windowMs) {
      lastTapMs = 0;
      onDoubleTap();
    } else {
      lastTapMs = now;
    }
  };
}
