import { useState } from 'react';
import { Mic, X } from 'lucide-react';
import type { MessageMediaKind } from '../types/chat';

interface MessageMediaContentProps {
  kind: MessageMediaKind;
  mediaUrl: string | null;
  text: string | null;
  audioDurationSec: number | null;
  isMine?: boolean;
  compactTextClass?: string;
}

function formatDuration(sec: number | null): string {
  if (!sec || sec <= 0) return '0:01';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MessageMediaContent({
  kind,
  mediaUrl,
  text,
  audioDurationSec,
  isMine = false,
  compactTextClass,
}: MessageMediaContentProps) {
  const [zoomOpen, setZoomOpen] = useState(false);

  return (
    <div className="space-y-2">
      {kind === 'image' && mediaUrl && (
        <>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="block rounded-xl overflow-hidden border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <img
              src={mediaUrl}
              alt={text || 'Encrypted photo attachment'}
              className="max-h-72 max-w-full w-auto object-cover rounded-xl"
            />
          </button>

          {zoomOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
              onClick={() => setZoomOpen(false)}
              role="dialog"
              aria-label="Expanded encrypted photo"
            >
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close photo preview"
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={mediaUrl}
                alt={text || 'Encrypted photo attachment'}
                className="max-h-[88vh] max-w-[92vw] object-contain rounded-xl shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
        </>
      )}

      {kind === 'audio' && mediaUrl && (
        <div
          className={`flex flex-col gap-1.5 rounded-xl px-2.5 py-2 ${
            isMine
              ? 'bg-white/10'
              : 'bg-slate-100 dark:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono opacity-85">
            <span className="inline-flex items-center gap-1">
              <Mic className="w-3 h-3" />
              <span>Voice message</span>
            </span>
            <span className="tabular-nums">{formatDuration(audioDurationSec)}</span>
          </div>
          <audio
            src={mediaUrl}
            controls
            preload="metadata"
            className="h-8 w-56 sm:w-64 max-w-full"
          />
        </div>
      )}

      {text && text.trim().length > 0 && (
        <p className={compactTextClass || 'whitespace-pre-wrap break-words'}>{text}</p>
      )}
    </div>
  );
}
