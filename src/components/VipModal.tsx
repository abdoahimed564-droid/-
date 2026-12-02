import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CreditCard,
  Crown,
  Globe,
  Lock,
  Palette,
  Rocket,
  Sparkles,
  X,
} from 'lucide-react';
import {
  loadSavedCurrency,
  savePreferredCurrency,
  SUPPORTED_CURRENCIES,
} from '../lib/currencies';
import {
  activateVipMembership,
  updateProfileSettings,
  updateVipAccentColor,
} from '../lib/firestoreService';
import type { PublicProfile } from '../types/chat';
import { parseJsonResponse } from '../lib/api';

interface VipPlanOption {
  id: 'monthly' | 'lifetime';
  name: string;
  priceDisplay: string;
  intervalLabel: string;
  amountCents: number;
  currency: string;
  mode: 'subscription' | 'payment';
  description: string;
}

interface VipModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  profile: PublicProfile;
  pendingSessionId?: string | null;
  onClearPendingSession?: () => void;
}

const VIP_ACCENT_COLORS = [
  { label: 'Amber Gold', hex: '#D97706' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Royal Indigo', hex: '#4F46E5' },
  { label: 'Crimson', hex: '#E11D48' },
  { label: 'Ocean Cyan', hex: '#0284C7' },
  { label: 'Slate Obsidian', hex: '#0F172A' },
];

export const PENDING_VIP_SESSION_STORAGE_KEY = 'haven_pending_vip_session';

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

export function VipModal({
  open,
  onClose,
  user,
  profile,
  pendingSessionId,
  onClearPendingSession,
}: VipModalProps) {
  const [currency, setCurrency] = useState<string>(
    () => profile.preferredCurrency || loadSavedCurrency()
  );
  const [plans, setPlans] = useState<VipPlanOption[]>([
    {
      id: 'monthly',
      name: 'Haven VIP Monthly',
      priceDisplay: '$4.99',
      intervalLabel: 'per month',
      amountCents: 499,
      currency: 'usd',
      mode: 'subscription',
      description:
        'VIP Crown badge, +3 Free Server Boosts, and all 500+ decorations, frames, fonts & nameplates unlocked free.',
    },
    {
      id: 'lifetime',
      name: 'Haven VIP Lifetime',
      priceDisplay: '$24.99',
      intervalLabel: 'one-time',
      amountCents: 2499,
      currency: 'usd',
      mode: 'payment',
      description:
        'Permanent VIP Crown badge, +3 Free Server Boosts, and every decoration, frame, font, theme & layout unlocked free.',
    },
  ]);

  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'lifetime'>('lifetime');
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [cardholderName, setCardholderName] = useState(profile.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savingAccent, setSavingAccent] = useState(false);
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
    setError(null);
    setShowPurchaseForm(!profile.isVip);
    void fetch(`/api/vip/plans?currency=${encodeURIComponent(currency)}`)
      .then((res) => parseJsonResponse<{ plans?: VipPlanOption[] }>(res))
      .then((data) => {
        if (Array.isArray(data.plans) && data.plans.length > 0) {
          setPlans(data.plans);
        }
      })
      .catch(() => {});
  }, [open, currency, profile.isVip]);

  // If returning from hosted Stripe session link, auto-verify once
  useEffect(() => {
    if (!open || !pendingSessionId) return;
    void (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/vip/verify-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Firebase-Auth': idToken,
          },
          body: JSON.stringify({ sessionId: pendingSessionId }),
        });
        const data = await parseJsonResponse<{
          verified?: boolean;
          vipTier?: 'monthly' | 'lifetime';
          sessionId?: string;
        }>(res);
        if (res.ok && data.verified && data.vipTier && data.sessionId) {
          const totalFree = await activateVipMembership(
            profile.uid,
            data.vipTier,
            data.sessionId,
            profile.vipAccentColor || '#D97706'
          );
          window.localStorage.removeItem(PENDING_VIP_SESSION_STORAGE_KEY);
          onClearPendingSession?.();
          setFeedback(
            `VIP activated and +3 Free Server Boosts added (${totalFree} available)!`
          );
        }
      } catch {
        // Ignore if session isn't paid yet
      }
    })();
  }, [open, pendingSessionId, profile.uid, profile.vipAccentColor, user, onClearPendingSession]);

  if (!open) return null;

  const activePlan = plans.find((p) => p.id === selectedPlan) || plans[1];
  const cardBrand = detectBrandLabel(cardNumber);
  const freeBoosts = profile.freeBoosts ?? 0;

  const handleCurrencyChange = (nextCode: string) => {
    const clean = savePreferredCurrency(nextCode);
    setCurrency(clean);
    void updateProfileSettings(profile.uid, { preferredCurrency: clean }).catch(() => {});
  };

  const handleCardPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/vip/purchase-card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Firebase-Auth': idToken,
        },
        body: JSON.stringify({
          planId: selectedPlan,
          currency,
          cardholderName,
          cardNumber,
          expiry,
          cvc,
        }),
      });

      const data = await parseJsonResponse<{
        verified?: boolean;
        vipTier?: 'monthly' | 'lifetime';
        sessionId?: string;
        cardBrand?: string;
        cardLast4?: string;
        currency?: string;
        amountDisplay?: string;
        message?: string;
      }>(res);

      if (!res.ok || !data.verified || !data.vipTier || !data.sessionId) {
        throw new Error(data.message || 'Card payment could not be completed.');
      }

      const nextFreeBoosts = await activateVipMembership(
        profile.uid,
        data.vipTier,
        data.sessionId,
        profile.vipAccentColor || '#D97706'
      );

      setCardNumber('');
      setExpiry('');
      setCvc('');
      setShowPurchaseForm(false);
      setFeedback(
        `Purchased ${data.vipTier === 'lifetime' ? 'Lifetime' : 'Monthly'} VIP (${data.amountDisplay} ${data.currency || currency}) with ${data.cardBrand} •••• ${data.cardLast4} — +3 Free Server Boosts added (${nextFreeBoosts} total)!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process card purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectAccent = async (hex: string) => {
    setSavingAccent(true);
    setError(null);
    try {
      await updateVipAccentColor(profile.uid, hex);
      setFeedback('VIP crown & profile accent updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update VIP accent.');
    } finally {
      setSavingAccent(false);
    }
  };

  const checkoutSection = (
    <>
      {/* Currency Selector */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-emerald-600" />
          <span>Currency</span>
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

      {/* Plan Selector */}
      <div className="grid sm:grid-cols-2 gap-3">
        {plans.map((plan) => {
          const selected = selectedPlan === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlan(plan.id)}
              className={`p-4 rounded-2xl border text-left transition-all space-y-2 ${
                selected
                  ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/25 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{plan.id === 'lifetime' ? 'Lifetime VIP' : 'Monthly VIP'}</span>
                </span>
                <span className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {plan.priceDisplay}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {plan.intervalLabel}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-fuchsia-100 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 text-[10px] font-semibold">
                  <Rocket className="w-3 h-3" />
                  <span>+3 Free Boosts</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                {plan.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Direct Visa / Card Checkout Form */}
      <form
        onSubmit={handleCardPurchase}
        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Card Details ({currency})</span>
          </span>
          <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
            {cardBrand}
          </span>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="vip-card-name"
            className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
          >
            Name on card
          </label>
          <input
            id="vip-card-name"
            type="text"
            value={cardholderName}
            onChange={(e) => setCardholderName(e.target.value)}
            placeholder="Full name"
            required
            maxLength={80}
            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="vip-card-number"
            className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
          >
            Visa / Card number
          </label>
          <input
            id="vip-card-number"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            placeholder="4532 0000 0000 0000"
            required
            className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="vip-card-expiry"
              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
            >
              Expiry (MM/YY)
            </label>
            <input
              id="vip-card-expiry"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              placeholder="12/28"
              required
              maxLength={5}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="vip-card-cvc"
              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
            >
              CVC
            </label>
            <input
              id="vip-card-cvc"
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              value={cvc}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="123"
              required
              maxLength={4}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors shadow-sm"
        >
          <Crown className="w-4 h-4" />
          <span>
            {submitting
              ? 'Processing payment...'
              : `Pay ${activePlan.priceDisplay} (${currency}) & Get +3 Free Boosts`}
          </span>
        </button>
      </form>
    </>
  );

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
        aria-label="Haven VIP Membership"
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
          style={{
            background:
              'linear-gradient(120deg, rgba(245,158,11,0.12) 0%, rgba(217,70,239,0.08) 55%, transparent 100%)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Crown
                className="w-5 h-5"
                style={{ color: profile.vipAccentColor || '#D97706' }}
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                Haven VIP Membership
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Every VIP purchase or grant gives +3 Free Server Boosts &amp; unlocks 500+ styles
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close VIP modal"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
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

          {/* Free Server Boosts Wallet Callout */}
          <div className="p-4 rounded-2xl border border-fuchsia-200/80 dark:border-fuchsia-900/50 bg-gradient-to-r from-fuchsia-50/80 via-amber-50/50 to-indigo-50/70 dark:from-fuchsia-950/30 dark:via-amber-950/15 dark:to-indigo-950/25 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Rocket className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  +3 Free Server Boosts Included
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  Boost any joined server for free whenever you purchase or receive VIP.
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                Available
              </p>
              <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {freeBoosts}
              </p>
            </div>
          </div>

          {profile.isVip ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {profile.vipTier === 'lifetime' ? 'Lifetime VIP Active' : 'Monthly VIP Active'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Your VIP crown badge, custom accents, and all 500+ decorations, frames,
                      nameplates, fonts, themes, and layouts are unlocked free.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  <span>VIP Crown &amp; Profile Accent</span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {VIP_ACCENT_COLORS.map((color) => {
                    const active = (profile.vipAccentColor || '#D97706') === color.hex;
                    return (
                      <button
                        key={color.hex}
                        type="button"
                        disabled={savingAccent}
                        onClick={() => void handleSelectAccent(color.hex)}
                        className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                          active
                            ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span className="truncate">{color.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Want +3 more Free Server Boosts or Lifetime upgrade?
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPurchaseForm((v) => !v)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {showPurchaseForm ? 'Hide Checkout' : 'Buy VIP (+3 Boosts)'}
                  </button>
                </div>
                {showPurchaseForm && <div className="space-y-4 pt-1">{checkoutSection}</div>}
              </div>
            </div>
          ) : (
            checkoutSection
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Card numbers are validated over HTTPS and never stored in Haven.</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
