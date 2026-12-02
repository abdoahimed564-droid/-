import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Coins,
  Copy,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  Palette,
  Pencil,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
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
import { NameplateWrapper } from './NameplateWrapper';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import {
  getProfileDecoration,
  getProfileFont,
  getProfileFrame,
  getProfileLayout,
  getProfileTheme,
} from '../lib/cosmetics';
import { formatFingerprintBlocks } from '../lib/crypto';
import { updateAppLockPassword, updateProfileSettings } from '../lib/firestoreService';
import { compressImageFileToDataUrl } from '../lib/media';
import {
  formatPresenceTimeLabel,
  getEffectivePresenceStatus,
  getPresenceDisplayMeta,
} from '../lib/presence';
import {
  STATUS_OPTIONS,
  type PrivateVault,
  type PublicProfile,
  type UserPresenceStatus,
} from '../types/chat';

interface UserProfileModalProps {
  profile: PublicProfile | null;
  isMe: boolean;
  vault?: PrivateVault | null;
  brandName?: string;
  presenceNowMs?: number;
  onClose: () => void;
  onSendMessage: (profile: PublicProfile) => void;
  onOpenShop?: () => void;
}

export function UserProfileModal({
  profile,
  isMe,
  vault = null,
  brandName,
  presenceNowMs = Date.now(),
  onClose,
  onSendMessage,
  onOpenShop,
}: UserProfileModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [editingInline, setEditingInline] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedFp, setCopiedFp] = useState(false);

  const [draftName, setDraftName] = useState(profile?.displayName || '');
  const [draftStatus, setDraftStatus] = useState<UserPresenceStatus>(profile?.status || 'online');
  const [draftCustomStatus, setDraftCustomStatus] = useState(profile?.customStatus || '');
  const [draftBio, setDraftBio] = useState(profile?.bio || '');

  const [passwordBoxOpen, setPasswordBoxOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<string | null>(null);

  const handleHavenWordTap = useMemo(
    () =>
      createDoubleTapDetector(() => {
        setPasswordBoxOpen((prev) => !prev);
      }),
    []
  );

  useEffect(() => {
    if (!profile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile, onClose]);

  useEffect(() => {
    if (!profile) return;
    setDraftName(profile.displayName || '');
    setDraftStatus(profile.status || 'online');
    setDraftCustomStatus(profile.customStatus || '');
    setDraftBio(profile.bio || '');
    setEditingInline(false);
    setPasswordBoxOpen(false);
    setCurPw('');
    setNewPw('');
    setConfirmPw('');
    setPwFeedback(null);
    setAvatarError(null);
  }, [profile?.uid]);

  if (!profile) return null;

  const activeBrand = brandName?.trim() || 'Haven';
  const activeLockHash = vault?.appLockPassword ?? loadLocalCachedAppLock(profile.uid);

  const handleSaveInlinePassword = async () => {
    setAvatarError(null);
    setPwFeedback(null);
    if (activeLockHash) {
      if (!curPw) {
        setAvatarError('أدخل كلمة المرور الحالية أولاً.');
        return;
      }
      const ok = await verifyAppLockPasswordHash(curPw, activeLockHash);
      if (!ok) {
        setAvatarError('كلمة المرور الحالية غير صحيحة.');
        return;
      }
    }
    if (newPw.length < 4 || newPw.length > 128) {
      setAvatarError('كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.');
      return;
    }
    if (newPw !== confirmPw) {
      setAvatarError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setSavingPw(true);
    try {
      const nextHash = await createAppLockPasswordHash(newPw);
      saveLocalCachedAppLock(profile.uid, nextHash);
      await updateAppLockPassword(profile.uid, nextHash);
      const fbUser = auth.currentUser;
      if (fbUser && fbUser.providerData.some((p) => p.providerId === 'password') && newPw.length >= 6) {
        await updatePassword(fbUser, newPw).catch(() => {});
      }
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setPwFeedback('تم تغيير كلمة المرور بنجاح.');
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'تعذر حفظ كلمة المرور.');
    } finally {
      setSavingPw(false);
    }
  };

  const effectivePresence = getEffectivePresenceStatus(profile, presenceNowMs);
  const statusInfo = getPresenceDisplayMeta(effectivePresence);
  const presenceDetailLabel = formatPresenceTimeLabel(profile, presenceNowMs);
  const theme = getProfileTheme(profile.profileTheme);
  const layout = getProfileLayout(profile.profileLayout);
  const fontDef = getProfileFont(profile.profileFont);
  const decoration = getProfileDecoration(profile.profileDecoration);
  const frame = getProfileFrame(profile.profileFrame);

  const bannerBg =
    profile.profileTheme && profile.profileTheme !== 'default'
      ? theme.bannerStyle
      : `linear-gradient(135deg, ${
          (profile.isVip && profile.vipAccentColor) || profile.avatarColor || '#0f172a'
        } 0%, #0f172a 100%)`;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, {
        maxDimension: 192,
        quality: 0.82,
        maxDataUrlLength: 92000,
      });
      await updateProfileSettings(profile.uid, { avatarDataUrl: dataUrl });
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to update profile picture.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      await updateProfileSettings(profile.uid, { avatarDataUrl: null });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveInline = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    setAvatarError(null);
    try {
      await updateProfileSettings(profile.uid, {
        displayName: draftName,
        status: draftStatus,
        customStatus: draftCustomStatus,
        bio: draftBio,
      });
      setEditingInline(false);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCopyFingerprint = async () => {
    try {
      await navigator.clipboard.writeText(formatFingerprintBlocks(profile.keyFingerprint).join(' '));
      setCopiedFp(true);
      setTimeout(() => setCopiedFp(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const surfacePanelClass = theme.isDarkSurface
    ? 'bg-white/[0.06] border-white/12'
    : 'bg-slate-50/90 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800';
  const mutedTextClass = theme.isDarkSurface
    ? 'text-white/70'
    : 'text-slate-500 dark:text-slate-400';
  const bodyTextClass = theme.isDarkSurface
    ? 'text-white/90'
    : 'text-slate-700 dark:text-slate-200';
  const ringMountBg = theme.isDarkSurface
    ? 'bg-slate-950/90'
    : 'bg-white dark:bg-slate-900';

  const avatarMount = (
    <div className="relative inline-flex items-center justify-center rounded-full overflow-visible">
      <div
        className={`relative rounded-full p-1.5 shadow-xl overflow-visible ${ringMountBg}`}
        style={
          theme.id !== 'default'
            ? { boxShadow: `0 0 0 2px ${theme.ringColor}66, 0 12px 28px -6px rgba(0,0,0,0.55)` }
            : { boxShadow: '0 10px 25px -5px rgba(15,23,42,0.35)' }
        }
      >
        <Avatar
          displayName={profile.displayName}
          color={profile.avatarColor}
          avatarUrl={profile.avatarDataUrl}
          decorationId={profile.profileDecoration}
          frameId={profile.profileFrame}
          size="xl"
          status={effectivePresence}
          showStatus
        />
      </div>
      {isMe && (
        <button
          type="button"
          disabled={uploadingAvatar}
          onClick={() => fileInputRef.current?.click()}
          title="Change profile photo"
          aria-label="Change profile photo"
          className="absolute -bottom-0.5 -left-0.5 z-30 w-8 h-8 rounded-full bg-slate-950 text-white border-2 border-white/80 flex items-center justify-center shadow-md hover:bg-emerald-600 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  const identityHeader = (centered: boolean) => (
    <NameplateWrapper
      nameplateId={profile.profileNameplate}
      className={`w-full rounded-2xl px-4 py-3 border ${
        theme.isDarkSurface ? 'border-white/10' : 'border-slate-200/70 dark:border-slate-800'
      } ${centered ? 'text-center' : ''}`}
    >
      <div
        className={`flex items-center gap-2 flex-wrap ${
          centered ? 'justify-center' : 'justify-start'
        }`}
      >
        <h3 className="text-xl font-bold leading-tight tracking-tight min-w-0">
          <StyledName name={profile.displayName} fontId={profile.profileFont} />
        </h3>
        <ServerTagBadge tag={profile.equippedServerTag} />
        <VipBadge profile={profile} showLabel size="sm" />
      </div>

      <div
        className={`mt-1 flex items-center gap-2 flex-wrap text-xs ${
          centered ? 'justify-center' : 'justify-start'
        }`}
      >
        <span className={`font-mono ${mutedTextClass}`}>@{profile.handle}</span>
        <span className={mutedTextClass}>·</span>
        <span className={`inline-flex items-center gap-1.5 font-medium ${bodyTextClass}`}>
          <span className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`} />
          <span>{presenceDetailLabel}</span>
        </span>
      </div>

      {profile.customStatus && (
        <p className={`mt-2 text-xs italic ${bodyTextClass}`}>
          &ldquo;{profile.customStatus}&rdquo;
        </p>
      )}
    </NameplateWrapper>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          layout.id === 'split-showcase' ? 'max-w-xl' : 'max-w-md'
        } rounded-3xl border shadow-2xl overflow-visible my-auto ${theme.surfaceClass}`}
        role="dialog"
        aria-label={`${profile.displayName} profile`}
      >
        {/* Atmospheric Banner */}
        <div
          className={`${
            layout.id === 'gradient-pro' ? 'h-32' : 'h-26'
          } relative rounded-t-3xl overflow-hidden`}
          style={{ background: bannerBg }}
        >
          {/* Mesh light sheen */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 18% 20%, rgba(255,255,255,0.26), transparent 48%), radial-gradient(circle at 82% 80%, rgba(255,255,255,0.12), transparent 45%)',
            }}
          />

          {/* Top-left equipped style summary */}
          <div className="absolute top-3.5 left-4 flex items-center gap-1.5">
            {fontDef.id !== 'default' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/55 backdrop-blur-xs text-[10px] font-semibold text-white/95 border border-white/15">
                <Type className="w-3 h-3" />
                <span>{fontDef.name}</span>
              </span>
            )}
            {decoration && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/55 backdrop-blur-xs text-[10px] font-semibold text-white/95 border border-white/15">
                <span>{decoration.badgeEmoji}</span>
                <span className="max-w-[110px] truncate">{decoration.name.replace(' (Animated)', '')}</span>
              </span>
            )}
          </div>

          {/* Top-right actions */}
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
            {isMe && (
              <button
                type="button"
                onClick={() => setEditingInline((prev) => !prev)}
                title={editingInline ? 'Cancel editing' : 'Edit bio & status'}
                aria-label={editingInline ? 'Cancel editing' : 'Edit bio & status'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/55 backdrop-blur-xs text-white text-xs font-medium hover:bg-slate-950/80 border border-white/15 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editingInline ? 'View' : 'Edit'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close profile card"
              aria-label="Close profile card"
              className="w-8 h-8 rounded-xl bg-slate-950/70 backdrop-blur-xs text-white hover:bg-rose-600 border border-white/25 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleAvatarUpload(e)}
        />

        <div className="px-6 pb-6 overflow-visible">
          {avatarError && (
            <div className="mt-3 rounded-xl bg-rose-950/80 border border-rose-700 px-3.5 py-2 text-xs text-rose-100">
              {avatarError}
            </div>
          )}

          {/* Layout Showcase Header */}
          {layout.id === 'gradient-pro' ? (
            <div className="-mt-14 flex flex-col items-center gap-3 overflow-visible">
              {avatarMount}
              {identityHeader(true)}
            </div>
          ) : layout.id === 'split-showcase' ? (
            <div className="-mt-14 grid sm:grid-cols-[auto_1fr] gap-5 items-start overflow-visible">
              <div className="flex flex-col items-center sm:items-start gap-2 overflow-visible">
                {avatarMount}
              </div>
              <div className="pt-2 sm:pt-16 min-w-0">
                {identityHeader(false)}
              </div>
            </div>
          ) : (
            <div className="-mt-14 space-y-3.5 overflow-visible">
              <div className="flex items-end justify-between gap-3 overflow-visible">
                {avatarMount}
                <div className="flex items-center gap-2 pb-1">
                  <div className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold inline-flex items-center gap-1.5 tabular-nums ${surfacePanelClass}`}>
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span>{profile.coins ?? 0}</span>
                  </div>
                </div>
              </div>
              {identityHeader(false)}
            </div>
          )}

          {/* Inline Editor OR Polished Profile Body */}
          {editingInline && isMe ? (
            <form
              onSubmit={(e) => void handleSaveInline(e)}
              className={`mt-4 rounded-2xl border p-4 space-y-3 ${surfacePanelClass}`}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider opacity-80">
                  <button
                    type="button"
                    onClick={handleHavenWordTap}
                    className="inline cursor-default select-none font-inherit focus:outline-none"
                  >
                    {activeBrand}
                  </button>{' '}
                  · Quick Edit Profile
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingInline(false)}
                  className={`text-xs ${mutedTextClass} hover:underline`}
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-1">
                <label className={`text-[11px] font-medium ${mutedTextClass}`}>Display Name</label>
                <input
                  type="text"
                  maxLength={64}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className={`text-[11px] font-medium ${mutedTextClass}`}>Presence</label>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as UserPresenceStatus)}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={`text-[11px] font-medium ${mutedTextClass}`}>Custom Status</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={draftCustomStatus}
                    onChange={(e) => setDraftCustomStatus(e.target.value)}
                    placeholder="In voice, gaming..."
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`text-[11px] font-medium ${mutedTextClass}`}>Bio</label>
                <textarea
                  rows={3}
                  maxLength={240}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Tell people about yourself..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {passwordBoxOpen && (
                <div
                  dir="rtl"
                  className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <Lock className="w-3.5 h-3.5" />
                      <span>تغيير كلمة المرور</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="p-1 text-slate-300 hover:text-white"
                      aria-label={showPw ? 'إخفاء' : 'إظهار'}
                    >
                      {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {pwFeedback && (
                    <p className="text-[11px] font-medium text-emerald-300">{pwFeedback}</p>
                  )}
                  {activeLockHash && (
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={curPw}
                      onChange={(e) => setCurPw(e.target.value)}
                      placeholder="كلمة المرور الحالية"
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
                    />
                  )}
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="كلمة المرور الجديدة (4 أحرف فأكثر)"
                    maxLength={128}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
                  />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="تأكيد كلمة المرور الجديدة"
                    maxLength={128}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
                  />
                  <button
                    type="button"
                    disabled={savingPw}
                    onClick={() => void handleSaveInlinePassword()}
                    className="w-full min-h-[38px] py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {savingPw ? 'جاري التحديث...' : 'حفظ كلمة المرور'}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={savingEdit}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </form>
          ) : (
            <div className="mt-4 space-y-3">
              {/* Structured Stats Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`rounded-2xl border p-3 ${surfacePanelClass}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                    Style Loadout
                  </p>
                  <p className="text-xs font-semibold mt-1 truncate">
                    {decoration ? `${decoration.badgeEmoji} ${decoration.name.replace(' (Animated)', '')}` : 'Clean Circle'}
                  </p>
                  <p className={`text-[10px] mt-0.5 truncate ${mutedTextClass}`}>
                    {frame ? frame.name : 'Default Frame'}
                  </p>
                </div>
                <div className={`rounded-2xl border p-3 ${surfacePanelClass}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                    Name Font &amp; Wallet
                  </p>
                  <p className="text-xs font-semibold mt-1 truncate">
                    {fontDef.name}
                  </p>
                  <p className={`text-[11px] font-mono mt-0.5 flex items-center gap-2 tabular-nums ${mutedTextClass}`}>
                    <span className="inline-flex items-center gap-1">
                      <Coins className="w-3 h-3 text-amber-400" />
                      <span>{profile.coins ?? 0}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Rocket className="w-3 h-3 text-fuchsia-400" />
                      <span>{profile.freeBoosts ?? 0} boosts</span>
                    </span>
                  </p>
                </div>
              </div>

              {/* Bio Card */}
              <div className={`rounded-2xl border p-3.5 space-y-1.5 ${surfacePanelClass}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                    About Me
                  </h4>
                  {isMe && (
                    <button
                      type="button"
                      onClick={() => setEditingInline(true)}
                      className="text-[11px] font-medium text-emerald-500 hover:underline"
                    >
                      Edit bio
                    </button>
                  )}
                </div>
                <p className={`text-xs leading-relaxed whitespace-pre-wrap ${bodyTextClass}`}>
                  {profile.bio?.trim()
                    ? profile.bio
                    : isMe
                    ? 'Add a short bio so friends know what you are up to.'
                    : 'No bio added yet.'}
                </p>
              </div>

              {/* Cryptographic Identity Strip */}
              <div className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${surfacePanelClass}`}>
                <div className="min-w-0">
                  <p className={`text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 ${mutedTextClass}`}>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>E2EE Identity Key</span>
                  </p>
                  <p className={`font-mono text-[11px] tabular-nums truncate mt-0.5 ${bodyTextClass}`}>
                    {formatFingerprintBlocks(profile.keyFingerprint).slice(0, 4).join(' ')} ...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyFingerprint()}
                  title="Copy full identity fingerprint"
                  className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                    theme.isDarkSurface
                      ? 'border-white/15 hover:bg-white/10 text-white/90'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {copiedFp ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          {isMe ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {onOpenShop && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenShop();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Fonts, Decors &amp; Shop</span>
                  <Palette className="w-3.5 h-3.5 opacity-75" />
                </button>
              )}
              {profile.avatarDataUrl && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => void handleRemoveAvatar()}
                  title="Remove profile photo"
                  className="p-2.5 rounded-xl border border-current/20 hover:bg-rose-500/15 text-rose-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSendMessage(profile);
              }}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Send Encrypted DM</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
