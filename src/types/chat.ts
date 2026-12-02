import type { Timestamp } from 'firebase/firestore';

export type UserPresenceStatus = 'online' | 'idle' | 'dnd' | 'invisible';
export type EffectivePresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type VipTier = 'none' | 'monthly' | 'lifetime';
export type ProfileLayoutId = 'classic' | 'gradient-pro' | 'split-showcase' | 'obsidian-bento';
export type MessageMediaKind = 'text' | 'image' | 'audio';
export type LiveCallKind = 'server-lounge' | 'public-lounge' | 'dm';

export type ServerTagIconId =
  | 'shield'
  | 'flame'
  | 'zap'
  | 'crown'
  | 'star'
  | 'heart'
  | 'gamepad'
  | 'paw'
  | 'sparkles'
  | 'gem'
  | 'swords'
  | 'leaf';

export interface ServerTagConfig {
  label: string;
  icon: ServerTagIconId;
  color: string;
}

export interface EquippedServerTag extends ServerTagConfig {
  serverId: string;
}

export interface PublicKeyJwkMap {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
}

export interface PublicProfile {
  uid: string;
  handle: string;
  displayName: string;
  avatarColor: string;
  avatarDataUrl?: string | null;
  status?: UserPresenceStatus;
  isOnline?: boolean;
  lastSeenAt?: Timestamp;
  customStatus?: string;
  bio?: string;
  isVip?: boolean;
  vipTier?: VipTier;
  vipAccentColor?: string;
  vipSessionId?: string | null;
  coins?: number;
  freeBoosts?: number;
  profileTheme?: string;
  profileLayout?: ProfileLayoutId;
  profileDecoration?: string;
  profileFrame?: string;
  profileNameplate?: string;
  profileFont?: string;
  equippedServerTag?: EquippedServerTag | null;
  preferredCurrency?: string;
  unlockedCosmetics?: string[];
  publicKey: PublicKeyJwkMap;
  keyFingerprint: string;
  discoverable: boolean;
  keyCreatedAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface EncryptedBackup {
  ciphertext: string;
  iv: string;
  salt: string;
  iterations: number;
}

export interface WrappedKeyEnvelope {
  ciphertext: string;
  iv: string;
}

export interface PrivacySettings {
  disappearDefaultSeconds: 0 | 30 | 300 | 3600 | 86400;
  screenBlurOnIdle: boolean;
  hidePreviews: boolean;
}

export interface AppLockPasswordHash {
  hash: string;
  salt: string;
  iterations: number;
}

export interface PrivateVault {
  uid: string;
  email: string;
  encryptedKeyBackup?: EncryptedBackup | null;
  appLockPassword?: AppLockPasswordHash | null;
  privacySettings: PrivacySettings;
  updatedAt: Timestamp;
}

export interface JoinedServerRef {
  serverId: string;
  uid: string;
  wrappedServerKey: WrappedKeyEnvelope;
  joinedAt: Timestamp;
}

export interface LastMessageEnvelope {
  ciphertext: string;
  iv: string;
  senderId: string;
  senderPublicKey: PublicKeyJwkMap;
  recipientPublicKey: PublicKeyJwkMap;
  senderKeyFingerprint: string;
  recipientKeyFingerprint: string;
  sentAt: Timestamp;
}

export interface Conversation {
  id: string;
  participantA: string;
  participantB: string;
  participants: [string, string];
  createdBy: string;
  disappearingSeconds: 0 | 30 | 300 | 3600 | 86400;
  lastMessage?: LastMessageEnvelope | null;
  lastMessageAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface EncryptedMessage {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  participants: [string, string];
  ciphertext: string;
  iv: string;
  senderPublicKey: PublicKeyJwkMap;
  recipientPublicKey: PublicKeyJwkMap;
  senderKeyFingerprint: string;
  recipientKeyFingerprint: string;
  expiresAtMs?: number | null;
  createdAt: Timestamp;
}

export interface DecryptedPayload {
  text: string;
  sentAtClient: number;
  kind?: MessageMediaKind;
  mediaDataUrl?: string;
  audioDurationSec?: number;
}

export interface DecryptedMessage extends EncryptedMessage {
  decryptedText: string | null;
  messageKind: MessageMediaKind;
  decryptedMediaUrl: string | null;
  audioDurationSec: number | null;
  decryptionError: boolean;
}

export interface Server {
  id: string;
  name: string;
  description: string;
  iconColor: string;
  ownerId: string;
  inviteCode: string;
  wrappedKeyByInvite: EncryptedBackup;
  isPublic: boolean;
  serverTag?: ServerTagConfig | null;
  boostCount?: number;
  lastBoostId?: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ServerBoost {
  id: string;
  serverId: string;
  uid: string;
  boostAmount: number;
  currency: string;
  amountDisplay: string;
  paymentSessionId: string;
  createdAt: Timestamp;
}

export interface ServerMember {
  uid: string;
  serverId: string;
  role: 'owner' | 'member';
  joinedAt: Timestamp;
}

export interface ServerChannel {
  id: string;
  serverId: string;
  name: string;
  topic: string;
  type: 'text' | 'voice';
  createdBy: string;
  createdAt: Timestamp;
}

export interface EncryptedChannelMessage {
  id: string;
  serverId: string;
  channelId: string;
  senderId: string;
  ciphertext: string;
  iv: string;
  createdAt: Timestamp;
}

export interface DecryptedChannelMessage extends EncryptedChannelMessage {
  decryptedText: string | null;
  messageKind: MessageMediaKind;
  decryptedMediaUrl: string | null;
  audioDurationSec: number | null;
  decryptionError: boolean;
}

export interface CallPeer {
  uid: string;
  roomId: string;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WebRtcSignal {
  id: string;
  roomId: string;
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'ice';
  payload: string;
  createdAt: Timestamp;
}

export interface LiveCall {
  callId: string;
  roomId: string;
  hostUid: string;
  hostName: string;
  hostHandle: string;
  hostAvatarColor: string;
  hostAvatarUrl?: string | null;
  roomLabel: string;
  kind: LiveCallKind;
  isPublic: boolean;
  serverId?: string | null;
  channelId?: string | null;
  recipientUid?: string | null;
  status: 'active' | 'ended';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LocalIdentity {
  uid: string;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
  publicKeyMap: PublicKeyJwkMap;
  keyFingerprint: string;
  createdAtMs: number;
}

export interface VerifiedContactRecord {
  partnerUid: string;
  verifiedFingerprint: string;
  verifiedAtMs: number;
}

export interface SiteConfig {
  siteName: string;
  announcement: string;
  customCss: string;
  builderJson?: string;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export const DISAPPEAR_OPTIONS: ReadonlyArray<{
  value: 0 | 30 | 300 | 3600 | 86400;
  label: string;
  shortLabel: string;
}> = [
  { value: 0, label: 'Off', shortLabel: 'Off' },
  { value: 30, label: '30 seconds', shortLabel: '30s' },
  { value: 300, label: '5 minutes', shortLabel: '5m' },
  { value: 3600, label: '1 hour', shortLabel: '1h' },
  { value: 86400, label: '24 hours', shortLabel: '24h' },
];

export const STATUS_OPTIONS: ReadonlyArray<{
  value: UserPresenceStatus;
  label: string;
  dotClass: string;
}> = [
  { value: 'online', label: 'Online', dotClass: 'bg-emerald-500' },
  { value: 'idle', label: 'Idle', dotClass: 'bg-amber-500' },
  { value: 'dnd', label: 'Do Not Disturb', dotClass: 'bg-rose-500' },
  { value: 'invisible', label: 'Invisible', dotClass: 'bg-slate-400' },
];
