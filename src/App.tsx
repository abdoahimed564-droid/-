/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, updateProfile, type User } from 'firebase/auth';
import {
  Coins,
  Crown,
  Globe,
  Lock,
  MessageSquarePlus,
  PhoneCall,
  Plus,
  Radio,
  Rocket,
  Server as ServerIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { auth, firebaseProjectId, googleProvider } from './lib/firebase';
import {
  awardActivityCoins,
  checkHandleAvailable,
  createUserProfileAndVault,
  decryptChannelMessagesBatch,
  decryptEnvelope,
  decryptMessagesBatch,
  deleteChannelMessage,
  deleteMessageForEveryone,
  endLiveCall,
  fetchPrivateVault,
  fetchServerById,
  fetchUserProfile,
  getOrCreateConversation,
  isValidHandleFormat,
  joinServerByInviteCode,
  joinServerWithServerDoc,
  leaveServer,
  resolveServerKey,
  rotatePublicKey,
  sanitizeHandle,
  sendEncryptedMessage,
  sendServerChannelMessage,
  subscribeActiveLiveCalls,
  subscribeChannelMessages,
  subscribeConversations,
  subscribeDiscoverableUsers,
  subscribeJoinedServers,
  subscribeMessages,
  subscribePrivateVault,
  subscribePublicServers,
  subscribeServer,
  subscribeServerChannels,
  subscribeServerMembers,
  subscribeSiteConfig,
  subscribeUserProfile,
  updateConversationTimer,
  updateUserPresenceHeartbeat,
  upsertLiveCall,
  type OutgoingMessageInput,
} from './lib/firestoreService';
import { generateIdentityKeyPair } from './lib/crypto';
import {
  loadAllVerifiedContacts,
  loadLocalIdentity,
  removeVerifiedContact,
  saveLocalIdentity,
  saveVerifiedContact,
} from './lib/keystore';
import { loadLocalCachedAppLock, verifyAppLockPasswordHash } from './lib/passwordLock';
import {
  PRESENCE_HEARTBEAT_MS,
  getEffectivePresenceStatus,
  getPresenceDisplayMeta,
  isLiveCallActiveAndFresh,
  isUserTrulyOnline,
} from './lib/presence';
import { useWebRtcRoom, type ActiveCallSession } from './lib/webrtc';
import {
  AdminPanelModal,
  clearAdminSessionToken,
  type AdminRequestedTarget,
} from './components/AdminPanelModal';
import { AuthScreen } from './components/AuthScreen';
import { CallStage } from './components/CallStage';
import { ChatThread } from './components/ChatThread';
import { CipherInspectorModal } from './components/CipherInspectorModal';
import { CustomSiteElementsOverlay } from './components/CustomSiteElementsOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IncomingCallBanner } from './components/IncomingCallBanner';
import { parseSiteBuilderData, type SitePageKey } from './lib/siteBuilderTypes';
import { MemberListPanel } from './components/MemberListPanel';
import { NewChatModal } from './components/NewChatModal';
import { OnboardingModal } from './components/OnboardingModal';
import { PrivacySettingsModal } from './components/PrivacySettingsModal';
import { PrivacyVeilOverlay } from './components/PrivacyVeilOverlay';
import { ServerBoostModal } from './components/ServerBoostModal';
import { ServerChannelChat } from './components/ServerChannelChat';
import { ServerModal } from './components/ServerModal';
import { ServerRail } from './components/ServerRail';
import { ServerSidebar } from './components/ServerSidebar';
import { ShopModal, type ShopTab } from './components/ShopModal';
import { Sidebar, type SidebarConversationItem } from './components/Sidebar';
import { UserProfileModal } from './components/UserProfileModal';
import { VerificationDrawer } from './components/VerificationDrawer';
import { PENDING_VIP_SESSION_STORAGE_KEY, VipModal } from './components/VipModal';
import type {
  Conversation,
  DecryptedChannelMessage,
  DecryptedMessage,
  JoinedServerRef,
  LiveCall,
  LocalIdentity,
  PrivateVault,
  PublicProfile,
  Server,
  ServerChannel,
  ServerMember,
  SiteConfig,
  VerifiedContactRecord,
} from './types/chat';

function HavenWorkspace() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = window.localStorage.getItem('cipherline-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('cipherline-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  // Auth & Identity
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [anonymousProviderDisabled, setAnonymousProviderDisabled] = useState(false);

  const [bootstrappingAccount, setBootstrappingAccount] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [myProfile, setMyProfile] = useState<PublicProfile | null>(null);
  const [myVault, setMyVault] = useState<PrivateVault | null>(null);
  const [localIdentity, setLocalIdentity] = useState<LocalIdentity | null>(null);

  // DM Workspace Data
  const [discoverableUsers, setDiscoverableUsers] = useState<PublicProfile[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [profilesByUid, setProfilesByUid] = useState<Record<string, PublicProfile>>({});
  const [decryptedPreviews, setDecryptedPreviews] = useState<Record<string, string | null>>({});
  const [verifiedContacts, setVerifiedContacts] = useState<
    Record<string, VerifiedContactRecord>
  >({});

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [dmMessages, setDmMessages] = useState<DecryptedMessage[]>([]);
  const [loadingDmMessages, setLoadingDmMessages] = useState(false);

  // Server Workspace Data
  const [joinedServerRefs, setJoinedServerRefs] = useState<JoinedServerRef[]>([]);
  const [joinedServersMap, setJoinedServersMap] = useState<Record<string, Server>>({});
  const [publicServers, setPublicServers] = useState<Server[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [serverChannels, setServerChannels] = useState<ServerChannel[]>([]);
  const [serverMembers, setServerMembers] = useState<ServerMember[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [serverKey, setServerKey] = useState<CryptoKey | null>(null);
  const [channelMessages, setChannelMessages] = useState<DecryptedChannelMessage[]>([]);
  const [loadingChannelMessages, setLoadingChannelMessages] = useState(false);
  const [showMemberPanel, setShowMemberPanel] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // WebRTC Call & Stream State + Real-Time Presence & Live Call Invites
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const webrtc = useWebRtcRoom(activeCall, user?.uid ?? null);
  const [presenceNowMs, setPresenceNowMs] = useState<number>(() => Date.now());
  const [liveCalls, setLiveCalls] = useState<LiveCall[]>([]);
  const [declinedCallKeys, setDeclinedCallKeys] = useState<Record<string, number>>({});
  const [joiningCallId, setJoiningCallId] = useState<string | null>(null);

  // Modals & Drawers
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverModalInitialTab, setServerModalInitialTab] = useState<'create' | 'join'>('create');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [revealPasswordOnSettingsOpen, setRevealPasswordOnSettingsOpen] = useState(false);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [shopModalOpen, setShopModalOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('decorations');
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminRequestedTarget, setAdminRequestedTarget] = useState<AdminRequestedTarget | null>(null);
  const [boostModalState, setBoostModalState] = useState<{
    open: boolean;
    initialTab: 'boost' | 'tag';
  }>({ open: false, initialTab: 'boost' });
  const [pendingInviteSlug, setPendingInviteSlug] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invite')?.trim() || null;
  });
  const [pendingVipSessionId, setPendingVipSessionId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('vip_session_id')?.trim() ||
      window.localStorage.getItem(PENDING_VIP_SESSION_STORAGE_KEY)
    );
  });
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [inspectedMessage, setInspectedMessage] = useState<
    DecryptedMessage | DecryptedChannelMessage | null
  >(null);
  const [inspectedProfile, setInspectedProfile] = useState<PublicProfile | null>(null);
  const [screenLocked, setScreenLocked] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(() => {
    try {
      const raw = window.localStorage.getItem('haven_cached_site_config_v1');
      return raw ? (JSON.parse(raw) as SiteConfig) : null;
    } catch {
      return null;
    }
  });

  const [livePreviewConfig, setLivePreviewConfig] = useState<{
    siteName?: string;
    announcement?: string;
    customCss?: string;
    builderData?: ReturnType<typeof parseSiteBuilderData>;
  } | null>(null);

  const builderData = useMemo(
    () => livePreviewConfig?.builderData || parseSiteBuilderData(siteConfig?.builderJson),
    [livePreviewConfig, siteConfig?.builderJson]
  );

  const effectiveSiteConfig = useMemo<SiteConfig | null>(() => {
    if (!livePreviewConfig) return siteConfig;
    return {
      siteName: livePreviewConfig.siteName ?? siteConfig?.siteName ?? 'Haven',
      announcement: livePreviewConfig.announcement ?? siteConfig?.announcement ?? '',
      customCss: livePreviewConfig.customCss ?? siteConfig?.customCss ?? '',
      builderJson: siteConfig?.builderJson,
      updatedBy: siteConfig?.updatedBy ?? '',
    };
  }, [livePreviewConfig, siteConfig]);

  const isBuilderPreview = useMemo(
    () => new URLSearchParams(window.location.search).get('builder') === '1',
    []
  );

  const isBuilderAuthScreen = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('preview') === '1' && params.get('screen') === 'auth';
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') !== '1') return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as {
        type?: string;
        siteName?: string;
        announcement?: string;
        customCss?: string;
        builderData?: ReturnType<typeof parseSiteBuilderData>;
      } | null;
      if (!msg || msg.type !== 'haven:live-builder-preview') return;
      setLivePreviewConfig({
        siteName: msg.siteName,
        announcement: msg.announcement,
        customCss: msg.customCss,
        builderData: msg.builderData,
      });
    };
    window.addEventListener('message', onMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'haven:preview-ready' }, window.location.origin);
    }
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const openSecondsRef = useRef(0);
  const talkSecondsRef = useRef(0);
  const isTalkingRef = useRef(false);
  const pendingDisplayNameRef = useRef<string | null>(null);
  const myProfileRef = useRef<PublicProfile | null>(null);
  const activeCallRef = useRef<ActiveCallSession | null>(null);
  myProfileRef.current = myProfile;
  activeCallRef.current = activeCall;
  isTalkingRef.current = Boolean(activeCall && webrtc.audioEnabled);

  // Ctrl/Cmd + L privacy veil shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setScreenLocked((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const bootstrapUserAccount = useCallback(async (firebaseUser: User) => {
    setBootstrappingAccount(true);
    setBootstrapError(null);
    try {
      let [profile, loadedIdentity, verified] = await Promise.all([
        fetchUserProfile(firebaseUser.uid),
        loadLocalIdentity(firebaseUser.uid),
        loadAllVerifiedContacts(),
      ]);
      let identity = loadedIdentity;
      const pendingName = (pendingDisplayNameRef.current || firebaseUser.displayName || '').trim().slice(0, 64);
      pendingDisplayNameRef.current = null;

      if (!profile && pendingName) {
        identity = identity || (await generateIdentityKeyPair(firebaseUser.uid));
        await saveLocalIdentity(identity);
        let baseHandle = sanitizeHandle(pendingName);
        if (!isValidHandleFormat(baseHandle)) {
          baseHandle = `user_${firebaseUser.uid.slice(0, 6).toLowerCase()}`;
        }
        let chosenHandle = baseHandle;
        const baseAvailable = await checkHandleAvailable(baseHandle).catch(() => false);
        if (!baseAvailable) {
          const suffix = firebaseUser.uid.slice(0, 5).toLowerCase();
          chosenHandle = `${baseHandle.slice(0, 18)}_${suffix}`;
          const suffixedAvailable = await checkHandleAvailable(chosenHandle).catch(() => false);
          if (!suffixedAvailable) {
            chosenHandle = `u_${firebaseUser.uid.slice(0, 10).toLowerCase()}`;
          }
        }
        await createUserProfileAndVault(firebaseUser, identity, pendingName, chosenHandle, true);
        profile = await fetchUserProfile(firebaseUser.uid);
      } else if (profile && !identity) {
        // Automatically set up device encryption seamlessly without manual key steps
        identity = await generateIdentityKeyPair(firebaseUser.uid);
        await saveLocalIdentity(identity);
        await rotatePublicKey(firebaseUser.uid, identity).catch(() => {});
      }
      const vault = profile ? await fetchPrivateVault(firebaseUser.uid) : null;
      setMyProfile(profile);
      setMyVault(vault);
      setLocalIdentity(identity);
      setVerifiedContacts(verified);
      if (profile) {
        setProfilesByUid((prev) => ({ ...prev, [profile.uid]: profile }));
      }
    } catch (err) {
      let readable = err instanceof Error ? err.message : 'Unable to load your Haven account.';
      try {
        const parsed = JSON.parse(readable) as { error?: string; path?: string };
        if (parsed.error) {
          readable = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Plain error message
      }
      setBootstrapError(readable);
    } finally {
      setBootstrappingAccount(false);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setBootstrapError(null);
      setMyProfile(null);
      setMyVault(null);
      setLocalIdentity(null);
      setConversations([]);
      setSelectedConversationId(null);
      setSelectedServerId(null);
      setSelectedChannelId(null);
      setActiveCall(null);

      if (!firebaseUser) {
        setBootstrappingAccount(false);
        return;
      }

      void bootstrapUserAccount(firebaseUser);
    });
    return () => unsub();
  }, [bootstrapUserAccount]);

  const isFullyReady = Boolean(user && myProfile && localIdentity);

  // Reward +1 coin/min while Haven is open and +1 coin/min while talking in voice/video calls
  useEffect(() => {
    if (!isFullyReady || !user?.uid) {
      openSecondsRef.current = 0;
      talkSecondsRef.current = 0;
      return;
    }

    const uid = user.uid;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        openSecondsRef.current += 10;
      }
      if (isTalkingRef.current) {
        talkSecondsRef.current += 10;
      }

      const openCoins = Math.floor(openSecondsRef.current / 60);
      const talkCoins = Math.floor(talkSecondsRef.current / 60);
      const totalEarned = openCoins + talkCoins;

      if (totalEarned > 0) {
        openSecondsRef.current -= openCoins * 60;
        talkSecondsRef.current -= talkCoins * 60;
        void awardActivityCoins(uid, totalEarned).catch(() => {});
      }
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [isFullyReady, user?.uid]);

  // Auto-join readable ?invite=<slug> links once signed in & onboarded
  useEffect(() => {
    if (!isFullyReady || !localIdentity || !pendingInviteSlug) return;
    const slug = pendingInviteSlug;
    setPendingInviteSlug(null);

    const url = new URL(window.location.href);
    if (url.searchParams.has('invite')) {
      url.searchParams.delete('invite');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }

    void joinServerByInviteCode(localIdentity, slug)
      .then((srv) => {
        setSelectedServerId(srv.id);
        setSelectedChannelId(null);
      })
      .catch(() => {
        setServerModalOpen(true);
      });
  }, [isFullyReady, localIdentity, pendingInviteSlug]);

  // Open VIP modal automatically if returning from Stripe Checkout (?vip_session_id=...)
  useEffect(() => {
    if (!isFullyReady) return;
    const params = new URLSearchParams(window.location.search);
    const returnedSession = params.get('vip_session_id')?.trim();
    const cancelled = params.get('vip_cancelled');
    if (returnedSession || cancelled) {
      if (returnedSession) {
        window.localStorage.setItem(PENDING_VIP_SESSION_STORAGE_KEY, returnedSession);
        setPendingVipSessionId(returnedSession);
        setVipModalOpen(true);
      }
      const url = new URL(window.location.href);
      url.searchParams.delete('vip_session_id');
      url.searchParams.delete('vip_cancelled');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, [isFullyReady]);

  // Core user subscriptions
  useEffect(() => {
    if (!user || !myProfile || !localIdentity) return;

    const unsubProfile = subscribeUserProfile(user.uid, (p) => {
      if (p) {
        setMyProfile(p);
        setProfilesByUid((prev) => ({ ...prev, [p.uid]: p }));
      }
    });
    const unsubVault = subscribePrivateVault(user.uid, (v) => {
      if (v) setMyVault(v);
    });
    const unsubDirectory = subscribeDiscoverableUsers((users) => {
      setDiscoverableUsers(users);
      setProfilesByUid((prev) => {
        const next = { ...prev };
        for (const u of users) next[u.uid] = u;
        return next;
      });
    });

    setLoadingConversations(true);
    const unsubConversations = subscribeConversations(user.uid, (convs) => {
      setConversations(convs);
      setLoadingConversations(false);
    });

    const unsubJoinedServers = subscribeJoinedServers(user.uid, (refs) => {
      setJoinedServerRefs(refs);
    });
    const unsubPublicServers = subscribePublicServers((servers) => {
      setPublicServers(servers);
    });
    const unsubSiteConfig = subscribeSiteConfig((cfg) => {
      setSiteConfig(cfg);
      if (cfg) {
        try {
          window.localStorage.setItem('haven_cached_site_config_v1', JSON.stringify(cfg));
        } catch {
          // ignore cache write issues
        }
      }
    });
    const unsubLiveCalls = subscribeActiveLiveCalls(user.uid, (calls) => {
      setLiveCalls(calls);
    });

    return () => {
      unsubProfile();
      unsubVault();
      unsubDirectory();
      unsubConversations();
      unsubJoinedServers();
      unsubPublicServers();
      unsubSiteConfig();
      unsubLiveCalls();
    };
  }, [user, myProfile?.uid, localIdentity?.keyFingerprint]);

  // Real-time online/offline presence heartbeat & clock tick
  useEffect(() => {
    if (!isFullyReady || !user?.uid) return;
    const uid = user.uid;

    const sendHeartbeat = (forceOnline?: boolean) => {
      const desiredOnline =
        typeof forceOnline === 'boolean'
          ? forceOnline
          : myProfileRef.current?.status !== 'invisible';
      void updateUserPresenceHeartbeat(uid, desiredOnline).catch(() => {});
    };

    setPresenceNowMs(Date.now());
    sendHeartbeat();

    const heartbeatTimer = window.setInterval(() => {
      sendHeartbeat();
    }, PRESENCE_HEARTBEAT_MS);

    const clockTimer = window.setInterval(() => {
      setPresenceNowMs(Date.now());
    }, 10_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setPresenceNowMs(Date.now());
        sendHeartbeat();
      }
    };

    const onPageHide = () => {
      sendHeartbeat(false);
      if (activeCallRef.current) {
        void endLiveCall(uid, activeCallRef.current.roomId);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);

    return () => {
      window.clearInterval(heartbeatTimer);
      window.clearInterval(clockTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onPageHide);
    };
  }, [isFullyReady, user?.uid, myProfile?.status]);

  // Broadcast live call / lounge session so online users can accept or decline
  useEffect(() => {
    if (!isFullyReady || !user?.uid || !activeCall || !myProfileRef.current) return;
    const uid = user.uid;
    const roomId = activeCall.roomId;
    const callKind =
      activeCall.kind === 'dm'
        ? 'dm'
        : activeCall.kind === 'lounge'
          ? 'public-lounge'
          : 'server-lounge';
    const isPublicBroadcast =
      activeCall.kind !== 'dm' ? (activeCall.isPublic ?? true) : false;

    const publishPresenceInCall = () => {
      const host = myProfileRef.current;
      if (!host) return;
      void upsertLiveCall({
        roomId,
        host,
        roomLabel: activeCall.label,
        kind: callKind,
        isPublic: isPublicBroadcast,
        serverId: activeCall.serverId ?? null,
        channelId: activeCall.channelId ?? null,
        recipientUid: activeCall.recipientUid ?? null,
      }).catch(() => {});
    };

    publishPresenceInCall();
    const keepAliveTimer = window.setInterval(publishPresenceInCall, 25_000);

    return () => {
      window.clearInterval(keepAliveTimer);
      void endLiveCall(uid, roomId);
    };
  }, [
    isFullyReady,
    user?.uid,
    activeCall?.roomId,
    activeCall?.kind,
    activeCall?.label,
    activeCall?.isPublic,
    activeCall?.serverId,
    activeCall?.channelId,
    activeCall?.recipientUid,
  ]);

  // Apply live SiteConfig / Builder document title
  useEffect(() => {
    const activeBrand =
      builderData.titles.brandName.trim() || effectiveSiteConfig?.siteName?.trim();
    if (activeBrand) {
      document.title = `${activeBrand} — Encrypted Spaces, Voice & Video`;
    }
  }, [effectiveSiteConfig?.siteName, builderData.titles.brandName]);

  // Subscribe to each joined server document
  useEffect(() => {
    if (!isFullyReady) {
      setJoinedServersMap({});
      return;
    }
    const unsubs = joinedServerRefs.map((ref) =>
      subscribeServer(ref.serverId, (srv) => {
        setJoinedServersMap((prev) => {
          const next = { ...prev };
          if (srv) {
            next[ref.serverId] = srv;
          } else {
            delete next[ref.serverId];
          }
          return next;
        });
      })
    );
    return () => unsubs.forEach((fn) => fn());
  }, [joinedServerRefs, isFullyReady]);

  const joinedServersList = useMemo(() => {
    return joinedServerRefs
      .map((ref) => joinedServersMap[ref.serverId])
      .filter((s): s is Server => Boolean(s));
  }, [joinedServerRefs, joinedServersMap]);

  const joinedServerIds = useMemo(
    () => new Set(joinedServerRefs.map((r) => r.serverId)),
    [joinedServerRefs]
  );

  // Ensure Note to Self exists if user has no DMs yet
  useEffect(() => {
    if (!isFullyReady || loadingConversations || !user) return;
    if (conversations.length === 0) {
      void getOrCreateConversation(
        user.uid,
        user.uid,
        myVault?.privacySettings?.disappearDefaultSeconds ?? 0
      ).then((conv) => {
        setSelectedConversationId((prev) => prev ?? conv.id);
      });
    }
  }, [isFullyReady, loadingConversations, conversations.length, user, myVault]);

  // Subscribe to profiles of DM partners + server members + call peers
  useEffect(() => {
    if (!user || !isFullyReady) return;
    const uids = new Set<string>();
    for (const conv of conversations) {
      const otherUid = conv.participantA === user.uid ? conv.participantB : conv.participantA;
      if (otherUid !== user.uid) uids.add(otherUid);
    }
    for (const m of serverMembers) {
      uids.add(m.uid);
    }
    for (const p of webrtc.peers) {
      uids.add(p.uid);
    }

    const unsubs: Array<() => void> = [];
    for (const uid of uids) {
      unsubs.push(
        subscribeUserProfile(uid, (profile) => {
          if (profile) {
            setProfilesByUid((prev) => ({ ...prev, [uid]: profile }));
          }
        })
      );
    }
    return () => unsubs.forEach((fn) => fn());
  }, [conversations, serverMembers, webrtc.peers, user, isFullyReady]);

  // Decrypt DM sidebar previews
  useEffect(() => {
    if (!localIdentity) return;
    let cancelled = false;
    (async () => {
      const updates: Record<string, string | null> = {};
      await Promise.all(
        conversations.map(async (conv) => {
          if (!conv.lastMessage) {
            updates[conv.id] = null;
            return;
          }
          updates[conv.id] = await decryptEnvelope(conv.lastMessage, conv.id, localIdentity);
        })
      );
      if (!cancelled) setDecryptedPreviews(updates);
    })();
    return () => {
      cancelled = true;
    };
  }, [conversations, localIdentity]);

  // Subscribe to active DM messages
  useEffect(() => {
    if (selectedServerId !== null || !selectedConversationId || !user || !localIdentity) {
      setDmMessages([]);
      return;
    }

    let cancelled = false;
    setLoadingDmMessages(true);
    const unsub = subscribeMessages(selectedConversationId, user.uid, async (encrypted) => {
      const decrypted = await decryptMessagesBatch(
        encrypted,
        selectedConversationId,
        localIdentity
      );
      if (!cancelled) {
        setDmMessages(decrypted);
        setLoadingDmMessages(false);
      }
      const now = Date.now();
      for (const msg of encrypted) {
        if (msg.expiresAtMs && msg.expiresAtMs <= now) {
          void deleteMessageForEveryone(selectedConversationId, msg.id, false).catch(() => {});
        }
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [selectedServerId, selectedConversationId, user, localIdentity]);

  // Subscribe to selected Server channels, members, and resolve its E2EE serverKey
  useEffect(() => {
    if (!selectedServerId || !localIdentity) {
      setServerChannels([]);
      setServerMembers([]);
      setServerKey(null);
      return;
    }

    const srvDoc = joinedServersMap[selectedServerId];
    const joinedRef = joinedServerRefs.find((r) => r.serverId === selectedServerId);
    void resolveServerKey(selectedServerId, joinedRef, localIdentity, srvDoc).then((k) => {
      setServerKey(k);
    });

    const unsubChannels = subscribeServerChannels(selectedServerId, (channels) => {
      setServerChannels(channels);
      setSelectedChannelId((prev) => {
        if (prev && channels.some((c) => c.id === prev)) return prev;
        const firstText = channels.find((c) => c.type === 'text') || channels[0];
        return firstText ? firstText.id : null;
      });
    });

    const unsubMembers = subscribeServerMembers(selectedServerId, (members) => {
      setServerMembers(members);
    });

    return () => {
      unsubChannels();
      unsubMembers();
    };
  }, [selectedServerId, joinedServersMap, joinedServerRefs, localIdentity]);

  // Subscribe to active Server Text Channel messages
  const activeServer = selectedServerId ? joinedServersMap[selectedServerId] || null : null;
  const activeChannel = useMemo(
    () => serverChannels.find((c) => c.id === selectedChannelId) || null,
    [serverChannels, selectedChannelId]
  );

  useEffect(() => {
    if (!selectedServerId || !activeChannel || activeChannel.type !== 'text') {
      setChannelMessages([]);
      return;
    }

    let cancelled = false;
    setLoadingChannelMessages(true);
    const unsub = subscribeChannelMessages(
      selectedServerId,
      activeChannel.id,
      async (encrypted) => {
        const decrypted = await decryptChannelMessagesBatch(encrypted, serverKey);
        if (!cancelled) {
          setChannelMessages(decrypted);
          setLoadingChannelMessages(false);
        }
      }
    );
    return () => {
      cancelled = true;
      unsub();
    };
  }, [selectedServerId, activeChannel?.id, activeChannel?.type, serverKey]);

  const handleSignIn = async (rawName: string) => {
    const cleanName = rawName.trim().slice(0, 64);
    if (!cleanName) {
      setAuthError('Please enter your name to sign in.');
      return;
    }
    setAuthError(null);
    setAnonymousProviderDisabled(false);
    setSigningIn(true);
    pendingDisplayNameRef.current = cleanName;
    try {
      const cred = await signInAnonymously(auth);
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    } catch (err) {
      pendingDisplayNameRef.current = null;
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setAnonymousProviderDisabled(true);
        setAuthError(
          'Your Firebase Starter Tier project currently only supports Google Sign-In (Anonymous provider is unavailable unless you upgrade the project). You can continue with Google below using your entered name.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleFallback = async (rawName: string) => {
    const cleanName = rawName.trim().slice(0, 64);
    setAuthError(null);
    setSigningIn(true);
    pendingDisplayNameRef.current = cleanName || null;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      pendingDisplayNameRef.current = null;
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    clearAdminSessionToken();
    const uid = user?.uid;
    const currentCallRoomId = activeCallRef.current?.roomId;
    setActiveCall(null);
    setSettingsOpen(false);
    setVerificationOpen(false);
    setNewChatOpen(false);
    setServerModalOpen(false);
    setVipModalOpen(false);
    setShopModalOpen(false);
    setAdminModalOpen(false);
    setBoostModalState({ open: false, initialTab: 'boost' });
    setInspectedProfile(null);
    if (uid && currentCallRoomId) {
      await endLiveCall(uid, currentCallRoomId).catch(() => {});
    }
    if (uid) {
      await updateUserPresenceHeartbeat(uid, false).catch(() => {});
    }
    await signOut(auth);
  };

  const handleOnboardingComplete = async (identity: LocalIdentity) => {
    if (!user) return;
    const [profile, vault] = await Promise.all([
      fetchUserProfile(user.uid),
      fetchPrivateVault(user.uid).catch(() => null),
    ]);
    setMyProfile(profile);
    setMyVault(vault);
    setLocalIdentity(identity);
    if (profile) {
      setProfilesByUid((prev) => ({ ...prev, [profile.uid]: profile }));
    }
  };

  const sidebarItems: SidebarConversationItem[] = useMemo(() => {
    if (!user || !myProfile) return [];
    return conversations.map((conv) => {
      const isSelf = conv.participantA === user.uid && conv.participantB === user.uid;
      const partnerUid = conv.participantA === user.uid ? conv.participantB : conv.participantA;
      const partner = isSelf ? myProfile : profilesByUid[partnerUid] || null;
      const verifiedRec = verifiedContacts[partnerUid];
      const isVerified = Boolean(
        !isSelf &&
          partner &&
          verifiedRec &&
          verifiedRec.verifiedFingerprint === partner.keyFingerprint
      );

      return {
        conversation: conv,
        partner,
        isSelf,
        decryptedPreview: decryptedPreviews[conv.id] ?? null,
        isVerified,
      };
    });
  }, [conversations, user, myProfile, profilesByUid, verifiedContacts, decryptedPreviews]);

  const activeDmItem = useMemo(
    () => sidebarItems.find((i) => i.conversation.id === selectedConversationId) || null,
    [sidebarItems, selectedConversationId]
  );

  const handleStartChat = async (partner: PublicProfile) => {
    if (!user) return;
    setProfilesByUid((prev) => ({ ...prev, [partner.uid]: partner }));
    const defaultTimer = myVault?.privacySettings?.disappearDefaultSeconds ?? 0;
    const conv = await getOrCreateConversation(user.uid, partner.uid, defaultTimer);
    setSelectedServerId(null);
    setSelectedConversationId(conv.id);
  };

  const handleSendDmMessage = async (input: string | OutgoingMessageInput) => {
    if (!activeDmItem || !localIdentity || !myProfile) return;
    const recipient = activeDmItem.isSelf ? myProfile : activeDmItem.partner;
    if (!recipient) throw new Error('Recipient encryption key is not available yet.');
    await sendEncryptedMessage(activeDmItem.conversation, localIdentity, recipient, input);
  };

  const handleDeleteDmMessage = async (msg: DecryptedMessage) => {
    if (!activeDmItem) return;
    const isLast = dmMessages.length > 0 && dmMessages[dmMessages.length - 1].id === msg.id;
    await deleteMessageForEveryone(activeDmItem.conversation.id, msg.id, isLast);
  };

  const handleChangeTimer = async (seconds: 0 | 30 | 300 | 3600 | 86400) => {
    if (!activeDmItem) return;
    await updateConversationTimer(activeDmItem.conversation.id, seconds);
  };

  const handleToggleVerified = async () => {
    if (!activeDmItem || activeDmItem.isSelf || !activeDmItem.partner) return;
    const partner = activeDmItem.partner;
    if (activeDmItem.isVerified) {
      await removeVerifiedContact(partner.uid);
      setVerifiedContacts((prev) => {
        const next = { ...prev };
        delete next[partner.uid];
        return next;
      });
    } else {
      const record: VerifiedContactRecord = {
        partnerUid: partner.uid,
        verifiedFingerprint: partner.keyFingerprint,
        verifiedAtMs: Date.now(),
      };
      await saveVerifiedContact(record);
      setVerifiedContacts((prev) => ({ ...prev, [partner.uid]: record }));
    }
  };

  const handleSelectChannel = (channel: ServerChannel) => {
    setSelectedChannelId(channel.id);
    if (channel.type === 'voice' && activeServer) {
      setActiveCall({
        roomId: `srv_${activeServer.id}_${channel.id}`,
        label: `${activeServer.name} · ${channel.name}`,
        kind: 'server',
        serverId: activeServer.id,
        channelId: channel.id,
        isPublic: true,
      });
    }
  };

  const handleJoinPublicLounge = () => {
    setSelectedServerId(null);
    setSelectedConversationId(null);
    setActiveCall({
      roomId: 'haven_public_lounge',
      label: 'صالة المكالمات العامة',
      kind: 'lounge',
      isPublic: true,
    });
  };

  const handleAcceptLiveCall = async (call: LiveCall) => {
    if (!user || !localIdentity) return;
    setJoiningCallId(call.callId);
    try {
      if (call.kind === 'dm') {
        const partner =
          profilesByUid[call.hostUid] || (await fetchUserProfile(call.hostUid).catch(() => null));
        if (partner) {
          setProfilesByUid((prev) => ({ ...prev, [partner.uid]: partner }));
          const defaultTimer = myVault?.privacySettings?.disappearDefaultSeconds ?? 0;
          const conv = await getOrCreateConversation(user.uid, partner.uid, defaultTimer);
          setSelectedServerId(null);
          setSelectedConversationId(conv.id);
        }
        setActiveCall({
          roomId: call.roomId,
          label: call.hostName,
          kind: 'dm',
          recipientUid: call.hostUid,
          isPublic: false,
        });
        return;
      }

      if (call.serverId) {
        let canOpenInServer = joinedServerIds.has(call.serverId);
        if (!canOpenInServer) {
          const targetSrv =
            publicServers.find((s) => s.id === call.serverId) ||
            (await fetchServerById(call.serverId).catch(() => null));
          if (targetSrv && targetSrv.isPublic) {
            await joinServerWithServerDoc(localIdentity, targetSrv);
            canOpenInServer = true;
          }
        }

        if (canOpenInServer) {
          setSelectedServerId(call.serverId);
          setSelectedChannelId(call.channelId || null);
          setActiveCall({
            roomId: call.roomId,
            label: call.roomLabel,
            kind: 'server',
            serverId: call.serverId,
            channelId: call.channelId ?? undefined,
            isPublic: true,
          });
          return;
        }
      }

      setSelectedServerId(null);
      setSelectedConversationId(null);
      setActiveCall({
        roomId: call.roomId,
        label: call.roomLabel,
        kind: 'lounge',
        serverId: call.serverId ?? undefined,
        channelId: call.channelId ?? undefined,
        isPublic: true,
      });
    } finally {
      setJoiningCallId(null);
    }
  };

  const handleDeclineLiveCall = (call: LiveCall) => {
    setDeclinedCallKeys((prev) => ({
      ...prev,
      [call.callId]: Date.now(),
    }));
  };

  const handleStartDmVideoCall = () => {
    if (!activeDmItem || !user) return;
    const partnerName = activeDmItem.partner?.displayName || 'Contact';
    const recipientUid = activeDmItem.isSelf
      ? undefined
      : activeDmItem.conversation.participantA === user.uid
        ? activeDmItem.conversation.participantB
        : activeDmItem.conversation.participantA;
    setActiveCall({
      roomId: activeDmItem.conversation.id,
      label: partnerName,
      kind: 'dm',
      recipientUid,
      isPublic: false,
    });
    if (!webrtc.videoEnabled) {
      window.setTimeout(() => void webrtc.toggleVideo(), 150);
    }
  };

  const handleStartDmScreenStream = () => {
    if (!activeDmItem || !user) return;
    const partnerName = activeDmItem.partner?.displayName || 'Contact';
    const recipientUid = activeDmItem.isSelf
      ? undefined
      : activeDmItem.conversation.participantA === user.uid
        ? activeDmItem.conversation.participantB
        : activeDmItem.conversation.participantA;
    setActiveCall({
      roomId: activeDmItem.conversation.id,
      label: partnerName,
      kind: 'dm',
      recipientUid,
      isPublic: false,
    });
    if (!webrtc.screenSharing) {
      window.setTimeout(() => void webrtc.toggleScreenShare(), 150);
    }
  };

  const onlineDirectoryUsers = useMemo(
    () =>
      discoverableUsers.filter(
        (u) => u.uid !== user?.uid && isUserTrulyOnline(u, presenceNowMs)
      ),
    [discoverableUsers, user?.uid, presenceNowMs]
  );

  const incomingLiveCalls = useMemo(() => {
    if (!user?.uid) return [];
    return liveCalls.filter((call) => {
      if (call.hostUid === user.uid) return false;
      if (!isLiveCallActiveAndFresh(call, presenceNowMs)) return false;
      if (activeCall?.roomId === call.roomId) return false;
      const declinedAtMs = declinedCallKeys[call.callId];
      if (declinedAtMs) {
        const callCreatedMs =
          call.createdAt && typeof call.createdAt.toMillis === 'function'
            ? call.createdAt.toMillis()
            : 0;
        if (!callCreatedMs || callCreatedMs <= declinedAtMs) {
          return false;
        }
      }
      return true;
    });
  }, [liveCalls, user?.uid, presenceNowMs, activeCall?.roomId, declinedCallKeys]);

  if (!authReady || bootstrappingAccount) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-sm font-medium text-slate-700 dark:text-slate-200">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Opening Haven...</span>
        </div>
      </div>
    );
  }

  if (!user || isBuilderAuthScreen) {
    return (
      <AuthScreen
        onSignIn={handleSignIn}
        onGoogleFallback={handleGoogleFallback}
        signingIn={signingIn}
        authError={authError}
        anonymousProviderDisabled={anonymousProviderDisabled}
        firebaseProjectId={firebaseProjectId}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSetTheme={setTheme}
        siteConfig={effectiveSiteConfig}
        builderData={builderData}
        isBuilderPreview={isBuilderPreview}
      />
    );
  }

  if (bootstrapError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-rose-700 dark:text-rose-400">
            Unable to load account
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
            {bootstrapError}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void bootstrapUserAccount(user)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!myProfile || !localIdentity) {
    return (
      <OnboardingModal
        user={user}
        existingProfile={myProfile}
        existingVault={myVault}
        onComplete={(id) => void handleOnboardingComplete(id)}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const canOpenAdmin = Boolean(user);
  const inServerMode = selectedServerId !== null && activeServer !== null;
  const mobileShowingMain = inServerMode
    ? selectedChannelId !== null
    : selectedConversationId !== null || activeCall?.kind === 'lounge';

  const myPresenceStatus = getEffectivePresenceStatus(myProfile, presenceNowMs);
  const activeBrandName =
    builderData.titles.brandName?.trim() || effectiveSiteConfig?.siteName?.trim() || 'Haven';
  const activeAppLockHash =
    myVault?.appLockPassword ?? (user?.uid ? loadLocalCachedAppLock(user.uid) : null);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <IncomingCallBanner
        calls={incomingLiveCalls}
        joiningCallId={joiningCallId}
        onAccept={(call) => void handleAcceptLiveCall(call)}
        onDecline={handleDeclineLiveCall}
      />
      {effectiveSiteConfig?.customCss && (
        <style id="haven-admin-custom-css">{effectiveSiteConfig.customCss}</style>
      )}
      {effectiveSiteConfig?.announcement?.trim() && (
        <div
          id="haven-announcement-bar"
          className="w-full px-4 py-1.5 bg-emerald-600 text-white text-xs font-medium text-center shrink-0"
        >
          {effectiveSiteConfig.announcement}
        </div>
      )}
      <div className="flex-1 min-h-0 flex overflow-hidden">
      {/* Far-Left Server Rail */}
      <div className={`${mobileShowingMain ? 'hidden md:flex' : 'flex'} h-full shrink-0`}>
        <ServerRail
          servers={joinedServersList}
          selectedServerId={selectedServerId}
          isAdminOwner={canOpenAdmin}
          coins={myProfile.coins ?? 0}
          onSelectHome={() => setSelectedServerId(null)}
          onSelectServer={(sid) => {
            setSelectedServerId(sid);
            setSelectedChannelId(null);
          }}
          onOpenServerModal={() => {
            setServerModalInitialTab('create');
            setServerModalOpen(true);
          }}
          onBrowseRooms={() => {
            setServerModalInitialTab('join');
            setServerModalOpen(true);
          }}
          onOpenShop={() => setShopModalOpen(true)}
          onOpenAdmin={() => setAdminModalOpen(true)}
        />
      </div>

      {/* Second Column: DM Sidebar OR Server Channel Sidebar */}
      <div
        className={`${
          mobileShowingMain ? 'hidden md:flex' : 'flex flex-1 md:flex-none'
        } h-full shrink-0`}
      >
        {inServerMode ? (
          <ServerSidebar
            server={activeServer}
            channels={serverChannels}
            selectedChannelId={selectedChannelId}
            myProfile={myProfile}
            myPresenceStatus={myPresenceStatus}
            activeCall={activeCall}
            audioEnabled={webrtc.audioEnabled}
            videoEnabled={webrtc.videoEnabled}
            screenSharing={webrtc.screenSharing}
            onSelectChannel={handleSelectChannel}
            onLeaveServer={async () => {
              await leaveServer(user.uid, activeServer.id);
              if (activeCall?.roomId.startsWith(`srv_${activeServer.id}_`)) {
                setActiveCall(null);
              }
              setSelectedServerId(null);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenVip={() => setVipModalOpen(true)}
            onOpenShop={() => setShopModalOpen(true)}
            onOpenMyProfile={() => setInspectedProfile(myProfile)}
            onOpenBoostModal={(initialTab) => setBoostModalState({ open: true, initialTab })}
            onSignOut={() => void handleSignOut()}
            onToggleAudio={() => void webrtc.toggleAudio()}
            onToggleVideo={() => void webrtc.toggleVideo()}
            onToggleScreen={() => void webrtc.toggleScreenShare()}
            onLeaveCall={() => setActiveCall(null)}
          />
        ) : (
          <Sidebar
            myProfile={myProfile}
            myPresenceStatus={myPresenceStatus}
            presenceNowMs={presenceNowMs}
            onlineUsers={discoverableUsers}
            items={sidebarItems}
            selectedConversationId={selectedConversationId}
            hidePreviews={myVault?.privacySettings?.hidePreviews ?? false}
            loading={loadingConversations}
            sidebarTitle={
              builderData.titles.sidebarHeader.trim() || effectiveSiteConfig?.siteName?.trim()
            }
            activeCall={activeCall}
            audioEnabled={webrtc.audioEnabled}
            videoEnabled={webrtc.videoEnabled}
            screenSharing={webrtc.screenSharing}
            onSelectConversation={(id) => setSelectedConversationId(id)}
            onQuickMessageUser={(partner) => void handleStartChat(partner)}
            onOpenNewChat={() => setNewChatOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenVip={() => setVipModalOpen(true)}
            onOpenShop={() => setShopModalOpen(true)}
            onOpenMyProfile={() => setInspectedProfile(myProfile)}
            onHavenDoubleTap={() => {
              setRevealPasswordOnSettingsOpen(true);
              setSettingsOpen(true);
            }}
            onLockScreen={() => setScreenLocked(true)}
            onStartSelfChat={() => void handleStartChat(myProfile)}
            onSignOut={() => void handleSignOut()}
            onToggleAudio={() => void webrtc.toggleAudio()}
            onToggleVideo={() => void webrtc.toggleVideo()}
            onToggleScreen={() => void webrtc.toggleScreenShare()}
            onLeaveCall={() => setActiveCall(null)}
          />
        )}
      </div>

      {/* Main Content Viewport */}
      <main
        className={`${
          mobileShowingMain ? 'flex' : 'hidden md:flex'
        } flex-1 h-full min-w-0`}
      >
        {inServerMode ? (
          activeChannel ? (
            activeChannel.type === 'voice' ? (
              <CallStage
                roomLabel={`${activeServer.name} · ${activeChannel.name}`}
                myProfile={myProfile}
                peers={webrtc.peers}
                profilesByUid={profilesByUid}
                remoteStreams={webrtc.remoteStreams}
                localMediaStream={webrtc.localMediaStream}
                localScreenStream={webrtc.localScreenStream}
                audioEnabled={webrtc.audioEnabled}
                videoEnabled={webrtc.videoEnabled}
                screenSharing={webrtc.screenSharing}
                mediaError={webrtc.mediaError}
                onDismissMediaError={webrtc.dismissMediaError}
                onToggleAudio={() => void webrtc.toggleAudio()}
                onToggleVideo={() => void webrtc.toggleVideo()}
                onToggleScreen={() => void webrtc.toggleScreenShare()}
                onLeave={() => {
                  setActiveCall(null);
                  const firstText = serverChannels.find((c) => c.type === 'text');
                  setSelectedChannelId(firstText ? firstText.id : null);
                }}
              />
            ) : (
              <>
                <ServerChannelChat
                  server={activeServer}
                  channel={activeChannel}
                  myUid={user.uid}
                  messages={channelMessages}
                  loading={loadingChannelMessages}
                  profilesByUid={profilesByUid}
                  showMembers={showMemberPanel}
                  onToggleMembers={() => setShowMemberPanel((v) => !v)}
                  onBack={() => setSelectedChannelId(null)}
                  onSendMessage={async (input) => {
                    if (!serverKey) {
                      throw new Error('Server encryption key is not unlocked yet.');
                    }
                    await sendServerChannelMessage(
                      activeServer.id,
                      activeChannel.id,
                      user.uid,
                      serverKey,
                      input
                    );
                  }}
                  onDeleteMessage={(msgId) =>
                    deleteChannelMessage(activeServer.id, activeChannel.id, msgId)
                  }
                  onSelectProfile={(prof) => setInspectedProfile(prof)}
                  onInspectCipher={(msg) => setInspectedMessage(msg)}
                />
                {showMemberPanel && (
                  <div className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto flex justify-end">
                    <div
                      className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
                      onClick={() => setShowMemberPanel(false)}
                      aria-hidden="true"
                    />
                    <div className="relative z-10 h-full">
                      <MemberListPanel
                        members={serverMembers}
                        profilesByUid={profilesByUid}
                        presenceNowMs={presenceNowMs}
                        onSelectMember={(prof) => setInspectedProfile(prof)}
                        onClose={() => setShowMemberPanel(false)}
                      />
                    </div>
                  </div>
                )}
              </>
            )
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 dark:bg-slate-950">
              <p className="text-sm text-slate-500">Select a channel in {activeServer.name}</p>
            </div>
          )
        ) : activeDmItem ? (
          <ChatThread
            conversation={activeDmItem.conversation}
            partner={activeDmItem.partner}
            myProfile={myProfile}
            presenceNowMs={presenceNowMs}
            isSelf={activeDmItem.isSelf}
            isVerified={activeDmItem.isVerified}
            messages={dmMessages}
            loadingMessages={loadingDmMessages}
            isCallActiveHere={activeCall?.roomId === activeDmItem.conversation.id}
            callPeers={webrtc.peers}
            profilesByUid={profilesByUid}
            remoteStreams={webrtc.remoteStreams}
            localMediaStream={webrtc.localMediaStream}
            localScreenStream={webrtc.localScreenStream}
            audioEnabled={webrtc.audioEnabled}
            videoEnabled={webrtc.videoEnabled}
            screenSharing={webrtc.screenSharing}
            mediaError={webrtc.mediaError}
            onDismissMediaError={webrtc.dismissMediaError}
            onBack={() => setSelectedConversationId(null)}
            onSendMessage={handleSendDmMessage}
            onDeleteMessage={handleDeleteDmMessage}
            onChangeTimer={handleChangeTimer}
            onOpenVerification={() => setVerificationOpen(true)}
            onInspectCipher={(msg) => setInspectedMessage(msg)}
            onSelectProfile={(prof) => setInspectedProfile(prof)}
            onStartVideoCall={handleStartDmVideoCall}
            onStartScreenStream={handleStartDmScreenStream}
            onToggleAudio={() => void webrtc.toggleAudio()}
            onToggleVideo={() => void webrtc.toggleVideo()}
            onToggleScreen={() => void webrtc.toggleScreenShare()}
            onLeaveCall={() => setActiveCall(null)}
          />
        ) : activeCall && activeCall.kind === 'lounge' ? (
          <CallStage
            roomLabel={activeCall.label}
            myProfile={myProfile}
            peers={webrtc.peers}
            profilesByUid={profilesByUid}
            remoteStreams={webrtc.remoteStreams}
            localMediaStream={webrtc.localMediaStream}
            localScreenStream={webrtc.localScreenStream}
            audioEnabled={webrtc.audioEnabled}
            videoEnabled={webrtc.videoEnabled}
            screenSharing={webrtc.screenSharing}
            mediaError={webrtc.mediaError}
            onDismissMediaError={webrtc.dismissMediaError}
            onToggleAudio={() => void webrtc.toggleAudio()}
            onToggleVideo={() => void webrtc.toggleVideo()}
            onToggleScreen={() => void webrtc.toggleScreenShare()}
            onLeave={() => setActiveCall(null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-4 sm:p-10 bg-slate-50 dark:bg-slate-950 relative overflow-y-auto">
            <div
              className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-40"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 25% 20%, rgba(16,185,129,0.12), transparent 45%), radial-gradient(circle at 80% 75%, rgba(217,70,239,0.09), transparent 45%)',
              }}
            />

            <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {builderData.titles.welcomeHeadline?.trim() ||
                        `Welcome to ${builderData.titles.brandName?.trim() || effectiveSiteConfig?.siteName?.trim() || 'Haven'}, ${myProfile.displayName}`}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {builderData.titles.welcomeSubtitle?.trim() ||
                        'End-to-end encrypted spaces, live streams, voice & video calls.'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Lock className="w-3.5 h-3.5" />
                  <span>ECDH + AES-256-GCM</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <ServerIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Servers</span>
                  </p>
                  <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                    {joinedServersList.length}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <span>Coins</span>
                  </p>
                  <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                    {myProfile.coins ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Rocket className="w-3.5 h-3.5 text-fuchsia-500" />
                    <span>Free Boosts</span>
                  </p>
                  <p className="font-display text-xl font-bold tabular-nums text-fuchsia-700 dark:text-fuchsia-300 mt-1">
                    {myProfile.freeBoosts ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                    <span>Membership</span>
                  </p>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                    {myProfile.isVip
                      ? myProfile.vipTier === 'lifetime'
                        ? 'Lifetime VIP'
                        : 'Monthly VIP'
                      : 'Standard'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors shadow-sm"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>New Encrypted DM</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setServerModalInitialTab('join');
                    setServerModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 text-sm font-semibold rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 transition-colors"
                >
                  <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>تصفح الغرف العامة ({publicServers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleJoinPublicLounge}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-cyan-200 dark:border-cyan-800/60 bg-cyan-50/70 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-100/80 dark:hover:bg-cyan-900/40 transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>دخول صالة المكالمات العامة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setServerModalInitialTab('create');
                    setServerModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>إنشاء غرفة أو دخول برمز</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Fonts, Decors &amp; Style Shop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVipModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-fuchsia-200 dark:border-fuchsia-900/60 bg-fuchsia-50/70 dark:bg-fuchsia-950/30 text-fuchsia-800 dark:text-fuchsia-300 hover:bg-fuchsia-100/80 dark:hover:bg-fuchsia-900/40 transition-colors"
                >
                  <Crown className="w-4 h-4" />
                  <span>
                    {myProfile.isVip
                      ? 'Haven VIP & +3 Server Boosts'
                      : 'Get VIP (+3 Free Server Boosts)'}
                  </span>
                </button>
              </div>

              {/* Live Presence & Active Calls Preview */}
              <div
                dir="rtl"
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>المتصلون الآن على الموقع ({onlineDirectoryUsers.length + (myPresenceStatus !== 'offline' ? 1 : 0)})</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {getPresenceDisplayMeta(myPresenceStatus).label}
                  </span>
                </div>
                {onlineDirectoryUsers.length > 0 ? (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {onlineDirectoryUsers.slice(0, 8).map((u) => (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => void handleStartChat(u)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 hover:border-emerald-400 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="truncate max-w-[110px]">{u.displayName}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    لا يوجد أعضاء آخرون متصلون في هذه اللحظة — سيظهر كل من يفتح الموقع هنا فوراً.
                  </p>
                )}
                {incomingLiveCalls.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 animate-pulse" />
                      <span>
                        {incomingLiveCalls[0].hostName} متواجد الآن في {incomingLiveCalls[0].roomLabel}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleAcceptLiveCall(incomingLiveCalls[0])}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                    >
                      دخول المكالمة
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals & Drawers */}
      {activeDmItem && verificationOpen && (
        <VerificationDrawer
          open={verificationOpen}
          onClose={() => setVerificationOpen(false)}
          myProfile={myProfile}
          partner={activeDmItem.partner}
          conversation={activeDmItem.conversation}
          isSelf={activeDmItem.isSelf}
          isVerified={activeDmItem.isVerified}
          verifiedFingerprint={
            activeDmItem.partner
              ? verifiedContacts[activeDmItem.partner.uid]?.verifiedFingerprint ?? null
              : null
          }
          onToggleVerified={handleToggleVerified}
          onChangeTimer={handleChangeTimer}
        />
      )}

      {inspectedMessage && (
        <CipherInspectorModal
          message={inspectedMessage}
          onClose={() => setInspectedMessage(null)}
        />
      )}

      {inspectedProfile && (
        <UserProfileModal
          profile={profilesByUid[inspectedProfile.uid] || inspectedProfile}
          isMe={inspectedProfile.uid === user.uid}
          vault={myVault}
          brandName={activeBrandName}
          presenceNowMs={presenceNowMs}
          onClose={() => setInspectedProfile(null)}
          onSendMessage={(prof) => void handleStartChat(prof)}
          onOpenShop={() => setShopModalOpen(true)}
        />
      )}

      {newChatOpen && (
        <NewChatModal
          open={newChatOpen}
          onClose={() => setNewChatOpen(false)}
          myProfile={myProfile}
          discoverableUsers={discoverableUsers}
          presenceNowMs={presenceNowMs}
          onStartChat={handleStartChat}
        />
      )}

      {serverModalOpen && (
        <ServerModal
          open={serverModalOpen}
          initialTab={serverModalInitialTab}
          onClose={() => setServerModalOpen(false)}
          identity={localIdentity}
          publicServers={publicServers}
          joinedServerIds={joinedServerIds}
          onServerReady={(sid) => {
            setSelectedServerId(sid);
            setSelectedChannelId(null);
          }}
        />
      )}

      {settingsOpen && (
        <PrivacySettingsModal
          open={settingsOpen}
          onClose={() => {
            setSettingsOpen(false);
            setRevealPasswordOnSettingsOpen(false);
          }}
          profile={myProfile}
          vault={myVault}
          identity={localIdentity}
          theme={theme}
          brandName={activeBrandName}
          initialRevealPassword={revealPasswordOnSettingsOpen}
          onToggleTheme={toggleTheme}
          onOpenShop={() => {
            setShopInitialTab('decorations');
            setShopModalOpen(true);
          }}
          onIdentityUpdated={(next) => setLocalIdentity(next)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {shopModalOpen && (
        <ShopModal
          open={shopModalOpen}
          initialTab={shopInitialTab}
          onClose={() => setShopModalOpen(false)}
          profile={myProfile}
          onOpenVip={() => setVipModalOpen(true)}
        />
      )}

      {vipModalOpen && (
        <VipModal
          open={vipModalOpen}
          onClose={() => setVipModalOpen(false)}
          user={user}
          profile={myProfile}
          pendingSessionId={pendingVipSessionId}
          onClearPendingSession={() => setPendingVipSessionId(null)}
        />
      )}

      {adminModalOpen && canOpenAdmin && (
        <AdminPanelModal
          open={adminModalOpen}
          requestedTarget={adminRequestedTarget}
          onClose={() => setAdminModalOpen(false)}
          user={user}
          identity={localIdentity}
          joinedServerIds={joinedServerIds}
          siteConfig={siteConfig}
          onOpenServer={(sid) => {
            setSelectedServerId(sid);
            setSelectedChannelId(null);
          }}
        />
      )}

      {boostModalState.open && activeServer && (
        <ServerBoostModal
          open={boostModalState.open}
          initialTab={boostModalState.initialTab}
          onClose={() => setBoostModalState({ open: false, initialTab: 'boost' })}
          onOpenVip={() => setVipModalOpen(true)}
          user={user}
          profile={myProfile}
          server={activeServer}
          profilesByUid={profilesByUid}
        />
      )}

      <PrivacyVeilOverlay
        locked={screenLocked}
        hasPasswordLock={Boolean(activeAppLockHash)}
        onVerifyPassword={async (candidate) =>
          activeAppLockHash ? verifyAppLockPasswordHash(candidate, activeAppLockHash) : true
        }
        onUnlock={() => setScreenLocked(false)}
      />

      {!isBuilderPreview && (
        <CustomSiteElementsOverlay
          builderData={builderData}
          context="app"
          handlers={{
            onOpenAdmin: () => {
              setAdminRequestedTarget({ tab: 'users', nonce: Date.now() });
              setAdminModalOpen(true);
            },
            onOpenShop: () => {
              setShopInitialTab('decorations');
              setShopModalOpen(true);
            },
            onOpenVip: () => setVipModalOpen(true),
            onOpenNewChat: () => setNewChatOpen(true),
            onOpenSelfChat: () => {
              setSelectedServerId(null);
              void handleStartChat(myProfile);
            },
            onOpenServerModal: () => {
              setServerModalInitialTab('create');
              setServerModalOpen(true);
            },
            onGoHome: () => {
              setSelectedServerId(null);
              setSelectedConversationId(null);
              setSelectedChannelId(null);
            },
            onOpenProfile: () => setInspectedProfile(myProfile),
            onOpenPrivacy: () => setSettingsOpen(true),
            onLockScreen: () => setScreenLocked(true),
            onSignOut: () => void handleSignOut(),
            onToggleTheme: toggleTheme,
            onSetTheme: setTheme,
            onToggleMemberPanel: () => setShowMemberPanel((v) => !v),
            announcementText: effectiveSiteConfig?.announcement || '',
            myHandle: myProfile.handle,
            myUid: myProfile.uid,
            myFingerprint: myProfile.keyFingerprint,
            onOpenSitePage: (pageKey: SitePageKey): string | void => {
              const nonce = Date.now();
              switch (pageKey) {
                case 'home':
                  setSelectedServerId(null);
                  setSelectedConversationId(null);
                  setSelectedChannelId(null);
                  return;
                case 'new-chat':
                  setNewChatOpen(true);
                  return;
                case 'self-chat':
                  setSelectedServerId(null);
                  void handleStartChat(myProfile);
                  return;
                case 'first-dm':
                  if (conversations.length === 0) return 'لا توجد محادثات خاصة بعد.';
                  setSelectedServerId(null);
                  setSelectedConversationId(conversations[0].id);
                  return;
                case 'verification': {
                  if (activeDmItem) {
                    setVerificationOpen(true);
                    return;
                  }
                  if (conversations.length > 0) {
                    setSelectedServerId(null);
                    setSelectedConversationId(conversations[0].id);
                    setVerificationOpen(true);
                    return;
                  }
                  return 'افتح محادثة خاصة أولاً لعرض التحقق من التشفير.';
                }
                case 'server:create':
                  setServerModalInitialTab('create');
                  setServerModalOpen(true);
                  return;
                case 'server:join':
                  setServerModalInitialTab('join');
                  setServerModalOpen(true);
                  return;
                case 'browse-rooms':
                  setServerModalInitialTab('join');
                  setServerModalOpen(true);
                  return;
                case 'call-lounge':
                  handleJoinPublicLounge();
                  return;
                case 'first-server':
                  if (joinedServersList.length === 0) return 'أنت غير منضم لأي سيرفر بعد.';
                  setSelectedServerId(joinedServersList[0].id);
                  setSelectedChannelId(null);
                  return;
                case 'server:boost':
                case 'server:tag': {
                  const targetSrv = activeServer || joinedServersList[0];
                  if (!targetSrv) return 'انضم إلى سيرفر أولاً لاستخدام هذا القسم.';
                  if (!activeServer) {
                    setSelectedServerId(targetSrv.id);
                    setSelectedChannelId(null);
                  }
                  setBoostModalState({
                    open: true,
                    initialTab: pageKey === 'server:tag' ? 'tag' : 'boost',
                  });
                  return;
                }
                case 'shop:decorations':
                  setShopInitialTab('decorations');
                  setShopModalOpen(true);
                  return;
                case 'shop:fonts':
                  setShopInitialTab('fonts');
                  setShopModalOpen(true);
                  return;
                case 'shop:frames':
                  setShopInitialTab('frames');
                  setShopModalOpen(true);
                  return;
                case 'shop:nameplates':
                  setShopInitialTab('nameplates');
                  setShopModalOpen(true);
                  return;
                case 'shop:themes':
                  setShopInitialTab('themes');
                  setShopModalOpen(true);
                  return;
                case 'shop:layouts':
                  setShopInitialTab('layouts');
                  setShopModalOpen(true);
                  return;
                case 'vip':
                  setVipModalOpen(true);
                  return;
                case 'profile':
                  setInspectedProfile(myProfile);
                  return;
                case 'privacy':
                  setSettingsOpen(true);
                  return;
                case 'admin:users':
                  setAdminRequestedTarget({ tab: 'users', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:servers':
                  setAdminRequestedTarget({ tab: 'servers', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:code':
                  setAdminRequestedTarget({ tab: 'code', studioMode: 'code', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:unified':
                  setAdminRequestedTarget({ tab: 'code', studioMode: 'unified', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:builder':
                  setAdminRequestedTarget({ tab: 'code', studioMode: 'builder', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:diff':
                  setAdminRequestedTarget({ tab: 'code', studioMode: 'diff', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:split':
                  setAdminRequestedTarget({ tab: 'code', studioMode: 'split', nonce });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:visual':
                  setAdminRequestedTarget({
                    tab: 'code',
                    studioMode: 'code',
                    studioRightTab: 'visual',
                    nonce,
                  });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:backups':
                  setAdminRequestedTarget({
                    tab: 'code',
                    studioMode: 'code',
                    studioRightTab: 'backups',
                    nonce,
                  });
                  setAdminModalOpen(true);
                  return;
                case 'admin:code:snippets':
                  setAdminRequestedTarget({
                    tab: 'code',
                    studioMode: 'code',
                    studioRightTab: 'snippets',
                    nonce,
                  });
                  setAdminModalOpen(true);
                  return;
              }
            },
          }}
        />
      )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HavenWorkspace />
    </ErrorBoundary>
  );
}
