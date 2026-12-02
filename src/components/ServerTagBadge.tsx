import {
  Crown,
  Flame,
  Gamepad2,
  Gem,
  Heart,
  Leaf,
  PawPrint,
  Shield,
  Sparkles,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import type { EquippedServerTag, ServerTagConfig, ServerTagIconId } from '../types/chat';

export const SERVER_TAG_ICONS: ReadonlyArray<{
  id: ServerTagIconId;
  label: string;
}> = [
  { id: 'shield', label: 'Shield' },
  { id: 'flame', label: 'Flame' },
  { id: 'zap', label: 'Bolt' },
  { id: 'crown', label: 'Crown' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'gamepad', label: 'Gamepad' },
  { id: 'paw', label: 'Paw' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'gem', label: 'Gem' },
  { id: 'swords', label: 'Swords' },
  { id: 'leaf', label: 'Leaf' },
];

export function ServerTagGlyph({
  icon,
  color,
  className = 'w-3 h-3',
}: {
  icon: ServerTagIconId;
  color?: string;
  className?: string;
}) {
  const props = {
    className: `${className} shrink-0`,
    style: color ? { color } : undefined,
  };
  switch (icon) {
    case 'flame':
      return <Flame {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'gamepad':
      return <Gamepad2 {...props} />;
    case 'paw':
      return <PawPrint {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'gem':
      return <Gem {...props} />;
    case 'swords':
      return <Swords {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    default:
      return <Shield {...props} />;
  }
}

interface ServerTagBadgeProps {
  tag?: ServerTagConfig | EquippedServerTag | null;
  compact?: boolean;
}

export function ServerTagBadge({ tag, compact = false }: ServerTagBadgeProps) {
  if (!tag || !tag.label) return null;

  return (
    <span
      title={`Server Tag: ${tag.label}`}
      className={`inline-flex items-center gap-1 rounded border font-mono font-bold tracking-wider uppercase shrink-0 select-none ${
        compact ? 'px-1 py-0.5 text-[9px] leading-none' : 'px-1.5 py-0.5 text-[10px] leading-none'
      } bg-slate-900/5 dark:bg-white/10 text-slate-800 dark:text-slate-100 border-slate-300/80 dark:border-white/15`}
      style={{
        borderColor: `${tag.color}66`,
        backgroundColor: `${tag.color}18`,
      }}
    >
      <ServerTagGlyph icon={tag.icon} color={tag.color} className="w-2.5 h-2.5" />
      <span>{tag.label}</span>
    </span>
  );
}
