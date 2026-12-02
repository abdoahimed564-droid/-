import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  createAppLockPasswordHash,
  createDoubleTapDetector,
  loadLocalCachedAppLock,
  saveLocalCachedAppLock,
  verifyAppLockPasswordHash,
} from '../lib/passwordLock';
import { Avatar } from './Avatar';
import { ServerTagBadge } from './ServerTagBadge';
import {
  loadSavedCurrency,
  savePreferredCurrency,
  SUPPORTED_CURRENCIES,
} from '../lib/currencies';
import {
  encryptIdentityBackup,
  formatFingerprintBlocks,
  generateIdentityKeyPair,
} from '../lib/crypto';
import {
  equipServerTag,
  rotatePublicKey,
  sanitizeHandle,
  saveEncryptedBackup,
  updateAppLockPassword,
  updatePrivacySettings,
  updateProfileSettings,
  updateUserHandle,
} from '../lib/firestoreService';
import { saveLocalIdentity } from '../lib/keystore';
import { compressImageFileToDataUrl } from '../lib/media';
import {
  DISAPPEAR_OPTIONS,
  STATUS_OPTIONS,
  type LocalIdentity,
  type PrivacySettings,
  type PrivateVault,
  type PublicProfile,
  type UserPresenceStatus,
} from '../types/chat';

interface PrivacySettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: PublicProfile;
  vault: PrivateVault | null;
  identity: LocalIdentity;
  theme: 'light' | 'dark';
  brandName?: string;
  initialRevealPassword?: boolean;
  onToggleTheme: () => void;
  onOpenShop?: () => void;
  onIdentityUpdated: (newIdentity: LocalIdentity) => void;
  onSignOut: () => void;
}

export function PrivacySettingsModal({
  open,
  onClose,
  profile,
  vault,
  identity,
  theme,
  brandName,
  initialRevealPassword = false,
  onToggleTheme,
  onOpenShop,
  onIdentityUpdated,
  onSignOut,
}: PrivacySettingsModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [status, setStatus] = useState<UserPresenceStatus>(profile.status || 'online');
  const [customStatus, setCustomStatus] = useState(profile.customStatus || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [discoverable, setDiscoverable] = useState(profile.discoverable);
  const [preferredCurrency, setPreferredCurrency] = useState<string>(
    profile.preferredCurrency || loadSavedCurrency()
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const defaultPrivacy: PrivacySettings = vault?.privacySettings || {
    disappearDefaultSeconds: 0,
    screenBlurOnIdle: false,
    hidePreviews: false,
  };

  const [disappearDefault, setDisappearDefault] = useState<0 | 30 | 300 | 3600 | 86400>(
    defaultPrivacy.disappearDefaultSeconds
  );
  const [hidePreviews, setHidePreviews] = useState(defaultPrivacy.hidePreviews);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [rotatingKeys, setRotatingKeys] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Hidden Password Change section — unlocked only when tapping "Haven" twice in a row
  const [passwordSectionUnlocked, setPasswordSectionUnlocked] = useState(initialRevealPassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setPasswordSectionUnlocked(initialRevealPassword);
    } else {
      setPasswordSectionUnlocked(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [open, initialRevealPassword]);

  const handleHavenWordTap = useMemo(
    () =>
      createDoubleTapDetector(() => {
        setPasswordSectionUnlocked((prev) => !prev);
      }),
    []
  );

  if (!open) return null;

  const activeBrand = brandName?.trim() || 'Haven';
  const activeLockHash = vault?.appLockPassword ?? loadLocalCachedAppLock(profile.uid);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSavingProfile(true);
    try {
      const cleanHandle = sanitizeHandle(handle);
      if (cleanHandle !== profile.handle) {
        await updateUserHandle(profile.uid, profile.handle, cleanHandle);
      }

      const cleanCurrency = savePreferredCurrency(preferredCurrency);
      await updateProfileSettings(profile.uid, {
        displayName,
        discoverable,
        avatarColor: profile.avatarColor,
        status,
        customStatus,
        bio,
        preferredCurrency: cleanCurrency,
      });

      await updatePrivacySettings(profile.uid, {
        disappearDefaultSeconds: disappearDefault,
        screenBlurOnIdle: defaultPrivacy.screenBlurOnIdle,
        hidePreviews,
      });

      setFeedback('Profile, status, bio, and privacy settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (backupPassphrase.length < 8) {
      setError('Use a recovery passphrase of at least 8 characters.');
      return;
    }

    setSavingBackup(true);
    try {
      const backup = await encryptIdentityBackup(identity, backupPassphrase);
      await saveEncryptedBackup(profile.uid, backup);
      setBackupPassphrase('');
      setFeedback('Encrypted key backup stored in your private vault.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save encrypted backup.');
    } finally {
      setSavingBackup(false);
    }
  };

  const handleRotateKeys = async () => {
    setError(null);
    setFeedback(null);
    setRotatingKeys(true);
    try {
      const nextIdentity = await generateIdentityKeyPair(profile.uid);
      await saveLocalIdentity(nextIdentity);
      await rotatePublicKey(profile.uid, nextIdentity);
      onIdentityUpdated(nextIdentity);
      setFeedback('New ECDH P-256 identity keypair published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rotate encryption keys.');
    } finally {
      setRotatingKeys(false);
    }
  };

  const handleSavePassword = async () => {
    setError(null);
    setFeedback(null);
    if (activeLockHash) {
      if (!currentPassword) {
        setError('أدخل كلمة المرور الحالية أولاً.');
        return;
      }
      const ok = await verifyAppLockPasswordHash(currentPassword, activeLockHash);
      if (!ok) {
        setError('كلمة المرور الحالية غير صحيحة.');
        return;
      }
    }
    if (newPassword.length < 4 || newPassword.length > 128) {
      setError('كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setSavingPassword(true);
    try {
      const nextHash = await createAppLockPasswordHash(newPassword);
      saveLocalCachedAppLock(profile.uid, nextHash);
      await updateAppLockPassword(profile.uid, nextHash);
      const fbUser = auth.currentUser;
      if (fbUser && fbUser.providerData.some((p) => p.providerId === 'password') && newPassword.length >= 6) {
        await updatePassword(fbUser, newPassword).catch(() => {});
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('تم حفظ كلمة المرور الجديدة بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث كلمة المرور.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleClearPassword = async () => {
    setError(null);
    setFeedback(null);
    if (activeLockHash) {
      if (!currentPassword) {
        setError('أدخل كلمة المرور الحالية لإلغائها.');
        return;
      }
      const ok = await verifyAppLockPasswordHash(currentPassword, activeLockHash);
      if (!ok) {
        setError('كلمة المرور الحالية غير صحيحة.');
        return;
      }
    }
    setSavingPassword(true);
    try {
      saveLocalCachedAppLock(profile.uid, null);
      await updateAppLockPassword(profile.uid, null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('تم إلغاء كلمة المرور الخاصة بقفل الحساب.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إلغاء كلمة المرور.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-2 sm:p-4 backdrop-blur-[1px]">
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-label="Profile, privacy, and key vault settings"
      >
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
              <button
                type="button"
                onClick={handleHavenWordTap}
                className="inline text-left font-inherit cursor-default select-none focus:outline-none"
              >
                {activeBrand}
              </button>{' '}
              · Profile, Privacy &amp; Key Vault
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {feedback && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
              {feedback}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Appearance */}
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark workspace themes.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark mode</span>
                </>
              )}
            </button>
          </div>

          {/* Profile Picture & Style */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <Avatar
                displayName={profile.displayName}
                color={profile.avatarColor}
                avatarUrl={profile.avatarDataUrl}
                decorationId={profile.profileDecoration}
                frameId={profile.profileFrame}
                size="lg"
                status={profile.status || 'online'}
                showStatus
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                  <span>Profile Picture &amp; Cosmetics</span>
                  <ServerTagBadge tag={profile.equippedServerTag} compact />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Shown across DMs, servers, and calls.
                </p>
                {profile.equippedServerTag && (
                  <button
                    type="button"
                    onClick={() => void equipServerTag(profile.uid, null)}
                    className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    Remove equipped [{profile.equippedServerTag.label}] tag
                  </button>
                )}
              </div>
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setError(null);
                setFeedback(null);
                setUploadingPhoto(true);
                try {
                  const dataUrl = await compressImageFileToDataUrl(file, {
                    maxDimension: 192,
                    quality: 0.82,
                    maxDataUrlLength: 92000,
                  });
                  await updateProfileSettings(profile.uid, { avatarDataUrl: dataUrl });
                  setFeedback('Profile picture updated.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Unable to upload photo.');
                } finally {
                  setUploadingPhoto(false);
                }
              }}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Change photo'}</span>
              </button>
              {profile.avatarDataUrl && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={async () => {
                    setUploadingPhoto(true);
                    try {
                      await updateProfileSettings(profile.uid, { avatarDataUrl: null });
                      setFeedback('Profile picture removed.');
                    } finally {
                      setUploadingPhoto(false);
                    }
                  }}
                  title="Remove photo"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {onOpenShop && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenShop();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Palette className="w-3.5 h-3.5 text-amber-600" />
                  <span>Themes</span>
                </button>
              )}
            </div>
          </div>

          {/* Profile, Status, Bio & Privacy Form */}
          <form onSubmit={handleSaveAll} className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
              Profile, Status &amp; Bio
            </h4>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Display name
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={64}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-handle"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Handle
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    @
                  </span>
                  <input
                    id="settings-handle"
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(sanitizeHandle(e.target.value))}
                    maxLength={24}
                    required
                    className="w-full pl-7 pr-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-status"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Presence status
                </label>
                <select
                  id="settings-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserPresenceStatus)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-custom-status"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Custom status
                </label>
                <input
                  id="settings-custom-status"
                  type="text"
                  value={customStatus}
                  onChange={(e) => setCustomStatus(e.target.value)}
                  placeholder="e.g. Streaming design review"
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-bio"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                About / Bio
              </label>
              <textarea
                id="settings-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell people a bit about yourself..."
                maxLength={240}
                className="w-full resize-none px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              />
            </div>

            {passwordSectionUnlocked && (
              <div
                dir="rtl"
                className="rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/25 p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      تغيير كلمة المرور الخاصة بك
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {activeLockHash && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                        مفعّلة
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                      aria-label={showPasswords ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-900"
                    >
                      {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {activeLockHash && (
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      كلمة المرور الحالية
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="أدخل كلمة المرور الحالية..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      كلمة المرور الجديدة
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="4 أحرف على الأقل..."
                      maxLength={128}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      تأكيد كلمة المرور الجديدة
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="أعد كتابة كلمة المرور..."
                      maxLength={128}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {activeLockHash ? (
                    <button
                      type="button"
                      disabled={savingPassword}
                      onClick={() => void handleClearPassword()}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50"
                    >
                      إلغاء كلمة المرور
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      تُستخدم لقفل الشاشة وحماية حسابك.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={savingPassword}
                    onClick={() => void handleSavePassword()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{savingPassword ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={discoverable}
                  onChange={(e) => setDiscoverable(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  <strong className="block text-slate-900 dark:text-white font-medium">
                    Public directory listing
                  </strong>
                  When off, people cannot browse your profile—they must know your exact @handle.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hidePreviews}
                  onChange={(e) => setHidePreviews(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  <strong className="block text-slate-900 dark:text-white font-medium">
                    Hide sidebar message previews
                  </strong>
                  Replace decrypted snippets in the DM list with generic labels.
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="default-disappear"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Default timer for new DMs
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Applied automatically when starting new direct threads.
                </p>
              </div>
              <select
                id="default-disappear"
                value={disappearDefault}
                onChange={(e) =>
                  setDisappearDefault(Number(e.target.value) as 0 | 30 | 300 | 3600 | 86400)
                }
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {DISAPPEAR_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="preferred-currency"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Preferred Payment Currency
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Used for VIP upgrades and Server Boosts (USD, EGP, EUR, etc.).
                </p>
              </div>
              <select
                id="preferred-currency"
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors"
              >
                {savingProfile ? 'Saving...' : 'Save profile & privacy'}
              </button>
            </div>
          </form>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Encrypted Key Backup */}
          <form onSubmit={handleSaveBackup} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <KeyRound className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Passphrase-Protected Key Backup</span>
              </div>
              {vault?.encryptedKeyBackup && (
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Backup active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Encrypt your private key locally with PBKDF2-SHA256 before storing it in your private
              vault so you can restore chat history on another browser.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={backupPassphrase}
                onChange={(e) => setBackupPassphrase(e.target.value)}
                placeholder="New recovery passphrase (min 8 chars)"
                minLength={8}
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={savingBackup || backupPassphrase.length < 8}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {savingBackup ? 'Encrypting...' : 'Save backup'}
              </button>
            </div>
          </form>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Current Key Fingerprint & Rotation */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Current Key Fingerprint
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ECDH P-256 identity key stored in IndexedDB
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRotateKeys()}
                disabled={rotatingKeys}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rotatingKeys ? 'animate-spin' : ''}`} />
                <span>Rotate keypair</span>
              </button>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
              {formatFingerprintBlocks(identity.keyFingerprint).join(' ')}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {vault?.email || 'Private account'}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit profile (Sign out)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
