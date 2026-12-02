import { Crown } from 'lucide-react';
import type { PublicProfile } from '../types/chat';

interface VipBadgeProps {
  profile: PublicProfile | null | undefined;
  showLabel?: boolean;
  size?: 'xs' | 'sm';
}

export function VipBadge({ profile, showLabel = false, size = 'xs' }: VipBadgeProps) {
  if (!profile?.isVip) return null;

  const accent = profile.vipAccentColor || '#D97706';
  const tierLabel = profile.vipTier === 'lifetime' ? 'Lifetime VIP' : 'VIP';
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3';

  return (
    <span
      title={`Haven ${tierLabel}`}
      aria-label={`Haven ${tierLabel}`}
      style={{ color: accent }}
      className="inline-flex items-center gap-1 font-display font-bold tracking-tight shrink-0"
    >
      <Crown className={iconClass} />
      {showLabel && (
        <span className="text-[10px] uppercase tracking-wider">{tierLabel}</span>
      )}
    </span>
  );
}
