import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Code2,
  ImagePlus,
  Lock,
  Mic,
  MonitorUp,
  Send,
  ShieldCheck,
  Square,
  Timer,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { CallStage } from './CallStage';
import { MessageMediaContent } from './MessageMediaContent';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import type { OutgoingMessageInput } from '../lib/firestoreService';
import {
  formatPresenceTimeLabel,
  getEffectivePresenceStatus,
} from '../lib/presence';
import {
  blobToDataUrl,
  compressImageFileToDataUrl,
  pickSupportedAudioMimeType,
} from '../lib/media';
import {
  DISAPPEAR_OPTIONS,
  type CallPeer,
  type Conversation,
  type DecryptedMessage,
  type PublicProfile,
} from '../types/chat';

interface ChatThreadProps {
  conversation: Conversation;
  partner: PublicProfile | null;
  myProfile: PublicProfile;
  presenceNowMs?: number;
  isSelf: boolean;
  isVerified: boolean;
  messages: DecryptedMessage[];
  loadingMessages: boolean;
  isCallActiveHere: boolean;
  callPeers: CallPeer[];
  profilesByUid: Record<string, PublicProfile>;
  remoteStreams: Record<string, MediaStream>;
  localMediaStream: MediaStream | null;
  localScreenStream: MediaStream | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  mediaError: string | null;
  onDismissMediaError?: () => void;
  onBack: () => void;
  onSendMessage: (input: string | OutgoingMessageInput) => Promise<void>;
  onDeleteMessage: (msg: DecryptedMessage) => Promise<void>;
  onChangeTimer: (seconds: 0 | 30 | 300 | 3600 | 86400) => Promise<void>;
  onOpenVerification: () => void;
  onInspectCipher: (msg: DecryptedMessage) => void;
  onSelectProfile: (profile: PublicProfile) => void;
  onStartVideoCall: () => void;
  onStartScreenStream: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onLeaveCall: () => void;
}

function formatMessageTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDayHeading(ms: number): string {
  const date = new Date(ms);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) return 'Yesterday';

  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatRemaining(expiresAtMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
  if (diffSec >= 3600) {
    return `${Math.ceil(diffSec / 3600)}h left`;
  }
  if (diffSec >= 60) {
    return `${Math.ceil(diffSec / 60)}m left`;
  }
  return `${diffSec}s left`;
}

export function ChatThread({
  conversation,
  partner,
  myProfile,
  presenceNowMs = Date.now(),
  isSelf,
  isVerified,
  messages,
  loadingMessages,
  isCallActiveHere,
  callPeers,
  profilesByUid,
  remoteStreams,
  localMediaStream,
  localScreenStream,
  audioEnabled,
  videoEnabled,
  screenSharing,
  mediaError,
  onDismissMediaError,
  onBack,
  onSendMessage,
  onDeleteMessage,
  onChangeTimer,
  onOpenVerification,
  onInspectCipher,
  onSelectProfile,
  onStartVideoCall,
  onStartScreenStream,
  onToggleAudio,
  onToggleVideo,
  onToggleScreen,
  onLeaveCall,
}: ChatThreadProps) {
  const [draft, setDraft] = useState('');
  const [stagedPhoto, setStagedPhoto] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const discardRecordingRef = useRef<boolean>(false);

  useEffect(() => {
    const hasEphemeral = messages.some((m) => m.expiresAtMs != null);
    if (!hasEphemeral) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, [messages]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        discardRecordingRef.current = true;
        recorderRef.current.stop();
      }
      recordStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const visibleMessages = useMemo(() => {
    return messages.filter((m) => !m.expiresAtMs || m.expiresAtMs > nowMs);
  }, [messages, nowMs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, conversation.id]);

  const title = isSelf ? 'Note to Self' : partner?.displayName || 'Encrypted Contact';
  const partnerPresence = !isSelf
    ? getEffectivePresenceStatus(partner, presenceNowMs)
    : 'online';
  const subtitleParts = [
    isSelf
      ? 'Personal encrypted vault'
      : partner?.customStatus || formatPresenceTimeLabel(partner, presenceNowMs),
    isVerified ? 'Safety number verified' : 'End-to-end encrypted',
  ];
  if (conversation.disappearingSeconds > 0) {
    const opt = DISAPPEAR_OPTIONS.find((o) => o.value === conversation.disappearingSeconds);
    if (opt) subtitleParts.push(`Disappears in ${opt.shortLabel}`);
  }

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSendError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxDimension: 880,
        quality: 0.78,
        maxDataUrlLength: 240000,
      });
      setStagedPhoto(compressed);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to prepare photo.');
    }
  };

  const stopRecordingTracks = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    recordStreamRef.current?.getTracks().forEach((t) => t.stop());
    recordStreamRef.current = null;
    setRecording(false);
    setRecordSeconds(0);
  };

  const handleStartVoiceRecord = async () => {
    if (recording || sending) return;
    setSendError(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setSendError('Microphone voice recording is unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      recordChunksRef.current = [];
      discardRecordingRef.current = false;

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      recordStartMsRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const shouldDiscard = discardRecordingRef.current;
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartMsRef.current) / 1000)
        );
        const chunks = [...recordChunksRef.current];
        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        stopRecordingTracks();

        if (shouldDiscard || chunks.length === 0) return;

        void (async () => {
          setSending(true);
          try {
            const blob = new Blob(chunks, { type: actualMime });
            const audioUrl = await blobToDataUrl(blob);
            if (audioUrl.length > 300000) {
              throw new Error('Voice clip is too long. Please keep clips under 40 seconds.');
            }
            await onSendMessage({
              text: '',
              kind: 'audio',
              mediaDataUrl: audioUrl,
              audioDurationSec: durationSec,
            });
          } catch (err) {
            setSendError(
              err instanceof Error ? err.message : 'Unable to encrypt and send voice message.'
            );
          } finally {
            setSending(false);
          }
        })();
      };

      recorder.start(250);
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordStartMsRef.current) / 1000);
        setRecordSeconds(elapsed);
        if (elapsed >= 40 && recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 500);
    } catch (err) {
      stopRecordingTracks();
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Allow microphone permission to send voice messages.'
          : 'No microphone detected on this device.';
      setSendError(msg);
    }
  };

  const handleStopAndSendVoice = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      discardRecordingRef.current = false;
      recorderRef.current.stop();
    }
  };

  const handleCancelVoice = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      discardRecordingRef.current = true;
      recorderRef.current.stop();
    } else {
      stopRecordingTracks();
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if ((!text && !stagedPhoto) || sending) return;
    setSendError(null);
    setSending(true);
    try {
      if (stagedPhoto) {
        await onSendMessage({
          text,
          kind: 'image',
          mediaDataUrl: stagedPhoto,
        });
        setStagedPhoto(null);
        setDraft('');
      } else {
        await onSendMessage(text);
        setDraft('');
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to send encrypted message.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <section className="flex-1 flex flex-col h-full min-w-0 bg-slate-50 dark:bg-slate-950">
      {/* Thread Header */}
      <header className="px-3 sm:px-6 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 basis-[210px]">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Back to conversations"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => partner && !isSelf && onSelectProfile(partner)}
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left group"
          >
            <Avatar
              displayName={title}
              color={partner?.avatarColor || '#334155'}
              avatarUrl={partner?.avatarDataUrl}
              decorationId={partner?.profileDecoration}
              frameId={partner?.profileFrame}
              isSelf={isSelf}
              status={partnerPresence}
              showStatus={!isSelf}
            />

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate group-hover:underline">
                  <StyledName
                    name={title}
                    fontId={!isSelf ? partner?.profileFont : undefined}
                  />
                </h2>
                {!isSelf && <ServerTagBadge tag={partner?.equippedServerTag} compact />}
                {!isSelf && <VipBadge profile={partner} />}
                {isVerified && (
                  <ShieldCheck
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label="Verified safety number"
                  />
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {subtitleParts.join(' · ')}
              </p>
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0 max-w-full">
          {!isSelf && (
            <>
              <button
                type="button"
                onClick={onStartVideoCall}
                title="Join or start video call (works with or without camera/mic)"
                aria-label="Start video call"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="hidden sm:inline">Video call</span>
              </button>
              <button
                type="button"
                onClick={onStartScreenStream}
                title="Stream screen"
                aria-label="Stream screen"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <MonitorUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stream</span>
              </button>
            </>
          )}

          <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[38px] px-2 py-1 bg-slate-50 dark:bg-slate-950">
            <Timer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            <label htmlFor="disappear-select" className="sr-only">
              Disappearing message timer
            </label>
            <select
              id="disappear-select"
              value={conversation.disappearingSeconds}
              onChange={(e) =>
                void onChangeTimer(Number(e.target.value) as 0 | 30 | 300 | 3600 | 86400)
              }
              className="text-xs font-medium bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {DISAPPEAR_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  Timer: {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenVerification}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span className="hidden sm:inline">Verify &amp; Privacy</span>
            <span className="sm:hidden">Privacy</span>
          </button>
        </div>
      </header>

      {/* Live Docked DM Video Call / Screen Stream */}
      {isCallActiveHere && (
        <CallStage
          roomLabel={`Call with ${title}`}
          compact
          myProfile={myProfile}
          peers={callPeers}
          profilesByUid={profilesByUid}
          remoteStreams={remoteStreams}
          localMediaStream={localMediaStream}
          localScreenStream={localScreenStream}
          audioEnabled={audioEnabled}
          videoEnabled={videoEnabled}
          screenSharing={screenSharing}
          mediaError={mediaError}
          onDismissMediaError={onDismissMediaError}
          onToggleAudio={onToggleAudio}
          onToggleVideo={onToggleVideo}
          onToggleScreen={onToggleScreen}
          onLeave={onLeaveCall}
        />
      )}

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 py-3 px-4 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/40 bg-white/90 dark:bg-slate-900/90 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5 shadow-xs">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
            <span>
              Messages, photos, and voice clips are encrypted end-to-end with ECDH P-256 and
              AES-256-GCM on your device.
            </span>
          </div>

          {loadingMessages ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={`flex ${n % 2 === 0 ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="h-12 w-56 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {isSelf
                  ? 'Your private encrypted notebook is empty'
                  : `Start your encrypted chat with ${title}`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isSelf
                  ? 'Store private notes, photos, or voice memos securely.'
                  : 'Send encrypted messages, photos, voice clips, or start a video call.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleMessages.map((msg, idx) => {
                const isMine = msg.senderId === myProfile.uid;
                const msgMs = msg.createdAt?.toMillis?.() ?? Date.now();
                const prevMs =
                  idx > 0
                    ? visibleMessages[idx - 1].createdAt?.toMillis?.() ?? Date.now()
                    : null;
                const showDayHeader =
                  prevMs === null || formatDayHeading(msgMs) !== formatDayHeading(prevMs);

                return (
                  <div key={msg.id} className="space-y-3">
                    {showDayHeader && (
                      <div className="flex justify-center py-2">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {formatDayHeading(msgMs)}
                        </span>
                      </div>
                    )}

                    <div
                      className={`group flex items-end gap-2 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {isMine && (
                        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 pb-1">
                          <button
                            type="button"
                            onClick={() => onInspectCipher(msg)}
                            title="Inspect encrypted envelope"
                            aria-label="Inspect encrypted envelope"
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteMessage(msg)}
                            title="Delete for everyone"
                            aria-label="Delete for everyone"
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-slate-900 text-white dark:bg-emerald-700 dark:text-white rounded-br-sm'
                            : 'bg-white text-slate-900 border border-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {msg.decryptionError ? (
                          <p className="text-xs italic opacity-80">
                            Unable to decrypt — this message was sealed with an earlier keypair.
                          </p>
                        ) : (
                          <MessageMediaContent
                            kind={msg.messageKind}
                            mediaUrl={msg.decryptedMediaUrl}
                            text={msg.decryptedText}
                            audioDurationSec={msg.audioDurationSec}
                            isMine={isMine}
                          />
                        )}

                        <div
                          className={`mt-1.5 flex items-center justify-end gap-2 text-[11px] font-mono tabular-nums ${
                            isMine
                              ? 'text-slate-300 dark:text-emerald-100/80'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {msg.expiresAtMs && (
                            <span className="inline-flex items-center gap-1">
                              <Timer className="w-3 h-3" />
                              {formatRemaining(msg.expiresAtMs, nowMs)}
                            </span>
                          )}
                          <span>{formatMessageTime(msgMs)}</span>
                        </div>
                      </div>

                      {!isMine && (
                        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 pb-1">
                          <button
                            type="button"
                            onClick={() => onInspectCipher(msg)}
                            title="Inspect encrypted envelope"
                            aria-label="Inspect encrypted envelope"
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <footer className="px-4 sm:px-6 py-3.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {sendError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{sendError}</p>
          )}

          {stagedPhoto && (
            <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
              <img
                src={stagedPhoto}
                alt="Photo attachment preview"
                className="w-14 h-14 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Encrypted photo ready
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add an optional caption below or hit Send.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStagedPhoto(null)}
                aria-label="Remove attached photo"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handlePhotoSelected(e)}
          />

          {recording ? (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                <span>Recording voice message · {recordSeconds}s / 40s</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelVoice}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStopAndSendVoice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-500"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Send voice</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shadow-xs"
            >
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={sending}
                title="Attach encrypted photo"
                aria-label="Attach photo"
                className="w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center shrink-0 transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleStartVoiceRecord()}
                disabled={sending}
                title="Record encrypted voice message"
                aria-label="Record voice message"
                className="w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center shrink-0 transition-colors"
              >
                <Mic className="w-4 h-4" />
              </button>

              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  stagedPhoto
                    ? 'Add a photo caption (optional)...'
                    : isSelf
                    ? 'Write an encrypted note to self...'
                    : `Message ${title}...`
                }
                maxLength={6000}
                className="flex-1 resize-none px-2 py-2 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none max-h-36"
              />
              <button
                type="submit"
                disabled={sending || (!draft.trim() && !stagedPhoto)}
                aria-label="Send encrypted message"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{sending ? 'Sealing...' : 'Send'}</span>
              </button>
            </form>
          )}
        </div>
      </footer>
    </section>
  );
}
