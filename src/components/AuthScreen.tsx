import { useRef, useState } from 'react';
import { ArrowRight, ExternalLink, KeyRound, Lock, Radio, ShieldCheck, UserRound, Users, Video } from 'lucide-react';
import type { SiteConfig } from '../types/chat';
import type { SiteBuilderData } from '../lib/siteBuilderTypes';
import { CustomSiteElementsOverlay } from './CustomSiteElementsOverlay';

interface AuthScreenProps {
  onSignIn: (displayName: string) => void | Promise<void>;
  onGoogleFallback?: (displayName: string) => void | Promise<void>;
  signingIn: boolean;
  authError: string | null;
  anonymousProviderDisabled?: boolean;
  firebaseProjectId?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSetTheme?: (theme: 'dark' | 'light') => void;
  siteConfig?: SiteConfig | null;
  builderData?: SiteBuilderData;
  isBuilderPreview?: boolean;
}

export function AuthScreen({
  onSignIn,
  onGoogleFallback,
  signingIn,
  authError,
  anonymousProviderDisabled = false,
  firebaseProjectId,
  theme,
  onToggleTheme,
  onSetTheme,
  siteConfig,
  builderData,
  isBuilderPreview = false,
}: AuthScreenProps) {
  const [nameInput, setNameInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const brandName =
    builderData?.titles.brandName?.trim() || siteConfig?.siteName?.trim() || 'Haven';
  const landingBadge =
    builderData?.titles.landingBadge?.trim() || 'Encrypted spaces, voice & video';
  const landingHeadline =
    builderData?.titles.landingHeadline?.trim() || 'Your private Discord, sealed end-to-end.';
  const landingSubtitle =
    builderData?.titles.landingSubtitle?.trim() ||
    'Text friends directly, build encrypted servers with text and voice rooms, share your screen in live streams, customize animated profile styles, and boost communities together.';
  const landingCta =
    builderData?.titles.landingCta?.trim() || `Enter ${brandName}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean) {
      setLocalError('Please enter your name to sign in.');
      inputRef.current?.focus();
      return;
    }
    setLocalError(null);
    void onSignIn(clean);
  };

  const displayError = localError || authError;
  const authProvidersUrl = firebaseProjectId
    ? `https://console.firebase.google.com/project/${encodeURIComponent(firebaseProjectId)}/authentication/providers`
    : 'https://console.firebase.google.com/';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 relative overflow-hidden">
      {siteConfig?.customCss && (
        <style id="haven-admin-custom-css">{siteConfig.customCss}</style>
      )}
      {siteConfig?.announcement?.trim() && (
        <div
          id="haven-announcement-bar"
          className="relative z-20 w-full px-4 py-1.5 bg-emerald-600 text-white text-xs font-medium text-center shrink-0"
        >
          {siteConfig.announcement}
        </div>
      )}
      <div
        className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 20%, rgba(16,185,129,0.14), transparent 42%), radial-gradient(circle at 82% 75%, rgba(99,102,241,0.12), transparent 44%)',
        }}
      />

      {/* 3-zone Top Bar Contract */}
      <header className="relative z-10 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>{brandName}</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a
              href="#spaces"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Servers
            </a>
            <a
              href="#calls"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Video &amp; Streams
            </a>
            <a
              href="#privacy"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Encryption
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (nameInput.trim()) {
                  void onSignIn(nameInput.trim());
                } else {
                  inputRef.current?.focus();
                }
              }}
              disabled={signingIn}
              className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1 flex flex-col justify-center">
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-16 lg:py-24 grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Lock className="w-3.5 h-3.5" />
              <span>{landingBadge}</span>
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] max-w-xl [text-wrap:balance]">
              {landingHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {landingSubtitle}
            </p>

            {displayError && (
              <div
                role="alert"
                className="max-w-xl rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 space-y-2.5"
              >
                <p>{displayError}</p>
                {anonymousProviderDisabled && !localError && (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    {onGoogleFallback && (
                      <button
                        type="button"
                        disabled={signingIn}
                        onClick={() => void onGoogleFallback(nameInput.trim())}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-900 text-white hover:bg-rose-800 dark:bg-rose-700 dark:hover:bg-rose-600 disabled:opacity-50 transition-colors"
                      >
                        <span>Continue with Google (use this name)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <a
                      href={authProvidersUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2 text-rose-900 dark:text-rose-100 hover:opacity-80"
                    >
                      <span>Open Firebase Sign-in Methods</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="pt-2 max-w-md space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <UserRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    maxLength={64}
                    autoFocus
                    placeholder="Enter your name"
                    aria-label="Your name"
                    className="w-full pl-10 pr-4 py-3.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 shadow-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-6 py-3.5 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 shadow-md"
                >
                  <span>{signingIn ? 'Entering...' : landingCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <span className="block text-xs font-mono text-slate-500 dark:text-slate-400">
                Name-only sign in · ECDH P-256 · AES-256-GCM · WebRTC
              </span>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Built for private communities
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Every DM, server channel, and stream stays under your control.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div id="spaces" className="py-4 first:pt-0 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-300">
                  <Users className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    01. Encrypted Servers &amp; Guild Tags
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Create servers with instant name-slug invites, animated avatar cosmetics, custom
                    fonts, server boosts, and tags.
                  </p>
                </div>
              </div>

              <div id="calls" className="py-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-300">
                  <Video className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    02. Live Video Calls &amp; Screen Streaming
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Start peer-to-peer WebRTC camera calls and broadcast your screen directly inside
                    DMs or server voice rooms.
                  </p>
                </div>
              </div>

              <div id="privacy" className="py-4 last:pb-0 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    03. Zero-Knowledge Key Vault
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Verify 60-digit safety numbers, set disappearing message timers, and lock your
                    screen instantly with Ctrl/Cmd + L.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                P2P WebRTC · Disappearing timers
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <KeyRound className="w-3 h-3" />
                P-256 / GCM
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3 h-3" />
            {brandName} · {landingBadge}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[36px] inline-flex items-center hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
          </button>
        </div>
      </footer>

      {builderData && !isBuilderPreview && (
        <CustomSiteElementsOverlay
          builderData={builderData}
          context="auth"
          handlers={{ onToggleTheme, onSetTheme }}
        />
      )}
    </div>
  );
}
