import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  decryptMessagePayload,
  deriveConversationAesKey,
  encryptMessagePayload,
  generateServerKey,
  unwrapServerKeyForUser,
  unwrapServerKeyWithSecret,
  wrapServerKeyForUser,
  wrapServerKeyWithSecret,
} from './crypto';
import {
  loadKeyByFingerprint,
  loadServerKeyLocal,
  saveServerKeyLocal,
} from './keystore';
import type {
  AppLockPasswordHash,
  CallPeer,
  Conversation,
  DecryptedChannelMessage,
  DecryptedMessage,
  EncryptedBackup,
  EncryptedChannelMessage,
  EncryptedMessage,
  EquippedServerTag,
  JoinedServerRef,
  LastMessageEnvelope,
  LiveCall,
  LiveCallKind,
  LocalIdentity,
  MessageMediaKind,
  PrivacySettings,
  PrivateVault,
  ProfileLayoutId,
  PublicProfile,
  Server,
  ServerBoost,
  ServerChannel,
  ServerMember,
  ServerTagConfig,
  SiteConfig,
  UserPresenceStatus,
  VipTier,
  WebRtcSignal,
} from '../types/chat';

const AVATAR_PALETTE = [
  '#0F766E',
  '#0369A1',
  '#1D4ED8',
  '#4338CA',
  '#047857',
  '#B45309',
  '#BE123C',
  '#334155',
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function sanitizeHandle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 24);
}

export function isValidHandleFormat(handle: string): boolean {
  return /^[a-z0-9_]{3,24}$/.test(handle);
}

export function makeConversationId(uidA: string, uidB: string): string {
  const [a, b] = [uidA, uidB].sort();
  return `${a}_${b}`;
}

export function slugifyServerName(rawName: string): string {
  const base = rawName
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38)
    .replace(/-+$/g, '');

  if (base.length >= 3) return base;
  return base ? `${base}-hub` : 'haven-server';
}

export function buildServerInviteUrl(inviteCode: string): string {
  if (typeof window === 'undefined') return `/?invite=${encodeURIComponent(inviteCode)}`;
  return `${window.location.origin}/?invite=${encodeURIComponent(inviteCode)}`;
}

export function parseInviteInput(rawInput: string): string[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  let extracted = trimmed;
  try {
    if (trimmed.includes('://') || trimmed.includes('invite=')) {
      const parsed = new URL(
        trimmed.includes('://') ? trimmed : `https://haven.local/?${trimmed.replace(/^\?/, '')}`
      );
      const param = parsed.searchParams.get('invite');
      if (param) extracted = param.trim();
    }
  } catch {
    const match = trimmed.match(/[?&]invite=([^&#]+)/i);
    if (match?.[1]) extracted = decodeURIComponent(match[1]).trim();
  }

  const candidates = new Set<string>();
  const directClean = extracted.replace(/[^a-zA-Z0-9-]/g, '');
  if (directClean.length >= 3 && directClean.length <= 48) {
    candidates.add(directClean);
    candidates.add(directClean.toLowerCase());
  }

  const slugCandidate = slugifyServerName(extracted);
  if (slugCandidate.length >= 3 && slugCandidate.length <= 48) {
    candidates.add(slugCandidate);
  }

  return Array.from(candidates);
}

async function allocateServerInviteSlug(serverName: string): Promise<string> {
  const base = slugifyServerName(serverName).slice(0, 36);
  const attempts = [base, `${base}-2`, `${base}-3`];

  for (const candidate of attempts) {
    try {
      const snap = await getDoc(doc(db, 'serverInvites', candidate));
      if (!snap.exists()) return candidate;
    } catch {
      return candidate;
    }
  }

  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const suffix = Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 4);
  return `${base.slice(0, 36)}-${suffix}`;
}

// --- Profiles, Status & Bio ---

export async function fetchUserProfile(uid: string): Promise<PublicProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as PublicProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPrivateVault(uid: string): Promise<PrivateVault | null> {
  const path = `users/${uid}/private/vault`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'vault'));
    return snap.exists() ? (snap.data() as PrivateVault) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkHandleAvailable(handle: string): Promise<boolean> {
  const clean = sanitizeHandle(handle);
  if (!isValidHandleFormat(clean)) return false;
  const path = `handles/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'handles', clean));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function lookupUserByHandle(rawHandle: string): Promise<PublicProfile | null> {
  const clean = sanitizeHandle(rawHandle);
  if (!isValidHandleFormat(clean)) return null;
  const handlePath = `handles/${clean}`;
  try {
    const handleSnap = await getDoc(doc(db, 'handles', clean));
    if (!handleSnap.exists()) return null;
    const { uid } = handleSnap.data() as { uid: string };
    return await fetchUserProfile(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, handlePath);
  }
}

export async function createUserProfileAndVault(
  user: User,
  identity: LocalIdentity,
  displayName: string,
  handle: string,
  discoverable: boolean
): Promise<void> {
  const cleanHandle = sanitizeHandle(handle);
  const cleanName = displayName.trim().slice(0, 64) || 'Haven Member';
  const avatarColor = pickAvatarColor(user.uid);
  const email = (user.email || `${user.uid}@haven.local`).slice(0, 254);

  const batch = writeBatch(db);

  batch.set(doc(db, 'handles', cleanHandle), {
    handle: cleanHandle,
    uid: user.uid,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', user.uid), {
    uid: user.uid,
    handle: cleanHandle,
    displayName: cleanName,
    avatarColor,
    avatarDataUrl: null,
    status: 'online' as UserPresenceStatus,
    isOnline: true,
    lastSeenAt: serverTimestamp(),
    customStatus: '',
    bio: '',
    isVip: false,
    vipTier: 'none' as VipTier,
    vipAccentColor: '#D97706',
    vipSessionId: null,
    coins: 0,
    freeBoosts: 0,
    profileTheme: 'default',
    profileLayout: 'classic' as ProfileLayoutId,
    profileDecoration: 'none',
    profileFrame: 'none',
    profileNameplate: 'none',
    profileFont: 'default',
    equippedServerTag: null,
    preferredCurrency: 'USD',
    unlockedCosmetics: [],
    publicKey: identity.publicKeyMap,
    keyFingerprint: identity.keyFingerprint,
    discoverable,
    keyCreatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', user.uid, 'private', 'vault'), {
    uid: user.uid,
    email,
    privacySettings: {
      disappearDefaultSeconds: 0,
      screenBlurOnIdle: false,
      hidePreviews: false,
    },
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateProfileSettings(
  uid: string,
  updates: {
    displayName?: string;
    discoverable?: boolean;
    avatarColor?: string;
    avatarDataUrl?: string | null;
    status?: UserPresenceStatus;
    customStatus?: string;
    bio?: string;
    preferredCurrency?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = updates.displayName.trim().slice(0, 64) || 'Haven Member';
  }
  if (updates.discoverable !== undefined) {
    payload.discoverable = updates.discoverable;
  }
  if (updates.avatarColor !== undefined) {
    const color = updates.avatarColor.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(color)) {
      payload.avatarColor = color;
    }
  }
  if (updates.avatarDataUrl !== undefined) {
    payload.avatarDataUrl = updates.avatarDataUrl || null;
  }
  if (updates.status !== undefined) {
    payload.status = updates.status;
    payload.isOnline = updates.status !== 'invisible';
    payload.lastSeenAt = serverTimestamp();
  }
  if (updates.customStatus !== undefined) {
    payload.customStatus = updates.customStatus.trim().slice(0, 80);
  }
  if (updates.bio !== undefined) {
    payload.bio = updates.bio.trim().slice(0, 240);
  }
  if (updates.preferredCurrency !== undefined) {
    const cleanCurr = updates.preferredCurrency.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(cleanCurr)) {
      payload.preferredCurrency = cleanCurr;
    }
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPresenceHeartbeat(
  uid: string,
  isOnline: boolean
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      isOnline,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function equipServerTag(
  uid: string,
  equippedServerTag: EquippedServerTag | null
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      equippedServerTag,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function awardActivityCoins(uid: string, delta: number): Promise<void> {
  const safeDelta = Math.max(1, Math.min(5, Math.floor(delta)));
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) return;
      const current =
        typeof snap.data().coins === 'number' && Number.isFinite(snap.data().coins)
          ? Math.max(0, Math.floor(snap.data().coins))
          : 0;
      if (current >= 10000000) return;
      const nextCoins = Math.min(10000000, current + safeDelta);
      tx.update(userRef, {
        coins: nextCoins,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type CosmeticKind = 'theme' | 'layout' | 'decoration' | 'frame' | 'nameplate' | 'font';

export async function purchaseOrEquipCosmetic(
  uid: string,
  cosmeticKey: string,
  kind: CosmeticKind,
  targetId: string,
  priceCoins: number
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('Profile not found.');
      const data = snap.data() as PublicProfile;
      const currentCoins =
        typeof data.coins === 'number' && Number.isFinite(data.coins)
          ? Math.max(0, Math.floor(data.coins))
          : 0;
      const unlocked = Array.isArray(data.unlockedCosmetics) ? [...data.unlockedCosmetics] : [];
      const vipFree = Boolean(data.isVip);
      const alreadyUnlocked = priceCoins === 0 || vipFree || unlocked.includes(cosmeticKey);

      let nextCoins = currentCoins;
      if (!alreadyUnlocked) {
        if (currentCoins < priceCoins) {
          throw new Error(`You need ${priceCoins} coins to unlock this item.`);
        }
        nextCoins = currentCoins - priceCoins;
        unlocked.push(cosmeticKey);
      } else if (!vipFree && priceCoins > 0 && !unlocked.includes(cosmeticKey)) {
        unlocked.push(cosmeticKey);
      }

      const updatePayload: Record<string, unknown> = {
        coins: nextCoins,
        unlockedCosmetics: unlocked.slice(-500),
        updatedAt: serverTimestamp(),
      };
      if (kind === 'theme') {
        updatePayload.profileTheme = targetId;
      } else if (kind === 'layout') {
        updatePayload.profileLayout = targetId;
      } else if (kind === 'decoration') {
        updatePayload.profileDecoration = targetId;
      } else if (kind === 'frame') {
        updatePayload.profileFrame = targetId;
      } else if (kind === 'font') {
        updatePayload.profileFont = targetId;
      } else {
        updatePayload.profileNameplate = targetId;
      }
      tx.update(userRef, updatePayload);
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('coins')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function activateVipMembership(
  uid: string,
  vipTier: Exclude<VipTier, 'none'>,
  vipSessionId: string,
  vipAccentColor = '#D97706'
): Promise<number> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(vipAccentColor) ? vipAccentColor : '#D97706';
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('User profile not found.');
      const currentFree =
        typeof snap.data().freeBoosts === 'number' && Number.isFinite(snap.data().freeBoosts)
          ? Math.max(0, Math.floor(snap.data().freeBoosts))
          : 0;
      const nextFree = Math.min(10000, currentFree + 3);

      tx.update(userRef, {
        isVip: true,
        vipTier,
        vipAccentColor: safeAccent,
        vipSessionId,
        freeBoosts: nextFree,
        updatedAt: serverTimestamp(),
      });
      return nextFree;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateVipAccentColor(uid: string, vipAccentColor: string): Promise<void> {
  if (!/^#[0-9a-fA-F]{6}$/.test(vipAccentColor)) {
    throw new Error('Invalid accent color format.');
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      vipAccentColor,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSetUserVipStatus(
  uid: string,
  isVip: boolean,
  vipTier: VipTier = isVip ? 'lifetime' : 'none',
  vipAccentColor = '#D97706'
): Promise<number | null> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(vipAccentColor) ? vipAccentColor : '#D97706';
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('User profile not found.');
      const currentFree =
        typeof snap.data().freeBoosts === 'number' && Number.isFinite(snap.data().freeBoosts)
          ? Math.max(0, Math.floor(snap.data().freeBoosts))
          : 0;
      const nextFree = isVip ? Math.min(10000, currentFree + 3) : currentFree;

      const payload: Record<string, unknown> = {
        isVip,
        vipTier: isVip ? vipTier : 'none',
        vipAccentColor: safeAccent,
        vipSessionId: isVip ? 'admin_granted' : null,
        updatedAt: serverTimestamp(),
      };
      if (isVip) {
        payload.freeBoosts = nextFree;
      }

      tx.update(userRef, payload);
      return isVip ? nextFree : null;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllUsersAdmin(
  callback: (users: PublicProfile[]) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as PublicProfile);
      list.sort((a, b) => a.displayName.localeCompare(b.displayName));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllServersAdmin(callback: (servers: Server[]) => void): Unsubscribe {
  const path = 'servers';
  const q = query(collection(db, 'servers'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Server);
      list.sort((a, b) => a.name.localeCompare(b.name));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function adminGrantCoinsAndBoosts(
  uid: string,
  coinsDelta: number,
  boostsDelta: number
): Promise<{ coins: number; freeBoosts: number }> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('User profile not found.');
      const curCoins =
        typeof snap.data().coins === 'number' && Number.isFinite(snap.data().coins)
          ? Math.max(0, Math.floor(snap.data().coins))
          : 0;
      const curBoosts =
        typeof snap.data().freeBoosts === 'number' && Number.isFinite(snap.data().freeBoosts)
          ? Math.max(0, Math.floor(snap.data().freeBoosts))
          : 0;
      const nextCoins = Math.max(0, Math.min(10000000, curCoins + Math.floor(coinsDelta)));
      const nextBoosts = Math.max(0, Math.min(10000, curBoosts + Math.floor(boostsDelta)));
      tx.update(userRef, {
        coins: nextCoins,
        freeBoosts: nextBoosts,
        updatedAt: serverTimestamp(),
      });
      return { coins: nextCoins, freeBoosts: nextBoosts };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function unlockAdminSession(uid: string, passcode: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      keyProof: passcode,
      unlockedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function lockAdminSession(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeSiteConfig(
  callback: (config: SiteConfig | null) => void
): Unsubscribe {
  const path = 'siteConfig/public';
  return onSnapshot(
    doc(db, 'siteConfig', 'public'),
    (snap) => {
      callback(snap.exists() ? (snap.data() as SiteConfig) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveSiteConfig(
  uid: string,
  input: { siteName: string; announcement: string; customCss: string; builderJson?: string }
): Promise<void> {
  const path = 'siteConfig/public';
  try {
    await setDoc(doc(db, 'siteConfig', 'public'), {
      siteName: input.siteName.trim().slice(0, 60) || 'Haven',
      announcement: input.announcement.trim().slice(0, 200),
      customCss: input.customCss.slice(0, 20000),
      builderJson: typeof input.builderJson === 'string' ? input.builderJson.slice(0, 60000) : '',
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteServer(serverId: string, inviteCode?: string): Promise<void> {
  const path = `servers/${serverId}`;
  try {
    await deleteDoc(doc(db, 'servers', serverId));
    if (inviteCode) {
      await deleteDoc(doc(db, 'serverInvites', inviteCode)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateUserHandle(
  uid: string,
  oldHandle: string,
  newHandleRaw: string
): Promise<string> {
  const newHandle = sanitizeHandle(newHandleRaw);
  if (!isValidHandleFormat(newHandle)) {
    throw new Error('Handle must be 3–24 lowercase letters, numbers, or underscores.');
  }
  if (newHandle === oldHandle) return newHandle;

  const available = await checkHandleAvailable(newHandle);
  if (!available) {
    throw new Error(`@${newHandle} is already taken.`);
  }

  const oldHandleSnap = oldHandle
    ? await getDoc(doc(db, 'handles', oldHandle)).catch(() => null)
    : null;

  const batch = writeBatch(db);
  if (oldHandleSnap?.exists() && (oldHandleSnap.data() as { uid?: string })?.uid === uid) {
    batch.delete(doc(db, 'handles', oldHandle));
  }
  batch.set(doc(db, 'handles', newHandle), {
    handle: newHandle,
    uid,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    handle: newHandle,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return newHandle;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function rotatePublicKey(uid: string, identity: LocalIdentity): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      publicKey: identity.publicKeyMap,
      keyFingerprint: identity.keyFingerprint,
      keyCreatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveEncryptedBackup(
  uid: string,
  backup: EncryptedBackup
): Promise<void> {
  const path = `users/${uid}/private/vault`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'vault'), {
      encryptedKeyBackup: backup,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePrivacySettings(
  uid: string,
  privacySettings: PrivacySettings
): Promise<void> {
  const path = `users/${uid}/private/vault`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'vault'), {
      privacySettings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppLockPassword(
  uid: string,
  appLockPassword: AppLockPasswordHash | null
): Promise<void> {
  const path = `users/${uid}/private/vault`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'vault'), {
      appLockPassword,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  callback: (profile: PublicProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      callback(snap.exists() ? (snap.data() as PublicProfile) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribePrivateVault(
  uid: string,
  callback: (vault: PrivateVault | null) => void
): Unsubscribe {
  const path = `users/${uid}/private/vault`;
  return onSnapshot(
    doc(db, 'users', uid, 'private', 'vault'),
    (snap) => {
      callback(snap.exists() ? (snap.data() as PrivateVault) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeDiscoverableUsers(
  callback: (users: PublicProfile[]) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), where('discoverable', '==', true), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as PublicProfile);
      list.sort((a, b) => a.displayName.localeCompare(b.displayName));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- Direct Messages ---

export async function getOrCreateConversation(
  myUid: string,
  partnerUid: string,
  defaultDisappearSeconds: 0 | 30 | 300 | 3600 | 86400 = 0
): Promise<Conversation> {
  const [participantA, participantB] = [myUid, partnerUid].sort();
  const convId = `${participantA}_${participantB}`;
  const path = `conversations/${convId}`;

  try {
    const convRef = doc(db, 'conversations', convId);
    const existingSnap = await getDoc(convRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as Conversation;
    }

    await setDoc(convRef, {
      id: convId,
      participantA,
      participantB,
      participants: [participantA, participantB],
      createdBy: myUid,
      disappearingSeconds: defaultDisappearSeconds,
      lastMessage: null,
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(convRef);
    if (createdSnap.exists()) {
      return createdSnap.data() as Conversation;
    }

    const nowTs = Timestamp.now();
    return {
      id: convId,
      participantA,
      participantB,
      participants: [participantA, participantB],
      createdBy: myUid,
      disappearingSeconds: defaultDisappearSeconds,
      lastMessage: null,
      lastMessageAt: nowTs,
      createdAt: nowTs,
      updatedAt: nowTs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeConversations(
  myUid: string,
  callback: (conversations: Conversation[]) => void
): Unsubscribe {
  const path = 'conversations';
  const q = query(collection(db, 'conversations'), where('participants', 'array-contains', myUid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Conversation);
      list.sort((a, b) => {
        const aMs = a.lastMessageAt?.toMillis?.() ?? 0;
        const bMs = b.lastMessageAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMessages(
  conversationId: string,
  myUid: string,
  callback: (messages: EncryptedMessage[]) => void
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    where('participants', 'array-contains', myUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as EncryptedMessage);
      list.sort((a, b) => {
        const aMs = a.createdAt?.toMillis?.() ?? Date.now();
        const bMs = b.createdAt?.toMillis?.() ?? Date.now();
        return aMs - bMs;
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface OutgoingMessageInput {
  text?: string;
  kind?: MessageMediaKind;
  mediaDataUrl?: string;
  audioDurationSec?: number;
}

export async function sendEncryptedMessage(
  conversation: Conversation,
  myIdentity: LocalIdentity,
  recipientProfile: PublicProfile,
  input: string | OutgoingMessageInput
): Promise<void> {
  const normalized: OutgoingMessageInput =
    typeof input === 'string' ? { text: input, kind: 'text' } : input;
  const trimmed = (normalized.text || '').trim();
  const kind: MessageMediaKind = normalized.kind || 'text';
  const mediaDataUrl = normalized.mediaDataUrl;

  if (!trimmed && !mediaDataUrl) return;

  const aesKey = await deriveConversationAesKey(
    myIdentity.privateKey,
    recipientProfile.publicKey,
    conversation.id
  );

  const { ciphertext, iv } = await encryptMessagePayload(aesKey, {
    text: trimmed.slice(0, 6000),
    sentAtClient: Date.now(),
    kind,
    ...(mediaDataUrl ? { mediaDataUrl } : {}),
    ...(normalized.audioDurationSec !== undefined
      ? { audioDurationSec: normalized.audioDurationSec }
      : {}),
  });

  if (ciphertext.length > 450000) {
    throw new Error('Attachment is too large after encryption. Please choose a smaller file.');
  }

  const previewText =
    kind === 'image'
      ? trimmed
        ? `Photo: ${trimmed.slice(0, 80)}`
        : 'Sent a photo'
      : kind === 'audio'
      ? 'Sent a voice message'
      : trimmed.slice(0, 140);

  const lastMessageEnc = await encryptMessagePayload(aesKey, {
    text: previewText,
    sentAtClient: Date.now(),
    kind,
  });

  const msgRef = doc(collection(db, 'conversations', conversation.id, 'messages'));
  const msgId = msgRef.id;
  const expiresAtMs =
    conversation.disappearingSeconds > 0
      ? Math.floor(Date.now() + conversation.disappearingSeconds * 1000)
      : null;

  const batch = writeBatch(db);
  batch.set(msgRef, {
    id: msgId,
    conversationId: conversation.id,
    senderId: myIdentity.uid,
    recipientId: recipientProfile.uid,
    participants: conversation.participants,
    ciphertext,
    iv,
    senderPublicKey: myIdentity.publicKeyMap,
    recipientPublicKey: recipientProfile.publicKey,
    senderKeyFingerprint: myIdentity.keyFingerprint,
    recipientKeyFingerprint: recipientProfile.keyFingerprint,
    ...(expiresAtMs !== null ? { expiresAtMs } : {}),
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'conversations', conversation.id), {
    lastMessage: {
      ciphertext: lastMessageEnc.ciphertext,
      iv: lastMessageEnc.iv,
      senderId: myIdentity.uid,
      senderPublicKey: myIdentity.publicKeyMap,
      recipientPublicKey: recipientProfile.publicKey,
      senderKeyFingerprint: myIdentity.keyFingerprint,
      recipientKeyFingerprint: recipientProfile.keyFingerprint,
      sentAt: serverTimestamp(),
    },
    lastMessageAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `conversations/${conversation.id}/messages/${msgId}`
    );
  }
}

export async function updateConversationTimer(
  conversationId: string,
  disappearingSeconds: 0 | 30 | 300 | 3600 | 86400
): Promise<void> {
  const path = `conversations/${conversationId}`;
  try {
    await updateDoc(doc(db, 'conversations', conversationId), {
      disappearingSeconds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessageForEveryone(
  conversationId: string,
  messageId: string,
  clearLastMessage: boolean
): Promise<void> {
  const path = `conversations/${conversationId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'conversations', conversationId, 'messages', messageId));
    if (clearLastMessage) {
      await updateDoc(doc(db, 'conversations', conversationId), {
        lastMessage: null,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function decryptEnvelopePayload(
  envelope: Pick<
    EncryptedMessage | LastMessageEnvelope,
    | 'ciphertext'
    | 'iv'
    | 'senderId'
    | 'senderPublicKey'
    | 'recipientPublicKey'
    | 'senderKeyFingerprint'
    | 'recipientKeyFingerprint'
  >,
  conversationId: string,
  myIdentity: LocalIdentity
): Promise<{
  text: string;
  kind: MessageMediaKind;
  mediaDataUrl: string | null;
  audioDurationSec: number | null;
} | null> {
  try {
    const iAmSender = envelope.senderId === myIdentity.uid;
    const myNeededFingerprint = iAmSender
      ? envelope.senderKeyFingerprint
      : envelope.recipientKeyFingerprint;
    const peerPublicKeyMap = iAmSender
      ? envelope.recipientPublicKey
      : envelope.senderPublicKey;

    let privateKeyToUse: CryptoKey | null = null;
    if (myNeededFingerprint === myIdentity.keyFingerprint) {
      privateKeyToUse = myIdentity.privateKey;
    } else {
      const historical = await loadKeyByFingerprint(myNeededFingerprint);
      if (historical && historical.uid === myIdentity.uid) {
        privateKeyToUse = historical.privateKey;
      }
    }

    if (!privateKeyToUse) {
      return null;
    }

    const aesKey = await deriveConversationAesKey(
      privateKeyToUse,
      peerPublicKeyMap,
      conversationId
    );
    const decrypted = await decryptMessagePayload(aesKey, envelope.ciphertext, envelope.iv);
    return {
      text: decrypted.text || '',
      kind: decrypted.kind || 'text',
      mediaDataUrl: decrypted.mediaDataUrl || null,
      audioDurationSec:
        typeof decrypted.audioDurationSec === 'number' ? decrypted.audioDurationSec : null,
    };
  } catch {
    return null;
  }
}

export async function decryptEnvelope(
  envelope: Pick<
    EncryptedMessage | LastMessageEnvelope,
    | 'ciphertext'
    | 'iv'
    | 'senderId'
    | 'senderPublicKey'
    | 'recipientPublicKey'
    | 'senderKeyFingerprint'
    | 'recipientKeyFingerprint'
  >,
  conversationId: string,
  myIdentity: LocalIdentity
): Promise<string | null> {
  const payload = await decryptEnvelopePayload(envelope, conversationId, myIdentity);
  if (!payload) return null;
  if (payload.kind === 'image' && !payload.text) return 'Photo';
  if (payload.kind === 'audio' && !payload.text) return 'Voice message';
  return payload.text;
}

export async function decryptMessagesBatch(
  messages: EncryptedMessage[],
  conversationId: string,
  myIdentity: LocalIdentity
): Promise<DecryptedMessage[]> {
  return Promise.all(
    messages.map(async (msg) => {
      const payload = await decryptEnvelopePayload(msg, conversationId, myIdentity);
      return {
        ...msg,
        decryptedText: payload ? payload.text : null,
        messageKind: payload ? payload.kind : 'text',
        decryptedMediaUrl: payload ? payload.mediaDataUrl : null,
        audioDurationSec: payload ? payload.audioDurationSec : null,
        decryptionError: payload === null,
      };
    })
  );
}

// --- Servers, Channels & E2EE Server Messaging ---

export async function createServer(
  ownerIdentity: LocalIdentity,
  name: string,
  description: string,
  isPublic: boolean,
  iconColor?: string
): Promise<{ serverId: string; inviteCode: string }> {
  const cleanName = name.trim().slice(0, 48) || 'Encrypted Space';
  const cleanDesc = description.trim().slice(0, 200);
  const serverRef = doc(collection(db, 'servers'));
  const serverId = serverRef.id;
  const inviteCode = await allocateServerInviteSlug(cleanName);
  const color = iconColor || pickAvatarColor(serverId);

  const { key: serverKey, rawBase64 } = await generateServerKey();
  const wrappedKeyByInvite = await wrapServerKeyWithSecret(rawBase64, inviteCode);
  const wrappedServerKey = await wrapServerKeyForUser(rawBase64, ownerIdentity, serverId);
  await saveServerKeyLocal(serverId, serverKey);

  const batch1 = writeBatch(db);
  batch1.set(doc(db, 'serverInvites', inviteCode), {
    inviteCode,
    serverId,
    ownerId: ownerIdentity.uid,
    createdAt: serverTimestamp(),
  });
  batch1.set(serverRef, {
    id: serverId,
    name: cleanName,
    description: cleanDesc,
    iconColor: color,
    ownerId: ownerIdentity.uid,
    inviteCode,
    wrappedKeyByInvite,
    isPublic,
    serverTag: null,
    boostCount: 0,
    lastBoostId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch1.set(doc(db, 'servers', serverId, 'members', ownerIdentity.uid), {
    uid: ownerIdentity.uid,
    serverId,
    role: 'owner',
    joinedAt: serverTimestamp(),
  });
  batch1.set(doc(db, 'users', ownerIdentity.uid, 'joinedServers', serverId), {
    serverId,
    uid: ownerIdentity.uid,
    wrappedServerKey,
    joinedAt: serverTimestamp(),
  });

  try {
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `servers/${serverId}`);
  }

  // Create default #general text channel and Lounge voice/stream room
  const generalRef = doc(collection(db, 'servers', serverId, 'channels'));
  const loungeRef = doc(collection(db, 'servers', serverId, 'channels'));

  const batch2 = writeBatch(db);
  batch2.set(generalRef, {
    id: generalRef.id,
    serverId,
    name: 'general',
    topic: 'Encrypted server chat',
    type: 'text',
    createdBy: ownerIdentity.uid,
    createdAt: serverTimestamp(),
  });
  batch2.set(loungeRef, {
    id: loungeRef.id,
    serverId,
    name: 'Lounge',
    topic: 'Voice, video calls & live screen streams',
    type: 'voice',
    createdBy: ownerIdentity.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `servers/${serverId}/channels`);
  }

  return { serverId, inviteCode };
}

export async function joinServerWithServerDoc(
  identity: LocalIdentity,
  server: Server
): Promise<void> {
  const { key: serverKey, rawBase64 } = await unwrapServerKeyWithSecret(
    server.wrappedKeyByInvite,
    server.inviteCode
  );
  const wrappedServerKey = await wrapServerKeyForUser(rawBase64, identity, server.id);
  await saveServerKeyLocal(server.id, serverKey);

  const batch = writeBatch(db);
  batch.set(doc(db, 'servers', server.id, 'members', identity.uid), {
    uid: identity.uid,
    serverId: server.id,
    role: server.ownerId === identity.uid ? 'owner' : 'member',
    joinedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', identity.uid, 'joinedServers', server.id), {
    serverId: server.id,
    uid: identity.uid,
    wrappedServerKey,
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `servers/${server.id}/members/${identity.uid}`);
  }
}

export async function joinServerByInviteCode(
  identity: LocalIdentity,
  rawCode: string
): Promise<Server> {
  const candidates = parseInviteInput(rawCode);
  if (candidates.length === 0) {
    throw new Error('Enter a server name, invite slug, or paste an invite link.');
  }

  let serverId: string | null = null;
  for (const candidate of candidates) {
    try {
      const inviteSnap = await getDoc(doc(db, 'serverInvites', candidate));
      if (inviteSnap.exists()) {
        serverId = (inviteSnap.data() as { serverId: string }).serverId;
        break;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `serverInvites/${candidate}`);
    }
  }

  if (!serverId) {
    throw new Error('Server invite not found. Check the server name or link.');
  }

  let server: Server;
  try {
    const srvSnap = await getDoc(doc(db, 'servers', serverId));
    if (!srvSnap.exists()) {
      throw new Error('Server no longer exists.');
    }
    server = srvSnap.data() as Server;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Server no longer')) throw error;
    handleFirestoreError(error, OperationType.GET, `servers/${serverId}`);
  }

  await joinServerWithServerDoc(identity, server);
  return server;
}

export async function resolveServerKey(
  serverId: string,
  joinedRef: JoinedServerRef | undefined,
  identity: LocalIdentity,
  serverDoc?: Server
): Promise<CryptoKey | null> {
  const cached = await loadServerKeyLocal(serverId);
  if (cached) return cached;

  if (joinedRef?.wrappedServerKey) {
    try {
      const key = await unwrapServerKeyForUser(joinedRef.wrappedServerKey, identity, serverId);
      await saveServerKeyLocal(serverId, key);
      return key;
    } catch {
      // Fallback to invite key if user rotated keys
    }
  }

  if (serverDoc?.wrappedKeyByInvite && serverDoc.inviteCode) {
    try {
      const { key } = await unwrapServerKeyWithSecret(
        serverDoc.wrappedKeyByInvite,
        serverDoc.inviteCode
      );
      await saveServerKeyLocal(serverId, key);
      return key;
    } catch {
      return null;
    }
  }

  return null;
}

export async function leaveServer(uid: string, serverId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'servers', serverId, 'members', uid));
  batch.delete(doc(db, 'users', uid, 'joinedServers', serverId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/joinedServers/${serverId}`);
  }
}

export async function createServerChannel(
  serverId: string,
  ownerUid: string,
  rawName: string,
  topic: string,
  type: 'text' | 'voice'
): Promise<ServerChannel> {
  const cleanName =
    type === 'text'
      ? rawName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '-')
          .replace(/-+/g, '-')
          .slice(0, 40) || 'channel'
      : rawName.trim().slice(0, 40) || 'Voice Room';

  const channelRef = doc(collection(db, 'servers', serverId, 'channels'));
  const channelData = {
    id: channelRef.id,
    serverId,
    name: cleanName,
    topic: topic.trim().slice(0, 140),
    type,
    createdBy: ownerUid,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(channelRef, channelData);
    return {
      ...channelData,
      createdAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `servers/${serverId}/channels/${channelRef.id}`);
  }
}

export async function sendServerChannelMessage(
  serverId: string,
  channelId: string,
  senderUid: string,
  serverKey: CryptoKey,
  input: string | OutgoingMessageInput
): Promise<void> {
  const normalized: OutgoingMessageInput =
    typeof input === 'string' ? { text: input, kind: 'text' } : input;
  const trimmed = (normalized.text || '').trim();
  const kind: MessageMediaKind = normalized.kind || 'text';
  const mediaDataUrl = normalized.mediaDataUrl;

  if (!trimmed && !mediaDataUrl) return;

  const { ciphertext, iv } = await encryptMessagePayload(serverKey, {
    text: trimmed.slice(0, 6000),
    sentAtClient: Date.now(),
    kind,
    ...(mediaDataUrl ? { mediaDataUrl } : {}),
    ...(normalized.audioDurationSec !== undefined
      ? { audioDurationSec: normalized.audioDurationSec }
      : {}),
  });

  if (ciphertext.length > 450000) {
    throw new Error('Attachment is too large after encryption. Please choose a smaller file.');
  }

  const msgRef = doc(collection(db, 'servers', serverId, 'channels', channelId, 'messages'));
  try {
    await setDoc(msgRef, {
      id: msgRef.id,
      serverId,
      channelId,
      senderId: senderUid,
      ciphertext,
      iv,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `servers/${serverId}/channels/${channelId}/messages/${msgRef.id}`
    );
  }
}

export async function deleteChannelMessage(
  serverId: string,
  channelId: string,
  messageId: string
): Promise<void> {
  const path = `servers/${serverId}/channels/${channelId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function decryptChannelMessagesBatch(
  messages: EncryptedChannelMessage[],
  serverKey: CryptoKey | null
): Promise<DecryptedChannelMessage[]> {
  return Promise.all(
    messages.map(async (msg) => {
      if (!serverKey) {
        return {
          ...msg,
          decryptedText: null,
          messageKind: 'text' as MessageMediaKind,
          decryptedMediaUrl: null,
          audioDurationSec: null,
          decryptionError: true,
        };
      }
      try {
        const parsed = await decryptMessagePayload(serverKey, msg.ciphertext, msg.iv);
        return {
          ...msg,
          decryptedText: parsed.text || '',
          messageKind: parsed.kind || 'text',
          decryptedMediaUrl: parsed.mediaDataUrl || null,
          audioDurationSec:
            typeof parsed.audioDurationSec === 'number' ? parsed.audioDurationSec : null,
          decryptionError: false,
        };
      } catch {
        return {
          ...msg,
          decryptedText: null,
          messageKind: 'text' as MessageMediaKind,
          decryptedMediaUrl: null,
          audioDurationSec: null,
          decryptionError: true,
        };
      }
    })
  );
}

export function subscribeJoinedServers(
  uid: string,
  callback: (refs: JoinedServerRef[]) => void
): Unsubscribe {
  const path = `users/${uid}/joinedServers`;
  const q = query(collection(db, 'users', uid, 'joinedServers'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as JoinedServerRef));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicServers(callback: (servers: Server[]) => void): Unsubscribe {
  const path = 'servers';
  const q = query(collection(db, 'servers'), where('isPublic', '==', true), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as Server));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchServerById(serverId: string): Promise<Server | null> {
  const path = `servers/${serverId}`;
  try {
    const snap = await getDoc(doc(db, 'servers', serverId));
    return snap.exists() ? (snap.data() as Server) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateServerSettings(
  serverId: string,
  updates: {
    name?: string;
    description?: string;
    iconColor?: string;
    isPublic?: boolean;
  }
): Promise<void> {
  const path = `servers/${serverId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.name !== undefined) {
    const clean = updates.name.trim().slice(0, 48);
    if (!clean) throw new Error('Server name cannot be empty.');
    payload.name = clean;
  }
  if (updates.description !== undefined) {
    payload.description = updates.description.trim().slice(0, 200);
  }
  if (updates.iconColor !== undefined && /^#[0-9a-fA-F]{6}$/.test(updates.iconColor.trim())) {
    payload.iconColor = updates.iconColor.trim();
  }
  if (updates.isPublic !== undefined) {
    payload.isPublic = Boolean(updates.isPublic);
  }

  try {
    await updateDoc(doc(db, 'servers', serverId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeServer(
  serverId: string,
  callback: (server: Server | null) => void
): Unsubscribe {
  const path = `servers/${serverId}`;
  return onSnapshot(
    doc(db, 'servers', serverId),
    (snap) => {
      callback(snap.exists() ? (snap.data() as Server) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeServerChannels(
  serverId: string,
  callback: (channels: ServerChannel[]) => void
): Unsubscribe {
  const path = `servers/${serverId}/channels`;
  const q = query(collection(db, 'servers', serverId, 'channels'), where('serverId', '==', serverId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as ServerChannel);
      list.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'text' ? -1 : 1;
        return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeServerMembers(
  serverId: string,
  callback: (members: ServerMember[]) => void
): Unsubscribe {
  const path = `servers/${serverId}/members`;
  const q = query(collection(db, 'servers', serverId, 'members'), where('serverId', '==', serverId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as ServerMember);
      list.sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : 0));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeChannelMessages(
  serverId: string,
  channelId: string,
  callback: (messages: EncryptedChannelMessage[]) => void
): Unsubscribe {
  const path = `servers/${serverId}/channels/${channelId}/messages`;
  const q = query(
    collection(db, 'servers', serverId, 'channels', channelId, 'messages'),
    where('channelId', '==', channelId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as EncryptedChannelMessage);
      list.sort((a, b) => (a.createdAt?.toMillis?.() ?? Date.now()) - (b.createdAt?.toMillis?.() ?? Date.now()));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateServerTagSettings(
  serverId: string,
  serverTag: ServerTagConfig | null
): Promise<void> {
  const path = `servers/${serverId}`;
  const cleanTag = serverTag
    ? {
        label: serverTag.label
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 5),
        icon: serverTag.icon,
        color: serverTag.color,
      }
    : null;

  if (cleanTag && (cleanTag.label.length < 2 || cleanTag.label.length > 5)) {
    throw new Error('Server tag must be 2 to 5 uppercase letters or numbers.');
  }

  try {
    await updateDoc(doc(db, 'servers', serverId), {
      serverTag: cleanTag,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function applyServerBoost(
  serverId: string,
  uid: string,
  boostAmount: number,
  currency: string,
  amountDisplay: string,
  paymentSessionId: string
): Promise<void> {
  const serverRef = doc(db, 'servers', serverId);
  const boostRef = doc(collection(db, 'servers', serverId, 'boosts'));
  const path = `servers/${serverId}/boosts/${boostRef.id}`;

  try {
    await runTransaction(db, async (tx) => {
      const srvSnap = await tx.get(serverRef);
      if (!srvSnap.exists()) throw new Error('Server not found.');
      const currentBoosts =
        typeof srvSnap.data().boostCount === 'number' ? srvSnap.data().boostCount : 0;

      tx.set(boostRef, {
        id: boostRef.id,
        serverId,
        uid,
        boostAmount,
        currency: currency.toUpperCase().slice(0, 3),
        amountDisplay: amountDisplay.slice(0, 40),
        paymentSessionId,
        createdAt: serverTimestamp(),
      });

      tx.update(serverRef, {
        boostCount: currentBoosts + boostAmount,
        lastBoostId: boostRef.id,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function applyFreeVipServerBoost(
  serverId: string,
  uid: string,
  boostAmount = 1
): Promise<number> {
  const userRef = doc(db, 'users', uid);
  const serverRef = doc(db, 'servers', serverId);
  const boostRef = doc(collection(db, 'servers', serverId, 'boosts'));
  const path = `servers/${serverId}/boosts/${boostRef.id}`;

  if (!Number.isInteger(boostAmount) || boostAmount < 1 || boostAmount > 10) {
    throw new Error('Boost amount must be between 1 and 10.');
  }

  try {
    return await runTransaction(db, async (tx) => {
      const [userSnap, srvSnap] = await Promise.all([tx.get(userRef), tx.get(serverRef)]);
      if (!userSnap.exists()) throw new Error('User profile not found.');
      if (!srvSnap.exists()) throw new Error('Server not found.');

      const currentFree =
        typeof userSnap.data().freeBoosts === 'number' && Number.isFinite(userSnap.data().freeBoosts)
          ? Math.max(0, Math.floor(userSnap.data().freeBoosts))
          : 0;
      if (currentFree < boostAmount) {
        throw new Error('Not enough free VIP server boosts available.');
      }

      const currentServerBoosts =
        typeof srvSnap.data().boostCount === 'number' ? srvSnap.data().boostCount : 0;
      const remainingFree = currentFree - boostAmount;

      tx.update(userRef, {
        freeBoosts: remainingFree,
        updatedAt: serverTimestamp(),
      });

      tx.set(boostRef, {
        id: boostRef.id,
        serverId,
        uid,
        boostAmount,
        currency: 'VIP',
        amountDisplay:
          boostAmount === 1 ? 'Free VIP Boost' : `${boostAmount} Free VIP Boosts`,
        paymentSessionId: `bs_vipfree_${boostRef.id}`,
        createdAt: serverTimestamp(),
      });

      tx.update(serverRef, {
        boostCount: currentServerBoosts + boostAmount,
        lastBoostId: boostRef.id,
        updatedAt: serverTimestamp(),
      });

      return remainingFree;
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('free VIP server boosts')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeServerBoosts(
  serverId: string,
  callback: (boosts: ServerBoost[]) => void
): Unsubscribe {
  const path = `servers/${serverId}/boosts`;
  const q = query(
    collection(db, 'servers', serverId, 'boosts'),
    where('serverId', '==', serverId),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as ServerBoost);
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- WebRTC Call & Stream Room Presence + Signaling ---

export async function upsertRoomPeer(
  roomId: string,
  uid: string,
  state: { audioEnabled: boolean; videoEnabled: boolean; screenSharing: boolean },
  isJoin: boolean
): Promise<void> {
  const ref = doc(db, 'rooms', roomId, 'peers', uid);
  const path = `rooms/${roomId}/peers/${uid}`;
  try {
    if (isJoin) {
      await setDoc(ref, {
        uid,
        roomId,
        ...state,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...state,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeRoomPeer(roomId: string, uid: string): Promise<void> {
  const path = `rooms/${roomId}/peers/${uid}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId, 'peers', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeRoomPeers(
  roomId: string,
  callback: (peers: CallPeer[]) => void
): Unsubscribe {
  const path = `rooms/${roomId}/peers`;
  const q = query(collection(db, 'rooms', roomId, 'peers'), where('roomId', '==', roomId));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as CallPeer));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendWebRtcSignal(
  roomId: string,
  fromUid: string,
  toUid: string,
  type: 'offer' | 'answer' | 'ice',
  payload: string
): Promise<void> {
  const ref = doc(collection(db, 'rooms', roomId, 'signals'));
  const path = `rooms/${roomId}/signals/${ref.id}`;
  try {
    await setDoc(ref, {
      id: ref.id,
      roomId,
      fromUid,
      toUid,
      type,
      payload: payload.slice(0, 32768),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeIncomingSignals(
  roomId: string,
  myUid: string,
  callback: (signals: WebRtcSignal[]) => void
): Unsubscribe {
  const path = `rooms/${roomId}/signals`;
  const q = query(collection(db, 'rooms', roomId, 'signals'), where('toUid', '==', myUid));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as WebRtcSignal));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteWebRtcSignal(roomId: string, signalId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId, 'signals', signalId));
  } catch {
    // Ignore cleanup race
  }
}

// --- Real-Time Call & Lounge Broadcasts ---

export function makeLiveCallId(hostUid: string, roomId: string): string {
  return `${hostUid}_${roomId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export async function upsertLiveCall(input: {
  roomId: string;
  host: PublicProfile;
  roomLabel: string;
  kind: LiveCallKind;
  isPublic: boolean;
  serverId?: string | null;
  channelId?: string | null;
  recipientUid?: string | null;
}): Promise<string> {
  const callId = makeLiveCallId(input.host.uid, input.roomId);
  const path = `liveCalls/${callId}`;
  const ref = doc(db, 'liveCalls', callId);
  const hostName = input.host.displayName.trim().slice(0, 64) || 'Haven Member';
  const hostHandle = input.host.handle.trim().slice(0, 24) || 'member';
  const hostAvatarColor = /^#[0-9a-fA-F]{6}$/.test(input.host.avatarColor || '')
    ? input.host.avatarColor
    : '#0F766E';
  const hostAvatarUrl = input.host.avatarDataUrl || null;
  const roomLabel = input.roomLabel.trim().slice(0, 80) || 'Call Lounge';

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<LiveCall>;
      if (existingData.status === 'active') {
        await updateDoc(ref, {
          status: 'active',
          roomLabel,
          isPublic: Boolean(input.isPublic),
          hostName,
          hostAvatarUrl,
          updatedAt: serverTimestamp(),
        });
        return callId;
      }
      await deleteDoc(ref).catch(() => {});
    }

    await setDoc(ref, {
      callId,
      roomId: input.roomId,
      hostUid: input.host.uid,
      hostName,
      hostHandle,
      hostAvatarColor,
      hostAvatarUrl,
      roomLabel,
      kind: input.kind,
      isPublic: Boolean(input.isPublic),
      serverId: input.serverId || null,
      channelId: input.channelId || null,
      recipientUid: input.recipientUid || null,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return callId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function endLiveCall(hostUid: string, roomId: string): Promise<void> {
  const callId = makeLiveCallId(hostUid, roomId);
  try {
    await deleteDoc(doc(db, 'liveCalls', callId));
  } catch {
    // Ignore cleanup race if already deleted
  }
}

export function subscribeActiveLiveCalls(
  myUid: string,
  callback: (calls: LiveCall[]) => void
): Unsubscribe {
  const publicMap = new Map<string, LiveCall>();
  const directMap = new Map<string, LiveCall>();

  const emitMerged = () => {
    const merged = new Map<string, LiveCall>();
    for (const [id, c] of publicMap.entries()) merged.set(id, c);
    for (const [id, c] of directMap.entries()) merged.set(id, c);
    const list = Array.from(merged.values()).filter((c) => c.status === 'active');
    list.sort((a, b) => {
      const aMs = a.updatedAt?.toMillis?.() ?? 0;
      const bMs = b.updatedAt?.toMillis?.() ?? 0;
      return bMs - aMs;
    });
    callback(list);
  };

  const qPublic = query(
    collection(db, 'liveCalls'),
    where('isPublic', '==', true),
    limit(40)
  );
  const qDirect = query(
    collection(db, 'liveCalls'),
    where('recipientUid', '==', myUid),
    limit(20)
  );

  const unsubPublic = onSnapshot(
    qPublic,
    (snap) => {
      publicMap.clear();
      for (const d of snap.docs) {
        const call = d.data() as LiveCall;
        publicMap.set(call.callId, call);
      }
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'liveCalls');
    }
  );

  const unsubDirect = onSnapshot(
    qDirect,
    (snap) => {
      directMap.clear();
      for (const d of snap.docs) {
        const call = d.data() as LiveCall;
        directMap.set(call.callId, call);
      }
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'liveCalls');
    }
  );

  return () => {
    unsubPublic();
    unsubDirect();
  };
}
