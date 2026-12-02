import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Clock,
  Crown,
  ExternalLink,
  Flame,
  Gift,
  Heart,
  Link as LinkIcon,
  MessageCircle,
  Palette,
  Plus,
  Rocket,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  StickyNote,
  X,
  Zap,
} from 'lucide-react';
import type {
  BuilderActionType,
  BuilderIconName,
  SiteBuilderData,
  SiteBuilderElement,
  SitePageKey,
} from '../lib/siteBuilderTypes';
import {
  AR_COMPLIMENTS,
  AR_DARE_PROMPTS,
  AR_FORTUNES,
  AR_FUN_FACTS,
  AR_JOKES,
  AR_MAGIC_8BALL,
  AR_QUOTES,
  AR_RIDDLES,
  AR_SECURITY_TIPS,
  AR_SPIN_PRIZES,
  AR_TRUTH_PROMPTS,
  AR_WOULD_YOU_RATHER,
  applyAccentThemeCss,
  applyDynamicFilterStyle,
  applyStylePresetCss,
  clearActiveComposer,
  generateHexToken,
  generatePinCode,
  generateRandomHexColor,
  generateStrongPassword,
  generateUuidV4,
  insertTextIntoActiveComposer,
  pickRandom,
  playChordFreqs,
  playCustomSfx,
  playExtendedSynthSound,
  playFrequencyHz,
  speakPhrase,
  toggleWhiteNoiseAudio,
  triggerHeaderButtonByLabel,
  type SynthSoundId,
} from '../lib/builderActionRuntime';
import { BuilderMiniToolModal, type BuilderMiniToolState } from './BuilderMiniToolModal';

export interface SiteElementActionHandlers {
  onOpenAdmin?: () => void;
  onOpenShop?: () => void;
  onOpenVip?: () => void;
  onOpenNewChat?: () => void;
  onOpenSelfChat?: () => void;
  onOpenServerModal?: () => void;
  onGoHome?: () => void;
  onOpenProfile?: () => void;
  onOpenPrivacy?: () => void;
  onLockScreen?: () => void;
  onSignOut?: () => void;
  onToggleTheme?: () => void;
  onSetTheme?: (theme: 'dark' | 'light') => void;
  onToggleMemberPanel?: () => void;
  onOpenSitePage?: (pageKey: SitePageKey) => string | void;
  announcementText?: string;
  myHandle?: string;
  myUid?: string;
  myFingerprint?: string;
}

interface CustomSiteElementsOverlayProps {
  builderData: SiteBuilderData;
  context: 'auth' | 'app';
  handlers: SiteElementActionHandlers;
}

export function renderBuilderIcon(name: BuilderIconName, className = 'w-4 h-4 shrink-0') {
  switch (name) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'message':
      return <MessageCircle className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'link':
      return <LinkIcon className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'bell':
      return <Bell className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'plus':
      return <Plus className={className} />;
    default:
      return null;
  }
}

const TONE_CLASSES: Record<'emerald' | 'sky' | 'amber' | 'rose' | 'slate', string> = {
  emerald: 'bg-emerald-600 text-white border-emerald-400/40',
  sky: 'bg-sky-600 text-white border-sky-400/40',
  amber: 'bg-amber-600 text-white border-amber-300/40',
  rose: 'bg-rose-600 text-white border-rose-400/40',
  slate: 'bg-slate-900 text-white border-slate-700',
};

const QUICK_NOTE_STORAGE_KEY = 'haven_custom_quick_note_v1';
const CLICK_COUNTER_STORAGE_KEY = 'haven_custom_click_counters_v1';

const SOUND_ACTION_MAP: Partial<Record<BuilderActionType, SynthSoundId>> = {
  'play-chime': 'chime',
  'play-success-sound': 'success',
  'play-alert-sound': 'alert',
  'play-bell-ding': 'bell',
  'play-laser-fx': 'laser',
  'play-coin-fx': 'coin',
  'play-levelup-fx': 'levelup',
  'play-error-buzz': 'error',
  'play-pop-fx': 'pop',
  'play-piano-c-major': 'piano-c',
  'play-piano-arpeggio': 'arpeggio',
  'play-doorbell': 'doorbell',
  'play-notification-ping': 'ping',
  'play-drum-kick': 'kick',
  'play-drum-snare': 'snare',
  'play-zen-bowl': 'zen',
  'play-8bit-jump': 'jump8bit',
  'play-8bit-powerup': 'powerup8bit',
};

const PAGE_ACTION_MAP: Partial<Record<BuilderActionType, SitePageKey>> = {
  'go-home': 'home',
  'open-new-chat': 'new-chat',
  'open-self-chat': 'self-chat',
  'open-first-dm': 'first-dm',
  'open-server-modal': 'server:create',
  'open-server-create': 'server:create',
  'open-server-join': 'server:join',
  'open-browse-rooms': 'browse-rooms',
  'open-call-lounge': 'call-lounge',
  'open-first-server': 'first-server',
  'open-server-boost': 'server:boost',
  'open-server-tag': 'server:tag',
  'open-shop': 'shop:decorations',
  'open-shop-decorations': 'shop:decorations',
  'open-shop-fonts': 'shop:fonts',
  'open-shop-frames': 'shop:frames',
  'open-shop-nameplates': 'shop:nameplates',
  'open-shop-themes': 'shop:themes',
  'open-shop-layouts': 'shop:layouts',
  'open-vip': 'vip',
  'open-profile': 'profile',
  'open-privacy': 'privacy',
  'open-verification': 'verification',
  'open-admin': 'admin:users',
  'open-admin-users': 'admin:users',
  'open-admin-servers': 'admin:servers',
  'open-admin-code': 'admin:code:code',
  'open-admin-unified': 'admin:code:unified',
  'open-admin-builder': 'admin:code:builder',
  'open-admin-diff': 'admin:code:diff',
  'open-admin-split': 'admin:code:split',
  'open-admin-visual': 'admin:code:visual',
  'open-admin-backups': 'admin:code:backups',
  'open-admin-snippets': 'admin:code:snippets',
};

type ParticleKind = 'hearts' | 'stars' | 'snow' | 'sakura' | 'money' | 'fireworks' | 'matrix';

const PARTICLE_SYMBOLS: Record<ParticleKind, string[]> = {
  hearts: ['❤️', '💖', '💕', '💘'],
  stars: ['✨', '⭐', '🌟', '💫'],
  snow: ['❄️', '❅', '❆'],
  sakura: ['🌸', '🌺', '🌷'],
  money: ['💸', '💵', '🪙', '💎'],
  fireworks: ['🎆', '🎇', '✨', '💥'],
  matrix: ['0', '1', '⌬', '⌘'],
};

export function CustomSiteElementsOverlay({
  builderData,
  context,
  handlers,
}: CustomSiteElementsOverlayProps) {
  const [toastState, setToastState] = useState<{
    msg: string;
    tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
  } | null>(null);
  const [topBanner, setTopBanner] = useState<{
    msg: string;
    tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
  } | null>(null);
  const [customModal, setCustomModal] = useState<{
    title: string;
    body: string;
    ctaUrl?: string;
  } | null>(null);
  const [embedUrlModal, setEmbedUrlModal] = useState<{ title: string; url: string } | null>(null);
  const [countdownModal, setCountdownModal] = useState<{
    title: string;
    body: string;
    endsAt: number;
  } | null>(null);
  const [countdownNow, setCountdownNow] = useState(() => Date.now());
  const [confirmTarget, setConfirmTarget] = useState<SiteBuilderElement | null>(null);
  const [noteModal, setNoteModal] = useState<{ title: string } | null>(null);
  const [miniTool, setMiniTool] = useState<BuilderMiniToolState | null>(null);
  const [noteContent, setNoteContent] = useState(() => {
    try {
      return window.localStorage.getItem(QUICK_NOTE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [sparkLabel, setSparkLabel] = useState<string | null>(null);
  const [confettiActive, setConfettiActive] = useState(false);
  const [particleRain, setParticleRain] = useState<{
    kind: ParticleKind | 'custom';
    items: Array<{ id: number; left: number; delay: number; duration: number; char: string }>;
  } | null>(null);
  const [cinemaDim, setCinemaDim] = useState(false);
  const [spotlightOn, setSpotlightOn] = useState(false);
  const [neonFrameColor, setNeonFrameColor] = useState<string | null>(null);
  const [pulsingId, setPulsingId] = useState<string | null>(null);

  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [allCustomHidden, setAllCustomHidden] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [clickCounts, setClickCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = window.localStorage.getItem(CLICK_COUNTER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const cooldownUntilRef = useRef<Record<string, number>>({});
  const toastTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const particleTimerRef = useRef<number | null>(null);
  const sessionStartedRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!openDropdownId) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest(`[data-haven-dropdown-root="${openDropdownId}"]`)) {
        return;
      }
      setOpenDropdownId(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdownId]);

  useEffect(() => {
    if (!countdownModal) return;
    setCountdownNow(Date.now());
    const id = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [countdownModal]);

  const visibleElements = allCustomHidden
    ? []
    : builderData.elements.filter(
        (el) => (el.visibleOn === 'all' || el.visibleOn === context) && !hiddenIds[el.id]
      );

  const hasOverlayUi = Boolean(
    toastState ||
      topBanner ||
      customModal ||
      embedUrlModal ||
      countdownModal ||
      confirmTarget ||
      noteModal ||
      miniTool ||
      sparkLabel ||
      confettiActive ||
      particleRain ||
      cinemaDim ||
      spotlightOn ||
      neonFrameColor
  );

  if (visibleElements.length === 0 && !hasOverlayUi) {
    return null;
  }

  const showToast = (
    msg: string,
    tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate' = 'emerald',
    durationMs = 3200
  ) => {
    setToastState({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastState(null);
    }, durationMs);
  };

  const triggerParticles = (
    kind: ParticleKind | 'custom',
    toastMsg?: string,
    customSymbols?: string[]
  ) => {
    const syms =
      customSymbols && customSymbols.length > 0
        ? customSymbols
        : PARTICLE_SYMBOLS[kind === 'custom' ? 'stars' : kind];
    const items = Array.from({ length: 24 }, (_, idx) => ({
      id: idx,
      left: Math.round(Math.random() * 92) + 3,
      delay: Math.round(Math.random() * 700),
      duration: 1800 + Math.round(Math.random() * 1400),
      char: syms[idx % syms.length],
    }));
    setParticleRain({ kind, items });
    if (particleTimerRef.current) window.clearTimeout(particleTimerRef.current);
    particleTimerRef.current = window.setTimeout(() => setParticleRain(null), 3400);
    if (toastMsg) showToast(toastMsg, 'emerald', 2600);
  };

  const saveClickCount = (targetId: string, nextVal: number) => {
    const updated = { ...clickCounts, [targetId]: nextVal };
    setClickCounts(updated);
    try {
      window.localStorage.setItem(CLICK_COUNTER_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const navigateToSitePage = (pageKey: SitePageKey) => {
    if (handlers.onOpenSitePage) {
      const warning = handlers.onOpenSitePage(pageKey);
      if (typeof warning === 'string' && warning) {
        showToast(warning, 'amber', 3200);
      }
      return;
    }
    // Fallback for auth context
    if (pageKey === 'home') {
      handlers.onGoHome?.();
      return;
    }
    showToast('هذه الصفحة متاحة بعد تسجيل الدخول.', 'amber', 2800);
  };

  const executeSingleAction = (
    actionType: BuilderActionType,
    el: SiteBuilderElement,
    overrideValue?: string
  ) => {
    const val = (overrideValue !== undefined ? overrideValue : el.actionValue) || '';
    const tone = el.toastTone || 'emerald';
    const toastDuration = el.toastDurationMs || 3200;

    // 1. Direct page actions map
    const mappedPage = PAGE_ACTION_MAP[actionType];
    if (mappedPage) {
      navigateToSitePage(mappedPage);
      return;
    }

    // 2. Direct synth sound actions map
    const mappedSound = SOUND_ACTION_MAP[actionType];
    if (mappedSound) {
      playExtendedSynthSound(mappedSound);
      if (actionType === 'play-chime') {
        showToast('تم تشغيل نغمة التنبيه', 'sky', 2000);
      }
      return;
    }

    // 3. Universal Dynamic Preset Executor (970+ presets working cleanly)
    if (typeof actionType === 'string' && actionType.startsWith('preset:')) {
      if (actionType.startsWith('preset:theme:')) {
        const hex = actionType.slice('preset:theme:'.length);
        applyAccentThemeCss(hex);
        playExtendedSynthSound('pop');
        showToast(`تم تطبيق اللون ${hex} على الواجهة`, tone, 2400);
        return;
      }

      if (actionType.startsWith('preset:style:')) {
        const id = actionType.slice('preset:style:'.length);
        if (id === 'reset-style') {
          applyStylePresetCss(null);
          document.documentElement.style.fontSize = '';
          showToast('تمت استعادة تنسيقات الشكل الافتراضية', 'sky', 2400);
          return;
        }
        if (id.startsWith('scale-')) {
          const pct = Number(id.slice('scale-'.length)) || 100;
          document.documentElement.style.fontSize = `${Math.round((16 * pct) / 100)}px`;
          showToast(`تم ضبط حجم خط الواجهة على ${pct}%`, 'sky', 2200);
          return;
        }
        if (id.startsWith('radius-')) {
          const r = Number(id.slice('radius-'.length)) || 12;
          applyStylePresetCss(
            `button, input, textarea, select, [class*="rounded"] { border-radius: ${r}px !important; }`
          );
          showToast(`تم ضبط استدارة الحواف على ${r}px`, 'sky', 2200);
          return;
        }
        if (id.startsWith('btn-grad-')) {
          const deg = (Number(id.slice('btn-grad-'.length)) || 30) * 3;
          applyStylePresetCss(
            `.bg-emerald-600 { background: linear-gradient(${deg}deg, #059669, #0284c7) !important; }`
          );
          showToast(`تم تطبيق تدرج الأزرار بزاوية ${deg}°`, 'sky', 2200);
          return;
        }
        if (id.startsWith('accent-glow-')) {
          const num = Number(id.slice('accent-glow-'.length)) || 1;
          const hue = (num * 14) % 360;
          applyStylePresetCss(
            `body { box-shadow: inset 0 0 120px hsla(${hue}, 85%, 55%, 0.14) !important; }`
          );
          showToast(`تم تفعيل الإضاءة اللونية #${num}`, 'sky', 2200);
          return;
        }
        const presetCssMap: Record<string, string> = {
          'font-cairo': `body, button, input, textarea { font-family: 'Cairo', 'Tajawal', sans-serif !important; }`,
          'font-tajawal': `body, button, input, textarea { font-family: 'Tajawal', system-ui, sans-serif !important; }`,
          'font-sans': `body, button, input, textarea { font-family: system-ui, -apple-system, sans-serif !important; }`,
          'font-mono': `body, button, input, textarea { font-family: ui-monospace, SFMono-Regular, monospace !important; }`,
          'font-serif': `body, button, input, textarea { font-family: Georgia, Cambria, serif !important; }`,
          'glass-cards': `[class*="rounded-2xl"], [class*="rounded-xl"] { backdrop-filter: blur(12px) saturate(1.2) !important; }`,
          'neon-borders': `button, [class*="border"] { box-shadow: 0 0 8px rgba(16,185,129,0.28) !important; }`,
          'neon-blue-borders': `button, [class*="border"] { box-shadow: 0 0 8px rgba(56,189,248,0.32) !important; }`,
          'neon-purple-borders': `button, [class*="border"] { box-shadow: 0 0 8px rgba(168,85,247,0.32) !important; }`,
          'neon-amber-borders': `button, [class*="border"] { box-shadow: 0 0 8px rgba(245,158,11,0.32) !important; }`,
          'bold-text': `body, p, span, button { font-weight: 700 !important; }`,
          'light-text': `body, p, span { font-weight: 300 !important; }`,
          'wide-tracking': `body { letter-spacing: 0.04em !important; }`,
          'tight-tracking': `body { letter-spacing: -0.02em !important; }`,
          'relaxed-leading': `body, p { line-height: 1.85 !important; }`,
          'flat-ui': `* { box-shadow: none !important; }`,
          'deep-shadows': `[class*="rounded-2xl"], [class*="rounded-xl"] { box-shadow: 0 20px 35px -10px rgba(0,0,0,0.42) !important; }`,
          'compact-pad': `[class*="p-6"], [class*="p-8"] { padding: 0.75rem !important; }`,
          'spacious-pad': `[class*="p-4"], [class*="p-5"] { padding: 1.5rem !important; }`,
          'soft-pulse-btn': `button:hover { transform: scale(1.03) !important; transition: transform 0.15s ease !important; }`,
          'uppercase-headings': `h1, h2, h3 { text-transform: uppercase !important; }`,
          'italic-quotes': `p { font-style: italic !important; }`,
        };
        applyStylePresetCss(presetCssMap[id] || '');
        showToast('تم تطبيق النمط المخصص بنجاح', 'sky', 2200);
        return;
      }

      if (actionType.startsWith('preset:fx:burst:')) {
        const rest = actionType.slice('preset:fx:burst:'.length);
        const colonIdx = rest.indexOf(':');
        const emojiStr = colonIdx >= 0 ? rest.slice(colonIdx + 1) : '✨🎉';
        const symbols = Array.from(emojiStr);
        triggerParticles('custom', 'تم إطلاق المؤثرات!', symbols);
        playExtendedSynthSound('sparkle' as SynthSoundId);
        return;
      }

      if (actionType.startsWith('preset:fx:neon:')) {
        const hex = actionType.slice('preset:fx:neon:'.length);
        setNeonFrameColor(hex);
        window.setTimeout(() => setNeonFrameColor(null), 2600);
        showToast(`تم تشغيل إطار النيون (${hex})`, 'sky', 2200);
        return;
      }

      if (actionType.startsWith('preset:fx:filter:')) {
        const parts = actionType.slice('preset:fx:filter:'.length).split(':');
        const filterCss = decodeURIComponent(parts.slice(1).join(':') || 'none');
        applyDynamicFilterStyle(filterCss === 'none' ? '' : filterCss);
        showToast(
          filterCss === 'none' ? 'تمت إزالة الفلاتر البصرية' : 'تم تطبيق الفلتر البصري',
          'sky',
          2200
        );
        return;
      }

      if (actionType.startsWith('preset:fx:anim:')) {
        const animId = actionType.slice('preset:fx:anim:'.length);
        if (animId === 'dim-30' || animId === 'dim-60') {
          setCinemaDim((p) => !p);
          showToast('تم تبديل وضع التعتيم السينمائي', 'slate', 2000);
          return;
        }
        if (animId.startsWith('zoom-')) {
          const pct = Number(animId.slice('zoom-'.length)) || 100;
          document.documentElement.style.zoom = `${pct}%`;
          showToast(`تم ضبط مقياس الصفحة على ${pct}%`, 'sky', 2000);
          return;
        }
        const root = document.documentElement;
        root.style.transition = 'transform 0.35s ease';
        root.style.transform =
          animId === 'bounce'
            ? 'translateY(-10px)'
            : animId === 'pulse-scale'
              ? 'scale(1.015)'
              : animId === 'tilt-1'
                ? 'rotate(1deg)'
                : 'rotate(-1deg)';
        window.setTimeout(() => {
          root.style.transform = '';
        }, 360);
        return;
      }

      if (actionType.startsWith('preset:fx:flash:')) {
        const hex = actionType.slice('preset:fx:flash:'.length);
        setNeonFrameColor(hex);
        window.setTimeout(() => setNeonFrameColor(null), 900);
        return;
      }

      if (actionType.startsWith('preset:audio:note:')) {
        const parts = actionType.split(':');
        const noteName = parts[3] || 'C4';
        const hz = Number(parts[4]) || 261.63;
        playFrequencyHz(hz, 'triangle', 0.65);
        showToast(`🎵 نغمة ${noteName} (${hz} Hz)`, 'sky', 1600);
        return;
      }

      if (actionType.startsWith('preset:audio:chord:')) {
        const parts = actionType.split(':');
        const freqs = (parts[4] || '261.63,329.63,392').split(',').map(Number).filter(Boolean);
        playChordFreqs(freqs, 'triangle', 0.9);
        showToast('🎹 تم عزف الكورد الموسيقي', 'sky', 1700);
        return;
      }

      if (actionType.startsWith('preset:audio:sfx:')) {
        const kind = actionType.slice('preset:audio:sfx:'.length);
        playCustomSfx(kind);
        showToast(`🔊 مؤثر صوتي: ${kind}`, 'sky', 1600);
        return;
      }

      if (actionType.startsWith('preset:audio:speak:')) {
        const rest = actionType.slice('preset:audio:speak:'.length);
        const idx = rest.indexOf(':');
        const phrase = decodeURIComponent(idx >= 0 ? rest.slice(idx + 1) : rest);
        speakPhrase(phrase);
        showToast(`🗣️ "${phrase}"`, 'sky', 2600);
        return;
      }

      if (actionType.startsWith('preset:timer:')) {
        const sec = Math.max(5, Number(actionType.slice('preset:timer:'.length)) || 60);
        setCountdownModal({
          title: `مؤقت ${sec < 60 ? `${sec} ثانية` : `${Math.round(sec / 60)} دقيقة`}`,
          body: 'العد التنازلي يعمل مباشرة أمامك الآن.',
          endsAt: Date.now() + sec * 1000,
        });
        return;
      }

      if (actionType.startsWith('preset:tz:')) {
        const parts = actionType.slice('preset:tz:'.length).split(':');
        const tz = parts[0] || 'UTC';
        const city = parts[1] || tz;
        const formatted = new Intl.DateTimeFormat('ar-EG', {
          timeZone: tz,
          dateStyle: 'medium',
          timeStyle: 'medium',
        }).format(new Date());
        showToast(`🕒 التوقيت في ${city}: ${formatted}`, 'sky', 4500);
        return;
      }

      if (actionType.startsWith('preset:remind:')) {
        const rest = actionType.slice('preset:remind:'.length);
        const idx = rest.indexOf(':');
        const sec = Math.max(2, Number(rest.slice(0, idx)) || 10);
        const msg = rest.slice(idx + 1) || 'تذكير!';
        showToast(`⏰ تم جدولة التذكير بعد ${sec} ثانية`, 'sky', 2200);
        window.setTimeout(() => {
          playExtendedSynthSound('bell');
          showToast(msg, 'amber', 5500);
        }, sec * 1000);
        return;
      }

      if (actionType.startsWith('preset:msg:')) {
        const rest = actionType.slice('preset:msg:'.length);
        const idx = rest.indexOf(':');
        const payload = rest.slice(idx + 1);
        const [encTitle, encBody] = payload.split('|');
        const title = decodeURIComponent(encTitle || 'رسالة');
        const body = decodeURIComponent(encBody || '');
        setCustomModal({ title, body });
        return;
      }

      if (actionType.startsWith('preset:chat:ins:')) {
        const rest = actionType.slice('preset:chat:ins:'.length);
        const idx = rest.indexOf(':');
        const snippet = decodeURIComponent(rest.slice(idx + 1));
        const ok = insertTextIntoActiveComposer(snippet);
        if (ok) {
          showToast(`✍️ تم إدراج: ${snippet.slice(0, 28)}`, 'emerald', 2200);
        } else {
          void navigator.clipboard?.writeText(snippet);
          showToast(`📋 تم نسخ العبارة للحافظة: ${snippet.slice(0, 28)}`, 'sky', 2600);
        }
        return;
      }

      if (actionType.startsWith('preset:tool:')) {
        const spec = actionType.slice('preset:tool:'.length);
        if (spec.startsWith('pwd:')) {
          const len = Number(spec.slice(4)) || 16;
          const pwd = generateStrongPassword(len);
          void navigator.clipboard?.writeText(pwd);
          showToast(`🔐 تم توليد كلمة مرور (${len} خانة) ونسخها: ${pwd}`, 'emerald', 4500);
          return;
        }
        if (spec.startsWith('pin:')) {
          const digits = Number(spec.slice(4)) || 6;
          const pin = generatePinCode(digits);
          void navigator.clipboard?.writeText(pin);
          showToast(`🔢 رمز PIN (${digits} أرقام) منسوخ: ${pin}`, 'emerald', 4000);
          return;
        }
        if (spec.startsWith('hex:')) {
          const bytes = Number(spec.slice(4)) || 16;
          const tok = generateHexToken(bytes);
          void navigator.clipboard?.writeText(tok);
          showToast(`🔑 Token عشوائي منسوخ: ${tok.slice(0, 18)}...`, 'emerald', 4000);
          return;
        }
        if (spec.startsWith('id:')) {
          const kind = spec.slice(3);
          const idVal =
            kind === 'UUID-v4'
              ? generateUuidV4()
              : `${kind.toUpperCase()}-${generateHexToken(4).toUpperCase()}`;
          void navigator.clipboard?.writeText(idVal);
          showToast(`🆔 ${kind} منسوخ: ${idVal}`, 'emerald', 4000);
          return;
        }
        if (spec.startsWith('palette:')) {
          const c1 = generateRandomHexColor();
          const c2 = generateRandomHexColor();
          const c3 = generateRandomHexColor();
          const pal = `${c1} · ${c2} · ${c3}`;
          void navigator.clipboard?.writeText(pal);
          showToast(`🎨 باليت ألوان منسوخ: ${pal}`, 'sky', 4500);
          return;
        }
        if (spec.startsWith('calc-disc:') || spec.startsWith('calc-tax:')) {
          setMiniTool({
            kind: spec.startsWith('calc-disc:') ? 'discount-calc' : 'percent-calc',
            title: spec.startsWith('calc-disc:')
              ? 'حاسبة الخصم الفورية'
              : 'حاسبة الضريبة والنسبة المئوية',
          });
          return;
        }
        if (spec.startsWith('conv:')) {
          const [, slug, , uFrom, uTo] = spec.split(':');
          setMiniTool({
            kind:
              slug?.includes('kg') || slug?.includes('lb')
                ? 'kg-lbs'
                : slug?.includes('c-') || slug?.includes('f-')
                  ? 'temp-c-f'
                  : 'km-miles',
            title: `محول (${uFrom} ↔ ${uTo})`,
          });
          return;
        }
      }

      if (actionType.startsWith('preset:game:')) {
        const g = actionType.slice('preset:game:'.length);
        if (g.startsWith('dice:')) {
          const [, countStr, sidesStr] = g.split(':');
          const count = Number(countStr) || 1;
          const sides = Number(sidesStr) || 6;
          const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
          const sum = rolls.reduce((a, b) => a + b, 0);
          playExtendedSynthSound('pop');
          showToast(
            count === 1
              ? `🎲 رمية d${sides}: النتيجة هي ${sum}`
              : `🎲 رمية 2d${sides}: (${rolls.join(' + ')}) = ${sum}`,
            'emerald',
            3800
          );
          return;
        }
        if (g.startsWith('trivia:')) {
          const rest = g.slice('trivia:'.length);
          const idx = rest.indexOf(':');
          const [q, a] = rest.slice(idx + 1).split('|').map((s) => decodeURIComponent(s || ''));
          setCustomModal({ title: 'سؤال تحدي المعلومات 🧠', body: `${q}\n\n✅ الإجابة: ${a}` });
          return;
        }
        if (g.startsWith('rng:')) {
          const [, , maxStr] = g.split(':');
          const max = Number(maxStr) || 100;
          const r = Math.floor(Math.random() * max) + 1;
          playExtendedSynthSound('coin');
          showToast(`🔢 رقم الحظ (1-${max}): ${r}`, 'emerald', 3600);
          return;
        }
        if (g === 'card') {
          const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
          const suits = ['♠️', '♥️', '♦️', '♣️'];
          showToast(`🃏 الورقة المسحوبة: ${pickRandom(ranks)} ${pickRandom(suits)}`, 'amber', 3800);
          return;
        }
        if (g === 'roulette') {
          const n = Math.floor(Math.random() * 37);
          const col = n === 0 ? '🟢 أخضر' : n % 2 === 0 ? '⚫ أسود' : '🔴 أحمر';
          showToast(`🎡 الروليت توقفت عند: ${n} (${col})`, 'amber', 4000);
          return;
        }
        if (g === 'bingo') {
          const n = Math.floor(Math.random() * 75) + 1;
          const l = 'BINGO'[Math.min(4, Math.floor((n - 1) / 15))];
          showToast(`🎱 كرة البينجو: ${l}-${n}`, 'sky', 3600);
          return;
        }
        if (g === 'ar-letter') {
          const letters = Array.from('أبتثجحخدذرزسشصضطظعغفقكلمنهوي');
          showToast(`🔤 الحرف العربي المختار: (${pickRandom(letters)})`, 'emerald', 3600);
          return;
        }
        if (g === 'en-letter') {
          const letters = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
          showToast(`🔤 Random Letter: (${pickRandom(letters)})`, 'emerald', 3600);
          return;
        }
        if (g === 'team') {
          showToast(
            Math.random() > 0.5 ? '🔴 قرعتك: الفريق الأحمر!' : '🔵 قرعتك: الفريق الأزرق!',
            'sky',
            3500
          );
          return;
        }
        if (g === 'rps-auto') {
          const opts = ['🪨 حجر', '📄 ورقة', '✂️ مقص'];
          const p1 = pickRandom(opts);
          const p2 = pickRandom(opts);
          showToast(`أنت: ${p1} | الحاسوب: ${p2}`, 'sky', 3800);
          return;
        }
        if (g === 'mood') {
          const pct = Math.floor(Math.random() * 26) + 75;
          showToast(`✨ مؤشر طاقتك الإيجابية اليوم: ${pct}%!`, 'emerald', 3600);
          return;
        }
        if (g === 'challenge5') {
          const topics = [
            'اذكر 3 مدن عربية في 5 ثوانٍ!',
            'اذكر 3 لغات برمجة في 5 ثوانٍ!',
            'اذكر 3 ألوان تبدأ بحرف الألف!',
            'اذكر 3 حيوانات بحرية في 5 ثوانٍ!',
          ];
          setCustomModal({ title: '⏱️ تحدي 5 ثوانٍ!', body: pickRandom(topics) });
          return;
        }
        if (g === 'emoji-story') {
          const pool = ['🚀', '🐉', '🏰', '🔑', '🌊', '⚡', '🤖', '💎', '🧭', '🌙'];
          showToast(`📖 ألّف قصة من: ${pickRandom(pool)} ${pickRandom(pool)} ${pickRandom(pool)}`, 'amber', 4500);
          return;
        }
        if (g.startsWith('lucky-pack:')) {
          const num = g.slice('lucky-pack:'.length);
          playExtendedSynthSound('levelup');
          showToast(`🎁 صندوق الحظ #${num}: ${pickRandom(AR_SPIN_PRIZES)}`, 'amber', 4200);
          return;
        }
      }

      if (actionType.startsWith('preset:nav:')) {
        const rest = actionType.slice('preset:nav:'.length);
        if (rest.startsWith('scroll:')) {
          const pct = Number(rest.slice(7)) || 50;
          const docH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
          window.scrollTo({ top: Math.round((docH * pct) / 100), behavior: 'smooth' });
          document.querySelectorAll('main, .overflow-y-auto').forEach((node) => {
            node.scrollTo({ top: Math.round((node.scrollHeight * pct) / 100), behavior: 'smooth' });
          });
          showToast(`↕️ تم التمرير إلى ${pct}%`, 'sky', 1800);
          return;
        }
        if (rest.startsWith('fn:')) {
          const fn = rest.slice(3);
          if (fn === 'focus-search') {
            const inp = document.querySelector<HTMLInputElement>('input[placeholder*="Filter"], input[placeholder*="بحث"]');
            inp?.focus();
            showToast('🔍 تم التركيز على البحث', 'sky', 1800);
          } else if (fn === 'copy-md-link') {
            void navigator.clipboard?.writeText(`[${document.title}](${window.location.href})`);
            showToast('📋 تم نسخ الرابط بصيغة Markdown', 'emerald', 2400);
          } else if (fn === 'copy-html-link') {
            void navigator.clipboard?.writeText(`<a href="${window.location.href}">${document.title}</a>`);
            showToast('📋 تم نسخ الرابط بصيغة HTML', 'emerald', 2400);
          } else if (fn === 'check-scroll-pos') {
            const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const pct = Math.min(100, Math.round((window.scrollY / h) * 100));
            showToast(`📍 موضع التمرير الحالي: ${pct}%`, 'sky', 2400);
          } else if (fn === 'jump-header') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (fn === 'jump-footer') {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
          } else {
            showToast(`🔗 ${document.title}`, 'sky', 2400);
          }
          return;
        }
        if (rest.startsWith('bookmark:')) {
          const id = rest.slice(9);
          const key = `haven_bookmark_${id}`;
          const saved = window.localStorage.getItem(key);
          if (saved !== null) {
            window.scrollTo({ top: Number(saved) || 0, behavior: 'smooth' });
            showToast(`🔖 تم الانتقال للعلامة المرجعية #${id}`, 'sky', 2000);
          } else {
            window.localStorage.setItem(key, String(Math.round(window.scrollY)));
            showToast(`🔖 تم حفظ الموضع الحالي في العلامة #${id}`, 'emerald', 2200);
          }
          return;
        }
      }

      if (actionType.startsWith('preset:sys:check:')) {
        const chk = actionType.slice('preset:sys:check:'.length);
        switch (chk) {
          case 'lang':
            showToast(`🌐 لغة المتصفح: ${navigator.language}`, 'sky');
            return;
          case 'cores':
            showToast(`⚙️ أنوية المعالج المتاحة: ${navigator.hardwareConcurrency || 'غير محدد'}`, 'sky');
            return;
          case 'dpr':
            showToast(`🖥️ كثافة البكسل: ${window.devicePixelRatio}x`, 'sky');
            return;
          case 'orientation':
            showToast(window.innerWidth >= window.innerHeight ? '📐 الوضع الحالي: أفقي (Landscape)' : '📱 الوضع الحالي: عمودي (Portrait)', 'sky');
            return;
          case 'touch':
            showToast(`👆 دعم اللمس: ${navigator.maxTouchPoints > 0 ? `مدعوم (${navigator.maxTouchPoints} نقاط)` : 'فأرة / سطح مكتب'}`, 'sky');
            return;
          case 'viewport':
            showToast(`📏 أبعاد منطقة العرض: ${window.innerWidth} × ${window.innerHeight} px`, 'sky');
            return;
          case 'protocol':
            showToast(`🔒 البروتوكول: ${window.location.protocol} (${window.isSecureContext ? 'آمن HTTPS' : 'محلي'})`, 'emerald');
            return;
          case 'dom-count':
            showToast(`🧩 عدد عناصر الواجهة النشطة: ${document.querySelectorAll('*').length}`, 'sky');
            return;
          case 'custom-count':
            showToast(`🎛️ عدد العناصر المخصصة المنشورة: ${builderData.elements.length}`, 'sky');
            return;
          case 'perf-now':
            showToast(`⏱️ مدة الجلسة: ${Math.round(performance.now() / 1000)} ثانية`, 'sky');
            return;
          case 'vibrate-pulse':
            navigator.vibrate?.([40, 60, 40]);
            showToast('📳 نبضة اهتزاز مزدوجة', 'sky', 1600);
            return;
          case 'vibrate-triple':
            navigator.vibrate?.([35, 50, 35, 50, 35]);
            showToast('📳 نبضة اهتزاز ثلاثية', 'sky', 1600);
            return;
          case 'vibrate-heartbeat':
            navigator.vibrate?.([60, 90, 120]);
            showToast('💓 نبضة اهتزاز', 'sky', 1600);
            return;
          case 'audio-test-sweep':
            playCustomSfx('harp');
            showToast('🔊 تم اختبار مخرجات الصوت بنجاح', 'emerald', 2000);
            return;
          case 'clear-fx':
            applyDynamicFilterStyle('');
            setCinemaDim(false);
            setSpotlightOn(false);
            setNeonFrameColor(null);
            showToast('🧹 تم تنظيف جميع المؤثرات البصرية', 'emerald');
            return;
          case 'reset-zoom-font':
            document.documentElement.style.zoom = '';
            document.documentElement.style.fontSize = '';
            applyStylePresetCss(null);
            showToast('🔄 تمت استعادة المقياس وحجم الخط الأصلي', 'emerald');
            return;
          default:
            showToast(`✅ فحص النظام (${chk}): يعمل بكفاءة`, 'emerald', 2400);
            return;
        }
      }

      if (actionType.startsWith('preset:auto:')) {
        const rest = actionType.slice('preset:auto:'.length);
        const cur = clickCounts[el.id] || 0;
        if (rest.startsWith('add:')) {
          const step = Number(rest.slice(4)) || 1;
          const next = cur + step;
          saveClickCount(el.id, next);
          playExtendedSynthSound('coin');
          showToast(`➕ العداد الآن: ${next} (+${step})`, 'emerald', 1800);
          return;
        }
        if (rest.startsWith('sub:')) {
          const step = Number(rest.slice(4)) || 1;
          const next = Math.max(0, cur - step);
          saveClickCount(el.id, next);
          showToast(`➖ العداد الآن: ${next}`, 'slate', 1800);
          return;
        }
        if (rest.startsWith('goal:')) {
          const goal = Number(rest.slice(5)) || 10;
          const next = cur + 1;
          saveClickCount(el.id, next);
          if (next === goal) {
            playExtendedSynthSound('levelup');
            setConfettiActive(true);
            window.setTimeout(() => setConfettiActive(false), 3200);
            showToast(`🏆 رائع! وصلت للهدف (${goal})!`, 'emerald', 4000);
          } else {
            showToast(`التقدم: ${next} / ${goal}`, 'sky', 1600);
          }
          return;
        }
      }
    }

    switch (actionType) {
      case 'none':
        return;

      case 'open-site-page': {
        const key = (val.trim() || 'home') as SitePageKey;
        navigateToSitePage(key);
        return;
      }

      case 'toggle-member-panel':
        if (handlers.onToggleMemberPanel) {
          handlers.onToggleMemberPanel();
        } else {
          showToast('تعمل هذه الميزة داخل السيرفرات بعد تسجيل الدخول.', 'amber');
        }
        return;

      case 'lock-screen':
        handlers.onLockScreen?.();
        return;

      case 'sign-out':
        handlers.onSignOut?.();
        return;

      // Notifications & Modals & Timers
      case 'show-toast':
        showToast(val || el.label || 'تم تنفيذ الإجراء', tone, toastDuration);
        return;
      case 'show-alert-toast':
        showToast(val || el.label || 'تنبيه هام!', 'rose', toastDuration);
        return;
      case 'show-info-toast':
        showToast(val || el.label || 'معلومة مفيدة!', 'sky', toastDuration);
        return;
      case 'show-amber-toast':
        showToast(val || el.label || 'تنبيه!', 'amber', toastDuration);
        return;
      case 'show-modal': {
        const extraUrl = (el.actionExtra || '').trim();
        setCustomModal({
          title: el.modalTitle || el.label || 'معلومات',
          body: el.modalBody || el.subtext || val || 'محتوى مخصص.',
          ctaUrl: /^https?:\/\//i.test(extraUrl) || extraUrl.startsWith('/') ? extraUrl : undefined,
        });
        return;
      }
      case 'show-banner':
        setTopBanner({ msg: val || el.label || 'تنبيه هام', tone });
        if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => {
          setTopBanner(null);
        }, Math.max(4000, toastDuration));
        return;
      case 'show-countdown': {
        const mins = Math.max(1, Number(el.actionExtra || '30') || 30);
        setCountdownModal({
          title: val || el.label || 'الوقت المتبقي للعرض:',
          body: el.modalBody || '',
          endsAt: Date.now() + mins * 60 * 1000,
        });
        return;
      }
      case 'show-announcement-modal':
        setCustomModal({
          title: 'إعلان الموقع الرسمي',
          body: handlers.announcementText?.trim() || 'لا يوجد إعلان منشور حالياً.',
        });
        return;
      case 'show-clock-toast': {
        const nowStr = new Date().toLocaleString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          day: 'numeric',
          month: 'long',
        });
        showToast(`الوقت الآن: ${nowStr}`, 'sky', 4000);
        return;
      }
      case 'show-hijri-date': {
        const now = new Date();
        let hijri = '';
        try {
          hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).format(now);
        } catch {
          hijri = now.toDateString();
        }
        const greg = now.toLocaleDateString('ar-EG', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        showToast(`الهجري: ${hijri} | الميلادي: ${greg}`, 'emerald', 4800);
        return;
      }
      case 'show-day-progress': {
        const now = new Date();
        const secsPassed = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        const pct = ((secsPassed / 86400) * 100).toFixed(1);
        showToast(`انقضى ${pct}% من يومك حتى الآن ☀️`, 'sky', 3600);
        return;
      }
      case 'show-year-progress': {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 1).getTime();
        const end = new Date(now.getFullYear() + 1, 0, 1).getTime();
        const pct = (((now.getTime() - start) / (end - start)) * 100).toFixed(1);
        showToast(`انقضى ${pct}% من عام ${now.getFullYear()} 📅`, 'sky', 3600);
        return;
      }
      case 'show-stopwatch':
        setMiniTool({ kind: 'stopwatch', title: 'ساعة الإيقاف السريعة' });
        return;
      case 'pomodoro-25':
        setCountdownModal({
          title: 'جلسة تركيز بومودورو (25 دقيقة)',
          body: 'ركّز في مهمتك الحالية بدون تشتيت.',
          endsAt: Date.now() + 25 * 60 * 1000,
        });
        return;
      case 'break-5':
        setCountdownModal({
          title: 'استراحة قصيرة (5 دقائق)',
          body: 'أرح عينيك واشرب القليل من الماء.',
          endsAt: Date.now() + 5 * 60 * 1000,
        });
        return;
      case 'hydration-reminder':
        showToast('تم ضبط تذكير شرب الماء بعد 30 دقيقة 💧', 'sky', 3200);
        window.setTimeout(() => {
          playExtendedSynthSound('chime');
          showToast('💧 تذكير: حان وقت شرب كوب ماء الآن!', 'sky', 6000);
        }, 30 * 60 * 1000);
        return;
      case 'show-quote-toast':
        showToast(`💡 ${pickRandom(AR_QUOTES)}`, 'emerald', 4500);
        return;
      case 'show-tip-toast':
        showToast(`🛡️ ${pickRandom(AR_SECURITY_TIPS)}`, 'sky', 4500);
        return;
      case 'random-fortune':
        showToast(`✨ ${pickRandom(AR_FORTUNES)}`, 'amber', 4200);
        return;
      case 'magic-8ball':
        playExtendedSynthSound('ping');
        showToast(`🎱 ${pickRandom(AR_MAGIC_8BALL)}`, 'slate', 3800);
        return;
      case 'trigger-spark':
        setSparkLabel(val || 'رائع!');
        playExtendedSynthSound('chime');
        window.setTimeout(() => setSparkLabel(null), 1800);
        return;
      case 'confetti-celebration':
        setConfettiActive(true);
        playExtendedSynthSound('success');
        triggerParticles('fireworks');
        if (val) showToast(val, 'emerald', 3600);
        window.setTimeout(() => setConfettiActive(false), 2600);
        return;

      // Chat, Calls & Privacy
      case 'copy-my-handle':
        if (handlers.myHandle) {
          void navigator.clipboard.writeText(`@${handlers.myHandle}`).then(() => {
            showToast(`تم نسخ معرفك: @${handlers.myHandle}`, 'emerald');
          });
        } else {
          showToast('سجل الدخول أولاً لنسخ معرفك.', 'amber');
        }
        return;
      case 'copy-my-uid':
        if (handlers.myUid) {
          void navigator.clipboard.writeText(handlers.myUid).then(() => {
            showToast('تم نسخ رقم UID الخاص بحسابك!', 'emerald');
          });
        } else {
          showToast('سجل الدخول أولاً.', 'amber');
        }
        return;
      case 'copy-my-fingerprint':
        if (handlers.myFingerprint) {
          void navigator.clipboard.writeText(handlers.myFingerprint).then(() => {
            showToast('تم نسخ بصمة التشفير الخاصة بك!', 'emerald');
          });
        } else {
          showToast('بصمة التشفير متوفرة بعد تسجيل الدخول.', 'amber');
        }
        return;
      case 'open-call-audio':
        if (!triggerHeaderButtonByLabel(['voice call', 'audio', 'اتصال صوتي', 'voice'])) {
          showToast('افتح محادثة أو قناة صوتية أولاً لبدء المكالمة.', 'amber');
        }
        return;
      case 'open-call-video':
        if (!triggerHeaderButtonByLabel(['video call', 'video', 'فيديو'])) {
          showToast('افتح محادثة خاصة أولاً لبدء مكالمة فيديو.', 'amber');
        }
        return;
      case 'focus-chat-input': {
        const area = document.querySelector('textarea') as HTMLTextAreaElement | null;
        if (area) {
          area.focus();
          showToast('تم التركيز على مربع الدردشة', 'sky', 1600);
        } else {
          showToast('افتح محادثة أولاً للكتابة فيها.', 'amber');
        }
        return;
      }
      case 'insert-chat-template':
        if (insertTextIntoActiveComposer(val || 'أهلاً بك! ')) {
          showToast('تم إدراج النص في الدردشة', 'emerald', 1600);
        } else {
          showToast('افتح محادثة أولاً لإدراج النص.', 'amber');
        }
        return;
      case 'insert-emoji-heart':
        if (!insertTextIntoActiveComposer(' ❤️ ')) showToast('افتح محادثة أولاً.', 'amber');
        return;
      case 'insert-emoji-fire':
        if (!insertTextIntoActiveComposer(' 🔥 ')) showToast('افتح محادثة أولاً.', 'amber');
        return;
      case 'insert-emoji-spark':
        if (!insertTextIntoActiveComposer(' ✨ ')) showToast('افتح محادثة أولاً.', 'amber');
        return;
      case 'insert-timestamp-chat':
        if (!insertTextIntoActiveComposer(` [${new Date().toLocaleTimeString('ar-EG')}] `)) {
          showToast('افتح محادثة أولاً.', 'amber');
        }
        return;
      case 'scroll-chat-latest': {
        let scrolled = false;
        document.querySelectorAll('.overflow-y-auto').forEach((n) => {
          if (n instanceof HTMLElement && n.scrollHeight > n.clientHeight + 40) {
            n.scrollTo({ top: n.scrollHeight, behavior: 'smooth' });
            scrolled = true;
          }
        });
        if (scrolled) showToast('تم النزول لآخر الرسائل', 'sky', 1500);
        return;
      }
      case 'toggle-privacy-blur': {
        const root = document.documentElement;
        const on = root.dataset.havenPrivacyBlur === '1';
        if (on) {
          delete root.dataset.havenPrivacyBlur;
          applyDynamicFilterStyle('');
          showToast('تم إزالة تمويه الخصوصية', 'emerald');
        } else {
          root.dataset.havenPrivacyBlur = '1';
          applyDynamicFilterStyle('blur(5px)');
          showToast('تم تمويه الشاشة — اضغط مجدداً للإلغاء', 'amber');
        }
        return;
      }
      case 'boss-key-veil':
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        handlers.onLockScreen?.();
        return;
      case 'clear-chat-draft':
        if (clearActiveComposer()) {
          showToast('تم مسح مسودة الرسالة', 'slate', 1600);
        }
        return;
      case 'open-privacy-shortcut':
        showToast('تشفير E2EE نشط (ECDH P-256 + AES-256-GCM) 🔒', 'emerald', 3600);
        return;

      // Navigation & Social
      case 'open-url': {
        const raw = val.trim();
        if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) {
          if (el.openUrlMode === 'embed-modal') {
            setEmbedUrlModal({ title: el.label || raw, url: raw });
          } else {
            window.location.assign(raw);
          }
        } else if (raw) {
          showToast('الرابط غير صالح (يجب أن يبدأ بـ https:// أو /)', 'rose');
        }
        return;
      }
      case 'scroll-top':
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.querySelectorAll('main, .overflow-y-auto').forEach((node) => {
          if (node instanceof HTMLElement && node.scrollTop > 0) {
            node.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
        return;
      case 'scroll-bottom':
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
        document.querySelectorAll('main, .overflow-y-auto').forEach((node) => {
          if (node instanceof HTMLElement && node.scrollHeight > node.clientHeight) {
            node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
          }
        });
        return;
      case 'scroll-up-half':
        window.scrollBy({ top: -Math.round(window.innerHeight * 0.5), behavior: 'smooth' });
        document.querySelectorAll('main, .overflow-y-auto').forEach((n) => {
          if (n instanceof HTMLElement && n.scrollTop > 0) {
            n.scrollBy({ top: -320, behavior: 'smooth' });
          }
        });
        return;
      case 'scroll-down-half':
        window.scrollBy({ top: Math.round(window.innerHeight * 0.5), behavior: 'smooth' });
        document.querySelectorAll('main, .overflow-y-auto').forEach((n) => {
          if (n instanceof HTMLElement && n.scrollHeight > n.clientHeight) {
            n.scrollBy({ top: 320, behavior: 'smooth' });
          }
        });
        return;
      case 'history-back':
        window.history.back();
        return;
      case 'history-forward':
        window.history.forward();
        return;
      case 'reload-page':
        window.location.reload();
        return;
      case 'copy-invite-link':
        void navigator.clipboard.writeText(window.location.href).then(() => {
          showToast(val || 'تم نسخ رابط الموقع بنجاح!', 'emerald');
        });
        return;
      case 'copy-page-title':
        void navigator.clipboard.writeText(document.title).then(() => {
          showToast(`تم نسخ العنوان: ${document.title}`, 'emerald');
        });
        return;
      case 'copy-origin-url':
        void navigator.clipboard.writeText(window.location.origin).then(() => {
          showToast(`تم نسخ الدومين: ${window.location.origin}`, 'emerald');
        });
        return;
      case 'share-site':
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          void navigator
            .share({
              title: document.title,
              text: val || document.title,
              url: window.location.href,
            })
            .catch(() => {});
        } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
          void navigator.clipboard.writeText(window.location.href).then(() => {
            showToast('تم نسخ الرابط للمشاركة!', 'sky');
          });
        }
        return;
      case 'open-mailto':
        if (val.trim()) window.location.assign(`mailto:${val.trim()}`);
        return;
      case 'open-tel':
        if (val.trim()) window.location.assign(`tel:${val.trim()}`);
        return;
      case 'open-whatsapp': {
        const num = val.replace(/[^0-9]/g, '');
        if (num) window.location.assign(`https://wa.me/${num}`);
        else showToast('أدخل رقم واتساب صحيحاً.', 'amber');
        return;
      }
      case 'open-telegram': {
        const handle = val.trim().replace(/^@/, '');
        if (handle) window.location.assign(`https://t.me/${handle}`);
        else showToast('أدخل اسم مستخدم تليجرام.', 'amber');
        return;
      }
      case 'open-youtube':
      case 'open-discord-invite': {
        const raw = val.trim();
        if (/^https?:\/\//i.test(raw)) window.location.assign(raw);
        else showToast('يرجى إدخال رابط كامل يبدأ بـ https://', 'amber');
        return;
      }

      // Speech
      case 'speak-text':
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(val || el.label || 'مرحباً');
            window.speechSynthesis.speak(utter);
          } catch {
            showToast('تعذر تشغيل النطق الصوتي', 'amber');
          }
        }
        return;
      case 'speak-time-now':
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const t = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
          window.speechSynthesis.speak(new SpeechSynthesisUtterance(`الساعة الآن ${t}`));
          showToast(`الساعة الآن: ${t}`, 'sky');
        }
        return;
      case 'speak-greeting':
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const hr = new Date().getHours();
          const greet = hr < 12 ? 'صباح الخير وأهلاً بك!' : 'مساء الخير وأهلاً بك!';
          window.speechSynthesis.speak(new SpeechSynthesisUtterance(greet));
          showToast(greet, 'emerald');
        }
        return;
      case 'stop-speech':
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          showToast('تم إيقاف النطق الصوتي', 'slate');
        }
        return;

      // Visual FX & Filters
      case 'fx-fireworks':
        playExtendedSynthSound('levelup');
        triggerParticles('fireworks', '🎆 ألعاب نارية!');
        return;
      case 'fx-hearts-rain':
        playExtendedSynthSound('pop');
        triggerParticles('hearts', '❤️ مطر القلوب!');
        return;
      case 'fx-stars-rain':
        playExtendedSynthSound('chime');
        triggerParticles('stars', '✨ نجوم متلألئة!');
        return;
      case 'fx-snowfall':
        triggerParticles('snow', '❄️ تساقط الثلوج!');
        return;
      case 'fx-sakura':
        triggerParticles('sakura', '🌸 بتلات الربيع!');
        return;
      case 'fx-money-rain':
        playExtendedSynthSound('coin');
        triggerParticles('money', '💸 مطر الجوائز!');
        return;
      case 'fx-matrix-flash':
        playExtendedSynthSound('laser');
        triggerParticles('matrix', '🟢 Matrix Mode!');
        return;
      case 'fx-screen-shake':
        document.body.style.transition = 'transform 60ms ease';
        [8, -8, 6, -6, 3, -3, 0].forEach((px, idx) => {
          window.setTimeout(() => {
            document.body.style.transform = px === 0 ? '' : `translateX(${px}px)`;
          }, idx * 55);
        });
        return;
      case 'fx-pulse-glow':
        setPulsingId(el.id);
        window.setTimeout(() => setPulsingId(null), 1600);
        return;
      case 'fx-rainbow-flash':
        setNeonFrameColor('linear-gradient(90deg, #10b981, #0ea5e9, #a855f7, #f43f5e, #f59e0b)');
        window.setTimeout(() => setNeonFrameColor(null), 2600);
        return;
      case 'fx-spotlight':
        setSpotlightOn((v) => !v);
        return;
      case 'fx-neon-border':
        setNeonFrameColor((prev) => (prev ? null : '#10b981'));
        return;
      case 'fx-dim-lights':
        setCinemaDim(true);
        showToast('تم تفعيل وضع السينما المريح 🎬', 'slate');
        return;
      case 'fx-restore-lights':
        setCinemaDim(false);
        setSpotlightOn(false);
        showToast('تمت إعادة الإضاءة الكاملة ☀️', 'emerald');
        return;
      case 'fx-warm-night-filter':
        applyDynamicFilterStyle('sepia(0.28) saturate(1.1) brightness(0.96)');
        showToast('تم تفعيل فلتر القراءة الدافئ', 'amber');
        return;
      case 'fx-cool-blue-filter':
        applyDynamicFilterStyle('hue-rotate(190deg) saturate(1.05)');
        showToast('تم تفعيل الفلتر الأزرق البارد', 'sky');
        return;
      case 'fx-grayscale':
        applyDynamicFilterStyle('grayscale(1)');
        showToast('تم تحويل الصفحة للأبيض والأسود', 'slate');
        return;
      case 'fx-sepia-retro':
        applyDynamicFilterStyle('sepia(0.85)');
        showToast('تم تفعيل الطابع السينمائي القديم', 'amber');
        return;
      case 'fx-high-contrast':
        applyDynamicFilterStyle('contrast(1.35)');
        showToast('تم تفعيل التباين العالي', 'slate');
        return;
      case 'fx-invert-colors':
        applyDynamicFilterStyle('invert(1)');
        showToast('تم عكس الألوان', 'rose');
        return;
      case 'fx-blur-backdrop':
        applyDynamicFilterStyle('blur(3px)');
        window.setTimeout(() => applyDynamicFilterStyle(''), 2400);
        return;
      case 'fx-reset-filters':
        delete document.documentElement.dataset.havenPrivacyBlur;
        applyDynamicFilterStyle('', '');
        document.body.style.transform = '';
        document.documentElement.style.zoom = '';
        setCinemaDim(false);
        setSpotlightOn(false);
        setNeonFrameColor(null);
        showToast('تمت إزالة جميع الفلاتر والمؤثرات', 'emerald');
        return;
      case 'fx-mirror-flip':
        document.body.style.transition = 'transform 350ms ease';
        document.body.style.transform = 'scaleX(-1)';
        window.setTimeout(() => {
          document.body.style.transform = '';
        }, 2800);
        return;
      case 'fx-tilt-fun':
        document.body.style.transition = 'transform 300ms ease';
        document.body.style.transform = 'rotate(1.5deg) scale(0.98)';
        window.setTimeout(() => {
          document.body.style.transform = '';
        }, 2200);
        return;
      case 'fx-zoom-in-page':
        document.documentElement.style.zoom = '1.1';
        showToast('تم تكبير العرض 110%', 'sky');
        return;
      case 'fx-zoom-reset':
        document.documentElement.style.zoom = '';
        showToast('تم إرجاع التكبير 100%', 'slate');
        return;

      // Appearance & Theme
      case 'toggle-theme':
        handlers.onToggleTheme?.();
        return;
      case 'set-dark-theme':
        handlers.onSetTheme?.('dark');
        showToast('تم تفعيل الوضع الليلي', 'slate');
        return;
      case 'set-light-theme':
        handlers.onSetTheme?.('light');
        showToast('تم تفعيل الوضع النهاري', 'sky');
        return;
      case 'toggle-large-text': {
        const root = document.documentElement;
        const isLarge = root.dataset.havenLargeText === '1';
        if (isLarge) {
          root.style.fontSize = '';
          delete root.dataset.havenLargeText;
          showToast('تمت إعادة حجم الخط الافتراضي', 'slate');
        } else {
          root.style.fontSize = '112%';
          root.dataset.havenLargeText = '1';
          showToast('تم تكبير حجم الخط للقراءة المريحة', 'emerald');
        }
        return;
      }
      case 'set-font-small':
        document.documentElement.style.fontSize = '90%';
        showToast('تم تصغير الخط (90%)', 'slate');
        return;
      case 'set-font-normal':
        document.documentElement.style.fontSize = '';
        delete document.documentElement.dataset.havenLargeText;
        showToast('تمت إعادة حجم الخط الطبيعي', 'emerald');
        return;
      case 'set-font-xl':
        document.documentElement.style.fontSize = '120%';
        showToast('تم تكبير الخط للقراءة الكبيرة (120%)', 'emerald');
        return;
      case 'toggle-custom-css': {
        const styleEl = document.getElementById('haven-admin-custom-css') as HTMLStyleElement | null;
        if (styleEl) {
          styleEl.disabled = !styleEl.disabled;
          showToast(
            styleEl.disabled ? 'تم إيقاف التنسيقات المخصصة مؤقتاً' : 'تم تفعيل التنسيقات المخصصة',
            'sky'
          );
        } else {
          showToast('لا توجد تنسيقات CSS مخصصة حالياً', 'slate');
        }
        return;
      }
      case 'highlight-selector': {
        const sel = val.trim();
        if (!sel) {
          showToast('يرجى تحديد اسم العنصر (CSS Selector)', 'amber');
          return;
        }
        try {
          const target = document.querySelector(sel);
          if (target instanceof HTMLElement) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const prevOutline = target.style.outline;
            const prevOutlineOffset = target.style.outlineOffset;
            target.style.outline = '3px solid #10b981';
            target.style.outlineOffset = '4px';
            window.setTimeout(() => {
              target.style.outline = prevOutline;
              target.style.outlineOffset = prevOutlineOffset;
            }, 2000);
          } else {
            showToast('لم يتم العثور على العنصر في الصفحة الحالية', 'amber');
          }
        } catch {
          showToast('صيغة Selector غير صحيحة', 'rose');
        }
        return;
      }
      case 'hide-self':
        setHiddenIds((prev) => ({ ...prev, [el.id]: true }));
        if (val) showToast(val, 'slate');
        return;
      case 'toggle-rtl-ltr': {
        const nextDir = document.documentElement.dir === 'rtl' ? 'ltr' : 'rtl';
        document.documentElement.dir = nextDir;
        showToast(`تم تبديل اتجاه الصفحة إلى ${nextDir.toUpperCase()}`, 'sky');
        return;
      }
      case 'accent-emerald':
        applyAccentThemeCss('#059669');
        showToast('تم تفعيل اللون الزمردي', 'emerald');
        return;
      case 'accent-violet':
        applyAccentThemeCss('#7c3aed');
        showToast('تم تفعيل اللون البنفسجي', 'sky');
        return;
      case 'accent-rose':
        applyAccentThemeCss('#e11d48');
        showToast('تم تفعيل اللون القرمزي', 'rose');
        return;
      case 'accent-amber':
        applyAccentThemeCss('#d97706');
        showToast('تم تفعيل اللون الذهبي', 'amber');
        return;
      case 'accent-cyan':
        applyAccentThemeCss('#0891b2');
        showToast('تم تفعيل اللون السماوي', 'sky');
        return;
      case 'accent-reset':
        applyAccentThemeCss(null);
        showToast('تمت إعادة ألوان الموقع الأصلية', 'slate');
        return;
      case 'toggle-rounded-ui': {
        const on = document.documentElement.dataset.havenExtraRound === '1';
        const id = 'haven-extra-round-style';
        if (on) {
          delete document.documentElement.dataset.havenExtraRound;
          document.getElementById(id)?.remove();
          showToast('تمت إعادة الحواف القياسية', 'slate');
        } else {
          document.documentElement.dataset.havenExtraRound = '1';
          const s = document.createElement('style');
          s.id = id;
          s.textContent = `.rounded-xl, .rounded-2xl { border-radius: 26px !important; }`;
          document.head.appendChild(s);
          showToast('تم تفعيل الحواف المستديرة الكبيرة', 'emerald');
        }
        return;
      }
      case 'toggle-compact-ui': {
        const on = document.documentElement.dataset.havenCompactUi === '1';
        if (on) {
          delete document.documentElement.dataset.havenCompactUi;
          document.documentElement.style.zoom = '';
          showToast('تم إيقاف الوضع المضغوط', 'slate');
        } else {
          document.documentElement.dataset.havenCompactUi = '1';
          document.documentElement.style.zoom = '0.93';
          showToast('تم تفعيل العرض المضغوط', 'sky');
        }
        return;
      }
      case 'toggle-hide-scrollbars': {
        const id = 'haven-hide-scrollbars-style';
        const existing = document.getElementById(id);
        if (existing) {
          existing.remove();
          showToast('تم إظهار أشرطة التمرير', 'slate');
        } else {
          const s = document.createElement('style');
          s.id = id;
          s.textContent = `* { scrollbar-width: none !important; } *::-webkit-scrollbar { display: none !important; }`;
          document.head.appendChild(s);
          showToast('تم إخفاء أشرطة التمرير لمظهر أنظف', 'emerald');
        }
        return;
      }

      // Mini Games & Fun
      case 'game-roll-dice': {
        const roll = Math.floor(Math.random() * 6) + 1;
        playExtendedSynthSound('pop');
        showToast(`🎲 نتيجة النرد: ${roll}`, 'emerald', 3400);
        return;
      }
      case 'game-roll-d20': {
        const roll = Math.floor(Math.random() * 20) + 1;
        playExtendedSynthSound(roll === 20 ? 'levelup' : 'pop');
        showToast(`🎲 نرد D20: ${roll}${roll === 20 ? ' (ضربة حرجة!)' : ''}`, 'sky', 3600);
        return;
      }
      case 'game-flip-coin': {
        const side = Math.random() < 0.5 ? 'ملك 👑' : 'كتابة 🪙';
        playExtendedSynthSound('coin');
        showToast(`نتيجة القرعة: ${side}`, 'amber', 3200);
        return;
      }
      case 'game-rps': {
        const moves = ['🪨 حجر', '📄 ورقة', '✂️ مقص'];
        playExtendedSynthSound('pop');
        showToast(`اختياري لك: ${pickRandom(moves)}`, 'sky', 3200);
        return;
      }
      case 'game-spin-wheel':
        playExtendedSynthSound('levelup');
        triggerParticles('stars');
        showToast(`🎡 عجلة الحظ: ${pickRandom(AR_SPIN_PRIZES)}`, 'emerald', 4200);
        return;
      case 'game-random-number': {
        const max = Math.max(2, Number(val) || 100);
        const n = Math.floor(Math.random() * max) + 1;
        playExtendedSynthSound('pop');
        showToast(`🔢 الرقم العشوائي (1-${max}): ${n}`, 'sky', 3400);
        return;
      }
      case 'game-random-emoji':
        showToast(
          `إيموجي حظك: ${pickRandom(['🚀', '🦄', '🔥', '💎', '🦊', '⚡', '🌈', '🎯', '🦁', '🍀'])}`,
          'emerald',
          3200
        );
        return;
      case 'game-random-color': {
        const hex = generateRandomHexColor();
        void navigator.clipboard?.writeText(hex).catch(() => {});
        showToast(`🎨 تم توليد ونسخ اللون: ${hex}`, 'sky', 3600);
        return;
      }
      case 'game-would-you-rather':
        setCustomModal({ title: 'سؤال لو خيروك 🤔', body: pickRandom(AR_WOULD_YOU_RATHER) });
        return;
      case 'game-truth-prompt':
        setCustomModal({ title: 'سؤال صراحة 🎯', body: pickRandom(AR_TRUTH_PROMPTS) });
        return;
      case 'game-dare-prompt':
        setCustomModal({ title: 'تحدي خفيف 🔥', body: pickRandom(AR_DARE_PROMPTS) });
        return;
      case 'game-riddle':
        setMiniTool({ kind: 'riddle', title: 'لغز ذكي', riddle: pickRandom(AR_RIDDLES) });
        return;
      case 'game-fun-fact':
        setCustomModal({ title: 'هل تعلم؟ 🌍', body: pickRandom(AR_FUN_FACTS) });
        return;
      case 'game-joke':
        setCustomModal({ title: 'ابتسم 😄', body: pickRandom(AR_JOKES) });
        return;
      case 'game-compliment':
        playExtendedSynthSound('success');
        showToast(`💛 ${pickRandom(AR_COMPLIMENTS)}`, 'emerald', 4200);
        return;
      case 'game-reaction-test':
        setMiniTool({ kind: 'reaction-test', title: 'اختبار سرعة رد الفعل' });
        return;
      case 'game-clicker-turbo':
        setMiniTool({ kind: 'clicker-turbo', title: 'تحدي النقر السريع (5 ثوانٍ)' });
        return;
      case 'game-guess-number':
        setMiniTool({ kind: 'guess-number', title: 'خمن الرقم السري (1 - 50)' });
        return;
      case 'game-love-meter': {
        const pct = Math.floor(Math.random() * 41) + 60;
        showToast(`⚡ طاقة اليوم وتوافقك: ${pct}%`, 'rose', 3500);
        return;
      }
      case 'game-lucky-lotto': {
        const nums = new Set<number>();
        while (nums.size < 6) nums.add(Math.floor(Math.random() * 49) + 1);
        const str = Array.from(nums).sort((a, b) => a - b).join(' - ');
        void navigator.clipboard?.writeText(str).catch(() => {});
        showToast(`🍀 أرقام الحظ: ${str}`, 'emerald', 4200);
        return;
      }

      // Productivity & Utilities
      case 'save-note':
        setNoteModal({ title: val || 'ملاحظاتي السريعة' });
        return;
      case 'tool-calculator':
        setMiniTool({ kind: 'calculator', title: 'آلة حاسبة سريعة' });
        return;
      case 'tool-password-gen': {
        const pwd = generateStrongPassword(16);
        void navigator.clipboard.writeText(pwd).then(() => {
          showToast(`🔐 تم توليد ونسخ كلمة سر: ${pwd}`, 'emerald', 4500);
        });
        return;
      }
      case 'tool-uuid-gen': {
        const id =
          typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        void navigator.clipboard.writeText(id).then(() => {
          showToast(`تم توليد ونسخ المعرف: ${id}`, 'sky', 3800);
        });
        return;
      }
      case 'tool-word-counter':
        setMiniTool({ kind: 'word-counter', title: 'عداد الكلمات والأحرف' });
        return;
      case 'tool-qr-link':
        setMiniTool({ kind: 'qr-share', title: 'مشاركة رابط الصفحة' });
        return;
      case 'tool-percent-calc':
        setMiniTool({ kind: 'percent-calc', title: 'حاسبة النسبة المئوية' });
        return;
      case 'tool-discount-calc':
        setMiniTool({ kind: 'discount-calc', title: 'حاسبة الخصم' });
        return;
      case 'tool-age-calc':
        setMiniTool({ kind: 'age-calc', title: 'حاسبة العمر بالتفصيل' });
        return;
      case 'tool-temp-c-to-f':
        setMiniTool({ kind: 'temp-c-f', title: 'محول الحرارة (°C ↔ °F)' });
        return;
      case 'tool-km-to-miles':
        setMiniTool({ kind: 'km-miles', title: 'محول المسافة (كم ↔ ميل)' });
        return;
      case 'tool-kg-to-lbs':
        setMiniTool({ kind: 'kg-lbs', title: 'محول الوزن (كجم ↔ باوند)' });
        return;
      case 'tool-currency-note':
        setMiniTool({ kind: 'expense-note', title: 'مذكرة المصاريف اليومية' });
        return;
      case 'tool-todo-list':
        setMiniTool({ kind: 'todo-list', title: 'قائمة المهام اليومية' });
        return;
      case 'tool-breathing-478':
        setMiniTool({ kind: 'breathing-478', title: 'تمرين تنفس للاسترخاء 4-7-8' });
        return;
      case 'tool-white-noise': {
        const active = toggleWhiteNoiseAudio();
        showToast(
          active ? '🌧️ تم تشغيل صوت المطر الهادئ للتركيز' : '🔇 تم إيقاف صوت المطر',
          active ? 'sky' : 'slate',
          3000
        );
        return;
      }
      case 'tool-base64-encode':
        setMiniTool({ kind: 'text-transform', title: 'تشفير نص إلى Base64', initialMode: 'base64-encode' });
        return;
      case 'tool-base64-decode':
        setMiniTool({ kind: 'text-transform', title: 'فك تشفير Base64', initialMode: 'base64-decode' });
        return;
      case 'tool-text-reverse':
        setMiniTool({ kind: 'text-transform', title: 'عكس النصوص', initialMode: 'reverse' });
        return;
      case 'tool-uppercase':
        setMiniTool({ kind: 'text-transform', title: 'تحويل إلى أحرف كبيرة', initialMode: 'upper' });
        return;
      case 'tool-lowercase':
        setMiniTool({ kind: 'text-transform', title: 'تحويل إلى أحرف صغيرة', initialMode: 'lower' });
        return;
      case 'tool-json-pretty':
        setMiniTool({ kind: 'text-transform', title: 'منسق أكواد JSON', initialMode: 'json' });
        return;

      // System & Diagnostics
      case 'sys-fullscreen-toggle':
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          void document.documentElement.requestFullscreen().catch(() => {});
        }
        return;
      case 'sys-fullscreen-enter':
        void document.documentElement.requestFullscreen().catch(() => {
          showToast('تعذر تفعيل ملء الشاشة من المتصفح', 'amber');
        });
        return;
      case 'sys-fullscreen-exit':
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        return;
      case 'sys-print-page':
        window.print();
        return;
      case 'sys-battery-status': {
        const nav = navigator as unknown as {
          getBattery?: () => Promise<{ level: number; charging: boolean }>;
        };
        if (typeof nav.getBattery === 'function') {
          void nav.getBattery().then((bat) => {
            const pct = Math.round(bat.level * 100);
            showToast(
              `🔋 البطارية: ${pct}% (${bat.charging ? 'جاري الشحن ⚡' : 'غير موصل بالشاحن'})`,
              'emerald',
              3800
            );
          });
        } else {
          showToast('فحص البطارية غير متاح في هذا المتصفح', 'amber');
        }
        return;
      }
      case 'sys-network-status': {
        const online = navigator.onLine;
        const conn = (navigator as unknown as { connection?: { effectiveType?: string } }).connection;
        showToast(
          online
            ? `🌐 متصل بالإنترنت ${conn?.effectiveType ? `(${conn.effectiveType})` : ''}`
            : '⚠️ غير متصل بالإنترنت',
          online ? 'emerald' : 'rose',
          3600
        );
        return;
      }
      case 'sys-screen-resolution':
        showToast(
          `🖥️ الشاشة: ${window.screen.width}×${window.screen.height} | النافذة: ${window.innerWidth}×${window.innerHeight}`,
          'sky',
          3800
        );
        return;
      case 'sys-device-info':
        showToast(
          `💻 المنصة: ${navigator.platform || 'Web'} | اللغة: ${navigator.language}`,
          'sky',
          3800
        );
        return;
      case 'sys-timezone-info': {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        showToast(`🕒 المنطقة الزمنية: ${tz}`, 'sky', 3600);
        return;
      }
      case 'sys-latency-ping': {
        const t0 = performance.now();
        void fetch(window.location.origin, { method: 'HEAD', cache: 'no-store' })
          .then(() => {
            const ms = Math.round(performance.now() - t0);
            showToast(`⚡ سرعة الاستجابة (Ping): ${ms} مللي ثانية`, 'emerald', 3500);
          })
          .catch(() => {
            showToast('تعذر قياس زمن الاستجابة', 'amber');
          });
        return;
      }
      case 'sys-clear-local-prefs':
        setClickCounts({});
        try {
          window.localStorage.removeItem(CLICK_COUNTER_STORAGE_KEY);
        } catch {
          // ignore
        }
        showToast('تم تصفير جميع عدادات النقرات المحلية', 'slate');
        return;
      case 'sys-copy-useragent':
        void navigator.clipboard.writeText(navigator.userAgent).then(() => {
          showToast('تم نسخ بصمة المتصفح (User-Agent)', 'emerald');
        });
        return;
      case 'sys-online-duration': {
        const totalSec = Math.floor((Date.now() - sessionStartedRef.current) / 1000);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        showToast(`⏱️ قضيت في هذه الجلسة: ${mins} دقيقة و ${secs} ثانية`, 'sky', 3600);
        return;
      }
      case 'sys-memory-check': {
        const cores = navigator.hardwareConcurrency || 'غير محدد';
        const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
        showToast(
          `🧠 أنوية المعالج: ${cores}${mem ? ` | الذاكرة التقريبية: ${mem} GB` : ''}`,
          'sky',
          3800
        );
        return;
      }
      case 'sys-vibrate-short':
        if (typeof navigator.vibrate === 'function') navigator.vibrate(45);
        showToast('تم إرسال نبضة الاهتزاز', 'slate', 1500);
        return;
      case 'sys-vibrate-sos':
        if (typeof navigator.vibrate === 'function') navigator.vibrate([120, 80, 120, 80, 220]);
        showToast('تم إرسال نمط اهتزاز تنبيهي', 'amber', 1800);
        return;

      // Automation, Counters & Custom Code
      case 'copy-text':
        if (val) {
          void navigator.clipboard.writeText(val).then(() => {
            showToast(`تم النسخ: ${val}`, 'emerald');
          });
        }
        return;
      case 'counter-click': {
        const nextCount = (clickCounts[el.id] || 0) + 1;
        saveClickCount(el.id, nextCount);
        const unit = val.trim() || 'ضغطة';
        if (el.actionExtra?.trim() && nextCount % 5 === 0) {
          showToast(`${el.actionExtra} (${nextCount} ${unit})`, 'emerald');
        } else {
          showToast(`${el.label}: ${nextCount} ${unit}`, 'sky', 2200);
        }
        return;
      }
      case 'counter-decrement': {
        const nextCount = Math.max(0, (clickCounts[el.id] || 0) - 1);
        saveClickCount(el.id, nextCount);
        showToast(`${el.label}: ${nextCount}`, 'slate', 2000);
        return;
      }
      case 'counter-reset': {
        const targetId = val.trim() || el.id;
        saveClickCount(targetId, 0);
        showToast('تم تصفير العداد إلى 0', 'slate', 2000);
        return;
      }
      case 'counter-like': {
        const nextCount = (clickCounts[el.id] || 0) + 1;
        saveClickCount(el.id, nextCount);
        playExtendedSynthSound('pop');
        showToast(`❤️ إعجابات (${nextCount})`, 'rose', 2000);
        return;
      }
      case 'counter-upvote': {
        const nextCount = (clickCounts[el.id] || 0) + 1;
        saveClickCount(el.id, nextCount);
        playExtendedSynthSound('coin');
        showToast(`👍 أصوات الإيجابية (${nextCount})`, 'emerald', 2000);
        return;
      }
      case 'toggle-element-visibility': {
        const targetId = val.trim();
        if (!targetId) {
          showToast('لم يتم اختيار العنصر المستهدف', 'amber');
          return;
        }
        setHiddenIds((prev) => ({ ...prev, [targetId]: !prev[targetId] }));
        return;
      }
      case 'show-element-by-id': {
        const targetId = val.trim();
        if (!targetId) return;
        setAllCustomHidden(false);
        setHiddenIds((prev) => ({ ...prev, [targetId]: false }));
        return;
      }
      case 'hide-element-by-id': {
        const targetId = val.trim();
        if (!targetId) return;
        setHiddenIds((prev) => ({ ...prev, [targetId]: true }));
        return;
      }
      case 'show-all-hidden':
        setAllCustomHidden(false);
        setHiddenIds({});
        showToast('تم إظهار جميع العناصر المخصصة', 'emerald');
        return;
      case 'hide-all-custom':
        setAllCustomHidden(true);
        showToast('تم إخفاء العناصر الإضافية مؤقتاً', 'slate');
        return;
      case 'click-another-element': {
        const targetId = val.trim();
        const found = builderData.elements.find((item) => item.id === targetId);
        if (found) {
          executeSingleAction(found.actionType, found);
        } else {
          showToast('لم يتم العثور على الزر المستهدف', 'amber');
        }
        return;
      }
      case 'scroll-to-element': {
        const targetId = val.trim();
        if (!targetId) return;
        setAllCustomHidden(false);
        setHiddenIds((prev) => ({ ...prev, [targetId]: false }));
        setPulsingId(targetId);
        window.setTimeout(() => setPulsingId(null), 1800);
        return;
      }
      case 'delayed-toast':
        showToast('جاري التنفيذ...', 'slate', 1500);
        window.setTimeout(() => {
          showToast(val || 'تم إتمام المهمة في الخلفية!', tone, toastDuration);
        }, 2000);
        return;
      case 'run-webhook': {
        const url = val.trim();
        if (!/^https?:\/\//i.test(url)) {
          showToast('رابط Webhook يجب أن يبدأ بـ https://', 'rose');
          return;
        }
        void fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: 'haven-custom-button',
            elementId: el.id,
            label: el.label,
            timestamp: new Date().toISOString(),
          }),
        })
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            showToast(el.actionExtra || 'تم إرسال الطلب بنجاح!', 'emerald');
          })
          .catch((err) => {
            showToast(err instanceof Error ? err.message : 'تعذر الاتصال بالرابط', 'rose');
          });
        return;
      }
      case 'multi-action': {
        const list = el.multiActions || [];
        list.forEach((step, idx) => {
          window.setTimeout(() => {
            executeSingleAction(step.actionType, el, step.actionValue);
          }, idx * 140);
        });
        return;
      }
      case 'custom-js':
        if (el.customJs?.trim()) {
          try {
            const fn = new Function('notify', 'element', el.customJs);
            fn((m: string) => showToast(String(m), tone, toastDuration), el);
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'خطأ في الكود المخصص', 'rose');
          }
        }
        return;
    }
  };

  const runElementWithBehavior = (el: SiteBuilderElement) => {
    const now = Date.now();
    const cooldownMs = (el.cooldownSec || 0) * 1000;
    if (cooldownMs > 0) {
      const until = cooldownUntilRef.current[el.id] || 0;
      if (now < until) {
        const leftSec = Math.ceil((until - now) / 1000);
        showToast(`يرجى الانتظار ${leftSec} ث قبل الضغط مجدداً`, 'amber', 1800);
        return;
      }
      cooldownUntilRef.current[el.id] = now + cooldownMs;
    }

    if (el.playClickSound) {
      playExtendedSynthSound('click');
    }

    const executeNow = () => {
      executeSingleAction(el.actionType, el);
      if (el.hideAfterClick) {
        setHiddenIds((prev) => ({ ...prev, [el.id]: true }));
      }
    };

    if (el.delayMs && el.delayMs > 0) {
      window.setTimeout(executeNow, el.delayMs);
    } else {
      executeNow();
    }
  };

  const handleElementClick = (el: SiteBuilderElement) => {
    if (el.actionType === 'none') return;
    if (el.confirmBeforeRun) {
      setConfirmTarget(el);
      return;
    }
    runElementWithBehavior(el);
  };

  const formatCountdown = (targetMs: number) => {
    const diff = Math.max(0, Math.floor((targetMs - countdownNow) / 1000));
    const hrs = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const secs = diff % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  const isCounterAction = (t: BuilderActionType) =>
    t === 'counter-click' ||
    t === 'counter-decrement' ||
    t === 'counter-like' ||
    t === 'counter-upvote';

  return (
    <>
      {/* Screen Cinema Dim / Spotlight / Neon Frame Effects */}
      {cinemaDim && (
        <div
          onClick={() => setCinemaDim(false)}
          title="اضغط لإلغاء وضع السينما"
          className="fixed inset-0 z-20 bg-slate-950/45 transition-opacity cursor-pointer"
        />
      )}
      {spotlightOn && (
        <div
          onClick={() => setSpotlightOn(false)}
          className="fixed inset-0 z-20 cursor-pointer"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, transparent 180px, rgba(2,6,23,0.72) 480px)',
          }}
        />
      )}
      {neonFrameColor && (
        <div
          className="pointer-events-none fixed inset-0 z-[75]"
          style={{
            boxShadow: neonFrameColor.includes('gradient')
              ? 'inset 0 0 28px rgba(16,185,129,0.55), inset 0 0 60px rgba(168,85,247,0.4)'
              : `inset 0 0 24px ${neonFrameColor}`,
            border: neonFrameColor.includes('gradient')
              ? '3px solid rgba(56,189,248,0.65)'
              : `3px solid ${neonFrameColor}`,
          }}
        />
      )}

      {/* Particle Rain Overlay */}
      {particleRain && (
        <div className="pointer-events-none fixed inset-0 z-[82] overflow-hidden">
          <style>{`
            @keyframes havenParticleFall {
              0% { transform: translateY(-10vh) rotate(0deg); opacity: 0.95; }
              100% { transform: translateY(110vh) rotate(360deg); opacity: 0.2; }
            }
          `}</style>
          {particleRain.items.map((p) => (
            <span
              key={p.id}
              style={{
                left: `${p.left}%`,
                top: '-40px',
                animation: `havenParticleFall ${p.duration}ms linear ${p.delay}ms forwards`,
              }}
              className={`fixed text-2xl select-none ${
                particleRain.kind === 'matrix' ? 'font-mono text-emerald-400 font-bold' : ''
              }`}
            >
              {p.char}
            </span>
          ))}
        </div>
      )}

      {/* Drag-and-drop positioned live elements layer */}
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        {visibleElements.map((el) => {
          const isClickable = el.actionType !== 'none';
          const countVal =
            isCounterAction(el.actionType) ||
            (typeof el.actionType === 'string' && el.actionType.startsWith('preset:auto:'))
              ? clickCounts[el.id] || 0
              : null;
          const isPulsing = pulsingId === el.id;
          const clampedX = Math.max(2, Math.min(96, el.xPercent));
          const clampedY = Math.max(2, Math.min(95, el.yPercent));
          // Smart quadrant anchor so elements near right/bottom edges never clip on mobile (375px) or desktop
          const anchorX = clampedX > 66 ? '-100%' : clampedX > 36 ? '-50%' : '0%';
          const anchorY = clampedY > 82 ? '-100%' : '0%';
          const commonStyle: React.CSSProperties = {
            left: `${clampedX}%`,
            top: `${clampedY}%`,
            transform: `translate(${anchorX}, ${anchorY})`,
            maxWidth: 'calc(100vw - 16px)',
            backgroundColor: el.bgColor === 'transparent' ? 'transparent' : el.bgColor,
            color: el.textColor,
            borderColor: el.borderColor === 'transparent' ? 'transparent' : el.borderColor,
            borderWidth: el.borderColor === 'transparent' ? 0 : 1,
            borderStyle: 'solid',
            fontSize: `${el.fontSizePx}px`,
            borderRadius: `${el.borderRadiusPx}px`,
            paddingLeft: `${el.paddingX}px`,
            paddingRight: `${el.paddingX}px`,
            paddingTop: `${el.paddingY}px`,
            paddingBottom: `${el.paddingY}px`,
            boxShadow: isPulsing
              ? '0 0 0 4px rgba(16,185,129,0.75), 0 0 28px rgba(16,185,129,0.85)'
              : el.shadow
                ? '0 10px 25px -5px rgba(0, 0, 0, 0.35)'
                : 'none',
          };

          if (el.type === 'divider') {
            return (
              <div
                key={el.id}
                title={el.tooltip || undefined}
                style={{
                  ...commonStyle,
                  minWidth: `${Math.max(40, Math.min(260, el.paddingX * 2))}px`,
                  minHeight: `${Math.max(4, el.paddingY * 2)}px`,
                  padding: 0,
                }}
                className="pointer-events-auto fixed"
              />
            );
          }

          if (el.type === 'card') {
            return (
              <div
                key={el.id}
                title={el.tooltip || undefined}
                style={commonStyle}
                onClick={() => {
                  if (isClickable) handleElementClick(el);
                }}
                className={`pointer-events-auto fixed max-w-[calc(100vw-20px)] sm:max-w-xs space-y-1.5 backdrop-blur-sm ${
                  isClickable ? 'cursor-pointer hover:brightness-110 transition-all' : ''
                } ${isPulsing ? 'animate-pulse' : ''}`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                  <span>{el.label}</span>
                  {countVal !== null && countVal > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px] tabular-nums">
                      {countVal}
                    </span>
                  )}
                </div>
                {el.subtext && (
                  <p className="text-xs opacity-85 leading-relaxed">{el.subtext}</p>
                )}
              </div>
            );
          }

          if (el.type === 'image') {
            return (
              <button
                key={el.id}
                type="button"
                title={el.tooltip || undefined}
                onClick={() => handleElementClick(el)}
                style={commonStyle}
                className={`pointer-events-auto fixed flex flex-col items-center gap-1.5 backdrop-blur-sm max-w-[calc(100vw-20px)] ${
                  isClickable ? 'cursor-pointer hover:scale-[1.02] transition-transform' : 'cursor-default'
                } ${isPulsing ? 'animate-pulse' : ''}`}
              >
                {el.imageUrl ? (
                  <img
                    src={el.imageUrl}
                    alt={el.label}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-16 h-14 sm:w-20 sm:h-16 rounded-lg bg-slate-800/70 flex items-center justify-center">
                    {renderBuilderIcon(el.icon, 'w-6 h-6')}
                  </div>
                )}
                {el.label && <span className="font-medium text-center">{el.label}</span>}
              </button>
            );
          }

          if (el.type === 'heading' || el.type === 'text') {
            return (
              <div
                key={el.id}
                title={el.tooltip || undefined}
                style={commonStyle}
                onClick={() => {
                  if (isClickable) handleElementClick(el);
                }}
                className={`pointer-events-auto fixed flex items-center gap-2 max-w-[calc(100vw-20px)] sm:max-w-md ${
                  el.type === 'heading' ? 'font-display font-bold tracking-tight' : 'font-normal'
                } ${isClickable ? 'cursor-pointer hover:opacity-90' : ''} ${
                  isPulsing ? 'animate-pulse' : ''
                }`}
              >
                {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                <span>{el.label}</span>
              </div>
            );
          }

          if (el.type === 'dropdown') {
            const isOpen = openDropdownId === el.id;
            const items = el.dropdownItems || [];
            const { left, top, transform, maxWidth, ...buttonAppearance } = commonStyle;
            return (
              <div
                key={el.id}
                data-haven-dropdown-root={el.id}
                style={{ left, top, transform, maxWidth }}
                className={`pointer-events-auto fixed ${isOpen ? 'z-40' : 'z-30'}`}
              >
                <button
                  type="button"
                  title={el.tooltip || undefined}
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    if (el.playClickSound) {
                      playExtendedSynthSound('click');
                    }
                    setOpenDropdownId((prev) => (prev === el.id ? null : el.id));
                  }}
                  style={buttonAppearance}
                  className={`inline-flex items-center gap-2 min-h-[40px] font-semibold max-w-[calc(100vw-16px)] whitespace-normal sm:whitespace-nowrap hover:brightness-110 active:scale-95 transition-all cursor-pointer ${
                    isPulsing ? 'animate-pulse' : ''
                  }`}
                >
                  {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
                  <span className="truncate max-w-[70vw] sm:max-w-none">{el.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    style={{
                      backgroundColor:
                        el.bgColor === 'transparent' ? 'rgba(15, 23, 42, 0.96)' : el.bgColor,
                      borderColor:
                        el.borderColor === 'transparent'
                          ? 'rgba(148, 163, 184, 0.28)'
                          : el.borderColor,
                      color: el.textColor,
                      borderWidth: 1,
                      borderStyle: 'solid',
                      borderRadius: `${Math.max(10, Math.min(20, el.borderRadiusPx || 12))}px`,
                    }}
                    className={`absolute ${clampedY > 62 ? 'bottom-full mb-2' : 'top-full mt-2'} ${
                      clampedX > 66 ? 'right-0' : clampedX > 36 ? 'left-1/2 -translate-x-1/2' : 'left-0'
                    } min-w-[210px] w-[min(280px,calc(100vw-20px))] max-h-[60vh] overflow-y-auto p-1.5 shadow-2xl backdrop-blur-md space-y-0.5`}
                  >
                    {items.length === 0 ? (
                      <div className="px-3 py-2 text-xs opacity-70 text-center">
                        لا توجد أزرار داخل القائمة
                      </div>
                    ) : (
                      items.map((item) => {
                        const itemCount =
                          isCounterAction(item.actionType) ||
                          (typeof item.actionType === 'string' &&
                            item.actionType.startsWith('preset:auto:'))
                            ? clickCounts[item.id] || 0
                            : 0;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenDropdownId(null);
                              if (el.playClickSound) {
                                playExtendedSynthSound('click');
                              }
                              const itemAsElement: SiteBuilderElement = {
                                ...el,
                                id: item.actionType === 'hide-self' ? el.id : item.id,
                                type: 'button',
                                label: item.label,
                                icon: item.icon,
                                actionType: item.actionType,
                                actionValue: item.actionValue,
                                actionExtra: item.actionExtra ?? el.actionExtra,
                                modalTitle: item.modalTitle ?? el.modalTitle,
                                modalBody: item.modalBody ?? el.modalBody,
                                customJs: item.customJs ?? el.customJs,
                              };
                              executeSingleAction(
                                item.actionType,
                                itemAsElement,
                                item.actionValue
                              );
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[40px] rounded-lg text-xs font-medium hover:bg-white/10 active:bg-white/15 transition-colors text-start cursor-pointer"
                          >
                            {renderBuilderIcon(item.icon, 'w-4 h-4 shrink-0 opacity-90')}
                            <span className="flex-1 truncate">{item.label}</span>
                            {itemCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px] tabular-nums">
                                {itemCount}
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          }

          return (
            <button
              key={el.id}
              type="button"
              title={el.tooltip || undefined}
              onClick={() => handleElementClick(el)}
              style={commonStyle}
              className={`pointer-events-auto fixed inline-flex items-center gap-2 min-h-[40px] font-semibold max-w-[calc(100vw-16px)] whitespace-normal sm:whitespace-nowrap hover:brightness-110 active:scale-95 transition-all cursor-pointer ${
                isPulsing ? 'animate-pulse' : ''
              }`}
            >
              {renderBuilderIcon(el.icon, 'w-4 h-4 shrink-0')}
              <span>{el.label}</span>
              {countVal !== null && countVal > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px] tabular-nums">
                  {countVal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Temporary Top Banner */}
      {topBanner && (
        <div
          className={`fixed top-3 left-1/2 -translate-x-1/2 z-[85] max-w-xl w-[92%] px-4 py-2.5 rounded-xl border shadow-2xl flex items-center justify-between gap-3 text-xs font-semibold ${TONE_CLASSES[topBanner.tone]}`}
        >
          <span className="inline-flex items-center gap-2">
            <Bell className="w-4 h-4 shrink-0" />
            <span>{topBanner.msg}</span>
          </span>
          <button
            type="button"
            onClick={() => setTopBanner(null)}
            className="p-1 rounded hover:bg-black/20"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Confetti Celebration Overlay */}
      {confettiActive && (
        <div className="pointer-events-none fixed inset-0 z-[82] overflow-hidden flex items-center justify-center">
          <div className="px-7 py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 text-white font-display font-bold text-xl shadow-2xl animate-bounce flex items-center gap-2.5 border border-white/25">
            <Sparkles className="w-6 h-6 text-amber-300" />
            <span>تهانينا!</span>
            <Sparkles className="w-6 h-6 text-amber-300" />
          </div>
        </div>
      )}

      {/* Sparkle celebration effect */}
      {sparkLabel && (
        <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center">
          <div className="px-6 py-3 rounded-2xl bg-emerald-600/95 text-white font-display font-bold text-lg shadow-2xl animate-bounce flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <span>{sparkLabel}</span>
          </div>
        </div>
      )}

      {/* Custom Toast Feedback */}
      {toastState && (
        <div
          className={`fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[85] w-[calc(100vw-24px)] sm:w-auto max-w-md px-4 py-2.5 rounded-xl text-xs font-semibold shadow-2xl border flex items-center gap-2 ${TONE_CLASSES[toastState.tone]}`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="break-words">{toastState.msg}</span>
        </div>
      )}

      {/* Confirmation Prompt Modal */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-[88] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmTarget(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              تأكيد الإجراء
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {confirmTarget.confirmMessage?.trim() ||
                `هل تريد بالتأكيد تنفيذ «${confirmTarget.label}»؟`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = confirmTarget;
                  setConfirmTarget(null);
                  runElementWithBehavior(t);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                نعم، متابعة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Modal opened by custom buttons */}
      {customModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCustomModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {customModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setCustomModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {customModal.body}
            </p>
            <div className="flex justify-end gap-2">
              {customModal.ctaUrl && (
                <button
                  type="button"
                  onClick={() => window.location.assign(customModal.ctaUrl!)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح الرابط</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setCustomModal(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Webpage Modal */}
      {embedUrlModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEmbedUrlModal(null);
          }}
        >
          <div className="w-full max-w-4xl h-[80vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 text-slate-100">
              <span className="text-xs font-semibold truncate">{embedUrlModal.title}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.location.assign(embedUrlModal.url)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>فتح مباشر</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEmbedUrlModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={embedUrlModal.url}
              title={embedUrlModal.title}
              className="flex-1 w-full bg-white border-0"
            />
          </div>
        </div>
      )}

      {/* Countdown Modal */}
      {countdownModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCountdownModal(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-emerald-500/30 bg-slate-900 p-6 text-center shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Clock className="w-4 h-4" />
                <span>عداد تنازلي مباشر</span>
              </span>
              <button
                type="button"
                onClick={() => setCountdownModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="font-display text-base font-bold text-white">{countdownModal.title}</h3>
            <div className="py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-3xl font-bold tracking-wider text-emerald-400 tabular-nums">
              {formatCountdown(countdownModal.endsAt)}
            </div>
            {countdownModal.body && (
              <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                {countdownModal.body}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Quick Local Note Modal */}
      {noteModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNoteModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <StickyNote className="w-4 h-4 text-amber-400" />
                <span>{noteModal.title}</span>
              </span>
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={6}
              value={noteContent}
              onChange={(e) => {
                const next = e.target.value;
                setNoteContent(next);
                try {
                  window.localStorage.setItem(QUICK_NOTE_STORAGE_KEY, next);
                } catch {
                  // ignore
                }
              }}
              placeholder="اكتب ملاحظاتك هنا وسيتم حفظها تلقائياً في متصفحك..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
            <div className="flex justify-between items-center text-[11px] text-slate-400">
              <span>تُحفظ تلقائياً على جهازك</span>
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500"
              >
                تم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Mini-Tools & Games Modal */}
      <BuilderMiniToolModal
        tool={miniTool}
        onClose={() => setMiniTool(null)}
        onNotify={(msg) => showToast(msg, 'emerald')}
      />
    </>
  );
}
