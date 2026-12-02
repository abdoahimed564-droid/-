import { Check, Lock, ShieldAlert, ShieldCheck, Timer, X } from 'lucide-react';
import { computeSafetyNumber, formatFingerprintBlocks } from '../lib/crypto';
import { DISAPPEAR_OPTIONS, type Conversation, type PublicProfile } from '../types/chat';

interface VerificationDrawerProps {
  open: boolean;
  onClose: () => void;
  myProfile: PublicProfile;
  partner: PublicProfile | null;
  conversation: Conversation;
  isSelf: boolean;
  isVerified: boolean;
  verifiedFingerprint: string | null;
  onToggleVerified: () => Promise<void>;
  onChangeTimer: (seconds: 0 | 30 | 300 | 3600 | 86400) => Promise<void>;
}

export function VerificationDrawer({
  open,
  onClose,
  myProfile,
  partner,
  conversation,
  isSelf,
  isVerified,
  verifiedFingerprint,
  onToggleVerified,
  onChangeTimer,
}: VerificationDrawerProps) {
  if (!open) return null;

  const peerFp = partner?.keyFingerprint || myProfile.keyFingerprint;
  const safetyBlocks = computeSafetyNumber(myProfile.keyFingerprint, peerFp);
  const keyChanged =
    !isSelf &&
    verifiedFingerprint !== null &&
    partner &&
    verifiedFingerprint !== partner.keyFingerprint;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/30 backdrop-blur-[1px]">
      <div
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
        role="dialog"
        aria-label="Encryption and privacy details"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Encryption &amp; Privacy
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {keyChanged && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
              <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-semibold">Contact key changed</p>
                <p className="leading-relaxed">
                  @{partner?.handle} generated or restored a new keypair. Re-verify the safety
                  number below before sharing sensitive details.
                </p>
              </div>
            </div>
          )}

          {/* Disappearing Messages Setting */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Timer className="w-4 h-4 text-slate-500" />
              <span>Disappearing Messages</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              New messages sent in this thread automatically expire after the selected window.
            </p>
            <div className="grid grid-cols-5 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {DISAPPEAR_OPTIONS.map((opt) => {
                const active = conversation.disappearingSeconds === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => void onChangeTimer(opt.value)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Safety Number */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>60-Digit Safety Number</span>
              </div>
              {isVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Compare this 60-digit number with{' '}
              {isSelf ? 'your own backup record' : `@${partner?.handle}`} on a voice call or in
              person to confirm there is no interception.
            </p>

            <div className="grid grid-cols-4 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs tabular-nums text-center text-slate-800 dark:text-slate-200">
              {safetyBlocks.map((block, i) => (
                <span key={i} className="py-1">
                  {block}
                </span>
              ))}
            </div>

            {!isSelf && partner && (
              <button
                type="button"
                onClick={() => void onToggleVerified()}
                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors ${
                  isVerified
                    ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {isVerified ? 'Clear verification mark' : 'Mark safety number as verified'}
                </span>
              </button>
            )}
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Public Key Fingerprints */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
              ECDH P-256 Fingerprints
            </h4>

            <div className="space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your key (@{myProfile.handle})
              </p>
              <p className="font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                {formatFingerprintBlocks(myProfile.keyFingerprint).join(' ')}
              </p>
            </div>

            {!isSelf && partner && (
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Contact key (@{partner.handle})
                </p>
                <p className="font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                  {formatFingerprintBlocks(partner.keyFingerprint).join(' ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
