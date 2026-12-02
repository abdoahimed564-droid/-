import type {
  DecryptedPayload,
  EncryptedBackup,
  LocalIdentity,
  PublicKeyJwkMap,
  WrappedKeyEnvelope,
} from '../types/chat';

const HKDF_INFO = new TextEncoder().encode('CipherLine-E2EE-AES256GCM-v1');

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeKeyFingerprint(publicKeyMap: PublicKeyJwkMap): Promise<string> {
  const canonical = JSON.stringify({
    crv: publicKeyMap.crv,
    kty: publicKeyMap.kty,
    x: publicKeyMap.x,
    y: publicKeyMap.y,
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return bytesToHex(new Uint8Array(digest));
}

export async function generateIdentityKeyPair(uid: string): Promise<LocalIdentity> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );

  const exportedPublic = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  if (!exportedPublic.x || !exportedPublic.y) {
    throw new Error('Failed to export generated ECDH P-256 public key.');
  }

  const publicKeyMap: PublicKeyJwkMap = {
    kty: 'EC',
    crv: 'P-256',
    x: exportedPublic.x,
    y: exportedPublic.y,
  };

  const keyFingerprint = await computeKeyFingerprint(publicKeyMap);

  return {
    uid,
    privateKey: keyPair.privateKey,
    publicKey: keyPair.publicKey,
    publicKeyMap,
    keyFingerprint,
    createdAtMs: Date.now(),
  };
}

export async function importPublicKeyFromMap(publicKeyMap: PublicKeyJwkMap): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: publicKeyMap.kty,
      crv: publicKeyMap.crv,
      x: publicKeyMap.x,
      y: publicKeyMap.y,
      ext: true,
    },
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    []
  );
}

export async function deriveConversationAesKey(
  myPrivateKey: CryptoKey,
  peerPublicKeyMap: PublicKeyJwkMap,
  contextId: string
): Promise<CryptoKey> {
  const peerPublicKey = await importPublicKeyFromMap(peerPublicKeyMap);
  const sharedBits = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: peerPublicKey,
    },
    myPrivateKey,
    256
  );

  const hkdfKey = await crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const salt = new TextEncoder().encode(`cipherline:${contextId}`);

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info: HKDF_INFO,
    },
    hkdfKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessagePayload(
  aesKey: CryptoKey,
  payload: DecryptedPayload
): Promise<{ ciphertext: string; iv: string }> {
  const ivBytes = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: ivBytes,
    },
    aesKey,
    encoded
  );

  return {
    ciphertext: arrayBufferToBase64(encryptedBuffer),
    iv: arrayBufferToBase64(ivBytes.buffer),
  };
}

export async function decryptMessagePayload(
  aesKey: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string
): Promise<DecryptedPayload> {
  const ciphertext = base64ToArrayBuffer(ciphertextBase64);
  const iv = base64ToArrayBuffer(ivBase64);

  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    aesKey,
    ciphertext
  );

  const json = new TextDecoder().decode(decryptedBuffer);
  return JSON.parse(json) as DecryptedPayload;
}

export function formatFingerprintBlocks(hex: string): string[] {
  const upper = hex.slice(0, 32).toUpperCase();
  const blocks: string[] = [];
  for (let i = 0; i < upper.length; i += 4) {
    blocks.push(upper.slice(i, i + 4));
  }
  return blocks;
}

export function computeSafetyNumber(fpA: string, fpB: string): string[] {
  const sorted = [fpA.toLowerCase(), fpB.toLowerCase()].sort();
  const combined = `${sorted[0]}:${sorted[1]}`;
  const digits: string[] = [];
  let acc = 0x811c9dc5;
  for (let block = 0; block < 12; block++) {
    let val = 0;
    for (let j = 0; j < 5; j++) {
      const idx = (block * 5 + j) % combined.length;
      acc ^= combined.charCodeAt(idx) + block * 31 + j * 17;
      acc = Math.imul(acc, 0x01000193) >>> 0;
      val = (val * 10 + (acc % 10)) % 100000;
    }
    digits.push(String(val).padStart(5, '0'));
  }
  return digits;
}

// --- Server E2EE Symmetric Key Helpers ---

export async function generateServerKey(): Promise<{ key: CryptoKey; rawBase64: string }> {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const raw = await crypto.subtle.exportKey('raw', key);
  return { key, rawBase64: arrayBufferToBase64(raw) };
}

export async function importServerKeyFromBase64(rawBase64: string): Promise<CryptoKey> {
  const raw = base64ToArrayBuffer(rawBase64);
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
}

export async function wrapServerKeyWithSecret(
  rawBase64: string,
  secret: string
): Promise<EncryptedBackup> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iterations = 150000;

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const wrappingKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    new TextEncoder().encode(rawBase64)
  );
  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: arrayBufferToBase64(iv.buffer),
    salt: arrayBufferToBase64(salt.buffer),
    iterations,
  };
}

export async function unwrapServerKeyWithSecret(
  blob: EncryptedBackup,
  secret: string
): Promise<{ key: CryptoKey; rawBase64: string }> {
  const salt = new Uint8Array(base64ToArrayBuffer(blob.salt));
  const iv = new Uint8Array(base64ToArrayBuffer(blob.iv));
  const ciphertext = base64ToArrayBuffer(blob.ciphertext);

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const wrappingKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: blob.iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    ciphertext
  );
  const rawBase64 = new TextDecoder().decode(decrypted);
  const key = await importServerKeyFromBase64(rawBase64);
  return { key, rawBase64 };
}

export async function wrapServerKeyForUser(
  rawBase64: string,
  identity: LocalIdentity,
  serverId: string
): Promise<WrappedKeyEnvelope> {
  const aesKey = await deriveConversationAesKey(
    identity.privateKey,
    identity.publicKeyMap,
    `server-wrap:${serverId}`
  );
  const ivBytes = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    aesKey,
    new TextEncoder().encode(rawBase64)
  );
  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: arrayBufferToBase64(ivBytes.buffer),
  };
}

export async function unwrapServerKeyForUser(
  wrapped: WrappedKeyEnvelope,
  identity: LocalIdentity,
  serverId: string
): Promise<CryptoKey> {
  const aesKey = await deriveConversationAesKey(
    identity.privateKey,
    identity.publicKeyMap,
    `server-wrap:${serverId}`
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToArrayBuffer(wrapped.iv) },
    aesKey,
    base64ToArrayBuffer(wrapped.ciphertext)
  );
  const rawBase64 = new TextDecoder().decode(decrypted);
  return importServerKeyFromBase64(rawBase64);
}

// --- Identity Backup Helpers ---

export async function encryptIdentityBackup(
  identity: LocalIdentity,
  passphrase: string
): Promise<EncryptedBackup> {
  const privateJwk = await crypto.subtle.exportKey('jwk', identity.privateKey);
  const publicJwk = identity.publicKeyMap;
  const payload = JSON.stringify({
    uid: identity.uid,
    privateJwk,
    publicJwk,
    keyFingerprint: identity.keyFingerprint,
    createdAtMs: identity.createdAtMs,
  });

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iterations = 250000;

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const wrappingKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    new TextEncoder().encode(payload)
  );

  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: arrayBufferToBase64(iv.buffer),
    salt: arrayBufferToBase64(salt.buffer),
    iterations,
  };
}

export async function decryptIdentityBackup(
  backup: EncryptedBackup,
  passphrase: string,
  expectedUid: string
): Promise<LocalIdentity> {
  const salt = new Uint8Array(base64ToArrayBuffer(backup.salt));
  const iv = new Uint8Array(base64ToArrayBuffer(backup.iv));
  const ciphertext = base64ToArrayBuffer(backup.ciphertext);

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const wrappingKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: backup.iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    ciphertext
  );

  const parsed = JSON.parse(new TextDecoder().decode(decryptedBuffer)) as {
    uid: string;
    privateJwk: JsonWebKey;
    publicJwk: PublicKeyJwkMap;
    keyFingerprint: string;
    createdAtMs: number;
  };

  if (parsed.uid !== expectedUid) {
    throw new Error('Backup does not belong to the signed-in account.');
  }

  const privateKey = await crypto.subtle.importKey(
    'jwk',
    parsed.privateJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );

  const publicKey = await importPublicKeyFromMap(parsed.publicJwk);

  return {
    uid: parsed.uid,
    privateKey,
    publicKey,
    publicKeyMap: parsed.publicJwk,
    keyFingerprint: parsed.keyFingerprint,
    createdAtMs: parsed.createdAtMs,
  };
}
