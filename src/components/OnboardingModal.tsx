import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, Lock, Sparkles } from 'lucide-react';
import { generateIdentityKeyPair } from '../lib/crypto';
import {
  checkHandleAvailable,
  createUserProfileAndVault,
  isValidHandleFormat,
  rotatePublicKey,
  sanitizeHandle,
} from '../lib/firestoreService';
import { saveLocalIdentity } from '../lib/keystore';
import type { LocalIdentity, PrivateVault, PublicProfile } from '../types/chat';

interface OnboardingModalProps {
  user: User;
  existingProfile: PublicProfile | null;
  existingVault: PrivateVault | null;
  onComplete: (identity: LocalIdentity) => void;
  onSignOut: () => void;
}

function formatOnboardingError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as { error?: string; path?: string };
    if (parsed.error) {
      return `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
    }
  } catch {
    // Plain error message
  }
  return err.message || fallback;
}

export function OnboardingModal({
  user,
  existingProfile,
  onComplete,
  onSignOut,
}: OnboardingModalProps) {
  const defaultHandle = sanitizeHandle(
    user.displayName || user.email?.split('@')[0] || `user_${user.uid.slice(0, 6)}`
  );

  const [displayName, setDisplayName] = useState(user.displayName || 'Haven Member');
  const [handle, setHandle] = useState(
    defaultHandle.length >= 3 ? defaultHandle : `user_${user.uid.slice(0, 6).toLowerCase()}`
  );
  const [discoverable, setDiscoverable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateNewAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanHandle = sanitizeHandle(handle);
    if (!isValidHandleFormat(cleanHandle)) {
      setError('Handle must be 3–24 lowercase letters, numbers, or underscores.');
      return;
    }
    if (!displayName.trim()) {
      setError('Please enter a display name.');
      return;
    }

    setSubmitting(true);
    try {
      const available = await checkHandleAvailable(cleanHandle);
      if (!available) {
        setError(`@${cleanHandle} is already taken. Try another handle.`);
        setSubmitting(false);
        return;
      }

      const identity = await generateIdentityKeyPair(user.uid);
      await saveLocalIdentity(identity);
      await createUserProfileAndVault(user, identity, displayName, cleanHandle, discoverable);
      onComplete(identity);
    } catch (err) {
      setError(formatOnboardingError(err, 'Unable to finish profile setup.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickContinue = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const identity = await generateIdentityKeyPair(user.uid);
      await saveLocalIdentity(identity);
      await rotatePublicKey(user.uid, identity);
      onComplete(identity);
    } catch (err) {
      setError(formatOnboardingError(err, 'Unable to open Haven.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Returning profile fallback (if auto-init didn't run)
  if (existingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Welcome back, {existingProfile.displayName}
            </h1>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              @{existingProfile.handle}
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleQuickContinue()}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
          >
            <span>{submitting ? 'Entering Haven...' : 'Continue to Haven'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // First-time onboarding (clean 1-step profile setup)
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            <span>Welcome to Haven</span>
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Pick your name &amp; @handle
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Your chats, servers, and calls are automatically encrypted end-to-end—no manual key
            setup needed.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateNewAccount} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Display name
            </label>
            <input
              id="onboarding-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={64}
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-handle"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Username handle
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-mono">
                @
              </span>
              <input
                id="onboarding-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(sanitizeHandle(e.target.value))}
                maxLength={24}
                required
                className="w-full pl-8 pr-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer">
            <input
              type="checkbox"
              checked={discoverable}
              onChange={(e) => setDiscoverable(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="block text-slate-900 dark:text-white font-medium">
                Let friends find me in the directory
              </strong>
              Turn this off to stay private—people will need your exact @handle to message you.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? 'Setting up Haven...' : 'Enter Haven'}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>Privacy protected by default</span>
          <button
            type="button"
            onClick={onSignOut}
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
