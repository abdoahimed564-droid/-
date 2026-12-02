import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CreditCard,
  Crown,
  Globe,
  Lock,
  Rocket,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { ServerTagBadge, ServerTagGlyph, SERVER_TAG_ICONS } from './ServerTagBadge';
import {
  loadSavedCurrency,
  savePreferredCurrency,
  SUPPORTED_CURRENCIES,
} from '../lib/currencies';
import {
  applyFreeVipServerBoost,
  applyServerBoost,
  equipServerTag,
  subscribeServerBoosts,
  updateProfileSettings,
  updateServerTagSettings,
} from '../lib/firestoreService';
import type {
  PublicProfile,
  Server,
  ServerBoost,
  ServerTagIconId,
} from '../types/chat';
import { parseJsonResponse } from '../lib/api';

interface BoostPackOption {
  id: 'boost_1' | 'boost_2' | 'boost_5';
  name: string;
  boostAmount: number;
  usdCents: number;
  currency: string;
  unitAmount: number;
  priceDisplay: string;
  description: string;
}

interface ServerBoostModalProps {
  open: boolean;
  initialTab?: 'boost' | 'tag';
  onClose: () => void;
  onOpenVip?: () => void;
  user: User;
  profile: PublicProfile;
  server: Server;
  profilesByUid: Record<string, PublicProfile>;
}

const TAG_COLORS = [
  '#10B981',
  '#F59E0B',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#EF4444',
  '#06B6D4',
  '#64748B',
];

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function detectBrandLabel(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (d.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return 'MASTERCARD';
  if (/^3[47]/.test(d)) return 'AMEX';
  return 'CARD';
}

export function getServerBoostLevel(boostCount = 0): {
  level: 0 | 1 | 2 | 3;
  nextTarget: number;
} {
  if (boostCount >= 10) return { level: 3, nextTarget: 10 };
  if (boostCount >= 5) return { level: 2, nextTarget: 10 };
  if (boostCount >= 2) return { level: 1, nextTarget: 5 };
  return { level: 0, nextTarget: 2 };
}

export function ServerBoostModal({
  open,
  initialTab = 'boost',
  onClose,
  onOpenVip,
  user,
  profile,
  server,
  profilesByUid,
}: ServerBoostModalProps) {
  const isOwner = server.ownerId === profile.uid;
  const [tab, setTab] = useState<'boost' | 'tag'>(initialTab);

  // Currency & Boost state
  const [currency, setCurrency] = useState<string>(
    () => profile.preferredCurrency || loadSavedCurrency()
  );
  const [packs, setPacks] = useState<BoostPackOption[]>([
    {
      id: 'boost_1',
      name: '1 Server Boost',
      boostAmount: 1,
      usdCents: 299,
      currency: 'USD',
      unitAmount: 299,
      priceDisplay: '$2.99',
      description: 'Add +1 boost toward Level 1–3 perks.',
    },
    {
      id: 'boost_2',
      name: '2 Server Boosts',
      boostAmount: 2,
      usdCents: 549,
      currency: 'USD',
      unitAmount: 549,
      priceDisplay: '$5.49',
      description: 'Reach Server Level 1 immediately.',
    },
    {
      id: 'boost_5',
      name: '5 Server Boosts',
      boostAmount: 5,
      usdCents: 1299,
      currency: 'USD',
      unitAmount: 1299,
      priceDisplay: '$12.99',
      description: 'Unlock Server Level 2 immediately.',
    },
  ]);
  const [selectedPack, setSelectedPack] = useState<'boost_1' | 'boost_2' | 'boost_5'>('boost_2');
  const [cardholderName, setCardholderName] = useState(profile.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [redeemingFree, setRedeemingFree] = useState(false);
  const [boosts, setBoosts] = useState<ServerBoost[]>([]);

  // Server Tag editor state
  const [tagLabel, setTagLabel] = useState(server.serverTag?.label || '');
  const [tagIcon, setTagIcon] = useState<ServerTagIconId>(server.serverTag?.icon || 'zap');
  const [tagColor, setTagColor] = useState(server.serverTag?.color || TAG_COLORS[0]);
  const [savingTag, setSavingTag] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setTagLabel(server.serverTag?.label || '');
    setTagIcon(server.serverTag?.icon || 'zap');
    setTagColor(server.serverTag?.color || TAG_COLORS[0]);
    setFeedback(null);
    setError(null);
  }, [open, initialTab, server.id, server.serverTag]);

  useEffect(() => {
    if (!open) return;
    const unsub = subscribeServerBoosts(server.id, setBoosts);
    return () => unsub();
  }, [open, server.id]);

  useEffect(() => {
    if (!open) return;
    void fetch(`/api/server/boost-plans?currency=${encodeURIComponent(currency)}`)
      .then((res) => parseJsonResponse<{ packs?: BoostPackOption[] }>(res))
      .then((data) => {
        if (Array.isArray(data.packs) && data.packs.length > 0) {
          setPacks(data.packs);
        }
      })
      .catch(() => {});
  }, [open, currency]);

  if (!open) return null;

  const boostCount = server.boostCount ?? 0;
  const freeBoosts = profile.freeBoosts ?? 0;
  const batchFreeAmount = Math.min(3, freeBoosts);
  const { level, nextTarget } = getServerBoostLevel(boostCount);
  const activePack = packs.find((p) => p.id === selectedPack) || packs[0];
  const progressPct = Math.min(100, Math.round((boostCount / nextTarget) * 100));
  const hasThisTagEquipped = profile.equippedServerTag?.serverId === server.id;

  const handleCurrencyChange = (nextCode: string) => {
    const clean = savePreferredCurrency(nextCode);
    setCurrency(clean);
    void updateProfileSettings(profile.uid, { preferredCurrency: clean }).catch(() => {});
  };

  const handleUseFreeBoost = async (amount: number) => {
    setError(null);
    setFeedback(null);
    setRedeemingFree(true);
    try {
      const remaining = await applyFreeVipServerBoost(server.id, profile.uid, amount);
      setFeedback(
        `Applied +${amount} Free VIP ${amount === 1 ? 'Boost' : 'Boosts'} to ${server.name}! (${remaining} free ${remaining === 1 ? 'boost' : 'boosts'} left)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply free VIP server boost.');
    } finally {
      setRedeemingFree(false);
    }
  };

  const handleBoostPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/server/boost-card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Firebase-Auth': idToken,
        },
        body: JSON.stringify({
          serverId: server.id,
          packId: selectedPack,
          currency,
          cardholderName,
          cardNumber,
          expiry,
          cvc,
        }),
      });

      const data = await parseJsonResponse<{
        verified?: boolean;
        boostAmount?: number;
        sessionId?: string;
        currency?: string;
        amountDisplay?: string;
        cardBrand?: string;
        cardLast4?: string;
        message?: string;
      }>(res);

      if (!res.ok || !data.verified || !data.sessionId || !data.boostAmount) {
        throw new Error(data.message || 'Server boost payment failed.');
      }

      await applyServerBoost(
        server.id,
        profile.uid,
        data.boostAmount,
        data.currency || currency,
        data.amountDisplay || activePack.priceDisplay,
        data.sessionId
      );

      setCardNumber('');
      setExpiry('');
      setCvc('');
      setFeedback(
        `Boosted ${server.name} by +${data.boostAmount} (${data.amountDisplay}) with ${data.cardBrand} •••• ${data.cardLast4}!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete server boost.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveServerTag = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSavingTag(true);
    try {
      const cleanLabel = tagLabel.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      await updateServerTagSettings(server.id, {
        label: cleanLabel,
        icon: tagIcon,
        color: tagColor,
      });
      if (hasThisTagEquipped) {
        await equipServerTag(profile.uid, {
          serverId: server.id,
          label: cleanLabel,
          icon: tagIcon,
          color: tagColor,
        });
      }
      setFeedback(`Server Tag [${cleanLabel}] saved for ${server.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save server tag.');
    } finally {
      setSavingTag(false);
    }
  };

  const handleToggleEquipTag = async () => {
    if (!server.serverTag) return;
    setError(null);
    setFeedback(null);
    setSavingTag(true);
    try {
      if (hasThisTagEquipped) {
        await equipServerTag(profile.uid, null);
        setFeedback('Server Tag removed from your profile.');
      } else {
        await equipServerTag(profile.uid, {
          serverId: server.id,
          ...server.serverTag,
        });
        setFeedback(`Equipped [${server.serverTag.label}] next to your name!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your server tag.');
    } finally {
      setSavingTag(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-label={`${server.name} Boost and Server Tag`}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
          style={{
            background:
              'linear-gradient(120deg, rgba(217,70,239,0.12) 0%, rgba(99,102,241,0.08) 55%, transparent 100%)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 flex items-center justify-center shrink-0">
              <Rocket className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                {server.name} · Level {level}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {boostCount} {boostCount === 1 ? 'boost' : 'boosts'} active
                {server.serverTag ? ` · Tag [${server.serverTag.label}]` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTab('boost')}
              className={`py-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'boost'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Rocket className="w-3.5 h-3.5 text-fuchsia-500" />
              <span>Boost Server</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('tag')}
              className={`py-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'tag'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Tag className="w-3.5 h-3.5 text-emerald-500" />
              <span>Server Tag</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {feedback && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
              {feedback}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          {tab === 'boost' ? (
            <>
              {/* Free VIP Boosts Wallet */}
              <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-gradient-to-r from-amber-50/90 via-fuchsia-50/50 to-white dark:from-amber-950/30 dark:via-fuchsia-950/20 dark:to-slate-900 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Free VIP Server Boosts: {freeBoosts} available
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {freeBoosts > 0
                          ? 'Redeem your free VIP boosts below with $0 checkout.'
                          : 'Every VIP purchase or grant gives +3 free server boosts.'}
                      </p>
                    </div>
                  </div>
                </div>

                {freeBoosts > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={redeemingFree}
                      onClick={() => void handleUseFreeBoost(1)}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>{redeemingFree ? 'Applying...' : 'Use 1 Free Boost'}</span>
                    </button>
                    {batchFreeAmount > 1 && (
                      <button
                        type="button"
                        disabled={redeemingFree}
                        onClick={() => void handleUseFreeBoost(batchFreeAmount)}
                        className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-fuchsia-600 text-white text-xs font-semibold hover:bg-fuchsia-500 disabled:opacity-50 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Use {batchFreeAmount} Free Boosts</span>
                      </button>
                    )}
                  </div>
                ) : (
                  onOpenVip && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVip();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>Get VIP (+3 Free Server Boosts)</span>
                    </button>
                  )
                )}
              </div>

              {/* Boost Progress Card */}
              <div className="p-4 rounded-2xl border border-fuchsia-200/80 dark:border-fuchsia-900/50 bg-gradient-to-r from-fuchsia-50/70 to-indigo-50/60 dark:from-fuchsia-950/25 dark:to-indigo-950/20 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-fuchsia-800 dark:text-fuchsia-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {level === 3
                        ? 'Max Boost Level 3 Unlocked'
                        : `Level ${level} · ${boostCount}/${nextTarget} boosts to Level ${level + 1}`}
                    </span>
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">{progressPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-indigo-500 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <div className={level >= 1 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                    Lv1 (2): Boost Badge
                  </div>
                  <div className={level >= 2 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                    Lv2 (5): HD Stream Perks
                  </div>
                  <div className={level >= 3 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                    Lv3 (10): Crown Aura
                  </div>
                </div>
              </div>

              {/* Currency Switcher */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Payment Currency</span>
                </span>
                <select
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value)}
                  aria-label="Select payment currency"
                  className="px-3 py-1.5 text-xs font-mono font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol.trim()}) · {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Boost Pack Selector */}
              <div className="grid sm:grid-cols-3 gap-2.5">
                {packs.map((pack) => {
                  const selected = selectedPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedPack(pack.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all space-y-1 ${
                        selected
                          ? 'border-fuchsia-600 bg-fuchsia-50/50 dark:bg-fuchsia-950/25 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {pack.name}
                      </p>
                      <p className="font-display text-base font-bold text-fuchsia-700 dark:text-fuchsia-300 tabular-nums">
                        {pack.priceDisplay}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {pack.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Visa / Card Checkout */}
              <form
                onSubmit={handleBoostPurchase}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                    <span>Card Checkout ({currency})</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {detectBrandLabel(cardNumber)}
                  </span>
                </div>

                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  placeholder="Name on card"
                  required
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-fuchsia-500"
                />

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4532 0000 0000 0000"
                  required
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-fuchsia-500"
                />

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    placeholder="MM/YY"
                    required
                    maxLength={5}
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-fuchsia-500"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="CVC"
                    required
                    maxLength={4}
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-fuchsia-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl bg-fuchsia-600 text-white hover:bg-fuchsia-500 disabled:opacity-50 transition-colors"
                >
                  <Rocket className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Boosting server...'
                      : `Boost ${server.name} (${activePack.priceDisplay})`}
                  </span>
                </button>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>Card details are validated over HTTPS and never stored.</span>
                </p>
              </form>

              {/* Recent Boosters */}
              {boosts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Recent Server Boosts
                  </p>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    {boosts.slice(0, 5).map((b) => {
                      const booster = profilesByUid[b.uid];
                      const isVipFree = b.currency === 'VIP';
                      return (
                        <div
                          key={b.id}
                          className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white dark:bg-slate-900"
                        >
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {booster?.displayName || 'Member'} boosted +{b.boostAmount}
                          </span>
                          <span
                            className={`font-mono text-[11px] ${
                              isVipFree
                                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {isVipFree ? 'VIP Free Perk' : `${b.amountDisplay} (${b.currency})`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-5">
              {/* Member Adopt Tag Card */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Your Profile Server Tag
                  </p>
                  {server.serverTag ? (
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>Preview:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {profile.displayName}
                      </span>
                      <ServerTagBadge tag={server.serverTag} />
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      This server hasn&apos;t set a server tag yet.
                    </p>
                  )}
                </div>

                {server.serverTag && (
                  <button
                    type="button"
                    disabled={savingTag}
                    onClick={() => void handleToggleEquipTag()}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
                      hasThisTagEquipped
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                    }`}
                  >
                    {hasThisTagEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Equipped (Click to remove)</span>
                      </>
                    ) : (
                      <span>Wear [{server.serverTag.label}] Tag</span>
                    )}
                  </button>
                )}
              </div>

              {/* Owner Tag Editor */}
              {isOwner ? (
                <form
                  onSubmit={handleSaveServerTag}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Configure Server Tag (Owner)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Members can equip this 2–5 character guild tag next to their names everywhere.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="server-tag-label"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Tag Text (2–5 letters or numbers)
                    </label>
                    <input
                      id="server-tag-label"
                      type="text"
                      value={tagLabel}
                      onChange={(e) =>
                        setTagLabel(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))
                      }
                      placeholder="APEX"
                      minLength={2}
                      maxLength={5}
                      required
                      className="w-full px-3.5 py-2 text-sm font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Tag Icon
                    </span>
                    <div className="grid grid-cols-6 gap-2">
                      {SERVER_TAG_ICONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTagIcon(opt.id)}
                          title={opt.label}
                          className={`p-2.5 rounded-xl border flex items-center justify-center transition-colors ${
                            tagIcon === opt.id
                              ? 'border-slate-900 dark:border-emerald-400 bg-slate-100 dark:bg-slate-800'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <ServerTagGlyph icon={opt.id} color={tagColor} className="w-4 h-4" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Tag Color
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {TAG_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTagColor(c)}
                          style={{ backgroundColor: c }}
                          aria-label={`Select color ${c}`}
                          className={`w-7 h-7 rounded-full transition-transform ${
                            tagColor === c
                              ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 scale-110'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>Preview:</span>
                      <ServerTagBadge
                        tag={{
                          label: tagLabel.length >= 2 ? tagLabel : 'TAG',
                          icon: tagIcon,
                          color: tagColor,
                        }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingTag || tagLabel.trim().length < 2}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {savingTag ? 'Saving...' : 'Save Server Tag'}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only the server owner can change the server&apos;s tag design. Once set, any member can wear it next to their name!
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
