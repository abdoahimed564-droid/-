import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  PhoneOff,
  Radio,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { StyledName } from './StyledName';
import type { CallPeer, PublicProfile } from '../types/chat';

interface VideoTileProps {
  stream: MediaStream | null;
  muted?: boolean;
  label: string;
  handle?: string;
  avatarColor: string;
  avatarUrl?: string | null;
  decorationId?: string | null;
  frameId?: string | null;
  fontId?: string | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  spotlight?: boolean;
  onClick?: () => void;
}

function VideoTile({
  stream,
  muted = false,
  label,
  handle,
  avatarColor,
  avatarUrl,
  decorationId,
  frameId,
  fontId,
  audioEnabled,
  videoEnabled,
  screenSharing,
  spotlight = false,
  onClick,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasActiveVideoTrack =
    stream !== null &&
    stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      onClick={onClick}
      className={`relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 flex items-center justify-center cursor-pointer transition-all ${
        spotlight ? 'aspect-video w-full' : 'aspect-video'
      }`}
    >
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className={
            hasActiveVideoTrack
              ? `w-full h-full ${screenSharing ? 'object-contain bg-slate-950' : 'object-cover'}`
              : 'opacity-0 w-px h-px absolute pointer-events-none'
          }
        />
      )}

      {!hasActiveVideoTrack && (
        <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
          <Avatar
            displayName={label}
            color={avatarColor}
            avatarUrl={avatarUrl}
            decorationId={decorationId}
            frameId={frameId}
            size="lg"
          />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-white">
              <StyledName name={label} fontId={fontId} />
            </p>
            {handle && <p className="text-xs font-mono text-slate-400">@{handle}</p>}
          </div>
        </div>
      )}

      {/* Bottom Tile Overlay */}
      <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2 min-w-0">
          <StyledName name={label} fontId={fontId} className="text-xs font-medium truncate" />
          {screenSharing && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 shrink-0">
              <Radio className="w-3 h-3" />
              Live stream
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {audioEnabled ? (
            <Mic className="w-3.5 h-3.5 text-emerald-300" />
          ) : (
            <MicOff className="w-3.5 h-3.5 text-rose-300" />
          )}
          {videoEnabled && <Video className="w-3.5 h-3.5 text-slate-200" />}
        </div>
      </div>
    </div>
  );
}

interface CallStageProps {
  roomLabel: string;
  compact?: boolean;
  myProfile: PublicProfile;
  peers: CallPeer[];
  profilesByUid: Record<string, PublicProfile>;
  remoteStreams: Record<string, MediaStream>;
  localMediaStream: MediaStream | null;
  localScreenStream: MediaStream | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  mediaError: string | null;
  onDismissMediaError?: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onLeave: () => void;
}

export function CallStage({
  roomLabel,
  compact = false,
  myProfile,
  peers,
  profilesByUid,
  remoteStreams,
  localMediaStream,
  localScreenStream,
  audioEnabled,
  videoEnabled,
  screenSharing,
  mediaError,
  onDismissMediaError,
  onToggleAudio,
  onToggleVideo,
  onToggleScreen,
  onLeave,
}: CallStageProps) {
  const [spotlightUid, setSpotlightUid] = useState<string | null>(null);
  const [expandedCompact, setExpandedCompact] = useState(false);

  const remotePeers = peers.filter((p) => p.uid !== myUidSafe(myProfile));
  const myStream = localScreenStream || localMediaStream;

  const isExpanded = !compact || expandedCompact;

  return (
    <div
      className={`bg-slate-950 text-white flex flex-col ${
        compact && !expandedCompact
          ? 'border-b border-slate-800'
          : 'flex-1 h-full overflow-hidden'
      }`}
    >
      {/* Stage Top Bar */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Video className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-white truncate">
              {roomLabel}
            </h3>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {peers.length} {peers.length === 1 ? 'participant' : 'participants'} · WebRTC P2P
              encrypted
            </p>
          </div>
        </div>

        {compact && (
          <button
            type="button"
            onClick={() => setExpandedCompact((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors shrink-0"
          >
            {expandedCompact ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Dock</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand</span>
              </>
            )}
          </button>
        )}
      </div>

      {mediaError && (
        <div className="mx-4 sm:mx-6 mt-3 px-3.5 py-2 rounded-lg bg-amber-950/60 border border-amber-800/70 text-xs text-amber-100 flex items-center justify-between gap-3">
          <span>{mediaError}</span>
          {onDismissMediaError && (
            <button
              type="button"
              onClick={onDismissMediaError}
              aria-label="Dismiss notice"
              className="p-1 rounded hover:bg-amber-900/50 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Video & Stream Grid */}
      <div
        className={`flex-1 overflow-y-auto p-4 sm:p-6 ${
          isExpanded ? '' : 'max-h-72'
        }`}
      >
        <div className="max-w-5xl mx-auto space-y-4">
          {spotlightUid && (
            <div className="space-y-2">
              {spotlightUid === myProfile.uid ? (
                <VideoTile
                  stream={myStream}
                  muted
                  label={`${myProfile.displayName} (You)`}
                  handle={myProfile.handle}
                  avatarColor={myProfile.avatarColor}
                  avatarUrl={myProfile.avatarDataUrl}
                  decorationId={myProfile.profileDecoration}
                  frameId={myProfile.profileFrame}
                  fontId={myProfile.profileFont}
                  audioEnabled={audioEnabled}
                  videoEnabled={videoEnabled}
                  screenSharing={screenSharing}
                  spotlight
                  onClick={() => setSpotlightUid(null)}
                />
              ) : (
                (() => {
                  const p = remotePeers.find((rp) => rp.uid === spotlightUid);
                  if (!p) return null;
                  const prof = profilesByUid[p.uid];
                  return (
                    <VideoTile
                      stream={remoteStreams[p.uid] || null}
                      label={prof?.displayName || 'Participant'}
                      handle={prof?.handle}
                      avatarColor={prof?.avatarColor || '#334155'}
                      avatarUrl={prof?.avatarDataUrl}
                      decorationId={prof?.profileDecoration}
                      frameId={prof?.profileFrame}
                      fontId={prof?.profileFont}
                      audioEnabled={p.audioEnabled}
                      videoEnabled={p.videoEnabled}
                      screenSharing={p.screenSharing}
                      spotlight
                      onClick={() => setSpotlightUid(null)}
                    />
                  );
                })()
              )}
            </div>
          )}

          <div
            className={`grid gap-4 ${
              remotePeers.length === 0
                ? 'grid-cols-1 max-w-2xl mx-auto'
                : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {spotlightUid !== myProfile.uid && (
              <VideoTile
                stream={myStream}
                muted
                label={`${myProfile.displayName} (You)`}
                handle={myProfile.handle}
                avatarColor={myProfile.avatarColor}
                avatarUrl={myProfile.avatarDataUrl}
                decorationId={myProfile.profileDecoration}
                frameId={myProfile.profileFrame}
                fontId={myProfile.profileFont}
                audioEnabled={audioEnabled}
                videoEnabled={videoEnabled}
                screenSharing={screenSharing}
                onClick={() => setSpotlightUid(myProfile.uid)}
              />
            )}

            {remotePeers.map((peer) => {
              if (spotlightUid === peer.uid) return null;
              const prof = profilesByUid[peer.uid];
              return (
                <VideoTile
                  key={peer.uid}
                  stream={remoteStreams[peer.uid] || null}
                  label={prof?.displayName || 'Participant'}
                  handle={prof?.handle}
                  avatarColor={prof?.avatarColor || '#334155'}
                  avatarUrl={prof?.avatarDataUrl}
                  decorationId={prof?.profileDecoration}
                  frameId={prof?.profileFrame}
                  fontId={prof?.profileFont}
                  audioEnabled={peer.audioEnabled}
                  videoEnabled={peer.videoEnabled}
                  screenSharing={peer.screenSharing}
                  onClick={() => setSpotlightUid(peer.uid)}
                />
              );
            })}
          </div>

          {remotePeers.length === 0 && (
            <p className="text-center text-xs text-slate-400">
              Waiting for other participants to join. Turn on your camera, mic, or click Stream
              Screen below.
            </p>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="px-3 sm:px-4 py-3 border-t border-slate-800 bg-slate-900 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onToggleAudio}
          className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            audioEnabled
              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {audioEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          <span>{audioEnabled ? 'Mute mic' : 'Unmute mic'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleVideo}
          className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            videoEnabled
              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          <span>{videoEnabled ? 'Stop camera' : 'Start camera'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleScreen}
          className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            screenSharing
              ? 'bg-amber-600 text-white hover:bg-amber-500'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <MonitorUp className="w-4 h-4" />
          <span>{screenSharing ? 'Stop stream' : 'Stream screen'}</span>
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
        >
          <PhoneOff className="w-4 h-4" />
          <span>Leave call</span>
        </button>
      </div>
    </div>
  );
}

function myUidSafe(profile: PublicProfile): string {
  return profile.uid;
}
