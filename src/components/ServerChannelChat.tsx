import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Code2,
  Hash,
  ImagePlus,
  Lock,
  Mic,
  Send,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { MessageMediaContent } from './MessageMediaContent';
import { ServerTagBadge } from './ServerTagBadge';
import { StyledName } from './StyledName';
import { VipBadge } from './VipBadge';
import type { OutgoingMessageInput } from '../lib/firestoreService';
import {
  blobToDataUrl,
  compressImageFileToDataUrl,
  pickSupportedAudioMimeType,
} from '../lib/media';
import type {
  DecryptedChannelMessage,
  PublicProfile,
  Server,
  ServerChannel,
} from '../types/chat';

interface ServerChannelChatProps {
  server: Server;
  channel: ServerChannel;
  myUid: string;
  messages: DecryptedChannelMessage[];
  loading: boolean;
  profilesByUid: Record<string, PublicProfile>;
  showMembers: boolean;
  onToggleMembers: () => void;
  onBack: () => void;
  onSendMessage: (input: string | OutgoingMessageInput) => Promise<void>;
  onDeleteMessage: (msgId: string) => Promise<void>;
  onSelectProfile: (profile: PublicProfile) => void;
  onInspectCipher: (msg: DecryptedChannelMessage) => void;
}

export function ServerChannelChat({
  server,
  channel,
  myUid,
  messages,
  loading,
  profilesByUid,
  showMembers,
  onToggleMembers,
  onBack,
  onSendMessage,
  onDeleteMessage,
  onSelectProfile,
  onInspectCipher,
}: ServerChannelChatProps) {
  const [draft, setDraft] = useState('');
  const [stagedPhoto, setStagedPhoto] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const discardRecordingRef = useRef<boolean>(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, channel.id]);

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
              err instanceof Error ? err.message : 'Unable to send encrypted voice message.'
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
      setSendError(err instanceof Error ? err.message : 'Unable to send message.');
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

  const isServerOwner = server.ownerId === myUid;

  return (
    <section className="flex-1 flex flex-col h-full min-w-0 bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="px-3 sm:px-6 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 basis-[200px]">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Back to channels"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <Hash className="w-5 h-5 text-slate-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
              {channel.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {channel.topic || 'Encrypted server channel'} · AES-256-GCM
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMembers}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            showMembers
              ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-600 dark:bg-emerald-600'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Members</span>
        </button>
      </header>

      {/* Channel Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="py-3 px-4 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/40 bg-white/90 dark:bg-slate-900/90 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5 shadow-xs">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
            <span>
              Welcome to <strong className="font-semibold">#{channel.name}</strong> in{' '}
              {server.name}. All messages, photos, and voice clips are encrypted client-side with
              this server&apos;s shared AES-256-GCM key.
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 rounded-lg bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No messages in #{channel.name} yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Send text, encrypted photos, or voice messages to your server members below.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const sender = profilesByUid[msg.senderId];
                const canDelete = msg.senderId === myUid || isServerOwner;
                const msgMs = msg.createdAt?.toMillis?.() ?? Date.now();
                const timeStr = new Date(msgMs).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={msg.id}
                    className="group flex items-start gap-3 px-3 py-2 -mx-3 rounded-xl hover:bg-white dark:hover:bg-slate-900/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => sender && onSelectProfile(sender)}
                      className="mt-0.5 shrink-0"
                    >
                      <Avatar
                        displayName={sender?.displayName || 'Member'}
                        color={sender?.avatarColor || '#334155'}
                        avatarUrl={sender?.avatarDataUrl}
                        decorationId={sender?.profileDecoration}
                        frameId={sender?.profileFrame}
                        size="sm"
                        status={sender?.status || 'online'}
                        showStatus
                      />
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => sender && onSelectProfile(sender)}
                          className="text-sm font-semibold text-slate-900 dark:text-white hover:underline truncate"
                        >
                          <StyledName
                            name={sender?.displayName || 'Server Member'}
                            fontId={sender?.profileFont}
                          />
                        </button>
                        <ServerTagBadge tag={sender?.equippedServerTag} compact />
                        <VipBadge profile={sender} />
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {timeStr}
                        </span>
                      </div>

                      {msg.decryptionError ? (
                        <p className="text-xs italic text-slate-500 mt-0.5">
                          Unable to decrypt with local server key.
                        </p>
                      ) : (
                        <MessageMediaContent
                          kind={msg.messageKind}
                          mediaUrl={msg.decryptedMediaUrl}
                          text={msg.decryptedText}
                          audioDurationSec={msg.audioDurationSec}
                          compactTextClass="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words"
                        />
                      )}
                    </div>

                    <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectCipher(msg)}
                        title="Inspect ciphertext"
                        aria-label="Inspect ciphertext"
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeleteMessage(msg.id)}
                          title="Delete message"
                          aria-label="Delete message"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
                  stagedPhoto ? 'Add a photo caption (optional)...' : `Message #${channel.name}...`
                }
                maxLength={6000}
                className="flex-1 resize-none px-2 py-2 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none max-h-36"
              />
              <button
                type="submit"
                disabled={sending || (!draft.trim() && !stagedPhoto)}
                aria-label="Send message"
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
