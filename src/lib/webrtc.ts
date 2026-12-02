import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteWebRtcSignal,
  removeRoomPeer,
  sendWebRtcSignal,
  subscribeIncomingSignals,
  subscribeRoomPeers,
  upsertRoomPeer,
} from './firestoreService';
import type { CallPeer } from '../types/chat';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export interface ActiveCallSession {
  roomId: string;
  label: string;
  kind: 'dm' | 'server' | 'lounge';
  serverId?: string;
  channelId?: string;
  recipientUid?: string;
  isPublic?: boolean;
}

export function useWebRtcRoom(session: ActiveCallSession | null, myUid: string | null) {
  const [peers, setPeers] = useState<CallPeer[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [localMediaStream, setLocalMediaStream] = useState<MediaStream | null>(null);
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const pcMapRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const processedSignalsRef = useRef<Set<string>>(new Set());
  const localMediaRef = useRef<MediaStream | null>(null);
  const localScreenRef = useRef<MediaStream | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const stateRef = useRef({ audioEnabled: false, videoEnabled: false, screenSharing: false });

  stateRef.current = { audioEnabled, videoEnabled, screenSharing };
  roomIdRef.current = session?.roomId ?? null;

  const stopAllLocalStreams = useCallback(() => {
    if (localMediaRef.current) {
      localMediaRef.current.getTracks().forEach((t) => t.stop());
      localMediaRef.current = null;
      setLocalMediaStream(null);
    }
    if (localScreenRef.current) {
      localScreenRef.current.getTracks().forEach((t) => t.stop());
      localScreenRef.current = null;
      setLocalScreenStream(null);
    }
    setAudioEnabled(false);
    setVideoEnabled(false);
    setScreenSharing(false);
  }, []);

  const closeAllPeers = useCallback(() => {
    pcMapRef.current.forEach((pc) => pc.close());
    pcMapRef.current.clear();
    pendingIceRef.current.clear();
    processedSignalsRef.current.clear();
    setRemoteStreams({});
  }, []);

  const syncLocalTracksToAllPcs = useCallback(() => {
    const activeStream = localScreenRef.current || localMediaRef.current;
    const tracks = activeStream ? activeStream.getTracks() : [];

    pcMapRef.current.forEach(async (pc, peerUid) => {
      const senders = pc.getSenders();
      // Remove obsolete tracks or replace
      for (const sender of senders) {
        if (sender.track && !tracks.includes(sender.track)) {
          pc.removeTrack(sender);
        }
      }
      for (const track of tracks) {
        const alreadySending = pc.getSenders().some((s) => s.track === track);
        if (!alreadySending && activeStream) {
          pc.addTrack(track, activeStream);
        }
      }
      // Renegotiate if stable
      if (roomIdRef.current && myUid && pc.signalingState === 'stable') {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await sendWebRtcSignal(
            roomIdRef.current,
            myUid,
            peerUid,
            'offer',
            JSON.stringify(offer)
          );
        } catch {
          // Ignore renegotiation race
        }
      }
    });
  }, [myUid]);

  const ensurePeerConnection = useCallback(
    (peerUid: string, roomId: string): RTCPeerConnection => {
      const existing = pcMapRef.current.get(peerUid);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcMapRef.current.set(peerUid, pc);

      // Attach current local tracks
      const media = localMediaRef.current;
      const screen = localScreenRef.current;
      const sourceStream = screen || media;
      if (sourceStream) {
        sourceStream.getTracks().forEach((track) => {
          pc.addTrack(track, sourceStream);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && myUid) {
          void sendWebRtcSignal(
            roomId,
            myUid,
            peerUid,
            'ice',
            JSON.stringify(event.candidate.toJSON())
          );
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({ ...prev, [peerUid]: stream }));
        } else {
          setRemoteStreams((prev) => {
            const nextStream = prev[peerUid] || new MediaStream();
            nextStream.addTrack(event.track);
            return { ...prev, [peerUid]: nextStream };
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          setRemoteStreams((prev) => {
            const next = { ...prev };
            delete next[peerUid];
            return next;
          });
        }
      };

      return pc;
    },
    [myUid]
  );

  // Join/leave Firestore room + manage WebRTC signaling
  useEffect(() => {
    if (!session || !myUid) {
      closeAllPeers();
      stopAllLocalStreams();
      setPeers([]);
      setMediaError(null);
      return;
    }

    const roomId = session.roomId;
    let active = true;

    void upsertRoomPeer(
      roomId,
      myUid,
      { audioEnabled: false, videoEnabled: false, screenSharing: false },
      true
    );

    const unsubPeers = subscribeRoomPeers(roomId, (roomPeers) => {
      if (!active) return;
      setPeers(roomPeers);

      const activeIds = new Set(roomPeers.map((p) => p.uid));
      // Clean up disconnected peers
      pcMapRef.current.forEach((pc, peerUid) => {
        if (!activeIds.has(peerUid)) {
          pc.close();
          pcMapRef.current.delete(peerUid);
          setRemoteStreams((prev) => {
            const next = { ...prev };
            delete next[peerUid];
            return next;
          });
        }
      });

      // Deterministic offerer: smaller UID initiates offer
      for (const peer of roomPeers) {
        if (peer.uid === myUid) continue;
        if (!pcMapRef.current.has(peer.uid) && myUid < peer.uid) {
          const pc = ensurePeerConnection(peer.uid, roomId);
          void (async () => {
            try {
              // Ensure at least a recvonly transceiver so SDP offers work even before cam/mic enabled
              if (pc.getTransceivers().length === 0) {
                pc.addTransceiver('audio', { direction: 'recvonly' });
                pc.addTransceiver('video', { direction: 'recvonly' });
              }
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await sendWebRtcSignal(roomId, myUid, peer.uid, 'offer', JSON.stringify(offer));
            } catch {
              // Ignore signaling race
            }
          })();
        }
      }
    });

    const unsubSignals = subscribeIncomingSignals(roomId, myUid, (signals) => {
      if (!active) return;
      for (const sig of signals) {
        if (processedSignalsRef.current.has(sig.id)) continue;
        processedSignalsRef.current.add(sig.id);

        void (async () => {
          try {
            const pc = ensurePeerConnection(sig.fromUid, roomId);
            if (sig.type === 'offer') {
              const offerDesc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              await pc.setRemoteDescription(new RTCSessionDescription(offerDesc));

              const queued = pendingIceRef.current.get(sig.fromUid) || [];
              for (const cand of queued) {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              }
              pendingIceRef.current.delete(sig.fromUid);

              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await sendWebRtcSignal(
                roomId,
                myUid,
                sig.fromUid,
                'answer',
                JSON.stringify(answer)
              );
            } else if (sig.type === 'answer') {
              const answerDesc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              if (pc.signalingState === 'have-local-offer') {
                await pc.setRemoteDescription(new RTCSessionDescription(answerDesc));
                const queued = pendingIceRef.current.get(sig.fromUid) || [];
                for (const cand of queued) {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                }
                pendingIceRef.current.delete(sig.fromUid);
              }
            } else if (sig.type === 'ice') {
              const cand = JSON.parse(sig.payload) as RTCIceCandidateInit;
              if (pc.remoteDescription) {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } else {
                const list = pendingIceRef.current.get(sig.fromUid) || [];
                list.push(cand);
                pendingIceRef.current.set(sig.fromUid, list);
              }
            }
          } catch {
            // Ignore malformed or stale signal
          } finally {
            void deleteWebRtcSignal(roomId, sig.id);
          }
        })();
      }
    });

    const handleBeforeUnload = () => {
      void removeRoomPeer(roomId, myUid);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      active = false;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      unsubPeers();
      unsubSignals();
      closeAllPeers();
      stopAllLocalStreams();
      void removeRoomPeer(roomId, myUid);
    };
  }, [session?.roomId, myUid, closeAllPeers, ensurePeerConnection, stopAllLocalStreams]);

  const toggleAudio = useCallback(async () => {
    if (!session || !myUid) return;
    setMediaError(null);
    const nextAudio = !stateRef.current.audioEnabled;

    if (nextAudio) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError(
          'Microphone hardware is unavailable here — you remain connected in listen/watch mode.'
        );
        return;
      }
      try {
        let stream = localMediaRef.current;
        if (!stream || stream.getAudioTracks().length === 0) {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          if (!stream) {
            stream = audioStream;
          } else {
            audioStream.getAudioTracks().forEach((t) => stream!.addTrack(t));
          }
          localMediaRef.current = stream;
          setLocalMediaStream(new MediaStream(stream.getTracks()));
        }
        stream.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
        setAudioEnabled(true);
        syncLocalTracksToAllPcs();
        await upsertRoomPeer(
          session.roomId,
          myUid,
          {
            audioEnabled: true,
            videoEnabled: stateRef.current.videoEnabled,
            screenSharing: stateRef.current.screenSharing,
          },
          false
        );
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Microphone permission was blocked. Allow mic access in your browser bar, or stay in listen/watch mode.'
            : 'No microphone detected — you are still connected in listen/watch mode.';
        setMediaError(msg);
      }
    } else {
      localMediaRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setAudioEnabled(false);
      await upsertRoomPeer(
        session.roomId,
        myUid,
        {
          audioEnabled: false,
          videoEnabled: stateRef.current.videoEnabled,
          screenSharing: stateRef.current.screenSharing,
        },
        false
      );
    }
  }, [session, myUid, syncLocalTracksToAllPcs]);

  const toggleVideo = useCallback(async () => {
    if (!session || !myUid) return;
    setMediaError(null);
    const nextVideo = !stateRef.current.videoEnabled;

    if (nextVideo) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Camera is unavailable here — you remain connected in watch-only mode.');
        return;
      }
      try {
        let stream = localMediaRef.current;
        if (!stream || stream.getVideoTracks().length === 0) {
          const vidStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          });
          if (!stream) {
            stream = vidStream;
          } else {
            vidStream.getVideoTracks().forEach((t) => stream!.addTrack(t));
          }
          localMediaRef.current = stream;
          setLocalMediaStream(new MediaStream(stream.getTracks()));
        }
        stream.getVideoTracks().forEach((t) => {
          t.enabled = true;
        });
        setVideoEnabled(true);
        syncLocalTracksToAllPcs();
        await upsertRoomPeer(
          session.roomId,
          myUid,
          {
            audioEnabled: stateRef.current.audioEnabled,
            videoEnabled: true,
            screenSharing: stateRef.current.screenSharing,
          },
          false
        );
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission blocked — you can still watch other callers and screen streams.'
            : 'No camera detected — you remain connected in watch-only mode.';
        setMediaError(msg);
      }
    } else {
      localMediaRef.current?.getVideoTracks().forEach((t) => {
        t.stop();
        localMediaRef.current?.removeTrack(t);
      });
      if (localMediaRef.current) {
        setLocalMediaStream(
          localMediaRef.current.getTracks().length > 0
            ? new MediaStream(localMediaRef.current.getTracks())
            : null
        );
      }
      setVideoEnabled(false);
      syncLocalTracksToAllPcs();
      await upsertRoomPeer(
        session.roomId,
        myUid,
        {
          audioEnabled: stateRef.current.audioEnabled,
          videoEnabled: false,
          screenSharing: stateRef.current.screenSharing,
        },
        false
      );
    }
  }, [session, myUid, syncLocalTracksToAllPcs]);

  const toggleScreenShare = useCallback(async () => {
    if (!session || !myUid) return;
    setMediaError(null);
    const nextScreen = !stateRef.current.screenSharing;

    if (nextScreen) {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setMediaError('Screen streaming is not supported in this browser.');
        return;
      }
      try {
        let displayStream: MediaStream;
        try {
          displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
          });
        } catch {
          displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false,
          });
        }
        localScreenRef.current = displayStream;
        setLocalScreenStream(displayStream);
        setScreenSharing(true);

        const [videoTrack] = displayStream.getVideoTracks();
        if (videoTrack) {
          videoTrack.onended = () => {
            localScreenRef.current = null;
            setLocalScreenStream(null);
            setScreenSharing(false);
            syncLocalTracksToAllPcs();
            if (roomIdRef.current && myUid) {
              void upsertRoomPeer(
                roomIdRef.current,
                myUid,
                {
                  audioEnabled: stateRef.current.audioEnabled,
                  videoEnabled: stateRef.current.videoEnabled,
                  screenSharing: false,
                },
                false
              );
            }
          };
        }

        syncLocalTracksToAllPcs();
        await upsertRoomPeer(
          session.roomId,
          myUid,
          {
            audioEnabled: stateRef.current.audioEnabled,
            videoEnabled: stateRef.current.videoEnabled,
            screenSharing: true,
          },
          false
        );
      } catch {
        setMediaError(
          'Screen share was cancelled or blocked — you remain connected to watch streams.'
        );
      }
    } else {
      localScreenRef.current?.getTracks().forEach((t) => t.stop());
      localScreenRef.current = null;
      setLocalScreenStream(null);
      setScreenSharing(false);
      syncLocalTracksToAllPcs();
      await upsertRoomPeer(
        session.roomId,
        myUid,
        {
          audioEnabled: stateRef.current.audioEnabled,
          videoEnabled: stateRef.current.videoEnabled,
          screenSharing: false,
        },
        false
      );
    }
  }, [session, myUid, syncLocalTracksToAllPcs]);

  const dismissMediaError = useCallback(() => setMediaError(null), []);

  return {
    peers,
    remoteStreams,
    localMediaStream,
    localScreenStream,
    audioEnabled,
    videoEnabled,
    screenSharing,
    mediaError,
    dismissMediaError,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
  };
}
