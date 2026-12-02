import type { LocalIdentity, VerifiedContactRecord } from '../types/chat';

const DB_NAME = 'cipherline-vault';
const DB_VERSION = 2;
const STORE_IDENTITY = 'identities';
const STORE_KEY_HISTORY = 'keyHistory';
const STORE_VERIFIED = 'verifiedContacts';
const STORE_SERVER_KEYS = 'serverKeys';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_IDENTITY)) {
        db.createObjectStore(STORE_IDENTITY, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_KEY_HISTORY)) {
        db.createObjectStore(STORE_KEY_HISTORY, { keyPath: 'keyFingerprint' });
      }
      if (!db.objectStoreNames.contains(STORE_VERIFIED)) {
        db.createObjectStore(STORE_VERIFIED, { keyPath: 'partnerUid' });
      }
      if (!db.objectStoreNames.contains(STORE_SERVER_KEYS)) {
        db.createObjectStore(STORE_SERVER_KEYS, { keyPath: 'serverId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalIdentity(identity: LocalIdentity): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_IDENTITY, STORE_KEY_HISTORY], 'readwrite');
    tx.objectStore(STORE_IDENTITY).put(identity);
    tx.objectStore(STORE_KEY_HISTORY).put({
      keyFingerprint: identity.keyFingerprint,
      uid: identity.uid,
      privateKey: identity.privateKey,
      publicKeyMap: identity.publicKeyMap,
      createdAtMs: identity.createdAtMs,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadLocalIdentity(uid: string): Promise<LocalIdentity | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_IDENTITY, 'readonly');
    const req = tx.objectStore(STORE_IDENTITY).get(uid);
    req.onsuccess = () => resolve((req.result as LocalIdentity | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function loadKeyByFingerprint(
  keyFingerprint: string
): Promise<{ privateKey: CryptoKey; uid: string } | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KEY_HISTORY, 'readonly');
    const req = tx.objectStore(STORE_KEY_HISTORY).get(keyFingerprint);
    req.onsuccess = () =>
      resolve((req.result as { privateKey: CryptoKey; uid: string } | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveServerKeyLocal(serverId: string, key: CryptoKey): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SERVER_KEYS, 'readwrite');
    tx.objectStore(STORE_SERVER_KEYS).put({ serverId, key });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadServerKeyLocal(serverId: string): Promise<CryptoKey | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SERVER_KEYS, 'readonly');
    const req = tx.objectStore(STORE_SERVER_KEYS).get(serverId);
    req.onsuccess = () =>
      resolve(((req.result as { key: CryptoKey } | undefined)?.key) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVerifiedContact(record: VerifiedContactRecord): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VERIFIED, 'readwrite');
    tx.objectStore(STORE_VERIFIED).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeVerifiedContact(partnerUid: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VERIFIED, 'readwrite');
    tx.objectStore(STORE_VERIFIED).delete(partnerUid);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllVerifiedContacts(): Promise<Record<string, VerifiedContactRecord>> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VERIFIED, 'readonly');
    const req = tx.objectStore(STORE_VERIFIED).getAll();
    req.onsuccess = () => {
      const list = (req.result as VerifiedContactRecord[]) || [];
      const map: Record<string, VerifiedContactRecord> = {};
      for (const item of list) {
        map[item.partnerUid] = item;
      }
      resolve(map);
    };
    req.onerror = () => reject(req.error);
  });
}
