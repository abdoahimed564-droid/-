import { Bookmark } from 'lucide-react';
import {
  getProfileDecoration,
  getProfileFrame,
  type ProfileDecorationDef,
  type ProfileFrameDef,
} from '../lib/cosmetics';
import type { EffectivePresenceStatus, UserPresenceStatus } from '../types/chat';

interface AvatarProps {
  displayName: string;
  color: string;
  avatarUrl?: string | null;
  decorationId?: string | null;
  frameId?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isSelf?: boolean;
  status?: UserPresenceStatus | EffectivePresenceStatus;
  showStatus?: boolean;
}

const STATUS_COLORS: Record<UserPresenceStatus | EffectivePresenceStatus, string> = {
  online: 'bg-emerald-500',
  idle: 'bg-amber-500',
  dnd: 'bg-rose-500',
  invisible: 'bg-slate-400 dark:bg-slate-600',
  offline: 'bg-slate-400 dark:bg-slate-600',
};

function DecorationOverlay({
  dec,
  size,
}: {
  dec: ProfileDecorationDef;
  size: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const uidSafe = `${dec.id.replace(/[^a-zA-Z0-9]/g, '')}-${size}`;
  const gradId = `dec-g-${uidSafe}`;
  const glowId = `dec-glow-${uidSafe}`;
  const boxClass =
    size === 'sm'
      ? '-inset-[24%] w-[148%] h-[148%]'
      : '-inset-[28%] w-[156%] h-[156%]';

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`pointer-events-none absolute ${boxClass} z-20 overflow-visible`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={dec.primaryColor} />
          <stop offset="100%" stopColor={dec.secondaryColor} />
        </linearGradient>
        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor={dec.primaryColor} floodOpacity="0.72" />
        </filter>
      </defs>

      {dec.motif === 'cat-ears' && (
        <g filter={`url(#${glowId})`}>
          {/* Outer glowing aura ring */}
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.5"
            strokeDasharray="10 4"
            className="animate-deco-spin"
          />
          {/* Left twitching cat ear */}
          <g className="animate-deco-ear-l">
            <path
              d="M 12 36 L 14 -2 L 42 18 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M 18 29 L 20 7 L 35 19 Z" fill="#fda4af" fillOpacity="0.88" />
            <path d="M 21 24 L 22 14 L 29 20 Z" fill="#ffffff" fillOpacity="0.6" />
          </g>
          {/* Right twitching cat ear */}
          <g className="animate-deco-ear-r">
            <path
              d="M 88 36 L 86 -2 L 58 18 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M 82 29 L 80 7 L 65 19 Z" fill="#fda4af" fillOpacity="0.88" />
            <path d="M 79 24 L 78 14 L 71 20 Z" fill="#ffffff" fillOpacity="0.6" />
          </g>
          {/* Side whisker accents */}
          <g stroke={dec.secondaryColor} strokeWidth="2.4" strokeLinecap="round" className="animate-deco-spark">
            <line x1="2" y1="53" x2="13" y2="55" />
            <line x1="3" y1="62" x2="14" y2="60" />
            <line x1="98" y1="53" x2="87" y2="55" />
            <line x1="97" y1="62" x2="86" y2="60" />
          </g>
        </g>
      )}

      {dec.motif === 'angry-rage' && (
        <g filter={`url(#${glowId})`}>
          {/* Shaking crimson rage aura ring */}
          <g className="animate-deco-angry-shake">
            <circle
              cx="50"
              cy="50"
              r="38.5"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="4"
              strokeDasharray="12 3 4 3"
            />
            {/* Jagged fury spikes around upper edge */}
            <path
              d="M 15 36 L 6 24 L 19 25 L 17 11 L 29 19"
              fill={dec.primaryColor}
              stroke="#090d16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
          {/* Classic animated throbbing anime anger cross-vein */}
          <g className="animate-deco-angry-throb">
            <circle cx="80" cy="18" r="13.5" fill="#090d16" fillOpacity="0.72" />
            <path
              d="M 74 9 C 77 14, 77 14, 71 17 M 86 9 C 83 14, 83 14, 89 17 M 74 27 C 77 22, 77 22, 71 19 M 86 27 C 83 22, 83 22, 89 19"
              fill="none"
              stroke="#ff1e42"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 74 9 C 77 14, 77 14, 71 17 M 86 9 C 83 14, 83 14, 89 17 M 74 27 C 77 22, 77 22, 71 19 M 86 27 C 83 22, 83 22, 89 19"
              fill="none"
              stroke="#fef08a"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
          {/* Rising steam puffs on sides */}
          <g className="animate-deco-steam">
            <path
              d="M 9 47 C 4 42, 7 34, 13 38 C 16 33, 21 37, 17 44 Z"
              fill="#ffffff"
              fillOpacity="0.9"
              stroke="#ef4444"
              strokeWidth="2"
            />
            <path
              d="M 90 50 C 95 45, 92 37, 86 41 C 83 36, 78 40, 82 47 Z"
              fill="#ffffff"
              fillOpacity="0.9"
              stroke="#ef4444"
              strokeWidth="2"
            />
          </g>
        </g>
      )}

      {dec.motif === 'moving-feet' && (
        <g filter={`url(#${glowId})`}>
          {/* Bouncing dashed track ring */}
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.5"
            strokeDasharray="10 5"
            className="animate-deco-feet-bounce"
          />
          {/* Speed motion lines */}
          <g stroke={dec.secondaryColor} strokeWidth="2.6" strokeLinecap="round" className="animate-deco-speed">
            <line x1="5" y1="84" x2="17" y2="84" />
            <line x1="9" y1="92" x2="20" y2="92" />
            <line x1="83" y1="84" x2="95" y2="84" />
            <line x1="80" y1="92" x2="91" y2="92" />
          </g>
          {/* Left animated kicking/walking sneaker foot */}
          <g className="animate-deco-foot-l">
            <rect x="27" y="75" width="9" height="10" rx="3" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="2.4" />
            <path
              d="M 19 86 C 19 81, 27 80, 38 82 L 40 93 C 30 96, 17 95, 17 89 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* White sole & laces */}
            <path d="M 18 90 Q 29 94 39 92" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="27" y1="83" x2="31" y2="86" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {/* Right animated kicking/walking sneaker foot */}
          <g className="animate-deco-foot-r">
            <rect x="64" y="75" width="9" height="10" rx="3" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="2.4" />
            <path
              d="M 81 86 C 81 81, 73 80, 62 82 L 60 93 C 70 96, 83 95, 83 89 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M 82 90 Q 71 94 61 92" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="73" y1="83" x2="69" y2="86" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>
      )}

      {dec.motif === 'fox-ears' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
          />
          <g className="animate-deco-ear-l">
            <path
              d="M 12 37 L 8 -4 L 42 17 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M 17 29 L 15 4 L 35 18 Z" fill="#ffffff" fillOpacity="0.72" />
          </g>
          <g className="animate-deco-ear-r">
            <path
              d="M 88 37 L 92 -4 L 58 17 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M 83 29 L 85 4 L 65 18 Z" fill="#ffffff" fillOpacity="0.72" />
          </g>
        </g>
      )}

      {dec.motif === 'dragon-horns' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="4.2"
          />
          <g className="animate-deco-ear-l">
            <path
              d="M 18 32 C 2 18, 5 -2, 24 -2 C 21 9, 26 16, 37 19 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
          <g className="animate-deco-ear-r">
            <path
              d="M 82 32 C 98 18, 95 -2, 76 -2 C 79 9, 74 16, 63 19 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {dec.motif === 'crown-orbit' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
            strokeDasharray="16 4"
            className="animate-deco-spin"
          />
          <g className="animate-deco-float">
            <path
              d="M 28 17 L 31 1 L 42 10 L 50 -3 L 58 10 L 69 1 L 72 17 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="50" cy="11" r="2.8" fill="#ffffff" />
          </g>
        </g>
      )}

      {dec.motif === 'halo-ring' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.4"
            strokeOpacity="0.9"
          />
          <ellipse
            cx="50"
            cy="7"
            rx="28"
            ry="6.5"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="4.5"
            className="animate-deco-float"
          />
        </g>
      )}

      {dec.motif === 'sakura-bloom' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.6"
          />
          <g className="animate-deco-spark">
            <circle cx="17" cy="19" r="7" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.8" />
            <circle cx="24" cy="14" r="5" fill={dec.secondaryColor} />
            <circle cx="83" cy="79" r="7" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.8" />
            <circle cx="76" cy="84" r="5" fill={dec.secondaryColor} />
            <circle cx="84" cy="22" r="4.5" fill={dec.secondaryColor} />
          </g>
        </g>
      )}

      {dec.motif === 'cyber-visor' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
            strokeDasharray="18 5 4 5"
            className="animate-deco-spin"
          />
          <g className="animate-deco-float">
            <rect
              x="18"
              y="5"
              width="64"
              height="10"
              rx="4.5"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.4"
            />
            <line x1="25" y1="10" x2="75" y2="10" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      )}

      {dec.motif === 'pixel-spark' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
            strokeDasharray="6 4"
            className="animate-deco-spin"
          />
          <g className="animate-deco-spark">
            <rect x="9" y="11" width="9" height="9" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.8" />
            <rect x="81" y="13" width="8" height="8" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="1.8" />
            <rect x="12" y="80" width="8" height="8" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="1.8" />
          </g>
        </g>
      )}

      {dec.motif === 'flame-aura' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="4.4"
          />
          <g className="animate-deco-flame">
            <path
              d="M 14 30 C 7 15, 22 4, 28 16 C 34 3, 47 3, 50 14 C 55 2, 69 4, 72 16 C 79 5, 92 14, 86 30"
              fill="none"
              stroke={dec.secondaryColor}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M 20 82 C 12 72, 16 64, 24 72 M 80 82 C 88 72, 84 64, 76 72"
              fill="none"
              stroke={dec.primaryColor}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {dec.motif === 'frost-crystals' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
          />
          <g className="animate-deco-spark">
            <path d="M 50 0 L 50 16 M 42 8 L 58 8 M 44 2 L 56 14 M 56 2 L 44 14" stroke={dec.secondaryColor} strokeWidth="3" strokeLinecap="round" />
            <path d="M 8 50 L 20 50 M 14 44 L 14 56" stroke={dec.primaryColor} strokeWidth="3" strokeLinecap="round" />
            <path d="M 80 50 L 92 50 M 86 44 L 86 56" stroke={dec.primaryColor} strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      )}

      {dec.motif === 'lightning-arc' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
            strokeDasharray="14 4"
            className="animate-deco-spin"
          />
          <g className="animate-deco-zap">
            <path
              d="M 23 6 L 12 22 L 22 22 L 15 39"
              fill="none"
              stroke={dec.secondaryColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 79 10 L 89 24 L 79 24 L 85 40"
              fill="none"
              stroke={dec.primaryColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {dec.motif === 'leaf-wreath' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.6"
          />
          <g className="animate-deco-float">
            <ellipse cx="18" cy="21" rx="9" ry="4.5" transform="rotate(-35 18 21)" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.6" />
            <ellipse cx="82" cy="21" rx="9" ry="4.5" transform="rotate(35 82 21)" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="1.6" />
            <ellipse cx="13" cy="72" rx="8" ry="4" transform="rotate(30 13 72)" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="1.6" />
          </g>
        </g>
      )}

      {dec.motif === 'paw-orbit' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.6"
          />
          <g className="animate-deco-spark">
            <circle cx="19" cy="20" r="5.8" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="2.6" fill={dec.secondaryColor} />
            <circle cx="19" cy="10" r="2.6" fill={dec.secondaryColor} />
            <circle cx="26" cy="12" r="2.6" fill={dec.secondaryColor} />
          </g>
        </g>
      )}

      {dec.motif === 'wings-spread' && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.5"
          />
          <g className="animate-deco-wing-l">
            <path
              d="M 10 44 C -4 26, 2 7, 25 14 C 16 25, 16 35, 18 46 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
          <g className="animate-deco-wing-r">
            <path
              d="M 90 44 C 104 26, 98 7, 75 14 C 84 25, 84 35, 82 46 Z"
              fill={`url(#${gradId})`}
              stroke="#090d16"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {(dec.motif === 'rune-circle' || dec.motif === 'crystal-orbit') && (
        <g filter={`url(#${glowId})`}>
          <circle
            cx="50"
            cy="50"
            r="39"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.8"
            strokeDasharray={dec.motif === 'rune-circle' ? '9 4 2 4' : '15 4'}
            className="animate-deco-spin"
          />
          <g className="animate-deco-spin-reverse">
            <polygon points="50,0 55,10 50,16 45,10" fill={dec.secondaryColor} stroke="#090d16" strokeWidth="1.5" />
            <polygon points="4,50 14,45 14,55" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.5" />
            <polygon points="96,50 86,45 86,55" fill={dec.primaryColor} stroke="#090d16" strokeWidth="1.5" />
          </g>
        </g>
      )}
    </svg>
  );
}

function buildFrameStyles(frame: ProfileFrameDef | null, size: 'sm' | 'md' | 'lg' | 'xl'): {
  ringStyle?: React.CSSProperties;
} {
  if (!frame) return {};
  const pad = size === 'sm' ? '2px' : size === 'xl' ? '4px' : '3px';
  const gradient = `conic-gradient(from 45deg, ${frame.primaryColor}, ${frame.secondaryColor}, ${frame.primaryColor})`;

  if (frame.kind === 'dashed-orbit') {
    return {
      ringStyle: {
        padding: pad,
        border: `2.5px dashed ${frame.primaryColor}`,
        boxShadow: `0 0 14px ${frame.glowColor}`,
      },
    };
  }
  if (frame.kind === 'double-ring') {
    return {
      ringStyle: {
        padding: pad,
        background: `linear-gradient(135deg, ${frame.primaryColor}, ${frame.secondaryColor})`,
        boxShadow: `0 0 0 2px rgba(15,23,42,0.8), 0 0 14px ${frame.glowColor}`,
      },
    };
  }
  return {
    ringStyle: {
      padding: pad,
      background: gradient,
      boxShadow:
        frame.kind === 'neon-glow' || frame.kind === 'prismatic'
          ? `0 0 16px ${frame.glowColor}`
          : undefined,
    },
  };
}

export function Avatar({
  displayName,
  color,
  avatarUrl,
  decorationId,
  frameId,
  size = 'md',
  isSelf = false,
  status = 'online',
  showStatus = false,
}: AvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
      ? 'w-16 h-16 text-lg'
      : size === 'xl'
      ? 'w-22 h-22 text-2xl'
      : 'w-10 h-10 text-sm';

  const dotSize =
    size === 'sm'
      ? 'w-2.5 h-2.5'
      : size === 'xl'
      ? 'w-4 h-4'
      : size === 'lg'
      ? 'w-3.5 h-3.5'
      : 'w-3 h-3';

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'H';

  const decoration = !isSelf ? getProfileDecoration(decorationId ?? undefined) : null;
  const frame = !isSelf ? getProfileFrame(frameId ?? undefined) : null;
  const { ringStyle } = buildFrameStyles(frame, size);

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center rounded-full overflow-visible">
      <div className="relative inline-flex rounded-full" style={ringStyle}>
        {isSelf ? (
          <div
            className={`${sizeClass} rounded-full flex items-center justify-center shrink-0 bg-emerald-700 text-white font-display font-semibold`}
            aria-hidden="true"
          >
            <Bookmark className={size === 'sm' ? 'w-4 h-4' : 'w-4.5 h-4.5'} />
          </div>
        ) : avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className={`${sizeClass} rounded-full object-cover shrink-0 border border-slate-200/60 dark:border-slate-700/60`}
          />
        ) : (
          <div
            className={`${sizeClass} rounded-full flex items-center justify-center shrink-0 text-white font-display font-semibold tracking-tight select-none`}
            style={{ backgroundColor: color || '#334155' }}
            aria-hidden="true"
          >
            {initials}
          </div>
        )}
      </div>

      {decoration && <DecorationOverlay dec={decoration} size={size} />}

      {decoration && (size === 'lg' || size === 'xl') && (
        <span
          title={decoration.name}
          className="absolute -top-2 -left-2 z-30 w-6 h-6 rounded-full bg-slate-950/95 border border-white/30 text-xs flex items-center justify-center shadow-md select-none"
        >
          {decoration.badgeEmoji}
        </span>
      )}

      {showStatus && !isSelf && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 z-30 ${dotSize} rounded-full border-2 border-white dark:border-slate-900 ${
            STATUS_COLORS[status] || STATUS_COLORS.offline
          }`}
          title={
            status === 'online'
              ? 'متصل الآن (Online)'
              : status === 'idle'
              ? 'غائب (Idle)'
              : status === 'dnd'
              ? 'مشغول (Busy)'
              : 'غير متصل (Offline)'
          }
        />
      )}
    </div>
  );
}
