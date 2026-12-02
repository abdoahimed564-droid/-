import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface PrivacyVeilOverlayProps {
  locked: boolean;
  hasPasswordLock?: boolean;
  onVerifyPassword?: (candidate: string) => Promise<boolean>;
  onUnlock: () => void;
}

export function PrivacyVeilOverlay({
  locked,
  hasPasswordLock = false,
  onVerifyPassword,
  onUnlock,
}: PrivacyVeilOverlayProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!locked) {
      setPasswordInput('');
      setError(null);
      setChecking(false);
    }
  }, [locked]);

  if (!locked) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPasswordLock || !onVerifyPassword) {
      onUnlock();
      return;
    }
    if (!passwordInput) {
      setError('أدخل كلمة المرور لفتح الشاشة.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const valid = await onVerifyPassword(passwordInput);
      if (!valid) {
        setError('كلمة المرور غير صحيحة.');
        return;
      }
      setPasswordInput('');
      onUnlock();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xl p-4 sm:p-6">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 text-center space-y-4">
        <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-white">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Privacy screen locked
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasPasswordLock
              ? 'أدخل كلمة المرور الخاصة بك لفتح المحادثات.'
              : 'Conversations are hidden from view. Press Unlock or Ctrl/Cmd + L to resume.'}
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-left">
          {hasPasswordLock && (
            <div className="relative" dir="rtl">
              <input
                type={showPw ? 'text' : 'password'}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (error) setError(null);
                }}
                autoFocus
                placeholder="أدخل كلمة المرور..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'إخفاء' : 'إظهار'}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}

          {error && (
            <p dir="rtl" className="text-xs font-medium text-rose-600 dark:text-rose-400 text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span>{checking ? 'Verifying...' : 'Unlock workspace'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
