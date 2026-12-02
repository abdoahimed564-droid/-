import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Frame,
  Layout,
  Palette,
  Search,
  Sparkles,
  Tag,
  Type,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { NameplateWrapper } from './NameplateWrapper';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import {
  COSMETIC_CATEGORIES,
  FONT_CATEGORIES,
  getProfileFont,
  getProfileLayout,
  getProfileNameplate,
  getProfileTheme,
  hasCosmeticUnlocked,
  isVipActive,
  PROFILE_DECORATIONS,
  PROFILE_FONTS,
  PROFILE_FRAMES,
  PROFILE_LAYOUTS,
  PROFILE_NAMEPLATES,
  PROFILE_THEMES,
  type CosmeticCategory,
  type FontCategory,
} from '../lib/cosmetics';
import { purchaseOrEquipCosmetic, type CosmeticKind } from '../lib/firestoreService';
import { STATUS_OPTIONS, type ProfileLayoutId, type PublicProfile } from '../types/chat';

interface ShopModalProps {
  open: boolean;
  onClose: () => void;
  profile: PublicProfile;
  onOpenVip: () => void;
  initialTab?: ShopTab;
}

export type ShopTab = 'decorations' | 'fonts' | 'frames' | 'nameplates' | 'themes' | 'layouts';

const PAGE_SIZE = 24;

export function ShopModal({ open, onClose, profile, onOpenVip, initialTab }: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab || 'decorations');

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
      setPage(0);
    }
  }, [open, initialTab]);
  const [categoryFilter, setCategoryFilter] = useState<CosmeticCategory | 'All'>('All');
  const [fontCategoryFilter, setFontCategoryFilter] = useState<FontCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);

  const [previewThemeId, setPreviewThemeId] = useState<string>(profile.profileTheme || 'default');
  const [previewLayoutId, setPreviewLayoutId] = useState<ProfileLayoutId>(
    profile.profileLayout || 'classic'
  );
  const [previewDecorationId, setPreviewDecorationId] = useState<string>(
    profile.profileDecoration || 'none'
  );
  const [previewFrameId, setPreviewFrameId] = useState<string>(profile.profileFrame || 'none');
  const [previewNameplateId, setPreviewNameplateId] = useState<string>(
    profile.profileNameplate || 'none'
  );
  const [previewFontId, setPreviewFontId] = useState<string>(profile.profileFont || 'default');

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    setPage(0);
  }, [tab, categoryFilter, fontCategoryFilter, searchQuery]);

  useEffect(() => {
    if (!open) return;
    setPreviewThemeId(profile.profileTheme || 'default');
    setPreviewLayoutId(profile.profileLayout || 'classic');
    setPreviewDecorationId(profile.profileDecoration || 'none');
    setPreviewFrameId(profile.profileFrame || 'none');
    setPreviewNameplateId(profile.profileNameplate || 'none');
    setPreviewFontId(profile.profileFont || 'default');
  }, [
    open,
    profile.profileTheme,
    profile.profileLayout,
    profile.profileDecoration,
    profile.profileFrame,
    profile.profileNameplate,
    profile.profileFont,
  ]);

  const filteredDecorations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFILE_DECORATIONS.filter((item) => {
      if (categoryFilter !== 'All' && item.id !== 'none' && item.category !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.motif.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery]);

  const filteredFrames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFILE_FRAMES.filter((item) => {
      if (categoryFilter !== 'All' && item.id !== 'none' && item.category !== categoryFilter) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery]);

  const filteredNameplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFILE_NAMEPLATES.filter((item) => {
      if (categoryFilter !== 'All' && item.id !== 'none' && item.category !== categoryFilter) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery]);

  const filteredFonts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFILE_FONTS.filter((item) => {
      if (fontCategoryFilter !== 'All' && item.id !== 'default' && item.category !== fontCategoryFilter) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.tagline.toLowerCase().includes(q) &&
        !item.cssFamily.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [fontCategoryFilter, searchQuery]);

  if (!open) return null;

  const coinBalance = profile.coins ?? 0;
  const vipFree = isVipActive(profile);
  const previewTheme = getProfileTheme(previewThemeId);
  const previewLayout = getProfileLayout(previewLayoutId);
  const previewNameplate = getProfileNameplate(previewNameplateId);
  const previewFont = getProfileFont(previewFontId);
  const statusInfo =
    STATUS_OPTIONS.find((s) => s.value === (profile.status || 'online')) || STATUS_OPTIONS[0];

  const handleCosmeticAction = async (
    kind: CosmeticKind,
    targetId: string,
    priceCoins: number,
    label: string
  ) => {
    setError(null);
    setFeedback(null);
    if (kind === 'theme') setPreviewThemeId(targetId);
    if (kind === 'layout') setPreviewLayoutId(targetId as ProfileLayoutId);
    if (kind === 'decoration') setPreviewDecorationId(targetId);
    if (kind === 'frame') setPreviewFrameId(targetId);
    if (kind === 'nameplate') setPreviewNameplateId(targetId);
    if (kind === 'font') setPreviewFontId(targetId);

    const key = `${kind}:${targetId}`;
    setBusyKey(key);
    try {
      await purchaseOrEquipCosmetic(profile.uid, key, kind, targetId, priceCoins);
      setFeedback(`Equipped "${label}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply cosmetic item.');
    } finally {
      setBusyKey(null);
    }
  };

  const showCosmeticFilterBar =
    tab === 'decorations' || tab === 'frames' || tab === 'nameplates';
  const activePaginatedTotal =
    tab === 'decorations'
      ? filteredDecorations.length
      : tab === 'frames'
      ? filteredFrames.length
      : tab === 'nameplates'
      ? filteredNameplates.length
      : 0;
  const totalPages = Math.max(1, Math.ceil(activePaginatedTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  const pagedDecorations = filteredDecorations.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE
  );
  const pagedFrames = filteredFrames.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const pagedNameplates = filteredNameplates.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[92vh] shadow-2xl"
        role="dialog"
        aria-label="Profile Style and Cosmetics Shop"
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                Profile Cosmetics, Animated Decors &amp; Name Fonts
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                200 Animated Decors · {PROFILE_FONTS.length} Display Fonts · 200 Circular Frames · 100 Nameplates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-semibold tabular-nums whitespace-nowrap">
              <Coins className="w-3.5 h-3.5" />
              <span>{coinBalance} coins</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              title="Close style shop"
              aria-label="Close style shop"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 dark:hover:border-rose-800 flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* VIP Free Perk Banner */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
          {vipFree ? (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Crown className="w-4 h-4 shrink-0" />
              <span>
                VIP Unlocked — Every animated decoration, display font, frame, nameplate, theme &amp; layout is 0 coins.
              </span>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Earn +1 coin/min chatting or get VIP to unlock every font, animated decoration &amp; frame free.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVip();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Unlock All with VIP</span>
              </button>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid lg:grid-cols-[1.45fr_0.9fr] gap-6">
          {/* Left: Catalog */}
          <div className="space-y-4 min-w-0">
            {feedback && (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                {feedback}
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2 text-xs text-rose-800 dark:text-rose-200">
                {error}
              </div>
            )}

            {/* 6 Tabs */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTab('decorations')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'decorations'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Decors</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('fonts')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'fonts'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Type className="w-3.5 h-3.5 shrink-0" />
                <span>Fonts ({PROFILE_FONTS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('frames')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'frames'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Frame className="w-3.5 h-3.5 shrink-0" />
                <span>Frames</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('nameplates')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'nameplates'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span>Plates</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('themes')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'themes'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Palette className="w-3.5 h-3.5 shrink-0" />
                <span>Themes</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('layouts')}
                className={`py-2 px-2 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  tab === 'layouts'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Layout className="w-3.5 h-3.5 shrink-0" />
                <span>Layouts</span>
              </button>
            </div>

            {/* Search & Category Filter for Decors / Frames / Nameplates */}
            {showCosmeticFilterBar && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        tab === 'decorations'
                          ? 'Search Cat Ears, Angry, Feet, Dragon, Wings...'
                          : `Search ${tab} (e.g. Neko, Dragon, Pixel, Nebula)...`
                      }
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {activePaginatedTotal} items
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...COSMETIC_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        categoryFilter === cat
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-600'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dedicated Font Search & Vibe Filter */}
            {tab === 'fonts' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search fonts (e.g. Gothic, Glitch, Metal, Graffiti, Arcade, Royal)..."
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {filteredFonts.length} fonts
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...FONT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFontCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        fontCategoryFilter === cat
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-600'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tab Contents */}
            {tab === 'decorations' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {pagedDecorations.map((dec) => {
                    const key = `decoration:${dec.id}`;
                    const unlocked = hasCosmeticUnlocked(profile, key, dec.priceCoins);
                    const equipped = (profile.profileDecoration || 'none') === dec.id;
                    const canAfford = coinBalance >= dec.priceCoins;
                    const isBusy = busyKey === key;

                    return (
                      <div
                        key={dec.id}
                        onMouseEnter={() => setPreviewDecorationId(dec.id)}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors overflow-visible ${
                          equipped
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/15'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex flex-col items-center text-center gap-3 pt-4 pb-1 overflow-visible">
                          <Avatar
                            displayName={profile.displayName}
                            color={profile.avatarColor}
                            avatarUrl={profile.avatarDataUrl}
                            decorationId={dec.id}
                            frameId={previewFrameId}
                            size="md"
                          />
                          <div className="min-w-0 w-full pt-1">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {dec.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {dec.id === 'none' ? 'Default' : `${dec.category} · ${dec.badgeEmoji}`}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy || (!unlocked && !canAfford) || equipped}
                          onClick={() =>
                            void handleCosmeticAction('decoration', dec.id, dec.priceCoins, dec.name)
                          }
                          className={`w-full py-1.5 px-2 text-[11px] font-semibold rounded-lg transition-colors ${
                            equipped
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : unlocked
                              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                              : canAfford
                              ? 'bg-amber-600 text-white hover:bg-amber-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : unlocked
                            ? vipFree && dec.priceCoins > 0
                              ? 'VIP Free'
                              : 'Equip'
                            : `${dec.priceCoins} coins`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <PaginationBar
                    page={safePage}
                    totalPages={totalPages}
                    onPrev={() => setPage((p) => Math.max(0, p - 1))}
                    onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  />
                )}
              </div>
            )}

            {tab === 'fonts' && (
              <div className="space-y-3">
                {filteredFonts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      No display fonts matched &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setFontCategoryFilter('All');
                      }}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Reset font search
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {filteredFonts.map((f) => {
                      const key = `font:${f.id}`;
                      const unlocked = hasCosmeticUnlocked(profile, key, f.priceCoins);
                      const equipped = (profile.profileFont || 'default') === f.id;
                      const canAfford = coinBalance >= f.priceCoins;
                      const isBusy = busyKey === key;

                      return (
                        <div
                          key={f.id}
                          onMouseEnter={() => setPreviewFontId(f.id)}
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                            equipped
                              ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/15'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                {f.category}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                {f.name}
                              </span>
                            </div>

                            <div className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-3 py-2.5 min-h-[48px] flex items-center">
                              <StyledName
                                name={profile.displayName}
                                fontId={f.id}
                                className="text-lg text-slate-900 dark:text-white truncate block w-full leading-tight"
                              />
                            </div>

                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {f.tagline}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewFontId(f.id)}
                              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || (!unlocked && !canAfford) || equipped}
                              onClick={() =>
                                void handleCosmeticAction('font', f.id, f.priceCoins, f.name)
                              }
                              className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                                equipped
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                  : unlocked
                                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                                  : canAfford
                                  ? 'bg-amber-600 text-white hover:bg-amber-500'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {equipped
                                ? 'Equipped'
                                : unlocked
                                ? vipFree && f.priceCoins > 0
                                  ? 'VIP Free'
                                  : 'Equip'
                                : `${f.priceCoins} coins`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'frames' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {pagedFrames.map((frm) => {
                    const key = `frame:${frm.id}`;
                    const unlocked = hasCosmeticUnlocked(profile, key, frm.priceCoins);
                    const equipped = (profile.profileFrame || 'none') === frm.id;
                    const canAfford = coinBalance >= frm.priceCoins;
                    const isBusy = busyKey === key;

                    return (
                      <div
                        key={frm.id}
                        onMouseEnter={() => setPreviewFrameId(frm.id)}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors overflow-visible ${
                          equipped
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/15'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex flex-col items-center text-center gap-2.5 pt-3 overflow-visible">
                          <Avatar
                            displayName={profile.displayName}
                            color={profile.avatarColor}
                            avatarUrl={profile.avatarDataUrl}
                            decorationId={previewDecorationId}
                            frameId={frm.id}
                            size="md"
                          />
                          <div className="min-w-0 w-full">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {frm.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {frm.id === 'none' ? 'Default' : `${frm.category} · ${frm.kind}`}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy || (!unlocked && !canAfford) || equipped}
                          onClick={() =>
                            void handleCosmeticAction('frame', frm.id, frm.priceCoins, frm.name)
                          }
                          className={`w-full py-1.5 px-2 text-[11px] font-semibold rounded-lg transition-colors ${
                            equipped
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : unlocked
                              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                              : canAfford
                              ? 'bg-amber-600 text-white hover:bg-amber-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : unlocked
                            ? vipFree && frm.priceCoins > 0
                              ? 'VIP Free'
                              : 'Equip'
                            : `${frm.priceCoins} coins`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <PaginationBar
                    page={safePage}
                    totalPages={totalPages}
                    onPrev={() => setPage((p) => Math.max(0, p - 1))}
                    onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  />
                )}
              </div>
            )}

            {tab === 'nameplates' && (
              <div className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {pagedNameplates.map((np) => {
                    const key = `nameplate:${np.id}`;
                    const unlocked = hasCosmeticUnlocked(profile, key, np.priceCoins);
                    const equipped = (profile.profileNameplate || 'none') === np.id;
                    const canAfford = coinBalance >= np.priceCoins;
                    const isBusy = busyKey === key;

                    return (
                      <div
                        key={np.id}
                        onMouseEnter={() => setPreviewNameplateId(np.id)}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                          equipped
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/15'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                        }`}
                      >
                        <NameplateWrapper
                          nameplateId={np.id}
                          className="rounded-lg px-2.5 py-2 border border-slate-200/60 dark:border-slate-800"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              displayName={profile.displayName}
                              color={profile.avatarColor}
                              avatarUrl={profile.avatarDataUrl}
                              decorationId={previewDecorationId}
                              frameId={previewFrameId}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1">
                                <StyledName
                                  name={profile.displayName}
                                  fontId={previewFontId}
                                  className="truncate"
                                />
                                <ServerTagBadge tag={profile.equippedServerTag} compact />
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-300 truncate">
                                {np.name}
                              </p>
                            </div>
                          </div>
                        </NameplateWrapper>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {np.id === 'none' ? 'Default' : np.category}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy || (!unlocked && !canAfford) || equipped}
                            onClick={() =>
                              void handleCosmeticAction('nameplate', np.id, np.priceCoins, np.name)
                            }
                            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors ${
                              equipped
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                : unlocked
                                ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                                : canAfford
                                ? 'bg-amber-600 text-white hover:bg-amber-500'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {equipped
                              ? 'Equipped'
                              : unlocked
                              ? vipFree && np.priceCoins > 0
                                ? 'VIP Free'
                                : 'Equip'
                              : `${np.priceCoins} coins`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <PaginationBar
                    page={safePage}
                    totalPages={totalPages}
                    onPrev={() => setPage((p) => Math.max(0, p - 1))}
                    onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  />
                )}
              </div>
            )}

            {tab === 'themes' && (
              <div className="grid sm:grid-cols-2 gap-3">
                {PROFILE_THEMES.map((t) => {
                  const key = `theme:${t.id}`;
                  const unlocked = hasCosmeticUnlocked(profile, key, t.priceCoins);
                  const equipped = (profile.profileTheme || 'default') === t.id;
                  const canAfford = coinBalance >= t.priceCoins;
                  const isBusy = busyKey === key;

                  return (
                    <div
                      key={t.id}
                      onMouseEnter={() => setPreviewThemeId(t.id)}
                      className={`rounded-xl border overflow-hidden flex flex-col justify-between transition-colors ${
                        equipped
                          ? 'border-emerald-600 dark:border-emerald-500 ring-1 ring-emerald-500/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                      }`}
                    >
                      <div>
                        <div className="h-12 w-full" style={{ background: t.bannerStyle }} />
                        <div className="p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {t.name}
                            </p>
                            {equipped && (
                              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {t.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-3.5 pb-3.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewThemeId(t.id)}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || (!unlocked && !canAfford) || equipped}
                          onClick={() =>
                            void handleCosmeticAction('theme', t.id, t.priceCoins, t.name)
                          }
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            equipped
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : unlocked
                              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                              : canAfford
                              ? 'bg-amber-600 text-white hover:bg-amber-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : unlocked
                            ? vipFree && t.priceCoins > 0
                              ? 'Equip (VIP Free)'
                              : 'Equip'
                            : `${t.priceCoins} coins`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'layouts' && (
              <div className="space-y-3">
                {PROFILE_LAYOUTS.map((l) => {
                  const key = `layout:${l.id}`;
                  const unlocked = hasCosmeticUnlocked(profile, key, l.priceCoins);
                  const equipped = (profile.profileLayout || 'classic') === l.id;
                  const canAfford = coinBalance >= l.priceCoins;
                  const isBusy = busyKey === key;

                  return (
                    <div
                      key={l.id}
                      onMouseEnter={() => setPreviewLayoutId(l.id)}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-colors ${
                        equipped
                          ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/15'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {l.name}
                          </p>
                          {equipped && (
                            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{l.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewLayoutId(l.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || (!unlocked && !canAfford) || equipped}
                          onClick={() =>
                            void handleCosmeticAction('layout', l.id, l.priceCoins, l.name)
                          }
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            equipped
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : unlocked
                              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                              : canAfford
                              ? 'bg-amber-600 text-white hover:bg-amber-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : unlocked
                            ? vipFree && l.priceCoins > 0
                              ? 'Equip (VIP Free)'
                              : 'Equip'
                            : `${l.priceCoins} coins`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Live Profile Card Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Live Profile Preview
              </span>
              <span className="font-mono truncate max-w-[180px]">
                {previewTheme.name} · {previewFont.name}
              </span>
            </div>

            <div className={`rounded-2xl border shadow-lg overflow-visible ${previewTheme.surfaceClass}`}>
              <div
                className={`${previewLayout.id === 'gradient-pro' ? 'h-24' : 'h-20'} rounded-t-2xl relative overflow-hidden`}
                style={{ background: previewTheme.bannerStyle }}
              >
                <div
                  className="absolute inset-0 opacity-30 pointer-events-none"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 20% 25%, rgba(255,255,255,0.45), transparent 55%)',
                  }}
                />
              </div>

              <div className="p-5 pt-4 overflow-visible">
                {previewLayout.id === 'gradient-pro' ? (
                  <div className="-mt-14 flex flex-col items-center text-center space-y-3 overflow-visible">
                    <div
                      className="rounded-full p-1 shadow-lg overflow-visible"
                      style={{ backgroundColor: previewTheme.ringColor }}
                    >
                      <Avatar
                        displayName={profile.displayName}
                        color={profile.avatarColor}
                        avatarUrl={profile.avatarDataUrl}
                        decorationId={previewDecorationId}
                        frameId={previewFrameId}
                        size="lg"
                        status={profile.status || 'online'}
                        showStatus
                      />
                    </div>
                    <NameplateWrapper
                      nameplateId={previewNameplateId}
                      className="w-full rounded-xl px-3.5 py-2.5"
                    >
                      <p className="font-display text-lg font-bold flex items-center justify-center gap-1.5 flex-wrap">
                        <StyledName name={profile.displayName} fontId={previewFontId} />
                        <ServerTagBadge tag={profile.equippedServerTag} />
                        <VipBadge profile={profile} showLabel />
                      </p>
                      <p className="text-xs font-mono opacity-75">@{profile.handle}</p>
                    </NameplateWrapper>
                    <p className="text-xs opacity-85">
                      {profile.bio?.trim() || 'Encrypted member on Haven.'}
                    </p>
                  </div>
                ) : previewLayout.id === 'split-showcase' ? (
                  <div className="-mt-12 grid grid-cols-[auto_1fr] gap-4 items-start overflow-visible">
                    <div className="space-y-2.5 overflow-visible">
                      <div className="rounded-full p-1 bg-slate-950/75 inline-block shadow-lg overflow-visible">
                        <Avatar
                          displayName={profile.displayName}
                          color={profile.avatarColor}
                          avatarUrl={profile.avatarDataUrl}
                          decorationId={previewDecorationId}
                          frameId={previewFrameId}
                          size="lg"
                          status={profile.status || 'online'}
                          showStatus
                        />
                      </div>
                      <p className="text-[11px] opacity-85 flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`} />
                        <span>{statusInfo.label}</span>
                      </p>
                    </div>
                    <div className="pt-8 space-y-1.5 min-w-0">
                      <NameplateWrapper
                        nameplateId={previewNameplateId}
                        className="rounded-xl px-2.5 py-1.5"
                      >
                        <p className="font-display text-base font-bold flex items-center gap-1.5 flex-wrap">
                          <StyledName
                            name={profile.displayName}
                            fontId={previewFontId}
                            className="truncate"
                          />
                          <ServerTagBadge tag={profile.equippedServerTag} compact />
                          <VipBadge profile={profile} />
                        </p>
                        <p className="text-xs font-mono opacity-75">@{profile.handle}</p>
                      </NameplateWrapper>
                      <p className="text-xs opacity-90 pt-1">
                        {profile.bio?.trim() || 'Encrypted member on Haven.'}
                      </p>
                    </div>
                  </div>
                ) : previewLayout.id === 'obsidian-bento' ? (
                  <div className="-mt-12 space-y-3 overflow-visible">
                    <div className="flex items-end justify-between gap-2 overflow-visible">
                      <div className="rounded-full p-1 bg-slate-950/75 shadow-lg overflow-visible">
                        <Avatar
                          displayName={profile.displayName}
                          color={profile.avatarColor}
                          avatarUrl={profile.avatarDataUrl}
                          decorationId={previewDecorationId}
                          frameId={previewFrameId}
                          size="lg"
                          status={profile.status || 'online'}
                          showStatus
                        />
                      </div>
                      <span className="text-[11px] font-mono opacity-80">@{profile.handle}</span>
                    </div>
                    <NameplateWrapper
                      nameplateId={previewNameplateId}
                      className="rounded-xl px-3 py-2"
                    >
                      <p className="font-display text-lg font-bold flex items-center gap-1.5 flex-wrap">
                        <StyledName name={profile.displayName} fontId={previewFontId} />
                        <ServerTagBadge tag={profile.equippedServerTag} />
                        <VipBadge profile={profile} showLabel />
                      </p>
                    </NameplateWrapper>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-black/15 dark:bg-white/5 border border-current/10">
                        <p className="text-[10px] opacity-70 uppercase tracking-wider">Status</p>
                        <p className="font-medium truncate mt-0.5">
                          {profile.customStatus || statusInfo.label}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-black/15 dark:bg-white/5 border border-current/10">
                        <p className="text-[10px] opacity-70 uppercase tracking-wider">Coins</p>
                        <p className="font-mono font-semibold mt-0.5 tabular-nums">{coinBalance}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="-mt-12 space-y-3 overflow-visible">
                    <div className="rounded-full p-1 bg-slate-950/75 inline-block shadow-lg overflow-visible">
                      <Avatar
                        displayName={profile.displayName}
                        color={profile.avatarColor}
                        avatarUrl={profile.avatarDataUrl}
                        decorationId={previewDecorationId}
                        frameId={previewFrameId}
                        size="lg"
                        status={profile.status || 'online'}
                        showStatus
                      />
                    </div>
                    <NameplateWrapper
                      nameplateId={previewNameplateId}
                      className="rounded-xl px-3 py-2"
                    >
                      <p className="font-display text-lg font-bold flex items-center gap-1.5 flex-wrap">
                        <StyledName name={profile.displayName} fontId={previewFontId} />
                        <ServerTagBadge tag={profile.equippedServerTag} />
                        <VipBadge profile={profile} showLabel />
                      </p>
                      <p className="text-xs font-mono opacity-75">@{profile.handle}</p>
                    </NameplateWrapper>
                    <p className="text-xs opacity-90">
                      {profile.bio?.trim() || 'Encrypted member on Haven.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-2">
                <span className="opacity-70">Name Font</span>
                <span className="font-semibold truncate">{previewFont.name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-70">Nameplate</span>
                <span className="font-semibold truncate">
                  {previewNameplate ? previewNameplate.name : 'Standard Plate'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Close Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Changes save automatically when you click Equip.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function PaginationBar({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
      <button
        type="button"
        onClick={onPrev}
        disabled={page === 0}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        <span>Prev</span>
      </button>
      <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
        Page {page + 1} / {totalPages}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={page >= totalPages - 1}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
      >
        <span>Next</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
