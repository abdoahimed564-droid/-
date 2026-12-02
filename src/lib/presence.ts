import type { EffectivePresenceStatus, LiveCall, PublicProfile } from '../types/chat';

export const PRESENCE_HEARTBEAT_MS = 20_000;
export const PRESENCE_STALE_MS = 55_000;
export const LIVE_CALL_STALE_MS = 65_000;

export function getLastSeenMillis(profile: PublicProfile | null | undefined): number {
  if (!profile?.lastSeenAt) return 0;
  try {
    return typeof profile.lastSeenAt.toMillis === 'function'
      ? profile.lastSeenAt.toMillis()
      : 0;
  } catch {
    return 0;
  }
}

export function isUserTrulyOnline(
  profile: PublicProfile | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!profile) return false;
  if (profile.status === 'invisible') return false;
  if (profile.isOnline === false) return false;
  const lastSeen = getLastSeenMillis(profile);
  if (!lastSeen) return false;
  return nowMs - lastSeen <= PRESENCE_STALE_MS;
}

export function getEffectivePresenceStatus(
  profile: PublicProfile | null | undefined,
  nowMs: number = Date.now()
): EffectivePresenceStatus {
  if (!isUserTrulyOnline(profile, nowMs)) return 'offline';
  if (profile?.status === 'idle') return 'idle';
  if (profile?.status === 'dnd') return 'dnd';
  return 'online';
}

export function getPresenceDisplayMeta(status: EffectivePresenceStatus): {
  label: string;
  shortLabel: string;
  dotClass: string;
  badgeClass: string;
  isOnline: boolean;
} {
  switch (status) {
    case 'online':
      return {
        label: 'متصل الآن',
        shortLabel: 'Online',
        dotClass: 'bg-emerald-500',
        badgeClass:
          'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
        isOnline: true,
      };
    case 'idle':
      return {
        label: 'متصل · غائب',
        shortLabel: 'Idle',
        dotClass: 'bg-amber-500',
        badgeClass:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
        isOnline: true,
      };
    case 'dnd':
      return {
        label: 'متصل · مشغول',
        shortLabel: 'Busy',
        dotClass: 'bg-rose-500',
        badgeClass:
          'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
        isOnline: true,
      };
    default:
      return {
        label: 'غير متصل',
        shortLabel: 'Offline',
        dotClass: 'bg-slate-400 dark:bg-slate-600',
        badgeClass:
          'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700',
        isOnline: false,
      };
  }
}

export function formatPresenceTimeLabel(
  profile: PublicProfile | null | undefined,
  nowMs: number = Date.now()
): string {
  const effective = getEffectivePresenceStatus(profile, nowMs);
  if (effective !== 'offline') {
    return getPresenceDisplayMeta(effective).label;
  }
  const lastSeen = getLastSeenMillis(profile);
  if (!lastSeen) return 'غير متصل';
  const diffSec = Math.max(1, Math.floor((nowMs - lastSeen) / 1000));
  if (diffSec < 120) return 'آخر ظهور منذ لحظات';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `آخر ظهور منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  return `آخر ظهور منذ ${days} يوم`;
}

export function isLiveCallActiveAndFresh(
  call: LiveCall,
  nowMs: number = Date.now()
): boolean {
  if (call.status !== 'active') return false;
  const updatedMs =
    call.updatedAt && typeof call.updatedAt.toMillis === 'function'
      ? call.updatedAt.toMillis()
      : 0;
  if (!updatedMs) return true;
  return nowMs - updatedMs <= LIVE_CALL_STALE_MS;
}
