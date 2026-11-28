/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { UserSessionProfile, ModelProfile, ChatMessage } from '../types';
import ModelBookingSystem from './ModelBookingSystem';
import UserUploadedVideos from './UserUploadedVideos';
import PresentationGallery from './PresentationGallery';
import { compressAndResizeImage } from '../utils/imageCompressor';
import { generateInitialModels } from '../utils/seedData';
import { getOrAssignReferenceNumber } from '../utils/referenceNumbers';
import { 
  LuxuryWatchShowcase, 
  LuxuryWatchCelebrationModal, 
  saveLuxuryWatchGift, 
  LuxuryWatchGift, 
  playLuxuryWatchSoundEffect 
} from './LuxuryWatchAnimation';
import {
  getFriendsFromStorage,
  saveFriendsToStorage,
  isUserInFriendsList,
  isPendingFriendRequestForUser,
  isSameSocialIdentity,
  FriendUser
} from '../utils/friendsService';
import {
  getAllPlatformUsers,
  searchPlatformUsers,
  matchesPlatformUserQuery,
  normalizeUsernameHandle,
  PlatformDirectoryUser
} from '../utils/platformUserSearch';
import { pushAppNotification, removeAppNotificationsByPrefix } from './NotificationCenterModal';
import {
  getFollowedUsersFromStorage,
  toggleFollowUserInStorage,
  isUserFollowedInStorage,
  setFollowStateFromProfile,
  FollowedUser
} from '../utils/followingService';
import {
  computePatrocinadosTotalCommissions,
  PATROCINADOS_UPDATED_EVENT,
  readStoredPatrocinados
} from '../utils/patrocinadosSync';
import { useSyncedParticipatedProjects } from '../utils/participatedProjects';
import CorporateHiringPortalModal from './CorporateHiringPortalModal';
import VideoShareModal, { ShareableVideoInfo } from './VideoShareModal';
import {
  doesOfferTargetUser,
  getHiringOffersFromStorage,
  HIRING_OFFERS_EVENT,
  HiringOffer,
  isAdrianaLimaIdentity,
} from '../utils/hiringOffersService';
import { 
  Heart, 
  Trash2,
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  Gift,
  Globe, 
  Camera, 
  Link, 
  Sparkles, 
  FileText, 
  Send, 
  Edit, 
  Check, 
  ExternalLink, 
  Instagram, 
  MoreHorizontal, 
  Award,
  Users,
  Search,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  X,
  UserCheck,
  UserPlus,
  Calendar,
  Film,
  Settings,
  Plus,
  Lock,
  Star,
  Ban,
  Clock,
  Bell,
  Bookmark,
  SquareUser,
  ShieldAlert,
  Eye,
  EyeOff,
  Type,
  Play,
  ChevronLeft,
  ChevronRight,
  Volume1,
  Volume2,
  VolumeX,
  Briefcase,
  MapPin,
  Mail,
  Upload,
  User,
  Store,
  ShoppingBag,
  CheckCircle2,
  Trophy,
  Crown,
  Medal,
  TrendingUp,
  Flame,
  Wallet,
  PlusCircle,
  Layers,
  MessageCircle,
  Music,
  Video,
  LogOut,
  UploadCloud,
  Gem,
  Info,
  AtSign
} from 'lucide-react';
import { 
  BOUTIQUE_STORES_INFO, 
  BoutiqueStoreMeta, 
  renderBoutiqueEmblem,
  RECEIVED_GIFTS_STORAGE_KEY,
  INITIAL_RECEIVED_GIFTS
} from './VictoriaSecretRanking';
import RoyalMaleCrown from './RoyalMaleCrown';
import RoyalFemaleCrown from './RoyalFemaleCrown';
import { 
  getSynchronizedBioAndWebsite, 
  saveSynchronizedBioAndWebsite 
} from '../utils/creatorSync';
import { SoundTrackSheetModal, SoundVideoReference } from './SoundTrackSheetModal';
import FoundingModelBadge from './FoundingModelBadge';
import { FounderPosition } from '../types/founders';
import {
  buildParaTiVoteEntry,
  upsertSyncedCastingVotes
} from '../utils/castingVotesSync';
import { useSyncedAccumulatedLikes } from '../utils/likesCounter';

interface FBComment {
  id: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  date: string;
  replies?: FBComment[];
}

interface FBPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorUsername: string;
  content: string;
  image?: string;
  linkUrl?: string;
  linkTitle?: string;
  likes: number;
  hasLiked: boolean;
  comments: FBComment[];
  createdAt: string;
}

interface PhotoInteraction {
  likes: { [userId: string]: boolean };
  reactions?: { [userId: string]: string };
  likeCount: number;
  comments: FBComment[];
}

interface PhotoInteractionsMap {
  [photoUrl: string]: PhotoInteraction;
}

const DEFAULT_STORY_HIGHLIGHTS: { id: string; title: string; image: string }[] = [
  { id: 'h1', title: 'lovelehee', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300' },
  { id: 'h2', title: 'marii2121', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=300' },
  { id: 'h3', title: 'ann_______', image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=300' },
  { id: 'h4', title: 'salamakss', image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=300' },
  { id: 'h5', title: 'plievazz', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400' },
  { id: 'h6', title: 'laviniader', image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400' },
  { id: 'h7', title: 'milano.fw', image: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=300' },
  { id: 'h8', title: 'editorial', image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=300' },
  { id: 'h9', title: 'paris.haute', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=400' },
  { id: 'h10', title: 'valeria.m', image: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=400' },
  { id: 'h11', title: 'voguestyle', image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=400' },
  { id: 'h12', title: 'atelier.lux', image: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&q=80&w=400' },
  { id: 'h13', title: 'camille_off', image: 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&q=80&w=400' },
  { id: 'h14', title: 'runway.nyc', image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&q=80&w=400' },
  { id: 'h15', title: 'bianca.couture', image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=400' },
  { id: 'h16', title: 'marco_shoot', image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400' },
  { id: 'h17', title: 'sofiastyling', image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=400' },
  { id: 'h18', title: 'london.catwalk', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400' }
];

const getMergedDefaultHighlights = (userId?: string): { id: string; title: string; image: string }[] => {
  if (!userId) return DEFAULT_STORY_HIGHLIGHTS;
  try {
    const saved = localStorage.getItem(`highlights_${userId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingIds = new Set(parsed.map((item: any) => item.id));
        const missingDefaults = DEFAULT_STORY_HIGHLIGHTS.filter((def) => !existingIds.has(def.id));
        return missingDefaults.length > 0 ? [...parsed, ...missingDefaults] : parsed;
      }
    }
  } catch (e) {}
  return DEFAULT_STORY_HIGHLIGHTS;
};

const DEFAULT_PHOTO_COMMENTS = [
  "¡Espectacular toma! 😍 El ángulo y la iluminación son perfectos.",
  "¡Wow! Increíble look, de verdad tienes un talento natural para modelar 💖✨",
  "¡Qué gran patrocinadora de proyectos financieros! Admirable",
  "¡Increíble outfit! ¿De qué marca de moda es? 👗🔥",
  "La mejor modelo de todo el top 50, ¡ya te di mi like! 👍🚀",
  "Estilazo espectacular. Sigo apoyándote en las mesas de inversión."
];

const DEFAULT_COMMENT_AUTHORS = [
  { name: "Andrés Mendoza", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150" },
  { name: "Lucía Pérez", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150" },
  { name: "Carlos Slim", avatar: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=150" },
  { name: "Sofía Martínez", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150" }
];

const resolveLoggedInSenderIdentity = (
  realLoggedInUser?: Partial<UserSessionProfile> | null,
  fallbackProfile?: Partial<UserSessionProfile> | null
): {
  id: string;
  name: string;
  username: string;
  avatar: string;
  bio: string;
  role: string;
} => {
  if (realLoggedInUser && (realLoggedInUser.name || realLoggedInUser.username || realLoggedInUser.id)) {
    const cleanU = (realLoggedInUser.username || realLoggedInUser.name || realLoggedInUser.id || 'usuario')
      .replace(/^@+/, '')
      .trim();
    return {
      id: realLoggedInUser.id || `user-${cleanU.toLowerCase()}`,
      name: realLoggedInUser.name || cleanU,
      username: cleanU,
      avatar: realLoggedInUser.avatar || '',
      bio:
        realLoggedInUser.bio ||
        (realLoggedInUser.role === 'investor'
          ? 'Inversor verificado en Fashion Finances.'
          : 'Miembro oficial en Fashion Finances.'),
      role: realLoggedInUser.role || 'investor'
    };
  }
  try {
    const raw = localStorage.getItem('coll_userProfile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.name || parsed.username || parsed.id)) {
        const cleanU = (parsed.username || parsed.name || parsed.id || 'usuario')
          .replace(/^@+/, '')
          .trim();
        return {
          id: parsed.id || `user-${cleanU.toLowerCase()}`,
          name: parsed.name || cleanU,
          username: cleanU,
          avatar: parsed.avatar || '',
          bio:
            parsed.bio ||
            (parsed.role === 'investor'
              ? 'Inversor verificado en Fashion Finances.'
              : 'Miembro oficial en Fashion Finances.'),
          role: parsed.role || 'investor'
        };
      }
    }
  } catch {}
  const fallbackU = (fallbackProfile?.username || fallbackProfile?.id || 'usuario')
    .replace(/^@+/, '')
    .trim();
  return {
    id: fallbackProfile?.id || `user-${fallbackU.toLowerCase()}`,
    name: fallbackProfile?.name || fallbackU,
    username: fallbackU,
    avatar: fallbackProfile?.avatar || '',
    bio: fallbackProfile?.bio || 'Miembro oficial en Fashion Finances.',
    role: fallbackProfile?.role || 'investor'
  };
};

export const FOLLOWED_SUGGESTIONS_ACCOUNTS = [
  {
    username: 'victorgraciaweb',
    name: 'victorgraciaweb',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=260',
    hasHeart: false,
    isVerified: false
  },
  {
    username: 'adrianalima_w1',
    name: 'Adriana Lima',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: false
  },
  {
    username: 'alessandraambrosio_w2',
    name: 'Alessandra Ambrosio',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: false
  },
  {
    username: 'sophialoren_w3',
    name: 'Sophia Loren',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: false
  },
  {
    username: 'alexandervance_m1',
    name: 'Alexander Vance',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: false
  },
  {
    username: 'candiceswanepoel_w3',
    name: 'Candice Swanepoel',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: true
  },
  {
    username: 'jasminetookes_w4',
    name: 'Jasmine Tookes',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: true
  },
  {
    username: 'mirandakerr_w5',
    name: 'Miranda Kerr',
    avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=260',
    hasHeart: true,
    isVerified: true
  },
  {
    username: 'ssoftblooms',
    name: 'ssoftblooms',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=260',
    hasHeart: false,
    isVerified: false
  }
];

export const DEFAULT_FRIEND_SUGGESTIONS = [
  {
    id: 'sug-victor',
    username: 'victorgraciaweb',
    name: 'victorgraciaweb',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 4,
    hasHeart: false,
    isVerified: false,
    category: 'Desarrollador Web3'
  },
  {
    id: 'sug-alessandra',
    username: 'alessandraambrosio_w2',
    name: 'Alessandra Ambrosio',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 8,
    hasHeart: true,
    isVerified: false,
    category: 'Top Model Internacional'
  },
  {
    id: 'sug-sophia',
    username: 'sophialoren_w3',
    name: 'Sophia Loren',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 5,
    hasHeart: true,
    isVerified: false,
    category: 'Icono París & Moda'
  },
  {
    id: 'sug-alexander',
    username: 'alexandervance_m1',
    name: 'Alexander Vance',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 6,
    hasHeart: true,
    isVerified: false,
    category: 'Inversor & Estilismo'
  },
  {
    id: 'sug-candice',
    username: 'candiceswanepoel_w3',
    name: 'Candice Swanepoel',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 9,
    hasHeart: true,
    isVerified: true,
    category: 'Supermodelo Tropic of C'
  },
  {
    id: 'sug-jasmine',
    username: 'jasminetookes_w4',
    name: 'Jasmine Tookes',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 7,
    hasHeart: true,
    isVerified: true,
    category: 'Top Model JOJA'
  },
  {
    id: 'sug-miranda',
    username: 'mirandakerr_w5',
    name: 'Miranda Kerr',
    avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 11,
    hasHeart: true,
    isVerified: true,
    category: 'Fundadora KORA Organics'
  },
  {
    id: 'sug-ssoftblooms',
    username: 'ssoftblooms',
    name: 'ssoftblooms',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=260',
    mutualFriends: 3,
    hasHeart: false,
    isVerified: false,
    category: 'Estilismo & Fotografía'
  },
  {
    id: 'sug-sean',
    username: 'seanopry_m2',
    name: "Sean O'Pry",
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
    mutualFriends: 4,
    hasHeart: true,
    isVerified: true,
    category: 'Top 2 Modelo Masculino'
  }
];

// Exported component for Intro & Sponsored Companies container
export function ProfileIntroAndSponsors({
  userProfile,
  bioText,
  signedAgreements: propSignedAgreements,
  onNavigateToTab,
  onOpenRanking,
  models: propModels,
  onSelectModel,
  friendsCount = 5,
  hideIntro = false,
  hideRanking = false,
  isFriendSuggestions = false,
  hideFriendSuggestions = false,
  hideDirectoAndRegalosBanners = false,
  hideSalonAndDirectoBanners = false,
  hideSalonBanner = false,
  hideRegalosBanner = false,
  invertDirectoAndRegalos = false
}: {
  userProfile: any;
  bioText?: string;
  signedAgreements?: Record<string, any>;
  onNavigateToTab?: (tab: any, targetStoreId?: string) => void;
  onOpenRanking?: (tab?: 'ranking' | 'premios' | 'hall_of_fame' | 'regalos') => void;
  models?: ModelProfile[];
  onSelectModel?: (model: ModelProfile) => void;
  friendsCount?: number;
  hideIntro?: boolean;
  hideRanking?: boolean;
  isFriendSuggestions?: boolean;
  hideFriendSuggestions?: boolean;
  hideDirectoAndRegalosBanners?: boolean;
  hideSalonAndDirectoBanners?: boolean;
  hideSalonBanner?: boolean;
  hideRegalosBanner?: boolean;
  invertDirectoAndRegalos?: boolean;
}) {
  const [signedAgreements] = useState<Record<string, any>>(() => {
    if (propSignedAgreements) return propSignedAgreements;
    try {
      const saved = localStorage.getItem('coll_signed_agreements');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Friend suggestions interactive state
  const [requestedFriendIds, setRequestedFriendIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ff_sent_friend_requests');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item: any) => item.username || item.id);
        }
      }
    } catch (_) {}
    return [];
  });

  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ff_dismissed_friend_suggestions');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  const [currentFriends, setCurrentFriends] = useState<FriendUser[]>(() => {
    return getFriendsFromStorage(userProfile);
  });

  useEffect(() => {
    const syncFriendsAndRequests = () => {
      setCurrentFriends(getFriendsFromStorage(userProfile));
      try {
        const saved = localStorage.getItem('ff_sent_friend_requests');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setRequestedFriendIds(parsed.map((item: any) => item.username || item.id));
          }
        } else {
          setRequestedFriendIds([]);
        }
      } catch (_) {}
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === 'coll_friends' ||
        e.key === 'ff_accepted_extra_friends' ||
        e.key === 'ff_sent_friend_requests'
      ) {
        syncFriendsAndRequests();
      }
    };

    syncFriendsAndRequests();
    window.addEventListener('sync-friends-list', syncFriendsAndRequests);
    window.addEventListener('sync-friend-requests', syncFriendsAndRequests);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('sync-friends-list', syncFriendsAndRequests);
      window.removeEventListener('sync-friend-requests', syncFriendsAndRequests);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [userProfile]);

  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const INITIAL_SUGGESTIONS_COUNT = 3;
  const [suggestionsLimit, setSuggestionsLimit] = useState<number>(INITIAL_SUGGESTIONS_COUNT);

  // Retrieve models for ranking and dynamic suggestions
  const allModels: ModelProfile[] = React.useMemo(() => {
    if (propModels && propModels.length >= 100) return propModels;
    try {
      const raw = localStorage.getItem('coll_models');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 100) return parsed;
      }
    } catch {}
    if (propModels && propModels.length > 0) {
      const initial = generateInitialModels();
      const existingIds = new Set(propModels.map(m => m.id));
      const combined = [...propModels];
      for (const m of initial) {
        if (!existingIds.has(m.id)) {
          combined.push(m);
        }
      }
      return combined.slice(0, 100);
    }
    return generateInitialModels();
  }, [propModels]);

  const handleSendFriendRequest = (acc: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const isAlreadyRequested = requestedFriendIds.includes(acc.username);
    const sender = resolveLoggedInSenderIdentity(undefined, userProfile);
    const senderKey = sender.username.toLowerCase().replace(/^@+/, '').trim();
    const targetUsername = (acc.username || acc.name || 'creator').replace(/^@+/, '').trim();
    const targetKey = targetUsername.toLowerCase();
    if (
      isSameSocialIdentity(sender, {
        id: acc.id,
        name: acc.name,
        username: targetUsername
      })
    ) {
      return;
    }
    const friendRequestId = `req-${senderKey}-to-${targetKey}`;
    const notifId = `notif-friend-req-${senderKey}-to-${targetKey}`;

    if (isAlreadyRequested) {
      // Cancel request
      const next = requestedFriendIds.filter(id => id !== acc.username);
      setRequestedFriendIds(next);
      try {
        const saved = localStorage.getItem('ff_sent_friend_requests');
        const list = saved ? JSON.parse(saved) : [];
        const filtered = list.filter((item: any) => item.username !== acc.username);
        localStorage.setItem('ff_sent_friend_requests', JSON.stringify(filtered));

        const savedPending = localStorage.getItem('ff_pending_received_requests');
        if (savedPending) {
          const pendingList = JSON.parse(savedPending);
          if (Array.isArray(pendingList)) {
            localStorage.setItem(
              'ff_pending_received_requests',
              JSON.stringify(pendingList.filter((p: any) => p.id !== friendRequestId))
            );
          }
        }
      } catch (_) {}
      removeAppNotificationsByPrefix(notifId);
      setFeedbackToast(`Solicitud a ${acc.name} cancelada`);
      setTimeout(() => setFeedbackToast(null), 3000);
      window.dispatchEvent(new CustomEvent('sync-friend-requests'));
      return;
    }

    // Add request
    const next = [...requestedFriendIds, acc.username];
    setRequestedFriendIds(next);
    const newRequestItem = {
      id: `sent-${acc.username}`,
      friendRequestId,
      name: acc.name,
      username: acc.username,
      avatar: acc.avatar,
      bio: acc.category || 'Creador y amigo sugerido en Fashion Finances',
      sentAt: 'Enviada ahora mismo · Esperando aceptación',
      mutualFriends: acc.mutualFriends || 4
    };

    try {
      const saved = localStorage.getItem('ff_sent_friend_requests');
      const list = saved ? JSON.parse(saved) : [];
      const deduped = Array.isArray(list) ? list.filter((item: any) => item.username !== acc.username) : [];
      deduped.unshift(newRequestItem);
      localStorage.setItem('ff_sent_friend_requests', JSON.stringify(deduped));

      const savedPending = localStorage.getItem('ff_pending_received_requests');
      const pendingList = savedPending ? JSON.parse(savedPending) : [];
      const pendingEntry = {
        id: friendRequestId,
        name: sender.name,
        username: sender.username,
        avatar: sender.avatar,
        bio: sender.bio,
        sentAt: 'Ahora mismo',
        mutualFriends: acc.mutualFriends || 4,
        isOnline: true,
        recipientId: acc.id || '',
        recipientName: acc.name,
        recipientUsername: targetUsername
      };
      const updatedPending = [
        pendingEntry,
        ...(Array.isArray(pendingList) ? pendingList.filter((p: any) => p.id !== friendRequestId) : [])
      ];
      localStorage.setItem('ff_pending_received_requests', JSON.stringify(updatedPending));
    } catch (_) {}

    pushAppNotification({
      id: notifId,
      upsert: true,
      category: 'amigos',
      title: '👥 Solicitud de amistad recibida',
      message: `${sender.name} (@${sender.username}) te ha enviado una solicitud de amistad.${sender.bio ? ` ${sender.bio}` : ''}`,
      timestamp: Date.now(),
      read: false,
      icon: '👥',
      avatar: sender.avatar,
      senderId: sender.id,
      senderName: sender.name,
      senderUsername: sender.username,
      recipientId: acc.id || '',
      recipientName: acc.name,
      recipientUsername: targetUsername,
      friendRequestId,
      friendRequestType: 'received',
      friendData: {
        id: friendRequestId,
        name: sender.name,
        username: sender.username,
        avatar: sender.avatar,
        bio: sender.bio,
        sentAt: 'Ahora mismo',
        mutualFriends: acc.mutualFriends || 4,
        isOnline: true
      }
    });

    setFeedbackToast(`🤝 ¡Solicitud enviada a ${acc.name}!`);
    setTimeout(() => setFeedbackToast(null), 3500);
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  const handleDismissSuggestion = (acc: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = [...dismissedSuggestionIds, acc.username];
    setDismissedSuggestionIds(next);
    try {
      localStorage.setItem('ff_dismissed_friend_suggestions', JSON.stringify(next));
    } catch (_) {}
    setFeedbackToast(`Sugerencia eliminada`);
    setTimeout(() => setFeedbackToast(null), 2500);
  };

  const allFriendSuggestions = React.useMemo(() => {
    const list: typeof DEFAULT_FRIEND_SUGGESTIONS = [...DEFAULT_FRIEND_SUGGESTIONS];
    const seenUsernames = new Set(list.map(s => s.username.toLowerCase()));
    if (userProfile?.username) seenUsernames.add(userProfile.username.toLowerCase());

    if (allModels && allModels.length > 0) {
      for (const m of allModels) {
        const u = (m.username || m.name.toLowerCase().replace(/[^a-z0-9]/g, '_')).toLowerCase();
        if (!seenUsernames.has(u)) {
          seenUsernames.add(u);
          list.push({
            id: `sug-${m.id || u}`,
            username: m.username || u,
            name: m.name,
            avatar: m.avatar || m.photos?.[0] || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260',
            mutualFriends: Math.floor(Math.random() * 8) + 2,
            hasHeart: (m.totalLikes || 0) > 20000,
            isVerified: (m.totalLikes || 0) > 50000,
            category: (m as any).specialty || (m as any).category || (m as any).agency || 'Modelo Oficial'
          });
        }
      }
    }

    const loggedUsername = (userProfile?.username || '').toLowerCase().trim().replace(/^@/, '');
    const loggedBaseUsername = loggedUsername.replace(/_[wm]\d+$/i, '');
    const loggedName = (userProfile?.name || '').toLowerCase().trim();

    return list.filter(acc => {
      const accUsername = (acc.username || '').toLowerCase().trim().replace(/^@/, '');
      const accBaseUsername = accUsername.replace(/_[wm]\d+$/i, '');
      const accName = (acc.name || '').toLowerCase().trim();

      if (
        loggedUsername &&
        (accUsername === loggedUsername ||
          accBaseUsername === loggedUsername ||
          (loggedBaseUsername && accBaseUsername === loggedBaseUsername))
      ) {
        return false;
      }
      if (loggedName && accName && accName === loggedName) return false;
      if (dismissedSuggestionIds.includes(acc.username)) return false;
      if (isUserInFriendsList(acc, currentFriends)) return false;
      return true;
    });
  }, [userProfile, dismissedSuggestionIds, allModels, currentFriends]);

  const visibleFriendSuggestions = React.useMemo(() => {
    return allFriendSuggestions.slice(0, suggestionsLimit);
  }, [allFriendSuggestions, suggestionsLimit]);

  const sortedRankingModels = React.useMemo(() => {
    let list = [...allModels].sort((a, b) => (b.totalLikes || 0) - (a.totalLikes || 0));
    
    // Ensure we always have exactly 100 models in ranking
    if (list.length < 100) {
      const initial = generateInitialModels();
      const existingIds = new Set(list.map(m => m.id));
      for (const m of initial) {
        if (!existingIds.has(m.id)) {
          list.push(m);
        }
      }
      list.sort((a, b) => (b.totalLikes || 0) - (a.totalLikes || 0));
    }

    return list.slice(0, 100);
  }, [allModels]);

  const targetModelMatch = React.useMemo(() => {
    return propModels?.find(m => m.id === userProfile?.id || (m.username && m.username.toLowerCase() === userProfile?.username?.toLowerCase())) || null;
  }, [propModels, userProfile]);

  const targetSidebarModelId = targetModelMatch?.id || userProfile?.id || '';
  const targetSidebarUsername = (targetModelMatch?.username || userProfile?.username || '').toLowerCase();
  const isSidebarAdriana = targetSidebarUsername.includes('adriana') || targetSidebarModelId === 'topf-1';

  const instagramHandle =
    (typeof window !== 'undefined' && (
      localStorage.getItem(`custom_instagram_${targetSidebarModelId}`) ||
      localStorage.getItem(`custom_instagram_${targetSidebarUsername}`) ||
      (isSidebarAdriana ? localStorage.getItem('custom_instagram_adrianalima_w1') || localStorage.getItem('custom_instagram_adrianalima') : null)
    )) ||
    userProfile?.instagram ||
    targetModelMatch?.socials?.instagram ||
    (userProfile?.username ? `@${userProfile.username}` : '');
  const tiktokHandle =
    (typeof window !== 'undefined' && (
      localStorage.getItem(`custom_tiktok_${targetSidebarModelId}`) ||
      localStorage.getItem(`custom_tiktok_${targetSidebarUsername}`) ||
      (isSidebarAdriana ? localStorage.getItem('custom_tiktok_adrianalima_w1') || localStorage.getItem('custom_tiktok_adrianalima') : null)
    )) ||
    userProfile?.tiktok ||
    targetModelMatch?.socials?.tiktok ||
    (userProfile?.username ? `@${userProfile.username}_tok` : '');
  const twitterHandle =
    (typeof window !== 'undefined' && (
      localStorage.getItem(`custom_twitter_${targetSidebarModelId}`) ||
      localStorage.getItem(`custom_twitter_${targetSidebarUsername}`) ||
      (isSidebarAdriana ? localStorage.getItem('custom_twitter_adrianalima_w1') || localStorage.getItem('custom_twitter_adrianalima') : null)
    )) ||
    (userProfile as any)?.twitter ||
    targetModelMatch?.socials?.twitter ||
    (userProfile?.username ? `@${userProfile.username}_real` : '');

  const showContenedor1 = !(hideSalonAndDirectoBanners || hideSalonBanner);
  const showContenedor2 = !(hideDirectoAndRegalosBanners || hideSalonAndDirectoBanners);
  const showContenedor3 = !(hideDirectoAndRegalosBanners || hideRegalosBanner);

  return (
    <div className="space-y-4 font-sans text-left">
      {/* 🤝 SUGERENCIAS DE AMISTAD vs BLOQUE DE ANUNCIOS (En vista Tablet y Móvil, Sugerencias de Amistad aparece DEBAJO de los Anuncios) */}

      {/* 🤝 SUGERENCIAS DE AMISTAD vs BLOQUE DE ANUNCIOS (En vista Tablet y Móvil, Sugerencias de Amistad aparece DEBAJO de los Anuncios) */}
      {isFriendSuggestions ? (
        <div className="flex flex-col gap-6 w-full">
          {!hideFriendSuggestions && (
          <div 
            className="order-2 lg:order-1 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 space-y-3.5 shadow-xs text-left max-w-md sm:max-w-2xl mx-auto w-full" 
            id="contenedor-sugerencias-de-amistad-sidebar"
          >
          <div className="flex items-center justify-between border-b border-slate-100/80 pb-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-sm">🤝</span>
              <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest block font-sans">
                Sugerencias de amistad
              </span>
            </div>
          </div>

          {feedbackToast && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-[10.5px] font-bold px-3 py-1.5 rounded-xl animate-fade-in flex items-center justify-between shadow-2xs">
              <span>{feedbackToast}</span>
              <button type="button" onClick={() => setFeedbackToast(null)} className="text-rose-400 hover:text-rose-700 ml-1 text-xs font-black">✕</button>
            </div>
          )}

          <div className="space-y-2.5">
            {visibleFriendSuggestions.map((acc) => {
              const isRequested = requestedFriendIds.includes(acc.username);

              return (
                <div
                  key={acc.username}
                  onClick={() => {
                    const matched = allModels.find(m => 
                      m.username?.toLowerCase() === acc.username.toLowerCase() || 
                      m.name?.toLowerCase().includes(acc.name.toLowerCase())
                    );
                    if (matched && onSelectModel) {
                      onSelectModel(matched);
                    } else if (onNavigateToTab) {
                      onNavigateToTab('casting_live');
                    }
                  }}
                  className="flex items-center justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-50/80 cursor-pointer active:scale-[0.99] transition group"
                  title={`Ver perfil de ${acc.name}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <img
                        src={acc.avatar}
                        alt={acc.name}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border border-slate-200 group-hover:scale-105 transition shadow-2xs"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" title="En línea" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 min-w-0 leading-tight">
                        <span className="text-xs sm:text-[12.5px] font-bold text-slate-900 truncate group-hover:text-rose-600 transition">
                          {acc.name}
                        </span>
                        {acc.isVerified && (
                          <span className="text-[10px] text-sky-500 font-extrabold select-none shrink-0" title="Verificado">
                            ✓
                          </span>
                        )}
                        {acc.hasHeart && (
                          <span className="text-[11px] text-rose-500 select-none shrink-0" title="Creadora Oficial">
                            💖
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[9.5px] text-slate-400 font-medium truncate mt-0.5">
                        <span className="text-rose-500 font-semibold">{acc.mutualFriends} en común</span>
                        <span>•</span>
                        <span className="truncate">@{acc.username}</span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones de amistad */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => handleSendFriendRequest(acc, e)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition active:scale-95 cursor-pointer shadow-2xs ${
                        isRequested
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                          : 'bg-white hover:bg-pink-50 text-pink-600 border border-pink-500 hover:border-pink-600'
                      }`}
                      title={isRequested ? 'Cancelar solicitud de amistad' : 'Enviar solicitud de amistad'}
                    >
                      {isRequested ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Enviada</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3 h-3 text-pink-600" />
                          <span>Añadir</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDismissSuggestion(acc, e)}
                      className="p-1 text-slate-300 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                      title="Eliminar sugerencia"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Botones: Desplegar más sugerencias y Contraer lista */}
          <div className="pt-2.5 border-t border-slate-100/90 space-y-1.5">
            <button
              type="button"
              onClick={() => setSuggestionsLimit(prev => Math.min(prev + 4, allFriendSuggestions.length))}
              disabled={suggestionsLimit >= allFriendSuggestions.length}
              className={`w-full py-1.5 px-3 text-center text-[11px] font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 shadow-2xs ${
                suggestionsLimit < allFriendSuggestions.length
                  ? 'bg-rose-50 hover:bg-rose-100/90 text-rose-600 border border-rose-200/90 cursor-pointer active:scale-95'
                  : 'bg-slate-50 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
              }`}
              title={suggestionsLimit < allFriendSuggestions.length ? 'Desplegar a más sugerencias de usuarios' : 'No hay más sugerencias disponibles'}
              id="btn-desplegar-sugerencias-usuarios"
            >
              <ChevronDown className="w-3.5 h-3.5 text-rose-500 stroke-[2.5]" />
              <span>Desplegar más sugerencias</span>
            </button>

            <button
              type="button"
              onClick={() => setSuggestionsLimit(INITIAL_SUGGESTIONS_COUNT)}
              disabled={suggestionsLimit <= INITIAL_SUGGESTIONS_COUNT}
              className={`w-full py-1.5 px-3 text-center text-[10.5px] font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 shadow-2xs ${
                suggestionsLimit > INITIAL_SUGGESTIONS_COUNT
                  ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer active:scale-95'
                  : 'bg-slate-50/60 text-slate-400 border border-slate-100 cursor-not-allowed opacity-50'
              }`}
              title={suggestionsLimit > INITIAL_SUGGESTIONS_COUNT ? 'Contraer la lista de sugerencias' : 'La lista ya está en su tamaño inicial'}
              id="btn-contraer-lista-sugerencias"
            >
              <ChevronUp className="w-3.5 h-3.5 text-slate-500 stroke-[2.5]" />
              <span>Contraer lista</span>
            </button>
          </div>
        </div>
          )}

        {/* 📢 BLOQUE DE ANUNCIOS: SALÓN DE LA FAMA, VÍDEOS EN DIRECTO Y REGALOS EXCLUSIVOS (En vista Tablet y Móvil aparece ARRIBA del bloque de sugerencias con order-1) */}
        {(showContenedor1 || showContenedor2 || showContenedor3) && (
          <div className="order-1 lg:order-2 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-y-9 sm:gap-x-6 sm:gap-y-6 lg:gap-y-9 max-w-[235px] sm:max-w-2xl lg:max-w-none mx-auto w-full pt-2 pb-2 items-stretch">
            {/* 🏆 CONTENEDOR 1: ANUNCIO SALÓN DE LA FAMA (Imagen limpia sin texto + capa externa traducible) */}
            {showContenedor1 && (
              <div
                id="contenedor-anuncio-salon-de-la-fama-sidebar"
                role="button"
                tabIndex={0}
                aria-label="Abrir Salón de la Fama Oficial"
                onClick={() => {
                  if (onOpenRanking) {
                    onOpenRanking('hall_of_fame');
                  }
                  window.dispatchEvent(new CustomEvent('open-ranking-tab', { detail: { tab: 'hall_of_fame' } }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    if (onOpenRanking) onOpenRanking('hall_of_fame');
                    window.dispatchEvent(new CustomEvent('open-ranking-tab', { detail: { tab: 'hall_of_fame' } }));
                  }
                }}
                className="flex flex-col overflow-hidden rounded-[18px] sm:rounded-2xl border-2 border-amber-300/85 shadow-[0_6px_20px_rgba(245,158,11,0.22)] hover:shadow-[0_10px_28px_rgba(245,158,11,0.32)] transition-shadow duration-300 cursor-pointer group active:scale-[0.985] bg-[#fffaf0] w-full max-w-[235px] sm:max-w-none mx-auto h-full"
              >
                {/* Contenedor puro de imagen (sin texto incrustado ni encima) */}
                <div className="w-full h-32 sm:h-36 overflow-hidden bg-amber-100 shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=650"
                    alt="Salón de la Fama Oficial"
                    className="w-full h-full object-cover object-top block transition-transform duration-500 group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/assets/aistudio/hero_model_clean.png';
                    }}
                  />
                </div>

                {/* Capa externa dedicada exclusivamente al texto */}
                <div
                  translate="yes"
                  className="p-3.5 space-y-2.5 text-center bg-gradient-to-b from-[#fffaf0] via-[#fef3c7]/80 to-[#fde68a]/90 border-t border-amber-300/70 flex-1 flex flex-col justify-between select-text"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-300/75 text-amber-950 font-black text-[9px] uppercase tracking-wider">
                        <span translate="no" aria-hidden="true">👑</span>
                        <span>Salón de la Fama</span>
                      </span>
                      <span className="text-[10px] font-extrabold text-rose-700">
                        Abrir ➔
                      </span>
                    </div>

                    <h4 className="text-[13px] font-black text-slate-900 leading-tight">
                      <span translate="no" aria-hidden="true">🏆 </span>
                      <span>Salón de la Fama Oficial</span>
                    </h4>

                    <p className="text-[10.5px] text-amber-950 font-medium leading-snug m-0">
                      Conoce a las supermodelos consagradas, hitos históricos y leyendas eternas de la pasarela.
                    </p>
                  </div>

                  <div className="pt-1 space-y-2">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-300/80">
                        +50 Leyendas
                      </span>
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-300/80">
                        ★ Élite Global
                      </span>
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-300/80">
                        💎 Top 10 Diamante
                      </span>
                    </div>

                    <div className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow-xs flex items-center justify-center gap-1">
                      <span>Ver Salón de la Fama</span>
                      <span translate="no" aria-hidden="true">➔</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 🔴 CONTENEDOR 2: ANUNCIO VÍDEOS EN DIRECTO (Imagen limpia sin texto + capa externa traducible) */}
            {showContenedor2 && (
              <div
                id="contenedor-anuncio-videos-directo-sidebar"
                role="button"
                tabIndex={0}
                aria-label="Ver Vídeos y Contenidos en Directo"
                onClick={() => {
                  localStorage.setItem('casting_live_active_subtab', 'live');
                  if (onNavigateToTab) {
                    onNavigateToTab('casting_live');
                  }
                  window.dispatchEvent(new CustomEvent('nav_to_casting_live', { detail: { subTab: 'live' } }));
                  window.dispatchEvent(new CustomEvent('open_casting_live_subtab', { detail: { subTab: 'live' } }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    localStorage.setItem('casting_live_active_subtab', 'live');
                    if (onNavigateToTab) onNavigateToTab('casting_live');
                    window.dispatchEvent(new CustomEvent('nav_to_casting_live', { detail: { subTab: 'live' } }));
                    window.dispatchEvent(new CustomEvent('open_casting_live_subtab', { detail: { subTab: 'live' } }));
                  }
                }}
                className={`${invertDirectoAndRegalos ? 'order-2' : ''} flex flex-col overflow-hidden rounded-[18px] sm:rounded-2xl border-2 border-pink-400/80 shadow-[0_6px_20px_rgba(236,72,153,0.22)] hover:shadow-[0_10px_28px_rgba(236,72,153,0.32)] transition-shadow duration-300 cursor-pointer group active:scale-[0.985] bg-[#fff5f8] w-full max-w-[235px] sm:max-w-none mx-auto h-full`}
              >
                {/* Contenedor puro de imagen (sin texto incrustado ni encima) */}
                <div className="w-full h-32 sm:h-36 overflow-hidden bg-pink-100 shrink-0">
                  <img
                    src="/assets/aistudio/hero_model_clean.png"
                    alt="Vídeos y Contenidos en Directo"
                    className="w-full h-full object-cover object-top block transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Capa externa dedicada exclusivamente al texto */}
                <div
                  translate="yes"
                  className="p-3.5 space-y-2.5 text-center bg-gradient-to-b from-[#fff5f8] via-[#ffe4ee] to-[#fbcfe8]/90 border-t border-pink-300/70 flex-1 flex flex-col justify-between select-text"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-200/85 text-rose-950 font-black text-[9px] uppercase tracking-wider">
                        <span translate="no" aria-hidden="true">🔴</span>
                        <span>En Directo Ahora</span>
                      </span>
                      <span className="text-[10px] font-extrabold text-rose-700">
                        Sintonizar ➔
                      </span>
                    </div>

                    <h4 className="text-[13px] font-black text-slate-900 leading-tight">
                      <span translate="no" aria-hidden="true">🎥 </span>
                      <span>Vídeos y Contenidos en Directo</span>
                    </h4>

                    <p className="text-[10.5px] text-rose-950 font-medium leading-snug m-0">
                      Sigue las emisiones en tiempo real, participa en los chats en vivo y envía regalos VIP exclusivos.
                    </p>
                  </div>

                  <div className="pt-1 space-y-2">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-rose-900 border border-pink-300/80">
                        +14 Salas Live
                      </span>
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-rose-900 border border-pink-300/80">
                        ⚡ 68 FPS HD
                      </span>
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-rose-900 border border-pink-300/80">
                        🎁 Regalos VIP
                      </span>
                    </div>

                    <div className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-500 to-rose-600 text-white font-black text-[10px] uppercase tracking-wider shadow-xs flex items-center justify-center gap-1">
                      <span>Ver Vídeos en Directo</span>
                      <span translate="no" aria-hidden="true">➔</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 🎁 CONTENEDOR 3: ANUNCIO REGALOS EXCLUSIVOS (Imagen limpia sin texto + capa externa traducible) */}
            {showContenedor3 && (
              <div
                id="contenedor-anuncio-regalos-exclusivos-sidebar"
                role="button"
                tabIndex={0}
                aria-label="Descubre Todos Nuestros Regalos Exclusivos"
                onClick={() => {
                  if (onOpenRanking) {
                    onOpenRanking('regalos');
                  }
                  window.dispatchEvent(new CustomEvent('open-ranking-tab', { detail: { tab: 'regalos' } }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    if (onOpenRanking) onOpenRanking('regalos');
                    window.dispatchEvent(new CustomEvent('open-ranking-tab', { detail: { tab: 'regalos' } }));
                  }
                }}
                className={`${invertDirectoAndRegalos ? 'order-1' : ''} flex flex-col overflow-hidden rounded-[18px] sm:rounded-2xl border-2 border-pink-400/75 shadow-[0_6px_20px_rgba(236,72,153,0.20)] hover:shadow-[0_10px_28px_rgba(236,72,153,0.30)] transition-shadow duration-300 cursor-pointer group active:scale-[0.985] bg-[#fff5f9] w-full max-w-[235px] sm:max-w-none mx-auto h-full`}
              >
                {/* Contenedor puro de imagen (sin texto incrustado ni encima) */}
                <div className="w-full h-32 sm:h-36 overflow-hidden bg-pink-100 shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=650"
                    alt="Regalos Exclusivos Fashion Finances"
                    className="w-full h-full object-cover object-top block transition-transform duration-500 group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/assets/aistudio/runway_model_clean.webp';
                    }}
                  />
                </div>

                {/* Capa externa dedicada exclusivamente al texto */}
                <div
                  translate="yes"
                  className="p-3.5 space-y-2.5 text-center bg-gradient-to-b from-[#fff7fa] via-[#fde8f0] to-[#fad4e4] border-t border-pink-300/70 flex-1 flex flex-col justify-between select-text"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <img
                        src="/assets/aistudio/pink_diamond_brilliant.png"
                        alt=""
                        className="w-4 h-3.5 object-contain shrink-0"
                      />
                      <span className="text-[9.5px] font-serif font-black tracking-wider text-rose-900 uppercase">
                        Fashion Finances
                      </span>
                    </div>

                    <h4 className="text-[13px] font-black text-rose-950 leading-tight">
                      Regalos Exclusivos
                    </h4>

                    <p className="text-[10.5px] text-rose-900 font-medium leading-snug m-0">
                      Apoya a tus modelos favoritas y envía obsequios únicos.
                    </p>
                  </div>

                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/90 border border-pink-200/80 text-[10px]">
                      <span translate="no" aria-hidden="true">💎</span>
                      <span className="font-bold text-slate-900">Diamantes</span>
                      <span className="text-slate-500 ml-auto text-[9px]">Brilla con estilo</span>
                    </div>
                    <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/90 border border-pink-200/80 text-[10px]">
                      <span translate="no" aria-hidden="true">👜</span>
                      <span className="font-bold text-slate-900">Moda de Lujo</span>
                      <span className="text-slate-500 ml-auto text-[9px]">Los mejores diseños</span>
                    </div>
                    <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/90 border border-pink-200/80 text-[10px]">
                      <span translate="no" aria-hidden="true">🧴</span>
                      <span className="font-bold text-slate-900">Perfumes Exclusivos</span>
                      <span className="text-slate-500 ml-auto text-[9px]">Elegancia</span>
                    </div>
                  </div>

                  <div className="pt-1">
                    <div className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#e11d48] via-[#d81b60] to-[#be185d] text-white font-black text-[11px] tracking-wider shadow-xs flex items-center justify-center gap-2">
                      <span translate="no" aria-hidden="true" className="text-[17px] leading-none">🎁</span>
                      <span translate="no" className="normal-case">GIFs</span>
                      <span translate="no" aria-hidden="true">➔</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      ) : null}

      {/* 🏆 RANKING DE MODELOS (Debajo de Carolina Herrera España) */}
      {!hideRanking && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4 shadow-xs text-left" id="bloque-ranking-modelos-sidebar">
        <div className="flex items-center justify-between border-b border-slate-100/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-white shadow-xs">
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                <span>Ranking de Modelos</span>
              </h3>
              <p className="text-[10px] text-slate-400 font-medium font-sans">Top modelos oficiales de pasarela</p>
            </div>
          </div>
          <span 
            onClick={onOpenRanking}
            className="text-[10px] font-bold font-mono px-2 py-0.5 bg-white text-rose-600 rounded-full border border-rose-200 flex items-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors shadow-2xs"
            title="Abrir Ranking Completo"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            Top 100
          </span>
        </div>

        {/* List of Models */}
        <div className="space-y-2">
          {sortedRankingModels.slice(0, 5).map((model, idx) => {
            const rank = idx + 1;
            const isFirst = rank === 1;
            const isSecond = rank === 2;
            const isThird = rank === 3;

            return (
              <div
                key={model.id || idx}
                onClick={() => {
                  if (onOpenRanking) {
                    onOpenRanking();
                  } else if (onSelectModel) {
                    onSelectModel(model);
                  }
                }}
                className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer shadow-3xs hover:scale-[1.01] active:scale-[0.99] ${
                  isFirst
                    ? 'bg-gradient-to-r from-amber-50/60 via-yellow-50/30 to-amber-50/20 border-amber-200/80 hover:border-amber-300'
                    : isSecond
                    ? 'bg-gradient-to-r from-slate-50 via-slate-100/40 to-slate-50 border-slate-200 hover:border-slate-300'
                    : isThird
                    ? 'bg-gradient-to-r from-amber-50/30 via-rose-50/20 to-slate-50 border-amber-200/50 hover:border-amber-300/80'
                    : 'bg-slate-50/40 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Position Badge */}
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${
                      isFirst
                        ? 'bg-gradient-to-tr from-amber-400 to-yellow-500 text-white shadow-xs'
                        : isSecond
                        ? 'bg-slate-300 text-slate-800'
                        : isThird
                        ? 'bg-amber-600/80 text-white'
                        : 'bg-slate-100 text-slate-500 font-mono text-[9px]'
                    }`}
                  >
                    {isFirst ? '1' : isSecond ? '2' : isThird ? '3' : rank}
                  </div>

                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <img
                      src={model.avatar}
                      alt={model.name}
                      referrerPolicy="no-referrer"
                      className={`w-9 h-9 rounded-xl object-cover border ${
                        isFirst ? 'border-amber-300 ring-2 ring-amber-200/60' : 'border-slate-200'
                      }`}
                    />
                    {isFirst && (
                      <span className="absolute -top-1.5 -right-1 text-[10px]" title="Corona de Oro">
                        👑
                      </span>
                    )}
                  </div>

                  {/* Name and info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-bold text-slate-850 truncate group-hover:text-rose-600 transition-colors">
                        {model.name}
                      </p>
                      {isFirst && (
                        <CheckCircle2 className="w-3 h-3 text-amber-500 fill-amber-100 shrink-0" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Likes / Votes */}
                <div className="text-right shrink-0 ml-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full font-mono flex items-center gap-1 bg-white shadow-2xs ${
                    isFirst
                      ? 'text-amber-800 border border-amber-300'
                      : 'text-rose-600 border border-rose-200'
                  }`}>
                    <Heart className="w-2.5 h-2.5 fill-current text-rose-500" />
                    <span>{(model.totalLikes || 100).toLocaleString()}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}

interface ModelFacebookProfileProps {
  userProfile: UserSessionProfile;
  models: ModelProfile[];
  onUpdateProfile: (nextProfile: UserSessionProfile) => void;
  onUpdateModels: (nextModels: ModelProfile[]) => void;
  onSendMessage?: (newMsg: ChatMessage) => void;
  realLoggedInUser?: UserSessionProfile;
  onOpenRanking?: (tab?: 'ranking' | 'premios' | 'hall_of_fame' | 'regalos') => void;
  onNavigateToTab?: (tab: 'home' | 'finance' | 'sessions' | 'create_project' | 'chat' | 'profile' | 'patrocinados' | 'saved_projects' | 'casting_live', targetStoreId?: string) => void;
  onLaunchChat?: (modelId: string, draftImg?: string) => void;
  onGoToModelProfile?: (modelId: string, modelObj?: any, source?: string) => void;
  key?: React.Key;
  initialSocialModal?: 'followers' | 'following' | 'friends' | null;
  onSocialModalChange?: (modal: 'followers' | 'following' | 'friends' | null) => void;
  onLogout?: () => void;
  foundersPositions?: FounderPosition[];
}

export default function ModelFacebookProfile({
  userProfile,
  models,
  onUpdateProfile,
  onUpdateModels,
  onSendMessage,
  realLoggedInUser,
  onOpenRanking,
  onNavigateToTab,
  onLaunchChat,
  onGoToModelProfile,
  initialSocialModal,
  onSocialModalChange,
  onLogout,
  foundersPositions = []
}: ModelFacebookProfileProps) {
  const findConfirmedFounderPos = (subject?: { id?: string; username?: string; name?: string } | null) => {
    if (!subject || !foundersPositions.length) return undefined;
    const sid = (subject.id || '').toLowerCase().trim();
    const suname = (subject.username || '').toLowerCase().replace(/^@/, '').trim();
    const sname = (subject.name || '').toLowerCase().trim();
    return foundersPositions.find((p) => {
      if (p.status !== 'CONFIRMED' || p.badgeActive === false) return false;
      const pid = (p.userId || '').toLowerCase().trim();
      const puname = (p.username || '').toLowerCase().replace(/^@/, '').trim();
      const pname = (p.professionalName || '').toLowerCase().trim();
      return (
        (sid && pid && sid === pid) ||
        (suname && puname && suname === puname) ||
        (sname && pname && sname === pname)
      );
    });
  };
  const profileFounderPos = findConfirmedFounderPos(userProfile);
  const isOwnProfile = (!realLoggedInUser && !userProfile.id) || (realLoggedInUser ? (realLoggedInUser.id === userProfile.id || (realLoggedInUser.username && realLoggedInUser.username === userProfile.username)) : (userProfile.id === 'user' || userProfile.username === 'ernestovs'));
  
  // Follow and Friends state when viewing another user profile
  const [isFollowingProfileUser, setIsFollowingProfileUser] = useState<boolean>(() => {
    try {
      const explicit = localStorage.getItem(`following_user_${userProfile.id}`);
      if (explicit !== null) return explicit === 'true';
      return isUserFollowedInStorage(userProfile.username, userProfile.name);
    } catch {
      return false;
    }
  });

  const readPairFriendshipStatus = useCallback((): 'none' | 'pending' | 'friends' => {
    try {
      const sender = resolveLoggedInSenderIdentity(realLoggedInUser, userProfile);
      const senderKey = sender.username.toLowerCase().replace(/^@+/, '').trim();

      // 1. Unified friends list check (coll_friends + ff_accepted_extra_friends, matches by id, username/base handle, and full name)
      const storedFriends = getFriendsFromStorage(sender);
      if (
        isUserInFriendsList(
          {
            id: userProfile.id,
            username: userProfile.username,
            name: userProfile.name
          },
          storedFriends
        )
      ) {
        return 'friends';
      }

      // 2. Explicit pair / legacy friend_status keys
      const pairSaved = localStorage.getItem(`friend_status_${senderKey}_${userProfile.id}`);
      if (pairSaved === 'friends' || pairSaved === 'pending') {
        return pairSaved;
      }
      const legacySaved = localStorage.getItem(`friend_status_${userProfile.id}`);
      if (legacySaved === 'friends' || legacySaved === 'pending') {
        return legacySaved;
      }

      // 3. Check sent friend requests by identity
      const savedSent = localStorage.getItem('ff_sent_friend_requests');
      if (savedSent) {
        const sentList = JSON.parse(savedSent);
        if (
          Array.isArray(sentList) &&
          sentList.some((s: any) =>
            isSameSocialIdentity(
              { id: s?.id, username: s?.username, name: s?.name },
              { id: userProfile.id, username: userProfile.username, name: userProfile.name }
            )
          )
        ) {
          return 'pending';
        }
      }

      return 'none';
    } catch {
      return 'none';
    }
  }, [realLoggedInUser, userProfile]);

  const [friendshipStatus, setFriendshipStatus] = useState<'none' | 'pending' | 'friends'>(() =>
    readPairFriendshipStatus()
  );

  useEffect(() => {
    const syncState = () => {
      try {
        const explicit = localStorage.getItem(`following_user_${userProfile.id}`);
        if (explicit !== null) {
          setIsFollowingProfileUser(explicit === 'true');
        } else {
          setIsFollowingProfileUser(isUserFollowedInStorage(userProfile.username, userProfile.name));
        }
        setFriendshipStatus(readPairFriendshipStatus());
        if (userProfile.role !== 'visitor') {
          getOrAssignReferenceNumber(userProfile.id, userProfile.username, userProfile.referenceNumber);
        }
      } catch {}
    };
    syncState();
    window.addEventListener('sync-friend-requests', syncState);
    window.addEventListener('sync-friends-list', syncState);
    window.addEventListener('storage', syncState);
    return () => {
      window.removeEventListener('sync-friend-requests', syncState);
      window.removeEventListener('sync-friends-list', syncState);
      window.removeEventListener('storage', syncState);
    };
  }, [userProfile.id, userProfile.username, userProfile.name, userProfile.referenceNumber, userProfile.role, readPairFriendshipStatus]);
  
  // Find current model's profile info
  const currentModel = models.find(m => m.id === userProfile.id);

  // Detect whether the currently displayed profile belongs to a model (including seeded model accounts)
  const isModelProfile = useMemo(() => {
    if (userProfile.role === 'model') return true;
    if (currentModel) return true;
    const cleanHandle = (v?: string) =>
      (v || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^@+/, '')
        .replace(/[^a-z0-9_]/g, '')
        .replace(/(_w\d+|_m\d+)$/, '')
        .trim();
    const cleanName = (v?: string) =>
      (v || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const targetHandle = cleanHandle(userProfile.username);
    const targetName = cleanName(userProfile.name);
    return models.some((m) => {
      const mHandle = cleanHandle(m.username);
      const mName = cleanName(m.name);
      return (
        (targetHandle.length >= 4 && mHandle === targetHandle) ||
        (targetName.length >= 4 && mName === targetName)
      );
    });
  }, [userProfile.role, userProfile.username, userProfile.name, currentModel, models]);

  // Synchronized likes accumulated across Para Ti (Fashion Feed), Canales en Vivo (LIVE), and Profile videos
  const castingLikesSummary = useSyncedAccumulatedLikes({
    username: userProfile.username,
    name: userProfile.name
  });

  // Check if profile is verified by uploading a video in the ranking video drawer
  const checkIsProfileVerified = useCallback(() => {
    try {
      const pid = userProfile?.id;
      const puname = userProfile?.username?.toLowerCase();
      if (!pid && !puname) return false;
      
      if (pid && localStorage.getItem(`model_verified_by_video_upload_${pid}`) === 'true') {
        return true;
      }
      if (puname && localStorage.getItem(`model_verified_by_video_upload_${puname}`) === 'true') {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [userProfile?.id, userProfile?.username]);

  const [isProfileVerified, setIsProfileVerified] = useState<boolean>(() => checkIsProfileVerified());

  useEffect(() => {
    setIsProfileVerified(checkIsProfileVerified());
  }, [userProfile?.id, userProfile?.username, checkIsProfileVerified]);

  // Helper to determine if a contact/model is the current profile or the logged in user
  const isSelfContact = useCallback((item: { id?: string; username?: string; name?: string }) => {
    if (!item) return false;
    const currentId = userProfile?.id?.toLowerCase();
    const currentUsername = userProfile?.username?.toLowerCase();
    const currentName = userProfile?.name?.toLowerCase();
    
    const loggedId = realLoggedInUser?.id?.toLowerCase();
    const loggedUsername = realLoggedInUser?.username?.toLowerCase();
    const loggedName = realLoggedInUser?.name?.toLowerCase();

    const targetId = item.id?.toLowerCase();
    const targetUsername = item.username?.toLowerCase();
    const targetName = item.name?.toLowerCase();

    // Direct exact matches
    if (currentId && targetId && currentId === targetId) return true;
    if (currentUsername && targetUsername && currentUsername === targetUsername) return true;
    if (currentName && targetName && currentName === targetName) return true;

    if (loggedId && targetId && loggedId === targetId) return true;
    if (loggedUsername && targetUsername && loggedUsername === targetUsername) return true;
    if (loggedName && targetName && loggedName === targetName) return true;

    // Adriana Lima specific check so she never appears in her own social lists
    const isCurrentAdriana = (currentName && currentName.includes('adriana')) || 
                             (currentUsername && currentUsername.includes('adrianalima')) || 
                             (loggedName && loggedName.includes('adriana')) || 
                             (loggedUsername && loggedUsername.includes('adrianalima'));
    const isTargetAdriana = (targetName && targetName.includes('adriana')) || 
                            (targetUsername && targetUsername.includes('adrianalima')) || 
                            targetId === 'topf-1';
    if (isCurrentAdriana && isTargetAdriana) return true;

    return false;
  }, [userProfile?.id, userProfile?.username, userProfile?.name, realLoggedInUser?.id, realLoggedInUser?.username, realLoggedInUser?.name]);

  // Subpestañas para "Mis Amigos": 'friends' (amigos actuales) | 'pending' (pendientes de aceptar) | 'sent' (solicitudes enviadas)
  const [friendsSubTab, setFriendsSubTab] = useState<'friends' | 'pending' | 'sent'>('friends');
  const [socialSearchQuery, setSocialSearchQuery] = useState<string>('');
  const [userDirectorySearchQuery, setUserDirectorySearchQuery] = useState<string>('');
  const [socialToastMessage, setSocialToastMessage] = useState<string | null>(null);

  const searchableDirectoryUsers = useMemo<PlatformDirectoryUser[]>(() => {
    return getAllPlatformUsers({
      models,
      extraLists: [DEFAULT_FRIEND_SUGGESTIONS]
    });
  }, [models, userDirectorySearchQuery, socialSearchQuery]);

  const showSocialToast = (msg: string) => {
    setSocialToastMessage(msg);
    setTimeout(() => {
      setSocialToastMessage(null);
    }, 3200);
  };

  // 📬 Solicitudes de amistad recibidas y pendientes de aceptar
  const [pendingReceivedRequests, setPendingReceivedRequests] = useState<Array<{
    id: string;
    name: string;
    username: string;
    avatar: string;
    bio: string;
    sentAt: string;
    mutualFriends?: number;
    isOnline?: boolean;
    isCastingLive?: boolean;
    recipientId?: string;
    recipientName?: string;
    recipientUsername?: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('ff_pending_received_requests');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'req-irina',
        name: 'Irina Shayk',
        username: 'irinashayk_w6',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
        bio: 'Top 6 Modelo Femenina Global. Diseñadora de alta costura y embajadora de pasarela.',
        sentAt: 'Hace 2 horas',
        mutualFriends: 3,
        isOnline: true
      },
      {
        id: 'req-david',
        name: 'David Gandy',
        username: 'davidgandy_m3',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
        bio: 'Top 3 Modelo Masculino Global. Especialista en campañas de sastrería premium y crowdfunding.',
        sentAt: 'Ayer a las 18:30',
        mutualFriends: 5,
        isOnline: false
      },
      {
        id: 'req-sara',
        name: 'Sara Sampaio',
        username: 'sarasampaio_w9',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
        bio: 'Ángel internacional y promotora de fondos de moda ecológica en Milán y París.',
        sentAt: 'Hace 2 días',
        mutualFriends: 2,
        isOnline: true
      }
    ];
  });

  const visiblePendingReceivedRequests = useMemo(() => {
    const activeIdentity = realLoggedInUser || userProfile;
    return pendingReceivedRequests.filter(req =>
      isPendingFriendRequestForUser(req, activeIdentity)
    );
  }, [pendingReceivedRequests, realLoggedInUser, userProfile]);

  // ↗️ Solicitudes de amistad enviadas pendientes de respuesta
  const [sentRequestsList, setSentRequestsList] = useState<Array<{
    id: string;
    name: string;
    username: string;
    avatar: string;
    bio: string;
    sentAt: string;
    mutualFriends?: number;
    isOnline?: boolean;
    isCastingLive?: boolean;
  }>>(() => {
    try {
      const saved = localStorage.getItem('ff_sent_friend_requests');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'sent-sean',
        name: "Sean O'Pry",
        username: 'seanopry_m2',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
        bio: 'Top 2 Modelo Masculino Global. Representante internacional de pasarelas de alta gama.',
        sentAt: 'Enviada hace 1 día · Esperando aceptación',
        mutualFriends: 4,
        isOnline: true
      },
      {
        id: 'sent-gigi',
        name: 'Gigi Hadid',
        username: 'gigihadid_w7',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        bio: 'Supermodelo y creadora de colecciones cápsula para inversores de moda sostenible.',
        sentAt: 'Enviada hace 3 días · Esperando aceptación',
        mutualFriends: 6,
        isOnline: false
      }
    ];
  });

  // Amigos aceptados que se suman a la lista de amigos
  const [acceptedExtraFriends, setAcceptedExtraFriends] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('ff_accepted_extra_friends');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  // Aceptar solicitud de amistad
  // Aceptar solicitud de amistad
  const handleAcceptFriendRequest = (reqItem: any) => {
    const updatedPending = pendingReceivedRequests.filter(r => r.id !== reqItem.id);
    setPendingReceivedRequests(updatedPending);
    try {
      localStorage.setItem('ff_pending_received_requests', JSON.stringify(updatedPending));
    } catch (_) {}

    const newFriend = {
      id: reqItem.id,
      name: reqItem.name,
      username: reqItem.username,
      avatar: reqItem.avatar,
      bio: reqItem.bio || 'Amiga conectada en Fashion Finances',
      online: true,
      addedMe: true,
      isNew: true
    };
    const updatedAccepted = [newFriend, ...acceptedExtraFriends.filter(f => f.id !== newFriend.id)];
    setAcceptedExtraFriends(updatedAccepted);
    try {
      localStorage.setItem('ff_accepted_extra_friends', JSON.stringify(updatedAccepted));
    } catch (_) {}

    // Persist in unified coll_friends
    const currentStoredFriends = getFriendsFromStorage();
    const updatedFriends = [newFriend, ...currentStoredFriends.filter(f => f.id !== newFriend.id && f.username !== newFriend.username)];
    saveFriendsToStorage(updatedFriends);

    showSocialToast(`¡Solicitud aceptada! Ahora ${reqItem.name} (@${reqItem.username}) y tú sois amigos.`);
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  // Rechazar solicitud de amistad
  const handleRejectFriendRequest = (reqId: string, name: string) => {
    const updatedPending = pendingReceivedRequests.filter(r => r.id !== reqId);
    setPendingReceivedRequests(updatedPending);
    try {
      localStorage.setItem('ff_pending_received_requests', JSON.stringify(updatedPending));
    } catch (_) {}

    showSocialToast(`Solicitud de amistad de ${name} rechazada.`);
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  // Cancelar solicitud enviada
  const handleCancelSentRequest = (reqId: string, name: string) => {
    const updatedSent = sentRequestsList.filter(r => r.id !== reqId);
    setSentRequestsList(updatedSent);
    try {
      localStorage.setItem('ff_sent_friend_requests', JSON.stringify(updatedSent));
    } catch (_) {}

    showSocialToast(`Solicitud enviada a ${name} cancelada con éxito.`);
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  // 🔄 Sincronización en tiempo real con el botón de notificaciones (z.png) y apertura directa de subpestañas
  useEffect(() => {
    const handleSync = () => {
      try {
        const savedPending = localStorage.getItem('ff_pending_received_requests');
        if (savedPending) setPendingReceivedRequests(JSON.parse(savedPending));
        const savedSent = localStorage.getItem('ff_sent_friend_requests');
        if (savedSent) setSentRequestsList(JSON.parse(savedSent));
        const savedAccepted = localStorage.getItem('ff_accepted_extra_friends');
        if (savedAccepted) setAcceptedExtraFriends(JSON.parse(savedAccepted));
      } catch (_) {}
    };

    const handleOpenTab = (e: Event) => {
      const ce = e as CustomEvent<{ subTab?: 'friends' | 'pending' | 'sent' }>;
      setActiveSocialModal('friends');
      if (ce.detail?.subTab) {
        setFriendsSubTab(ce.detail.subTab);
      }
    };

    window.addEventListener('sync-friend-requests', handleSync);
    window.addEventListener('open-friends-modal-tab', handleOpenTab);
    return () => {
      window.removeEventListener('sync-friend-requests', handleSync);
      window.removeEventListener('open-friends-modal-tab', handleOpenTab);
    };
  }, []);

  // Dynamic social lists: exactly in sync between button counter and full page list
  const [syncedFriendsList, setSyncedFriendsList] = useState<FriendUser[]>(() => {
    return getFriendsFromStorage(userProfile);
  });

  useEffect(() => {
    const handleSyncFriends = () => {
      setSyncedFriendsList(getFriendsFromStorage(userProfile));
    };
    const handleStorageFriends = (e: StorageEvent) => {
      if (e.key === 'coll_friends' || e.key === 'ff_accepted_extra_friends') {
        handleSyncFriends();
      }
    };
    handleSyncFriends();
    window.addEventListener('sync-friends-list', handleSyncFriends);
    window.addEventListener('sync-friend-requests', handleSyncFriends);
    window.addEventListener('storage', handleStorageFriends);
    return () => {
      window.removeEventListener('sync-friends-list', handleSyncFriends);
      window.removeEventListener('sync-friend-requests', handleSyncFriends);
      window.removeEventListener('storage', handleStorageFriends);
    };
  }, [userProfile]);

  const socialFriendsList = useMemo(() => {
    const seen = new Set<string>();
    const list: FriendUser[] = [];
    for (const item of syncedFriendsList) {
      if (!item) continue;
      const key = (item.username || item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list;
  }, [syncedFriendsList]);

  const [profilePatrocinadosTick, setProfilePatrocinadosTick] = useState(0);
  useEffect(() => {
    const refreshPatrocinados = () => setProfilePatrocinadosTick((t) => t + 1);
    window.addEventListener(PATROCINADOS_UPDATED_EVENT, refreshPatrocinados);
    window.addEventListener('storage', refreshPatrocinados);
    return () => {
      window.removeEventListener(PATROCINADOS_UPDATED_EVENT, refreshPatrocinados);
      window.removeEventListener('storage', refreshPatrocinados);
    };
  }, []);

  const syncedProfilePatrocinados = useMemo(() => {
    if (userProfile.role === 'visitor') return [];
    return readStoredPatrocinados();
  }, [userProfile.role, profilePatrocinadosTick]);

  const syncedProfileCommissions = useMemo(() => {
    if (userProfile.role === 'visitor') return 0;
    if (isOwnProfile && syncedProfilePatrocinados.length > 0) {
      return computePatrocinadosTotalCommissions(syncedProfilePatrocinados);
    }
    return userProfile.totalCommissions || 0;
  }, [isOwnProfile, userProfile.role, userProfile.totalCommissions, syncedProfilePatrocinados]);

  const { effectiveTotalInvested: syncedProfileInvested } = useSyncedParticipatedProjects(
    userProfile.totalInvested,
    userProfile.role === 'visitor'
  );

  const readStoredFollowers = (): any[] | null => {
    try {
      const raw = localStorage.getItem('coll_followers');
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return null;
  };

  const [storedFollowersOverride, setStoredFollowersOverride] = useState<any[] | null>(() => readStoredFollowers());

  useEffect(() => {
    const handleSyncFollowers = (e?: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (Array.isArray(detail)) {
        setStoredFollowersOverride(detail);
      } else {
        setStoredFollowersOverride(readStoredFollowers());
      }
    };
    const handleStorageFollowers = (e: StorageEvent) => {
      if (e.key === 'coll_followers') {
        setStoredFollowersOverride(readStoredFollowers());
      }
    };
    handleSyncFollowers();
    window.addEventListener('sync-followers-list', handleSyncFollowers);
    window.addEventListener('storage', handleStorageFollowers);
    return () => {
      window.removeEventListener('sync-followers-list', handleSyncFollowers);
      window.removeEventListener('storage', handleStorageFollowers);
    };
  }, [userProfile?.id]);

  const socialFollowersList = useMemo(() => {
    if (storedFollowersOverride !== null) {
      const seen = new Set<string>();
      const list: any[] = [];
      for (const item of storedFollowersOverride) {
        if (!item || isSelfContact(item)) continue;
        const key = (item.username || item.id || '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        list.push(item);
      }
      return list;
    }

    if (userProfile?.isNewlyRegistered) {
      return [];
    }

    const candidateFollowers = [
      { id: 'user-investor', name: 'Ernesto vs', username: 'ernestovs', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200', bio: 'Fintech enthusiast, angel investor in green luxury fashion' },
      { id: 'fol-sophia', name: 'Sophia Loren', username: 'sophialoren_w3', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150', bio: 'Promotora oficial de marcas sustentables y nuevos talentos colectivos' },
      { id: 'usr-carmen', name: 'Carmen de la Cruz', username: 'carmen_moda', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150', bio: 'Amante de la costura prêt-à-porter y la financiación ética' },
      ...models.map((m) => ({
        id: m.id,
        name: m.name,
        username: m.username,
        avatar: m.avatar,
        bio: m.bio || 'Modelo profesional y sponsor financiero'
      }))
    ];

    const seen = new Set<string>();
    const list: any[] = [];
    for (const item of candidateFollowers) {
      if (isSelfContact(item)) continue;
      const key = (item.username || item.id).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list.slice(0, 8);
  }, [storedFollowersOverride, userProfile?.isNewlyRegistered, models, isSelfContact]);

  const [syncedFollowingList, setSyncedFollowingList] = useState<FollowedUser[]>(() => {
    return getFollowedUsersFromStorage();
  });

  useEffect(() => {
    const handleSyncFollowing = (e?: any) => {
      const detail = e?.detail;
      if (Array.isArray(detail)) {
        setSyncedFollowingList(detail);
      } else {
        setSyncedFollowingList(getFollowedUsersFromStorage());
      }
    };
    const handleStorageFollowing = (e: StorageEvent) => {
      if (e.key === 'coll_following') {
        setSyncedFollowingList(getFollowedUsersFromStorage());
      }
    };
    handleSyncFollowing();
    window.addEventListener('sync-following-list', handleSyncFollowing);
    window.addEventListener('storage', handleStorageFollowing);
    return () => {
      window.removeEventListener('sync-following-list', handleSyncFollowing);
      window.removeEventListener('storage', handleStorageFollowing);
    };
  }, [userProfile?.id]);

  const socialFollowingList = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    for (const item of syncedFollowingList) {
      if (!item || isSelfContact(item)) continue;
      const key = (item.username || item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list;
  }, [syncedFollowingList, isSelfContact]);

  // States
  const [activeProfileOrWallTab, setActiveProfileOrWallTab] = useState<'perfil' | 'muro'>('perfil');
  const [showBookingSystem, setShowBookingSystem] = useState(false);
  const [showUploadedVideos, setShowUploadedVideos] = useState(false);
  const [signedAgreements, setSignedAgreements] = useState<Record<string, { company: string, amount: string, campaign: string }>>(() => {
    const saved = localStorage.getItem('coll_signed_agreements');
    return saved ? JSON.parse(saved) : {};
  });
  const [showAgreementForm, setShowAgreementForm] = useState(false);
  const [agreementCompany, setAgreementCompany] = useState('Empresa Inversora Asociada S.L.');
  const [agreementAmount, setAgreementAmount] = useState('25000');
  const [agreementCampaign, setAgreementCampaign] = useState('Colección Cápsula Internacional - Verano');
  const initialSyncBioData = getSynchronizedBioAndWebsite(
    userProfile.username, 
    userProfile.id, 
    userProfile.bio, 
    (currentModel as any)?.socials?.website || (currentModel as any)?.website
  );
  const [bioText, setBioText] = useState<string>(initialSyncBioData.bio);
  const [creatorWebsite, setCreatorWebsite] = useState<string>(initialSyncBioData.website);

  // Sincronización continua de la biografía y web con la página de z.png
  useEffect(() => {
    const handleSyncProfile = () => {
      const updated = getSynchronizedBioAndWebsite(
        userProfile.username, 
        userProfile.id, 
        userProfile.bio, 
        (currentModel as any)?.socials?.website || (currentModel as any)?.website
      );
      setBioText(updated.bio);
      setCreatorWebsite(updated.website);
    };
    window.addEventListener('sync_creator_profile', handleSyncProfile);
    window.addEventListener('storage', handleSyncProfile);
    return () => {
      window.removeEventListener('sync_creator_profile', handleSyncProfile);
      window.removeEventListener('storage', handleSyncProfile);
    };
  }, [userProfile.username, userProfile.id, userProfile.bio, currentModel]);
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [tempAvatarUrl, setTempAvatarUrl] = useState(userProfile.avatar);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);

  // Commercial Profile states
  const [profEmail, setProfEmail] = useState(() => {
    return localStorage.getItem(`prof_email_${userProfile.id}`) || `partnerships@${userProfile.username || 'tudominio'}.com`;
  });
  const [profCity, setProfCity] = useState(() => {
    return localStorage.getItem(`prof_city_${userProfile.id}`) || (userProfile.username === 'ernestovs' || userProfile.name.toLowerCase().includes('ernesto') ? 'Madrid, España' : 'París / Milán / Madrid');
  });
  const [isEditingCommercial, setIsEditingCommercial] = useState(false);
  const [showContractsModal, setShowContractsModal] = useState(false);
  const [contractsPortalTab, setContractsPortalTab] = useState<'catalog' | 'send' | 'inbox'>('catalog');
  const [hiringOffersList, setHiringOffersList] = useState<HiringOffer[]>(() => getHiringOffersFromStorage());

  useEffect(() => {
    const syncOffers = (e?: any) => {
      if (Array.isArray(e?.detail)) {
        setHiringOffersList(e.detail);
      } else {
        setHiringOffersList(getHiringOffersFromStorage());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'ff_hiring_offers') {
        setHiringOffersList(getHiringOffersFromStorage());
      }
    };
    window.addEventListener(HIRING_OFFERS_EVENT, syncOffers);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HIRING_OFFERS_EVENT, syncOffers);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const profileReceivedOffers = useMemo(() => {
    return hiringOffersList.filter((o) => doesOfferTargetUser(o, userProfile));
  }, [hiringOffersList, userProfile]);

  const profilePendingOffersCount = useMemo(
    () => profileReceivedOffers.filter((o) => o.status === 'pendiente').length,
    [profileReceivedOffers]
  );

  const canViewAndRespondHiringOffers = useMemo(() => {
    if (!userProfile) return false;
    const role = (userProfile.role || '').toLowerCase();
    if (role !== 'model') return false;
    const gender = (userProfile.gender || '').toLowerCase();
    if (gender && gender !== 'female' && gender !== 'male') return false;
    return true;
  }, [userProfile]);

  const [tempProfEmail, setTempProfEmail] = useState(profEmail);
  const [tempProfCity, setTempProfCity] = useState(profCity);

  // Service Hiring states
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [hiringCompany, setHiringCompany] = useState('Inversores Asociados S.A.');
  const [hiringBudget, setHiringBudget] = useState('15000');
  const [hiringDetails, setHiringDetails] = useState('');
  const [hiringSuccessMessage, setHiringSuccessMessage] = useState<string | null>(null);

  // New structured fields for automated Stripe B2B legal flows
  const [hiringRepresentative, setHiringRepresentative] = useState('Carlos Mendoza / Director de Marca');
  const [hiringCorpEmail, setHiringCorpEmail] = useState('carlos.mendoza@inversoresasociados.com');
  const [hiringDate, setHiringDate] = useState('2026-07-15');
  const [deliverablePodium, setDeliverablePodium] = useState(true);
  const [deliverableSocialMedia, setDeliverableSocialMedia] = useState(false);
  const [deliverablePostImages, setDeliverablePostImages] = useState(false);
  const [requestExclusive, setRequestExclusive] = useState(false);
  const [uploadedLogoName, setUploadedLogoName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Advanced professional runway contract specifications
  const [runwayShowName, setRunwayShowName] = useState('Colección Runway Primavera/Verano');
  const [footwearSize, setFootwearSize] = useState('39');
  const [rehearsalSessions, setRehearsalSessions] = useState('1 Sesión de Ensayo (Día anterior)');
  const [runwayDuration, setRunwayDuration] = useState('2 Pases de Colección + Cierre de Carrusel');
  const [makeupInclusion, setMakeupInclusion] = useState('Incluido (Estilistas y Makeup del Evento)');
  const [cateringInclusion, setCateringInclusion] = useState('Catering VIP Completo Incluido en Camerino');
  const [travelCoverage, setTravelCoverage] = useState('Alojamiento 5 estrellas y Vuelos Cubiertos por la Marca');
  const [liabilityInsurance, setLiabilityInsurance] = useState(true);

  // States for 'Apariciones en los resultados finales' multi-economic bids
  const [offerGold, setOfferGold] = useState('50000');
  const [offerSilver, setOfferSilver] = useState('25000');
  const [offerBronze, setOfferBronze] = useState('12000');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      setUploadedLogoName(file.name);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedLogoName(e.target.files[0].name);
    }
  };

  const [deletedPhotoUrls, setDeletedPhotoUrls] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`deleted_photos_${userProfile.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [investorPhotos, setInvestorPhotos] = useState<string[]>(() => {
    const saved = localStorage.getItem(`investor_photos_${userProfile.id}`);
    const defaultList = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=650',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650'
    ];
    let list = defaultList;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) list = parsed;
      } catch {}
    }
    try {
      const del = localStorage.getItem(`deleted_photos_${userProfile.id}`);
      if (del) {
        const parsedDel = JSON.parse(del);
        if (Array.isArray(parsedDel)) {
          list = list.filter(url => !parsedDel.includes(url));
        }
      }
    } catch {}
    return list;
  });
  const [historyWonLog, setHistoryWonLog] = useState<any[]>(() => {
    const saved = localStorage.getItem('coll_history_won');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Sync states if the active userProfile changes
  useEffect(() => {
    const activeBio = currentModel?.bio || userProfile.bio || 'Mecanismo de afiliación activo. ¡Apóyame en las mesas de inversión!';
    const activeAgency = currentModel ? (currentModel.fashionAgency || '') : (userProfile.fashionAgency || '');
    setBioText(activeBio);
    setFashionAgency(activeAgency);
    setEditingFashionAgency(activeAgency);
    setTempAvatarUrl(userProfile.avatar);
    setEditingName(userProfile.name);
    setEditingUsername(userProfile.username);
    setEditingBio(activeBio);
    setEditingAvatar(userProfile.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150');

    const emailKey = `prof_email_${userProfile.id}`;
    const cityKey = `prof_city_${userProfile.id}`;
    const savedEmail = localStorage.getItem(emailKey) || `partnerships@${userProfile.username || 'tudominio'}.com`;
    const savedCity = localStorage.getItem(cityKey) || (userProfile.username === 'ernestovs' || userProfile.name.toLowerCase().includes('ernesto') ? 'Madrid, España' : 'París / Milán / Madrid');
    setProfEmail(savedEmail);
    setProfCity(savedCity);
    setTempProfEmail(savedEmail);
    setTempProfCity(savedCity);
    setIsEditingCommercial(false);

    const savedBlocked = localStorage.getItem(`blocked_users_${userProfile.id}`);
    setBlockedUserIds(savedBlocked ? JSON.parse(savedBlocked) : []);
    setBlockedSearchQuery('');

    const savedWon = localStorage.getItem('coll_history_won');
    if (savedWon) setHistoryWonLog(JSON.parse(savedWon));
    const savedAgreements = localStorage.getItem('coll_signed_agreements');
    if (savedAgreements) {
      setSignedAgreements(JSON.parse(savedAgreements));
    } else {
      setSignedAgreements({});
    }
    setShowAgreementForm(false);
  }, [userProfile.id, userProfile.name, userProfile.username, currentModel?.bio, userProfile.avatar, userProfile.bio]);

  useEffect(() => {
    const saved = localStorage.getItem(`investor_photos_${userProfile.id}`);
    if (saved) {
      setInvestorPhotos(JSON.parse(saved));
    } else {
      setInvestorPhotos([
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650'
      ]);
    }
  }, [userProfile.id]);

  useEffect(() => {
    setHighlights(getMergedDefaultHighlights(userProfile.id));
  }, [userProfile.id]);
  
  // Post Creator States
  const [newPostText, setNewPostText] = useState('');
  const [newPostImage, setNewPostImage] = useState('');
  const [newPostLink, setNewPostLink] = useState('');
  const [newPostLinkTitle, setNewPostLinkTitle] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [newDirectPhotoUrl, setNewDirectPhotoUrl] = useState('');
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<string>('profile');
  const [editingName, setEditingName] = useState(userProfile.name);
  const [editingUsername, setEditingUsername] = useState(userProfile.username);
  const [editingBio, setEditingBio] = useState(bioText);
  const [editingWebsite, setEditingWebsite] = useState(creatorWebsite);

  useEffect(() => {
    setEditingWebsite(creatorWebsite);
  }, [creatorWebsite]);

  useEffect(() => {
    setEditingBio(bioText);
  }, [bioText]);
  const [editingAvatar, setEditingAvatar] = useState(userProfile.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150');
  const [fashionAgency, setFashionAgency] = useState(userProfile.fashionAgency || currentModel?.fashionAgency || '');
  const [editingFashionAgency, setEditingFashionAgency] = useState(userProfile.fashionAgency || currentModel?.fashionAgency || '');
  const targetModelId = currentModel?.id || userProfile?.id || 'topf-1';
  const targetModelUsername = (currentModel?.username || userProfile?.username || 'adrianalima').toLowerCase();
  const isAdrianaProfile = targetModelUsername.includes('adriana') || targetModelId === 'topf-1';

  const [socialsRevision, setSocialsRevision] = useState(0);

  const normalizeSocialHandle = (raw: string | undefined | null, fallback: string) => {
    const cleaned = (raw || '').trim();
    if (!cleaned) return fallback;
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
    return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
  };

  const resolveProfileSocialHandle = (platform: 'instagram' | 'tiktok' | 'twitter') => {
    const fallbackHandle =
      platform === 'instagram'
        ? `@${userProfile?.username || currentModel?.username || 'adrianalima'}`
        : platform === 'tiktok'
          ? (userProfile?.username || currentModel?.username ? `@${userProfile?.username || currentModel?.username}_tok` : '@adrianalima')
          : (userProfile?.username || currentModel?.username ? `@${userProfile?.username || currentModel?.username}_real` : '@adrianalima');

    if (typeof window !== 'undefined') {
      const saved =
        localStorage.getItem(`custom_${platform}_${targetModelId}`) ||
        localStorage.getItem(`custom_${platform}_${targetModelUsername}`) ||
        (isAdrianaProfile
          ? localStorage.getItem(`custom_${platform}_adrianalima_w1`) ||
            localStorage.getItem(`custom_${platform}_adrianalima`)
          : null) ||
        (isOwnProfile ? localStorage.getItem(`custom_model_${platform}`) : null);
      if (saved && saved.trim()) {
        return normalizeSocialHandle(saved, fallbackHandle);
      }
    }

    const fromProfile =
      platform === 'instagram'
        ? userProfile?.instagram
        : platform === 'tiktok'
          ? userProfile?.tiktok
          : (userProfile as any)?.twitter;
    if (fromProfile && String(fromProfile).trim()) {
      return normalizeSocialHandle(String(fromProfile), fallbackHandle);
    }

    const fromModel = currentModel?.socials?.[platform];
    if (fromModel && String(fromModel).trim()) {
      return normalizeSocialHandle(String(fromModel), fallbackHandle);
    }

    return fallbackHandle;
  };

  const [editingInstagram, setEditingInstagram] = useState<string>(() => resolveProfileSocialHandle('instagram'));
  const [editingTikTok, setEditingTikTok] = useState<string>(() => resolveProfileSocialHandle('tiktok'));
  const [editingTwitter, setEditingTwitter] = useState<string>(() => resolveProfileSocialHandle('twitter'));

  useEffect(() => {
    const handleExternalSocialsUpdate = () => {
      setSocialsRevision(prev => prev + 1);
    };
    window.addEventListener('custom_socials_updated', handleExternalSocialsUpdate);
    window.addEventListener('storage', handleExternalSocialsUpdate);
    return () => {
      window.removeEventListener('custom_socials_updated', handleExternalSocialsUpdate);
      window.removeEventListener('storage', handleExternalSocialsUpdate);
    };
  }, []);

  const [editingWelcomeMessage, setEditingWelcomeMessage] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`custom_welcome_message_${targetModelId}`) ||
                    localStorage.getItem(`custom_welcome_message_${targetModelUsername}`) ||
                    localStorage.getItem('custom_model_welcome_message');
      if (saved) return saved;
    }
    return '¡Hola! Bienvenido a mi espacio oficial en Fashion Finances. Como tu patrocinadora de moda, mi objetivo es empoderar tu creatividad, ayudándote a financiar y difundir tus propuestas en el ecosistema. ¡Únete hoy a mi equipo de referidos y alcancemos el éxito juntos!';
  });

  const [editingAboutMe, setEditingAboutMe] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`custom_model_bio_${targetModelId}`) ||
                    localStorage.getItem(`custom_model_bio_${targetModelUsername}`) ||
                    localStorage.getItem('custom_model_bio');
      if (saved) return saved;
    }
    return currentModel?.bio || userProfile?.bio || 'Top 1 Modelo Femenina Global. Creadora oficial registrada, enfocada en conectar inversores con proyectos potentes.';
  });

  const [isEditingWelcomeAndBio, setIsEditingWelcomeAndBio] = useState(false);
  const [welcomeAndBioSavedFeedback, setWelcomeAndBioSavedFeedback] = useState(false);

  const handleSaveWelcomeAndBio = () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('custom_model_welcome_message', editingWelcomeMessage);
        localStorage.setItem(`custom_welcome_message_${targetModelId}`, editingWelcomeMessage);
        localStorage.setItem(`custom_welcome_message_${targetModelUsername}`, editingWelcomeMessage);
        if (targetModelUsername.includes('adriana') || targetModelId === 'topf-1') {
          localStorage.setItem('custom_welcome_message_adrianalima', editingWelcomeMessage);
          localStorage.setItem('custom_welcome_message_adrianalima_w1', editingWelcomeMessage);
          localStorage.setItem('custom_welcome_message_topf-1', editingWelcomeMessage);
        }
        localStorage.setItem('custom_model_bio', editingAboutMe);
        localStorage.setItem(`custom_model_bio_${targetModelId}`, editingAboutMe);
        localStorage.setItem(`custom_model_bio_${targetModelUsername}`, editingAboutMe);
        if (targetModelUsername.includes('adriana') || targetModelId === 'topf-1') {
          localStorage.setItem('custom_model_bio_adrianalima', editingAboutMe);
          localStorage.setItem('custom_model_bio_adrianalima_w1', editingAboutMe);
          localStorage.setItem('custom_model_bio_topf-1', editingAboutMe);
        }
        window.dispatchEvent(new CustomEvent('custom_welcome_bio_updated', {
          detail: { welcome: editingWelcomeMessage, bio: editingAboutMe, modelId: targetModelId }
        }));
      } catch (e) {}
    }

    setEditingBio(editingAboutMe);
    setBioText(editingAboutMe);
    userProfile.bio = editingAboutMe;

    const nextProfile = {
      ...userProfile,
      bio: editingAboutMe
    };

    if (currentModel) {
      const updatedModels = models.map(m => {
        if (m.id === currentModel.id || m.username?.toLowerCase() === targetModelUsername) {
          return {
            ...m,
            bio: editingAboutMe
          };
        }
        return m;
      });
      try {
        localStorage.setItem('coll_models', JSON.stringify(updatedModels));
      } catch (e) {}
      onUpdateModels(updatedModels);
    }

    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(nextProfile));
    } catch (e) {}
    onUpdateProfile(nextProfile);

    setIsEditingWelcomeAndBio(false);
    setWelcomeAndBioSavedFeedback(true);
    setTimeout(() => {
      setWelcomeAndBioSavedFeedback(false);
    }, 3500);
  };

  useEffect(() => {
    if (showSettingsDrawer) {
      setEditingInstagram(resolveProfileSocialHandle('instagram'));
      setEditingTikTok(resolveProfileSocialHandle('tiktok'));
      setEditingTwitter(resolveProfileSocialHandle('twitter'));

      const savedWelcome = localStorage.getItem(`custom_welcome_message_${targetModelId}`) ||
                           localStorage.getItem(`custom_welcome_message_${targetModelUsername}`) ||
                           localStorage.getItem('custom_model_welcome_message');
      if (savedWelcome) setEditingWelcomeMessage(savedWelcome);

      const savedBio = localStorage.getItem(`custom_model_bio_${targetModelId}`) ||
                       localStorage.getItem(`custom_model_bio_${targetModelUsername}`) ||
                       localStorage.getItem('custom_model_bio') ||
                       currentModel?.bio || userProfile?.bio;
      if (savedBio) {
        setEditingAboutMe(savedBio);
        setEditingBio(savedBio);
      }
    }
  }, [showSettingsDrawer, targetModelId, targetModelUsername]);

  const [socialsSavedFeedback, setSocialsSavedFeedback] = useState(false);

  const persistSocialHandlesToStorage = (
    rawIg: string,
    rawTt: string,
    rawTw: string,
    extraUsername?: string
  ) => {
    const cleanUsernameForStorage = (extraUsername || targetModelUsername || 'adrianalima').replace(/^@/, '').toLowerCase();
    const nextIg = normalizeSocialHandle(rawIg, `@${cleanUsernameForStorage}`);
    const nextTt = normalizeSocialHandle(rawTt, `@${cleanUsernameForStorage}_tok`);
    const nextTw = normalizeSocialHandle(rawTw, `@${cleanUsernameForStorage}_real`);

    setEditingInstagram(nextIg);
    setEditingTikTok(nextTt);
    setEditingTwitter(nextTw);

    try {
      localStorage.setItem(`custom_instagram_${targetModelId}`, nextIg);
      localStorage.setItem(`custom_instagram_${targetModelUsername}`, nextIg);
      localStorage.setItem(`custom_tiktok_${targetModelId}`, nextTt);
      localStorage.setItem(`custom_tiktok_${targetModelUsername}`, nextTt);
      localStorage.setItem(`custom_twitter_${targetModelId}`, nextTw);
      localStorage.setItem(`custom_twitter_${targetModelUsername}`, nextTw);

      if (extraUsername) {
        localStorage.setItem(`custom_instagram_${cleanUsernameForStorage}`, nextIg);
        localStorage.setItem(`custom_tiktok_${cleanUsernameForStorage}`, nextTt);
        localStorage.setItem(`custom_twitter_${cleanUsernameForStorage}`, nextTw);
      }

      if (isAdrianaProfile || cleanUsernameForStorage.includes('adriana')) {
        localStorage.setItem('custom_instagram_adrianalima', nextIg);
        localStorage.setItem('custom_instagram_adrianalima_w1', nextIg);
        localStorage.setItem('custom_tiktok_adrianalima', nextTt);
        localStorage.setItem('custom_tiktok_adrianalima_w1', nextTt);
        localStorage.setItem('custom_twitter_adrianalima', nextTw);
        localStorage.setItem('custom_twitter_adrianalima_w1', nextTw);
      }

      if (isOwnProfile) {
        localStorage.setItem('custom_model_instagram', nextIg);
        localStorage.setItem('custom_model_tiktok', nextTt);
        localStorage.setItem('custom_model_twitter', nextTw);
      }
    } catch (e) {}

    return { nextIg, nextTt, nextTw };
  };

  const syncModelsSocialHandles = (nextIg: string, nextTt: string, nextTw: string, overrideFields?: { name?: string; username?: string; bio?: string; avatar?: string; fashionAgency?: string }) => {
    if (!models || models.length === 0) return;
    const targetGender = currentModel?.gender || userProfile?.gender || 'female';
    const updatedModels = models.map(m => {
      const isMatch =
        (currentModel && m.id === currentModel.id) ||
        m.id === userProfile?.id ||
        (m.username && m.username.toLowerCase() === targetModelUsername) ||
        (isAdrianaProfile && targetGender === 'female' && m.name.toLowerCase().includes('adriana'));
      if (isMatch) {
        return {
          ...m,
          ...(overrideFields?.name ? { name: overrideFields.name } : {}),
          ...(overrideFields?.username ? { username: overrideFields.username } : {}),
          ...(overrideFields?.bio !== undefined ? { bio: overrideFields.bio } : {}),
          ...(overrideFields?.avatar ? { avatar: overrideFields.avatar } : {}),
          ...(overrideFields?.fashionAgency !== undefined ? { fashionAgency: overrideFields.fashionAgency } : {}),
          socials: {
            ...(m.socials || {}),
            instagram: nextIg,
            tiktok: nextTt,
            twitter: nextTw
          }
        };
      }
      return m;
    });
    try {
      localStorage.setItem('coll_models', JSON.stringify(updatedModels));
    } catch (e) {}
    onUpdateModels(updatedModels);
  };

  const handleSaveSocialsOnly = () => {
    const { nextIg, nextTt, nextTw } = persistSocialHandlesToStorage(
      editingInstagram,
      editingTikTok,
      editingTwitter
    );

    const nextProfile = {
      ...userProfile,
      instagram: nextIg,
      tiktok: nextTt,
      twitter: nextTw
    };

    syncModelsSocialHandles(nextIg, nextTt, nextTw);

    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(nextProfile));
      localStorage.setItem('coll_current_user', JSON.stringify(nextProfile));
      window.dispatchEvent(new CustomEvent('custom_socials_updated'));
    } catch (e) {}

    onUpdateProfile(nextProfile);
    setSocialsRevision(prev => prev + 1);
    setSocialsSavedFeedback(true);
    showSocialToast('✅ ¡Redes sociales guardadas y actualizadas!');
    setTimeout(() => {
      setSocialsSavedFeedback(false);
    }, 3500);
  };

  const [isAccountPrivate, setIsAccountPrivate] = useState(false);
  const [hideProfileMetrics, setHideProfileMetrics] = useState<boolean>(() => {
    return localStorage.getItem(`hide_profile_metrics_${userProfile.id}`) === 'true';
  });

  const handleToggleHideProfileMetrics = (forcedVal?: boolean) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !hideProfileMetrics;
    setHideProfileMetrics(nextVal);
    localStorage.setItem(`hide_profile_metrics_${userProfile.id}`, String(nextVal));
  };

  const [hideSocialCards, setHideSocialCards] = useState<boolean>(() => {
    return localStorage.getItem(`hide_social_cards_${userProfile.id}`) === 'true';
  });

  const handleToggleHideSocialCards = (forcedVal?: boolean) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !hideSocialCards;
    setHideSocialCards(nextVal);
    localStorage.setItem(`hide_social_cards_${userProfile.id}`, String(nextVal));
  };

  const defaultMessageSettings = {
    activeStatusEnabled: true,
    showActiveTogether: true,
    whoCanMessage: 'followers' as 'everyone' | 'followers' | 'sponsors' | 'none',
    storyReplies: 'followers' as 'everyone' | 'followers' | 'off',
    readReceipts: true,
    antiSpamFilter: true,
    autoReplyEnabled: true,
    autoReplyText: '¡Hola! Gracias por escribirme. Reviso todas las propuestas de colaboración y patrocinio a diario.'
  };

  const [messageSettings, setMessageSettings] = useState<typeof defaultMessageSettings>(() => {
    try {
      const saved = localStorage.getItem(`message_settings_${userProfile.id}`);
      if (saved) return { ...defaultMessageSettings, ...JSON.parse(saved) };
    } catch (_) {}
    return defaultMessageSettings;
  });

  const defaultTagSettings = {
    activeStatusEnabled: true,
    whoCanTag: 'following' as 'everyone' | 'following' | 'none',
    manualTagApproval: true,
    showTaggedOnProfile: true,
    whoCanMention: 'everyone' as 'everyone' | 'following' | 'none',
    notifyOnTag: true,
    hideSpamTags: true
  };

  const [tagSettings, setTagSettings] = useState<typeof defaultTagSettings>(() => {
    try {
      const saved = localStorage.getItem(`tag_settings_${userProfile.id}`);
      if (saved) return { ...defaultTagSettings, ...JSON.parse(saved) };
    } catch (_) {}
    return defaultTagSettings;
  });

  const defaultInteractionExtraSettings = {
    commentsFrom: 'everyone' as 'everyone' | 'followers' | 'following' | 'verified' | 'off',
    reelsCommentsFrom: 'same' as 'same' | 'everyone' | 'followers' | 'off',
    commentSortOrder: 'featured' as 'featured' | 'newest' | 'oldest',
    requireCommentApproval: false,
    hideOffensiveComments: true,
    blockLinksInComments: true,
    allowGifAndStickerComments: true,
    limitUnfollowedComments: false,
    notifyOnAllComments: true,
    notifyOnRepliesAndMentions: true,
    notifyOnCreatorLikes: true,
    autoReplyGreetingEnabled: false,
    autoReplyGreetingText: 'Gracias por comentar en mi perfil de Fashion Finances. Mantengamos una comunidad respetuosa.',
    commentBlockedUserIds: [] as string[],
    allowStoryReshare: true,
    allowProfilePostShare: true,
    allowExternalEmbedShare: true,
    allowSponsorDownloads: false,
    allowRemixReels: 'followers' as 'everyone' | 'followers' | 'vip' | 'off',
    autoWatermarkCredit: true,
    allowQuickLinkCopy: true,
    hideRestrictedCommentsFromOthers: true,
    moveRestrictedDmsToRequests: true,
    hideActiveStatusFromRestricted: true,
    muteRestrictedNotifications: true,
    filteredWordsRaw: 'spam, estafa, enlace externo'
  };

  const [interactionExtraSettings, setInteractionExtraSettings] = useState<typeof defaultInteractionExtraSettings>(() => {
    try {
      const saved = localStorage.getItem(`interaction_extra_settings_${userProfile.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaultInteractionExtraSettings,
          ...parsed,
          commentBlockedUserIds: Array.isArray(parsed?.commentBlockedUserIds) ? parsed.commentBlockedUserIds : []
        };
      }
    } catch (_) {}
    return defaultInteractionExtraSettings;
  });

  const [commentBlockedSearchQuery, setCommentBlockedSearchQuery] = useState('');
  const [newCommentKeyword, setNewCommentKeyword] = useState('');

  const commentFilteredKeywords = useMemo(() => {
    return String(interactionExtraSettings.filteredWordsRaw || '')
      .split(',')
      .map((w) => w.trim())
      .filter((w, i, arr) => w.length > 0 && arr.findIndex((x) => x.toLowerCase() === w.toLowerCase()) === i);
  }, [interactionExtraSettings.filteredWordsRaw]);

  const handleAddCommentKeyword = (rawWord: string) => {
    const clean = rawWord.trim().replace(/,/g, '');
    if (!clean) return;
    if (commentFilteredKeywords.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      setNewCommentKeyword('');
      return;
    }
    const nextList = [...commentFilteredKeywords, clean];
    updateInteractionExtraSettings(
      { filteredWordsRaw: nextList.join(', ') },
      `Palabra "${clean}" añadida al filtro de comentarios.`
    );
    setNewCommentKeyword('');
  };

  const handleRemoveCommentKeyword = (wordToRemove: string) => {
    const nextList = commentFilteredKeywords.filter((w) => w.toLowerCase() !== wordToRemove.toLowerCase());
    updateInteractionExtraSettings(
      { filteredWordsRaw: nextList.join(', ') },
      `Palabra "${wordToRemove}" eliminada del filtro.`
    );
  };

  const handleBlockUserComments = (id: string, name?: string) => {
    const current = Array.isArray(interactionExtraSettings.commentBlockedUserIds)
      ? interactionExtraSettings.commentBlockedUserIds
      : [];
    if (current.includes(id)) return;
    updateInteractionExtraSettings(
      { commentBlockedUserIds: [...current, id] },
      name ? `Comentarios bloqueados para ${name}.` : 'Cuenta silenciada en comentarios.'
    );
  };

  const handleUnblockUserComments = (id: string, name?: string) => {
    const current = Array.isArray(interactionExtraSettings.commentBlockedUserIds)
      ? interactionExtraSettings.commentBlockedUserIds
      : [];
    updateInteractionExtraSettings(
      { commentBlockedUserIds: current.filter((item) => item !== id) },
      name ? `${name} puede volver a comentar en tus publicaciones.` : 'Cuenta reactivada para comentar.'
    );
  };

  const handleResetCommentSettings = () => {
    updateInteractionExtraSettings(
      {
        commentsFrom: 'everyone',
        reelsCommentsFrom: 'same',
        commentSortOrder: 'featured',
        requireCommentApproval: false,
        hideOffensiveComments: true,
        blockLinksInComments: true,
        allowGifAndStickerComments: true,
        limitUnfollowedComments: false,
        notifyOnAllComments: true,
        notifyOnRepliesAndMentions: true,
        notifyOnCreatorLikes: true,
        autoReplyGreetingEnabled: false,
        autoReplyGreetingText: defaultInteractionExtraSettings.autoReplyGreetingText,
        commentBlockedUserIds: []
      },
      'Ajustes de comentarios restablecidos a los valores recomendados.'
    );
  };

  const [restrictedUserIds, setRestrictedUserIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`restricted_users_${userProfile.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });
  const [restrictedSearchQuery, setRestrictedSearchQuery] = useState('');

  const handleRestrictUser = (id: string, name?: string) => {
    setRestrictedUserIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(`restricted_users_${userProfile.id}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    if (name) triggerSettingsToast(`${name} ha sido añadido a tus cuentas restringidas.`);
  };

  const handleUnrestrictUser = (id: string, name?: string) => {
    setRestrictedUserIds(prev => {
      const next = prev.filter(item => item !== id);
      try {
        localStorage.setItem(`restricted_users_${userProfile.id}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    if (name) triggerSettingsToast(`${name} ha sido eliminado de cuentas restringidas.`);
  };

  const [settingsSavedToast, setSettingsSavedToast] = useState<string | null>(null);

  const triggerSettingsToast = (msg: string) => {
    setSettingsSavedToast(msg);
    setTimeout(() => {
      setSettingsSavedToast(prev => (prev === msg ? null : prev));
    }, 3200);
  };

  const updateMessageSettings = (patch: Partial<typeof defaultMessageSettings>, toastMsg?: string) => {
    setMessageSettings(prev => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(`message_settings_${userProfile.id}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    if (toastMsg) triggerSettingsToast(toastMsg);
  };

  const updateTagSettings = (patch: Partial<typeof defaultTagSettings>, toastMsg?: string) => {
    setTagSettings(prev => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(`tag_settings_${userProfile.id}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    if (toastMsg) triggerSettingsToast(toastMsg);
  };

  const updateInteractionExtraSettings = (patch: Partial<typeof defaultInteractionExtraSettings>, toastMsg?: string) => {
    setInteractionExtraSettings(prev => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(`interaction_extra_settings_${userProfile.id}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    if (toastMsg) triggerSettingsToast(toastMsg);
  };

  const handleSettingsTabClick = (tabKey: string) => {
    setActiveSettingsTab(tabKey);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setTimeout(() => {
        const el = document.getElementById('settings-tab-content');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  };

  useEffect(() => {
    setHideProfileMetrics(localStorage.getItem(`hide_profile_metrics_${userProfile.id}`) === 'true');
    setHideSocialCards(localStorage.getItem(`hide_social_cards_${userProfile.id}`) === 'true');
    try {
      const savedMsg = localStorage.getItem(`message_settings_${userProfile.id}`);
      setMessageSettings(savedMsg ? { ...defaultMessageSettings, ...JSON.parse(savedMsg) } : defaultMessageSettings);
    } catch (_) {
      setMessageSettings(defaultMessageSettings);
    }
    try {
      const savedTags = localStorage.getItem(`tag_settings_${userProfile.id}`);
      setTagSettings(savedTags ? { ...defaultTagSettings, ...JSON.parse(savedTags) } : defaultTagSettings);
    } catch (_) {
      setTagSettings(defaultTagSettings);
    }
    try {
      const savedExtra = localStorage.getItem(`interaction_extra_settings_${userProfile.id}`);
      setInteractionExtraSettings(savedExtra ? { ...defaultInteractionExtraSettings, ...JSON.parse(savedExtra) } : defaultInteractionExtraSettings);
    } catch (_) {
      setInteractionExtraSettings(defaultInteractionExtraSettings);
    }
    try {
      const savedRestricted = localStorage.getItem(`restricted_users_${userProfile.id}`);
      setRestrictedUserIds(savedRestricted ? JSON.parse(savedRestricted) : []);
    } catch (_) {
      setRestrictedUserIds([]);
    }
  }, [userProfile.id]);

  const [activeGalleryTab, setActiveGalleryTab] = useState<'grid' | 'saved' | 'reposts' | 'tagged' | 'saved_videos' | 'shared' | 'watched_videos'>('grid');
  const [watchedCategoryFilter, setWatchedCategoryFilter] = useState<string>('todos');
  const [selectedWatchedVideo, setSelectedWatchedVideo] = useState<any | null>(null);

  const [watchedVideosList, setWatchedVideosList] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem(`user_watched_videos_${userProfile.id}`) || localStorage.getItem('user_watched_videos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return [
      {
        id: 'wv-1',
        title: 'Desfile Alta Costura París - Pasarela Runway Spring/Summer',
        username: 'valentina_milan',
        name: 'Valentina Rossi',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-in-neon-light-40018-large.mp4',
        poster: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=600',
        category: 'Pasarela',
        duration: '0:45',
        progress: 100,
        watchedAt: 'Hoy, 15:30',
        likes: 3420,
        views: 18400
      },
      {
        id: 'wv-2',
        title: 'Prueba de Vestuario y Maquillaje Glow Editorial',
        username: 'sofia_couture',
        name: 'Sofía Laurent',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4',
        poster: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600',
        category: 'Backstage',
        duration: '1:12',
        progress: 85,
        watchedAt: 'Hoy, 12:15',
        likes: 2150,
        views: 12900
      },
      {
        id: 'wv-3',
        title: 'Sesión Fotográfica Estudio Vanguardia & Luces Rojas',
        username: 'elena_vogue',
        name: 'Elena Rostova',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-woman-posing-with-a-red-light-40486-large.mp4',
        poster: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=600',
        category: 'Casting',
        duration: '0:58',
        progress: 100,
        watchedAt: 'Ayer, 21:40',
        likes: 4890,
        views: 24300
      },
      {
        id: 'wv-4',
        title: 'Pasarela Milano Fashion Week - Colección Cápsula',
        username: 'clara_madrid',
        name: 'Clara Domínguez',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-light-in-a-rainy-night-40539-large.mp4',
        poster: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=600',
        category: 'Pasarela',
        duration: '1:30',
        progress: 60,
        watchedAt: 'Ayer, 18:20',
        likes: 1980,
        views: 9800
      },
      {
        id: 'wv-5',
        title: 'Casting Internacional Balmain / Modelos Emergentes',
        username: 'isabella_roma',
        name: 'Isabella Conti',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-in-a-studio-with-flashing-lights-40485-large.mp4',
        poster: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=600',
        category: 'Casting',
        duration: '0:40',
        progress: 100,
        watchedAt: 'Hace 2 días',
        likes: 5620,
        views: 31200
      },
      {
        id: 'wv-6',
        title: 'Runway Night Show & Colección Exclusiva de Joyería',
        username: 'camila_ny',
        name: 'Camila Duarte',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=150',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-with-a-red-light-40158-large.mp4',
        poster: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&q=80&w=600',
        category: 'Joyería',
        duration: '1:05',
        progress: 100,
        watchedAt: 'Hace 3 días',
        likes: 3110,
        views: 15400
      }
    ];
  });

  const [sharedVideosList, setSharedVideosList] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('user_shared_videos');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  useEffect(() => {
    const handleVideoShared = () => {
      try {
        const saved = localStorage.getItem('user_shared_videos');
        if (saved) setSharedVideosList(JSON.parse(saved));
      } catch (_) {}
    };
    const handleOpenSharedTab = () => {
      setActiveGalleryTab('watched_videos');
    };
    const handleOpenWatchedTab = () => {
      setActiveGalleryTab('watched_videos');
    };
    const handleVideoWatched = (e: any) => {
      if (e?.detail) {
        setWatchedVideosList(prev => {
          const filtered = prev.filter(v => (v.id && v.id !== e.detail.id) && (v.videoUrl && v.videoUrl !== e.detail.videoUrl));
          const updated = [e.detail, ...filtered];
          try {
            localStorage.setItem(`user_watched_videos_${userProfile.id}`, JSON.stringify(updated));
            localStorage.setItem('user_watched_videos', JSON.stringify(updated));
          } catch (_) {}
          return updated;
        });
      }
    };

    window.addEventListener('channel-video-shared', handleVideoShared);
    window.addEventListener('open-profile-shared-tab', handleOpenSharedTab);
    window.addEventListener('open-profile-watched-videos-tab', handleOpenWatchedTab);
    window.addEventListener('user-video-watched', handleVideoWatched);
    return () => {
      window.removeEventListener('channel-video-shared', handleVideoShared);
      window.removeEventListener('open-profile-shared-tab', handleOpenSharedTab);
      window.removeEventListener('open-profile-watched-videos-tab', handleOpenWatchedTab);
      window.removeEventListener('user-video-watched', handleVideoWatched);
    };
  }, [userProfile.id]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>(() => {
    const saved = localStorage.getItem(`blocked_users_${userProfile.id}`);
    return saved ? JSON.parse(saved) : [];
  });
  const [blockedSearchQuery, setBlockedSearchQuery] = useState('');
  const [selectedTop1BoutiqueId, setSelectedTop1BoutiqueId] = useState<string>(() => {
    return localStorage.getItem('user_top1_boutique_id') || localStorage.getItem('user_selected_boutique_id') || 'balmain_paris_paloma';
  });
  const [boutiqueSearchQuery, setBoutiqueSearchQuery] = useState<string>('');

  const handleSelectTop1Boutique = (boutique: BoutiqueStoreMeta) => {
    setSelectedTop1BoutiqueId(boutique.id);
    localStorage.setItem('user_top1_boutique_id', boutique.id);
    localStorage.setItem('user_selected_boutique_id', boutique.id);
    localStorage.setItem('user_selected_boutique_sponsor', JSON.stringify(boutique));
    window.dispatchEvent(new CustomEvent('user_boutique_sponsor_changed', { detail: boutique }));
    window.dispatchEvent(new Event('ranking_videos_updated'));
  };

  // Tracking user-uploaded photos for explicit, contextual photo deletion
  const [uploadedPhotoUrls, setUploadedPhotoUrls] = useState<string[]>(() => {
    const saved = localStorage.getItem(`uploaded_photo_urls_${userProfile.id}`);
    return saved ? JSON.parse(saved) : [];
  });

  const trackUploadedPhoto = (url: string) => {
    if (!url) return;
    setUploadedPhotoUrls(prev => {
      if (prev.includes(url)) return prev;
      const next = [url, ...prev];
      localStorage.setItem(`uploaded_photo_urls_${userProfile.id}`, JSON.stringify(next));
      return next;
    });
  };

  const handleBlockUser = (id: string) => {
    setBlockedUserIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem(`blocked_users_${userProfile.id}`, JSON.stringify(next));
      return next;
    });
  };

  const handleUnblockUser = (id: string) => {
    setBlockedUserIds(prev => {
      const next = prev.filter(item => item !== id);
      localStorage.setItem(`blocked_users_${userProfile.id}`, JSON.stringify(next));
      return next;
    });
  };

  // Luxury Watch Animation Modal State & Listener
  const [selectedLuxuryWatchCelebration, setSelectedLuxuryWatchCelebration] = useState<LuxuryWatchGift | null>(null);

  useEffect(() => {
    const handleWatchCelebration = (e: any) => {
      if (e.detail) {
        setSelectedLuxuryWatchCelebration(e.detail);
      }
    };
    window.addEventListener('trigger-luxury-watch-celebration', handleWatchCelebration);
    return () => window.removeEventListener('trigger-luxury-watch-celebration', handleWatchCelebration);
  }, []);

  // --- RANKING VIDEO UPLOAD FORM STATES ---
  const [rankingFormVideoUrl, setRankingFormVideoUrl] = useState<string>('');
  const [rankingFormDescription, setRankingFormDescription] = useState<string>(() => {
    const cachedRankingsRaw = localStorage.getItem('coll_top_100_ranking');
    if (cachedRankingsRaw) {
      try {
        const rankingsData = JSON.parse(cachedRankingsRaw);
        const userId = userProfile?.id || 'admin';
        const matchedModelInProps = models?.find(m => m.id === userId || (m.username && m.username.toLowerCase() === userProfile?.username?.toLowerCase()));
        const userGender = (matchedModelInProps as any)?.gender || (userProfile as any)?.gender || 'female';
        const targetKey = userGender === 'female' ? 'females' : 'males';
        const found = rankingsData[targetKey]?.find((m: any) => m.id === userId || m.username === userProfile?.username);
        if (found?.bio) return found.bio;
      } catch (e) {}
    }
    return '';
  });
  const [userRankingVideos, setUserRankingVideos] = useState<{label: string, url: string, isCustom?: boolean}[]>(() => {
    const raw = localStorage.getItem('user_ranking_videos');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => ({ ...item, isCustom: true }));
        }
      } catch (e) {}
    }
    return [
      {
        label: '45 SECONDS WITH',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-woman-posing-with-a-red-light-40486-large.mp4',
        isCustom: true
      },
      {
        label: 'VIDEOPLAYBACK',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-in-a-studio-39868-large.mp4',
        isCustom: true
      }
    ];
  });
  const [newCustomVideoUrl, setNewCustomVideoUrl] = useState<string>('');
  const [newCustomVideoLabel, setNewCustomVideoLabel] = useState<string>('');
  const [rankingFormConfirmCloseup, setRankingFormConfirmCloseup] = useState<boolean>(true);
  const demoRankingVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    localStorage.setItem('user_ranking_videos', JSON.stringify(userRankingVideos));
  }, [userRankingVideos]);

  // Custom stories/highlights state
  const [highlights, setHighlights] = useState<{ id: string; title: string; image: string }[]>(() => {
    return getMergedDefaultHighlights(userProfile.id);
  });
  const [selectedStoryForPreview, setSelectedStoryForPreview] = useState<{ id: string; title: string; image: string; isVideo?: boolean } | null>(null);
  const [soundSheetVideo, setSoundSheetVideo] = useState<SoundVideoReference | null>(null);
  const [profileStorySubIndex, setProfileStorySubIndex] = useState<number>(0);
  const [profileStoryMuted, setProfileStoryMuted] = useState<boolean>(() => {
    return localStorage.getItem('profile_story_muted') === 'true';
  });
  const [profileVideoVolume, setProfileVideoVolume] = useState<number>(() => {
    const saved = localStorage.getItem('profile_video_volume');
    return saved ? parseFloat(saved) : 0.8;
  });
  const [isProfileVideoMuted, setIsProfileVideoMuted] = useState<boolean>(() => {
    return localStorage.getItem('profile_video_muted') === 'true';
  });

  // Synchronize volume and mute states to saved video elements
  React.useEffect(() => {
    const videos = document.querySelectorAll('.saved-video-element');
    videos.forEach(v => {
      const video = v as HTMLVideoElement;
      video.muted = isProfileVideoMuted;
      video.volume = profileVideoVolume;
    });
  }, [profileVideoVolume, isProfileVideoMuted]);
  const [floatingParticles, setFloatingParticles] = useState<{ id: string; emoji: string; left: number; bottom: number; size: number; delay: number; duration: number }[]>([]);

  function spawnEmojiParticles(emoji: string) {
    const newParticles = Array.from({ length: 24 }).map((_, i) => ({
      id: `part-${Date.now()}-${i}-${Math.random()}`,
      emoji: emoji,
      left: 10 + Math.random() * 80,
      bottom: 12 + Math.random() * 10,
      size: 20 + Math.random() * 24,
      delay: Math.random() * 0.4,
      duration: 1.5 + Math.random() * 1.5
    }));
    setFloatingParticles(prev => [...prev, ...newParticles]);
  }

  React.useEffect(() => {
    if (floatingParticles.length > 0) {
      const timer = setTimeout(() => {
        setFloatingParticles(p => p.filter(item => Date.now() - parseFloat(item.id.split('-')[1]) < 3000));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [floatingParticles]);

  // Archive and active stories state
  const [storyArchiveEnabled, setStoryArchiveEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(`story_archive_enabled_${userProfile.id}`);
    return saved ? JSON.parse(saved) : true;
  });

  const [activeStoriesList, setActiveStoriesList] = useState<any[]>(() => {
    const raw = localStorage.getItem('active_stories');
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return parsed.filter((s: any) => s.expiresAt > Date.now());
    } catch (e) {
      return [];
    }
  });

  const profileActiveStories = activeStoriesList.filter(
    (s: any) => s.userId === userProfile.id && s.expiresAt > Date.now()
  );

  const isDefaultArchivedStory = (s: any) => {
    if (!s) return true;
    const id = String(s.id || '');
    if (id.startsWith('archived-story-')) return true;
    const title = String(s.title || '');
    if (title.includes('Runway París') || title.includes('Milán Backstage') || title.includes('Vogue Editorial')) return true;
    const img = String(s.image || '');
    if (img.includes('photo-1509631179647-0177331693ae') || img.includes('photo-1481824429379-07aa5e5b0739') || img.includes('photo-1549439602-43faec43ae8a')) return true;
    return false;
  };

  const purgePrelaunchTestStories = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('archived_stories_')) {
          const raw = localStorage.getItem(k);
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                const filtered = parsed.filter((s: any) => !isDefaultArchivedStory(s));
                localStorage.setItem(k, JSON.stringify(filtered));
              }
            } catch (e) {}
          }
        }
      }
    } catch (e) {}
  };

  const [archivedStories, setArchivedStories] = useState<any[]>(() => {
    purgePrelaunchTestStories();
    const saved = localStorage.getItem(`archived_stories_${userProfile.id}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((s: any) => !isDefaultArchivedStory(s));
        }
      } catch (e) {}
    }
    return [];
  });

  const isDefaultSavedVideo = (vid: any) => {
    if (!vid) return true;
    const id = String(vid.id || '');
    // Real user published videos (uploaded-timestamp) should never be treated as default
    if (id.startsWith('uploaded-') && id !== 'uploaded-adriana') return false;

    const url = String(vid.videoUrl || '');
    const desc = String(vid.description || '');
    const title = String(vid.title || '');
    const name = String(vid.name || '');

    if (id === 'sv-uploaded-adriana' || id === 'sv-1' || id === 'sv-2' || id === 'sv-3' || id === 'uploaded-adriana') return true;
    if (id.startsWith('sv-') && !id.includes('-user-') && !id.includes('-custom-')) return true;
    if (url.includes('mixkit-beautiful-woman-posing-with-a-red-light-40486') || url.includes('mixkit-woman-posing-with-a-red-light-40158') || url.includes('mixkit-fashion-model-dancing-under-studio-light-40157') || url.includes('mixkit-girl-in-neon-sign-modeling-40156')) return true;
    if (desc.includes('FLorem Ipsum') || desc.includes('Cinta de pasarela urbana') || desc.includes('Práctica de pose fluida') || desc.includes('Sesión artística monocromática')) return true;
    return false;
  };

  const purgePrelaunchTestVideos = () => {
    try {
      const PURGE_KEY = 'fashion_finances_prelaunch_videos_purged_v4';
      if (!localStorage.getItem(PURGE_KEY)) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('saved_videos_')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));

        const liveStr = localStorage.getItem('coll_casting_live_videos');
        if (liveStr) {
          try {
            const parsed = JSON.parse(liveStr);
            if (Array.isArray(parsed)) {
              const cleanedLive = parsed.filter((v: any) => !String(v.id || '').includes('uploaded') && !String(v.id || '').includes('sv-') && !isDefaultSavedVideo(v));
              localStorage.setItem('coll_casting_live_videos', JSON.stringify(cleanedLive));
            }
          } catch (e) {}
        }
        localStorage.setItem(PURGE_KEY, 'true');
        return true;
      }
    } catch (e) {}
    return false;
  };

  const migrateSavedVideos = (videos: any[], userId: string) => {
    if (!videos || !Array.isArray(videos)) return [];
    let modified = false;
    const nonDefaultVideos = videos.filter((vid) => {
      if (!vid || isDefaultSavedVideo(vid)) {
        modified = true;
        return false;
      }
      return true;
    });

    const migrated = nonDefaultVideos.map((vid, idx) => {
      if (!vid) return null;
      if (!vid.videoCategory) {
        modified = true;
        const desc = (vid.description || '').toLowerCase();
        const title = (vid.title || '').toLowerCase();
        const name = (vid.name || '').toLowerCase();
        
        if (desc.includes('catwalk') || desc.includes('pasarela') || desc.includes('runway') || desc.includes('desfile') || title.includes('catwalk') || title.includes('pasarela')) {
          return { ...vid, videoCategory: 'Catwalk' };
        } else if (desc.includes('modelo') || desc.includes('modelos') || desc.includes('poses') || title.includes('modelo') || title.includes('modelos') || desc.includes('modelaje') || title.includes('modelaje')) {
          return { ...vid, videoCategory: 'Modelos' };
        } else if (desc.includes('finanzas') || desc.includes('invers') || title.includes('finanzas')) {
          return { ...vid, videoCategory: 'Finanzas' };
        } else if (desc.includes('reels') || desc.includes('short') || title.includes('reels')) {
          return { ...vid, videoCategory: 'Reels' };
        } else if (name.includes('adriana')) {
          return { ...vid, videoCategory: 'Fashion' };
        } else {
          if (vid.id && String(vid.id).includes('uploaded')) {
            return { ...vid, videoCategory: idx % 2 === 0 ? 'Catwalk' : 'Modelos' };
          }
          return { ...vid, videoCategory: 'Fashion' };
        }
      }
      return vid;
    }).filter(Boolean);
    if (modified) {
      try {
        localStorage.setItem(`saved_videos_${userId}`, JSON.stringify(migrated));
      } catch (e) {
        console.error('Error saving migrated videos', e);
      }
    }
    return migrated;
  };

  const loadAllProfileVideos = (): any[] => {
    let rawCollected: any[] = [];
    const userId = userProfile?.id || 'anonymous';
    const viewedUsername = (userProfile?.username || '').toLowerCase().trim();
    const isAdriana = viewedUsername.includes('adriana') || (userProfile?.name?.toLowerCase().includes('adriana'));

    const candidateKeys = [
      `saved_videos_${userId}`,
      userProfile?.username ? `saved_videos_${userProfile.username}` : null,
      isAdriana ? 'saved_videos_adrianalima' : null,
      isAdriana ? 'saved_videos_adrianalima_w1' : null,
      isAdriana ? 'saved_videos_topf-1' : null,
      'saved_videos_usr-1'
    ].filter(Boolean) as string[];

    candidateKeys.forEach(k => {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            rawCollected.push(...parsed);
          }
        }
      } catch (e) {}
    });

    // Also include coll_published_videos
    try {
      const pubRaw = localStorage.getItem('coll_published_videos');
      if (pubRaw) {
        const pubParsed = JSON.parse(pubRaw);
        if (Array.isArray(pubParsed)) {
          rawCollected.push(...pubParsed);
        }
      }
    } catch (e) {}

    // Also check coll_casting_live_videos
    try {
      const liveStr = localStorage.getItem('coll_casting_live_videos');
      if (liveStr) {
        const parsedLive = JSON.parse(liveStr);
        if (Array.isArray(parsedLive)) {
          const uploadedSaved = parsedLive
            .filter((v: any) => {
              if (!v || !v.id) return false;
              const isUploaded = String(v.id).includes('uploaded') || String(v.id).includes('sv-');
              if (!isUploaded) return false;
              const vUser = (v.username || '').toLowerCase().trim();
              const matchModelId = userProfile?.id ? (v.modelId === userProfile.id || v.uploaderId === userProfile.id) : false;
              const matchUsername = vUser && viewedUsername && (
                vUser === viewedUsername ||
                vUser.includes(viewedUsername) ||
                viewedUsername.includes(vUser) ||
                (vUser.includes('adriana') && isAdriana)
              );
              return matchModelId || matchUsername || isOwnProfile;
            })
            .map((v: any) => ({
              id: v.id,
              title: v.description ? (v.description.length > 35 ? v.description.substring(0, 32) + '...' : v.description) : 'Vídeo publicado',
              description: v.description || 'Vídeo de modelaje',
              videoUrl: v.videoUrl,
              music: v.music || 'Música original - Fashion Finances Studio',
              likes: v.likes || 12,
              views: '1.2K',
              avatar: v.avatar || userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
              name: v.username || userProfile?.username || 'Adriana Lima',
              videoCategory: v.videoCategory || 'Runway',
              isLiked: v.isLiked || false,
              isFavorited: v.isFavorited || false,
              isFollowing: v.isFollowing || false
            }));
          rawCollected.push(...uploadedSaved);
        }
      }
    } catch (e) {}

    // Deduplicate and filter out default sample videos
    const finalVideos: any[] = [];
    const seenIds = new Set<string>();
    const seenUrls = new Set<string>();

    for (const item of rawCollected) {
      if (!item || !item.id || isDefaultSavedVideo(item)) continue;
      const url = (item.videoUrl || '').trim();
      if (seenIds.has(item.id)) continue;
      if (url && seenUrls.has(url)) continue;
      seenIds.add(item.id);
      if (url) seenUrls.add(url);
      finalVideos.push(item);
    }

    return migrateSavedVideos(finalVideos, userId);
  };

  const [savedVideos, setSavedVideos] = useState<any[]>(() => {
    purgePrelaunchTestVideos();
    return loadAllProfileVideos();
  });

  useEffect(() => {
    // Run pre-launch purge and cleanup on mount
    purgePrelaunchTestVideos();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('saved_videos_')) {
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const arr = JSON.parse(raw);
              if (Array.isArray(arr)) {
                const cleaned = arr.filter((v: any) => !isDefaultSavedVideo(v));
                if (cleaned.length !== arr.length) {
                  localStorage.setItem(key, JSON.stringify(cleaned));
                }
              }
            } catch (e) {}
          }
        }
      }
    } catch (e) {}

    const handleStorageChange = () => {
      setSavedVideos(loadAllProfileVideos());
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('saved_videos_updated', handleStorageChange);
    const interval = setInterval(handleStorageChange, 1000);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('saved_videos_updated', handleStorageChange);
      clearInterval(interval);
    };
  }, [userProfile?.id, userProfile?.username, isOwnProfile]);

  const handleDeleteVideo = (videoId: string) => {
    const target = savedVideos.find((v: any) => v.id === videoId);
    const targetUrl = target?.videoUrl;
    const next = savedVideos.filter((v: any) => v.id !== videoId && (targetUrl ? v.videoUrl !== targetUrl : true));
    setSavedVideos(next);
    const userId = userProfile?.id || 'anonymous';
    localStorage.setItem(`saved_videos_${userId}`, JSON.stringify(next));
    
    // Also remove from public feed/library (coll_casting_live_videos)
    try {
      const cached = localStorage.getItem('coll_casting_live_videos');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((v: any) => v.id !== videoId && (targetUrl ? v.videoUrl !== targetUrl : true));
          localStorage.setItem('coll_casting_live_videos', JSON.stringify(filtered));
        }
      }
    } catch (e) {
      console.error(e);
    }

    // Also remove from all saved_videos_ keys across localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('saved_videos_')) {
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const arr = JSON.parse(raw);
              if (Array.isArray(arr)) {
                const updated = arr.filter((v: any) => v.id !== videoId && (targetUrl ? v.videoUrl !== targetUrl : true));
                localStorage.setItem(key, JSON.stringify(updated));
              }
            } catch (err) {}
          }
        }
      }
    } catch (e) {}

    // Also remove from coll_published_videos
    try {
      const pubRaw = localStorage.getItem('coll_published_videos');
      if (pubRaw) {
        const pubArr = JSON.parse(pubRaw);
        if (Array.isArray(pubArr)) {
          const updatedPub = pubArr.filter((v: any) => v.id !== videoId && (targetUrl ? v.videoUrl !== targetUrl : true));
          localStorage.setItem('coll_published_videos', JSON.stringify(updatedPub));
        }
      }
    } catch (e) {}

    window.dispatchEvent(new Event('saved_videos_updated'));
    window.dispatchEvent(new Event('storage'));
  };

  const [hiddenTaggedPhotos, setHiddenTaggedPhotos] = useState<string[]>(() => {
    const userId = userProfile?.id || 'anonymous';
    const saved = localStorage.getItem(`hidden_tagged_photos_${userId}`);
    return saved ? JSON.parse(saved) : [];
  });

  const handleRemoveTaggedPhoto = (ph: string) => {
    const next = [...hiddenTaggedPhotos, ph];
    setHiddenTaggedPhotos(next);
    localStorage.setItem(`hidden_tagged_photos_${userProfile.id}`, JSON.stringify(next));
  };

  // Profile Saved Videos Premium Interactions
  const [savedVideoCategoryFilter, setSavedVideoCategoryFilter] = useState<'Todos' | 'Reels' | 'Fashion' | 'Finanzas' | 'Modelos' | 'BackStage' | 'Investors' | 'Tiendas' | 'Catwalk' | 'Casting' | 'Fitnes' | 'Beauty' | 'Influencer' | 'Luxury' | 'Interview'>('Todos');
  const [savedCategoryFilter, setSavedCategoryFilter] = useState<'Todos' | 'Reels' | 'Fashion' | 'Finanzas' | 'Modelos' | 'BackStage' | 'Investors' | 'Tiendas' | 'Catwalk' | 'Casting' | 'Fitnes' | 'Beauty' | 'Influencer' | 'Luxury' | 'Interview'>('Todos');
  const [giftExplosions, setGiftExplosions] = useState<Record<string, { show: boolean; emoji: string }>>({});
  const [copiedVideoId, setCopiedVideoId] = useState<string | null>(null);
  const [openCommentsVideoId, setOpenCommentsVideoId] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [customComments, setCustomComments] = useState<Record<string, Array<{ user: string; text: string; time: string }>>>({});
  const [bellNotifications, setBellNotifications] = useState<Record<string, boolean>>({});

  const mockCommentsMap: Record<string, Array<{ user: string; text: string; time: string }>> = {
    'sv-1': [
      { user: 'KylieJenner', text: 'Amazing strut! Absolutely killing it! 🔥', time: '1m ago' },
      { user: 'SofiaLoren', text: 'The red lighting is super dramatic. Brilliant concept!', time: '1h ago' },
      { user: 'AlexVance', text: 'Stunning visual quality. Best walker ever.', time: '3h ago' },
    ],
    'sv-2': [
      { user: 'ValRossi', text: 'The neon colors are out of this world! 💖', time: '5m ago' },
      { user: 'IsabellaD', text: 'This looks so professional, love the movement.', time: '2h ago' },
      { user: 'ElenaRost', text: 'Super modern and fresh vibes! 🚀', time: '5h ago' },
    ],
    'sv-3': [
      { user: 'SponsorHub', text: 'We would love to sponsor your next runway walk! DM us.', time: '10m ago' },
      { user: 'ParisAtelier', text: 'Perfect posture and expression. Splendid.', time: '4h ago' },
      { user: 'ModelScout', text: 'Impressive editorial portfolio! 📸🌟', time: '8h ago' },
    ]
  };

  const handleToggleLikeSavedVideo = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    let updatedVideo: any = null;
    const next = savedVideos.map((v: any) => {
      if (v.id === videoId) {
        const isLiked = !v.isLiked;
        const baseLikes = typeof v.likes === 'number' ? v.likes : Number(v.likes) || 0;
        const nextLikes = isLiked ? baseLikes + 1 : Math.max(0, baseLikes - 1);
        updatedVideo = {
          ...v,
          isLiked,
          likes: nextLikes
        };
        return updatedVideo;
      }
      return v;
    });
    setSavedVideos(next);
    localStorage.setItem(`saved_videos_${userProfile.id}`, JSON.stringify(next));
    if (updatedVideo) {
      try {
        const rawMap = localStorage.getItem('coll_casting_live_likes_map');
        const likesMap = rawMap ? JSON.parse(rawMap) : {};
        likesMap[updatedVideo.id] = {
          count: Number(updatedVideo.likes) || 0,
          userLiked: Boolean(updatedVideo.isLiked)
        };
        localStorage.setItem('coll_casting_live_likes_map', JSON.stringify(likesMap));
      } catch {}
      void upsertSyncedCastingVotes([
        buildParaTiVoteEntry(
          {
            id: updatedVideo.id,
            username: updatedVideo.username || userProfile.username,
            name: updatedVideo.name || userProfile.name,
            avatar: updatedVideo.avatar || userProfile.avatar,
            title: updatedVideo.title,
            description: updatedVideo.description,
            videoCategory: updatedVideo.videoCategory || updatedVideo.category,
            likes: updatedVideo.likes
          },
          updatedVideo.likes
        )
      ]);
    }
    window.dispatchEvent(new Event('ranking_likes_updated'));
  };

  const handleToggleFavoriteSavedVideo = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = savedVideos.map((v: any) => {
      if (v.id === videoId) {
        const isFavorited = !v.isFavorited;
        return {
          ...v,
          isFavorited,
          favoritesCount: isFavorited ? (v.favoritesCount || 78) + 1 : Math.max(0, (v.favoritesCount || 78) - 1)
        };
      }
      return v;
    });
    setSavedVideos(next);
    localStorage.setItem(`saved_videos_${userProfile.id}`, JSON.stringify(next));
  };

  const handleToggleFollowSavedVideo = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = savedVideos.map((v: any) => {
      if (v.id === videoId) {
        return {
          ...v,
          isFollowing: !v.isFollowing
        };
      }
      return v;
    });
    setSavedVideos(next);
    localStorage.setItem(`saved_videos_${userProfile.id}`, JSON.stringify(next));
  };

  const [shareModalVideo, setShareModalVideo] = useState<ShareableVideoInfo | null>(null);

  const handleShareSavedVideo = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = savedVideos.find((v: any) => v.id === videoId);
    setShareModalVideo({
      id: videoId,
      title: target?.title || target?.description || `Vídeo de @${target?.username || userProfile.username}`,
      description: target?.description,
      username: target?.username || userProfile.username,
      name: target?.name || userProfile.name,
      videoUrl: target?.videoUrl,
      thumbnail: target?.thumbnail || target?.avatar,
    });
  };

  const triggerGiftExplosion = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const gifts = ['🎁', '💖', '⭐', '👑', '🔥', '💎', '🎉'];
    const randomGift = gifts[Math.floor(Math.random() * gifts.length)];
    setGiftExplosions(prev => ({
      ...prev,
      [videoId]: { show: true, emoji: randomGift }
    }));
    setTimeout(() => {
      setGiftExplosions(prev => ({
        ...prev,
        [videoId]: { show: false, emoji: '' }
      }));
    }, 2000);
  };

  const triggerBellNotification = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setBellNotifications(prev => ({ ...prev, [videoId]: true }));
    setTimeout(() => {
      setBellNotifications(prev => ({ ...prev, [videoId]: false }));
    }, 2500);
  };

  const handleVideoAddComment = (videoId: string) => {
    if (!newCommentText.trim()) return;
    const newComment = {
      user: 'Tú',
      text: newCommentText,
      time: 'Justo ahora'
    };
    setCustomComments(prev => ({
      ...prev,
      [videoId]: [newComment, ...(prev[videoId] || [])]
    }));
    setNewCommentText('');
  };

  const [isSelectingCoverVideo, setIsSelectingCoverVideo] = useState(false);
  const [customCoverVideoUrl, setCustomCoverVideoUrl] = useState('');
  
  const [coverVideoSlots, setCoverVideoSlots] = useState<Array<{ id: string; name: string; url: string; filename?: string }>>(() => {
    const saved = localStorage.getItem(`cover_video_slots_${userProfile.id}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return [
      { id: '1', name: 'Vídeo Principal (Captar Referidos 🔥)', url: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-with-a-red-light-40158-large.mp4', filename: 'mixkit-woman-posing-with-a-red-light-40158-large.mp4' },
      { id: '2', name: 'Vídeo Alternativo (Pasarela de Atelier 👗)', url: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-dancing-under-studio-light-40157-large.mp4', filename: 'mixkit-fashion-model-dancing-under-studio-light-40157-large.mp4' },
      { id: '3', name: 'Presentación de Rostro (Close-up 📸)', url: 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-sign-modeling-40156-large.mp4', filename: 'mixkit-girl-in-neon-sign-modeling-40156-large.mp4' }
    ];
  });

  const [activeSlotId, setActiveSlotId] = useState<string>(() => {
    return localStorage.getItem(`active_cover_slot_id_${userProfile.id}`) || '1';
  });

  useEffect(() => {
    const handleOpenSettings = (e: Event) => {
      setShowSettingsDrawer(true);
      setActiveSettingsTab('profile');
    };
    window.addEventListener('open_settings_edit_profile', handleOpenSettings);
    return () => {
      window.removeEventListener('open_settings_edit_profile', handleOpenSettings);
    };
  }, []);

  const [modelSponsors, setModelSponsors] = useState<Array<{
    id: string;
    name: string;
    amount: number;
    logoUrl?: string | null;
    logoInitials: string;
    logoStyle: string;
    sector: string;
    isSelectedForResults: boolean;
    hiredDate: string;
    startDate?: string;
    endDate?: string;
    proposalDescription?: string;
    hasExclusivity?: boolean;
  }>>(() => {
    const saved = localStorage.getItem(`model_sponsors_${userProfile.id}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    const currentYear = new Date().getFullYear();
    const nextYear = currentYear + 1;
    return [
      {
        id: 's-1',
        name: 'Kering Group',
        amount: 50000,
        logoInitials: 'KER',
        logoStyle: 'bg-[#1e2c1e] text-[#e3ded4] font-bold border border-[#e3ded4]/20',
        sector: 'Costura Suprema 🇮🇹',
        isSelectedForResults: true,
        hiredDate: `${currentYear}-06-18`,
        startDate: `${currentYear}-06-18`,
        endDate: `${currentYear + 1}-06-18`,
        proposalDescription: 'Acuerdo preferencial para la visualización de logotipo oficial en la gala final y desfiles.'
      },
      {
        id: 's-2',
        name: 'LVMH Group',
        amount: 45000,
        logoInitials: 'LVMH',
        logoStyle: 'bg-[#2a1b18] text-amber-200 border border-amber-400',
        sector: 'Alta Costura Élite 🇫🇷',
        isSelectedForResults: true,
        hiredDate: `${currentYear}-06-19`,
        startDate: `${currentYear}-06-19`,
        endDate: `${currentYear + 1}-06-19`,
        proposalDescription: 'Patrocinio premium para sesiones de fotos, pasarelas de alta costura e integración de branding digital.'
      },
      {
        id: 's-3',
        name: 'Richemont',
        amount: 35000,
        logoInitials: 'RICH',
        logoStyle: 'bg-zinc-900 text-white border border-zinc-800',
        sector: 'Relojería de Lujo 🇨🇭',
        isSelectedForResults: true,
        hiredDate: `${currentYear}-06-20`,
        startDate: `${currentYear}-06-20`,
        endDate: `${currentYear + 1}-06-20`,
        proposalDescription: 'Sponsor oficial de alta joyería y cronómetros de precisión de lujo para los desfiles estelares.'
      },
      {
        id: 's-4',
        name: 'Balenciaga Inc',
        amount: 25000,
        logoInitials: 'BB',
        logoStyle: 'bg-zinc-950 text-white border border-black',
        sector: 'Streetwear Élite 👟',
        isSelectedForResults: false,
        hiredDate: `${nextYear}-01-10`,
        startDate: `${nextYear}-01-10`,
        endDate: `${nextYear + 1}-01-10`,
        proposalDescription: 'Patrocinio estratégico para la difusión de calzado deportivo y streetwear de alta costura.'
      },
      {
        id: 's-5',
        name: 'Gucci SPA',
        amount: 15000,
        logoInitials: 'GG',
        logoStyle: 'bg-[#1b3c22] text-[#d5af66] border border-[#811f26]',
        sector: 'Moda Glamour 💄',
        isSelectedForResults: false,
        hiredDate: `${nextYear}-03-15`,
        startDate: `${nextYear}-03-15`,
        endDate: `${nextYear + 1}-03-15`,
        proposalDescription: 'Alianza comercial estándar para el patrocinio de vestidos de gala y bolsos icónicos de la marca.'
      },
      {
        id: 's-past-1',
        name: 'Prada España',
        amount: 18000,
        logoInitials: 'PRD',
        logoStyle: 'bg-[#0f0f0f] text-white border border-stone-800 font-sans font-extrabold tracking-widest',
        sector: 'Alta Costura Élite 🇮🇹',
        isSelectedForResults: false,
        hiredDate: `${currentYear - 1}-01-15`,
        startDate: `${currentYear - 1}-01-15`,
        endDate: `${currentYear - 1}-07-15`,
        proposalDescription: 'Alianza de patrocinio exclusiva para desfile de gala primavera-verano de la temporada.'
      },
      {
        id: 's-past-2',
        name: 'Versace Paris',
        amount: 24000,
        logoInitials: 'V',
        logoStyle: 'bg-slate-950 text-[#d5af66] border border-orange-500/20 font-serif font-black',
        sector: 'Moda Glamour 💄',
        isSelectedForResults: false,
        hiredDate: `${currentYear - 1}-08-01`,
        startDate: `${currentYear - 1}-08-01`,
        endDate: `${currentYear - 1}-12-01`,
        proposalDescription: 'Contrato promocional para calzado y accesorios de gala en las pasarelas estacionales de París.'
      }
    ];
  });

  const [newSponsorName, setNewSponsorName] = useState('');
  const [newSponsorSector, setNewSponsorSector] = useState('');
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  const getBrandLogoInfo = (brandName: string) => {
    const nameLower = (brandName || '').toLowerCase();
    if (nameLower.includes("victoria's secret") || nameLower.includes("victorias secret")) {
      return { initials: 'VS', style: 'bg-gradient-to-tr from-pink-600 to-pink-400 text-white border border-pink-300/40 font-serif font-black shadow-inner' };
    }
    if (nameLower.includes("l'oréal") || nameLower.includes("loreal")) {
      return { initials: "L'O", style: 'bg-neutral-950 text-[#f3ca52] border border-amber-500 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("carolina herrera")) {
      return { initials: 'CH', style: 'bg-[#faf9f6] text-neutral-900 border border-slate-200 font-serif font-black shadow-sm' };
    }
    if (nameLower.includes("richemont")) {
      return { initials: 'RICH', style: 'bg-neutral-950 text-white border border-neutral-800 font-sans font-extrabold shadow-md' };
    }
    if (nameLower.includes("chanel")) {
      return { initials: 'CC', style: 'bg-black text-white border border-stone-800 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("gucci")) {
      return { initials: 'GG', style: 'bg-neutral-900 text-[#e5c158] border border-[#156d41] font-serif font-black shadow-md' };
    }
    if (nameLower.includes("dior")) {
      return { initials: 'CD', style: 'bg-[#fcfcfc] text-slate-900 border border-slate-300 font-serif font-bold shadow-xs' };
    }
    if (nameLower.includes("prada")) {
      return { initials: 'PRDA', style: 'bg-neutral-950 text-white border border-neutral-800 font-mono font-black shadow-md' };
    }
    if (nameLower.includes("versace")) {
      return { initials: 'V', style: 'bg-gradient-to-tr from-amber-600 to-amber-500 text-white border border-amber-300/40 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("louis vuitton") || nameLower.includes("vuitton")) {
      return { initials: 'LV', style: 'bg-[#4a3b32] text-[#e3be85] border border-[#c29c5a] font-serif font-black shadow-md' };
    }
    if (nameLower.includes("hermès") || nameLower.includes("hermes")) {
      return { initials: 'H', style: 'bg-[#f37021] text-white border border-orange-400 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("saint laurent") || nameLower.includes("ysl")) {
      return { initials: 'YSL', style: 'bg-neutral-950 text-white border border-neutral-800 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("armani")) {
      return { initials: 'GA', style: 'bg-slate-900 text-white border border-slate-800 font-serif font-medium shadow-md' };
    }
    if (nameLower.includes("givenchy")) {
      return { initials: 'G', style: 'bg-[#111111] text-white border border-neutral-800 font-serif font-semibold shadow-md' };
    }
    if (nameLower.includes("burberry")) {
      return { initials: 'B', style: 'bg-[#dec9ab] text-[#a18a68] border border-[#a18a68] font-serif font-black shadow-md' };
    }
    if (nameLower.includes("dolce")) {
      return { initials: 'DG', style: 'bg-black text-white border border-stone-800 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("fendi")) {
      return { initials: 'F', style: 'bg-[#febb11] text-black border border-yellow-600 font-serif font-black shadow-md' };
    }
    if (nameLower.includes("cartier")) {
      return { initials: 'C', style: 'bg-[#8b0000] text-[#faf9f6] border border-red-950 font-serif font-medium shadow-md' };
    }
    if (nameLower.includes("zara")) {
      return { initials: 'ZARA', style: 'bg-black text-white border border-stone-800 font-sans font-black shadow-md' };
    }
    if (nameLower.includes("mango")) {
      return { initials: 'MNG', style: 'bg-[#1a1a1a] text-[#eaeaea] font-sans font-black shadow-md' };
    }
    if (nameLower.includes("h&m") || nameLower.includes("hm")) {
      return { initials: 'HM', style: 'bg-[#e01a22] text-white font-sans font-black italic shadow-md' };
    }

    const words = (brandName || '').split(' ');
    const initials = words.map(w => w ? w[0] : '').join('').substring(0, 3).toUpperCase();
    return {
      initials: initials || 'AT',
      style: 'bg-gradient-to-tr from-rose-500 to-pink-500 text-white border border-rose-200 font-sans font-black shadow-md'
    };
  };

  const customStoresList = [
    { name: "Victoria's Secret Spain", sector: "Pódium Logo & Gala Verano 🌸" },
    { name: "L'Oréal Group", sector: "Maquillaje & Ads de Pasarela 💄" },
    { name: "Carolina Herrera España", sector: "Sponsor de Alta Costura 👑" },
    { name: "Richemont", sector: "Relojería de Lujo 🇨🇭" }
  ];

  const modelStoresList = (models || []).map((model, idx) => {
    const brandNames = [
      'Chanel Couture', 'Gucci Atelier', 'Dior Paris', 'Prada Milano', 'Versace Collection',
      'Valentino Garavani', 'Balenciaga Studio', 'Hermès Paris', 'Saint Laurent Rive', 'Louis Vuitton Maison',
      'Armani Privé', 'Givenchy Paris', 'Burberry London', 'Dolce & Gabbana', 'Fendi Roma',
      'Cartier High Fashion', 'Rolex Special Edition', 'Tiffany & Co. Style', 'Zara Atelier', 'Mango Premium',
      'H&M Studio', 'Ralph Lauren Collection', 'Calvin Klein Luxury', 'Hugo Boss Couture', 'Lacoste Sport Chic',
      'Tommy Hilfiger Runway', 'Michael Kors Collection', 'Balmain Paris', 'Celine Studio'
    ];
    const styles = [
      'Alta Costura, Vestidos de Gala 👗',
      'Moda Casual, Ropa de Calle 👕',
      'Calzado de Pasarela y Lujo 👠',
      'Accesorios y Joyería de Diseño 💎',
      'Estilo Ejecutivo y Trajes Premium 👔',
      'Sastrería Unisex Contemporánea 👑'
    ];
    const selectedBrandName = brandNames[idx % brandNames.length];
    return {
      name: `${selectedBrandName} ${model.name}`,
      sector: styles[idx % styles.length]
    };
  });

  const allAvailableStores = [...customStoresList, ...modelStoresList];

  const filteredStores = allAvailableStores.filter(st =>
    st.name.toLowerCase().includes(newSponsorName.toLowerCase().trim())
  );
  const [newSponsorBudget, setNewSponsorBudget] = useState('15000');
  const [newSponsorLogoUrl, setNewSponsorLogoUrl] = useState<string | null>(null);
  const [newSponsorLogoFilename, setNewSponsorLogoFilename] = useState<string | null>(null);
  const [newSponsorStartDate, setNewSponsorStartDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [newSponsorEndDate, setNewSponsorEndDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().split('T')[0];
  });
  const [newSponsorProposalText, setNewSponsorProposalText] = useState(
    'Alianza estratégica B2B para visualización preferente de logotipo en la gala de resultados finales, pasarelas de alta costura e integración de branding digital multisensorial de alto impacto en todas nuestras redes sociales asociadas.'
  );
  const [selectedContractDetail, setSelectedContractDetail] = useState<any | null>(null);
  const [newSponsorExclusivity, setNewSponsorExclusivity] = useState(false);

  const [repostedPhotos, setRepostedPhotos] = useState<{[key: string]: boolean}>(() => {
    const key = `reposted_photos_${userProfile.id}`;
    const saved = localStorage.getItem(key) || localStorage.getItem('reposted_photos');
    return saved ? JSON.parse(saved) : {};
  });

  const [bookmarkedPhotos, setBookmarkedPhotos] = useState<{[key: string]: boolean}>(() => {
    const key = `bookmarked_photos_${userProfile.id}`;
    const saved = localStorage.getItem(key) || localStorage.getItem('bookmarked_photos');
    return saved ? JSON.parse(saved) : {};
  });

  // 🔖 Lista de elementos guardados (imágenes y vídeos con su categoría) para la captura z.png
  const DEFAULT_SAVED_BOOKMARKS = [
    {
      id: 'default-saved-1',
      type: 'photo',
      url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      poster: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      title: 'Editorial Neon Look',
      category: 'Fashion',
      videoCategory: 'Fashion'
    },
    {
      id: 'default-saved-2',
      type: 'photo',
      url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
      poster: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
      title: 'Studio Portrait Golden',
      category: 'Fashion',
      videoCategory: 'Fashion'
    }
  ];

  const [savedBookmarksList, setSavedBookmarksList] = useState<any[]>(() => {
    try {
      const raw = localStorage.getItem('profile_saved_bookmarks');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_SAVED_BOOKMARKS;
  });

  const [playingSavedVideoUrl, setPlayingSavedVideoUrl] = useState<string | null>(null);

  // Normalizador de categoría para sincronizar con los botones de z.png
  const normalizeSavedCategory = (cat: string) => {
    const c = (cat || '').toLowerCase().trim();
    if (c.includes('finanz')) return 'Finanzas';
    if (c.includes('fash')) return 'Fashion';
    if (c.includes('reel')) return 'Reels';
    if (c.includes('runway') || c.includes('model')) return 'Modelos';
    if (c.includes('backstage')) return 'BackStage';
    if (c.includes('jewel') || c.includes('invest') || c.includes('joyer')) return 'Investors';
    if (c.includes('catwalk') || c.includes('casting')) return 'Casting';
    if (c.includes('luxur') || c.includes('lujo')) return 'Luxury';
    if (c.includes('interview') || c.includes('entrevist')) return 'Interview';
    if (c.includes('fitn')) return 'Fitnes';
    if (c.includes('beauty') || c.includes('belleza')) return 'Beauty';
    if (c.includes('influenc')) return 'Influencer';
    return 'Fashion';
  };

  useEffect(() => {
    const handleBookmarkUpdate = () => {
      try {
        const raw = localStorage.getItem('profile_saved_bookmarks');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setSavedBookmarksList(parsed);
          }
        }
      } catch (_) {}
    };

    window.addEventListener('video-saved-bookmark', handleBookmarkUpdate);
    window.addEventListener('saved_videos_updated', handleBookmarkUpdate);
    return () => {
      window.removeEventListener('video-saved-bookmark', handleBookmarkUpdate);
      window.removeEventListener('saved_videos_updated', handleBookmarkUpdate);
    };
  }, []);

  const handleDeleteSavedBookmark = (idOrUrl: string) => {
    const next = savedBookmarksList.filter(item => item.id !== idOrUrl && item.url !== idOrUrl && item.videoUrl !== idOrUrl);
    setSavedBookmarksList(next);
    try {
      localStorage.setItem('profile_saved_bookmarks', JSON.stringify(next));
    } catch (_) {}
  };

  const [repostCounts, setRepostCounts] = useState<{[key: string]: number}>(() => {
    const saved = localStorage.getItem('repost_counts');
    return saved ? JSON.parse(saved) : {};
  });

  // Keep state in sync when switching profiles
  useEffect(() => {
    const keyRep = `reposted_photos_${userProfile.id}`;
    const savedRep = localStorage.getItem(keyRep) || localStorage.getItem('reposted_photos');
    setRepostedPhotos(savedRep ? JSON.parse(savedRep) : {});

    const keyBook = `bookmarked_photos_${userProfile.id}`;
    const savedBook = localStorage.getItem(keyBook) || localStorage.getItem('bookmarked_photos');
    setBookmarkedPhotos(savedBook ? JSON.parse(savedBook) : {});
  }, [userProfile.id]);

  const handleToggleRepost = (photoUrl: string) => {
    const isReposted = !!repostedPhotos[photoUrl];
    const loggedInUser = realLoggedInUser || userProfile;

    // Toggle for the logged-in user's profile
    const myRepostsKey = `reposted_photos_${loggedInUser.id}`;
    const myRepostsSaved = localStorage.getItem(myRepostsKey) || localStorage.getItem('reposted_photos');
    const myReposts = myRepostsSaved ? JSON.parse(myRepostsSaved) : {};
    
    const newMyReposts = { ...myReposts, [photoUrl]: !isReposted };
    localStorage.setItem(myRepostsKey, JSON.stringify(newMyReposts));
    localStorage.setItem('reposted_photos', JSON.stringify(newMyReposts)); // keep general fallback sync
    
    // Also toggle in current view's local state immediately for instant response
    setRepostedPhotos(prev => ({ ...prev, [photoUrl]: !isReposted }));

    const currentCount = repostCounts[photoUrl] || Math.floor((photoUrl.length % 7) + 2);
    const newCount = isReposted ? Math.max(0, currentCount - 1) : currentCount + 1;
    const newCounts = { ...repostCounts, [photoUrl]: newCount };
    setRepostCounts(newCounts);
    localStorage.setItem('repost_counts', JSON.stringify(newCounts));

    // Update posts feed so that the image/post is displayed on the logged-in user's wall (muro)
    const storageKey = `fb_posts_v3_${loggedInUser.id}`;
    
    // Load logged-in user's posts to modify
    const mySavedPostsRaw = localStorage.getItem(storageKey);
    let myPostsList: FBPost[] = mySavedPostsRaw ? JSON.parse(mySavedPostsRaw) : [];

    if (!isReposted) {
      // Find image if photoUrl is a postId
      let imgUrl = photoUrl;
      let textContent = isOwnProfile
        ? "Compartido en mi muro desde mis fotos oficiales ✨"
        : `Compartido en mi muro desde el perfil de ${userProfile.name} ✨`;
        
      const isDirectImage = photoUrl.startsWith('http') || photoUrl.startsWith('/') || photoUrl.includes('.') || photoUrl.startsWith('data:');
      
      if (!isDirectImage) {
        // Find in current viewed page's posts state
        const foundPost = posts.find(p => p.id === photoUrl);
        if (foundPost) {
          imgUrl = foundPost.image || '';
          textContent = `🔄 Reposteado: ${foundPost.content}`;
        }
      }

      // Create new timeline post representing the repost
      const newPost: FBPost = {
        id: `repost-${photoUrl}-${Date.now()}`,
        authorName: loggedInUser.name,
        authorAvatar: loggedInUser.avatar,
        authorUsername: loggedInUser.username,
        content: textContent,
        image: imgUrl || undefined,
        likes: Math.floor((photoUrl.length % 5) + 3),
        hasLiked: false,
        createdAt: 'Hace un momento',
        comments: []
      };
      
      myPostsList = [newPost, ...myPostsList];
    } else {
      // Remove any reposts associated with this photoUrl / postId from the logged-in user's posts list
      myPostsList = myPostsList.filter(p => p.id !== `repost-${photoUrl}` && !p.id.startsWith(`repost-${photoUrl}-`) && p.image !== photoUrl);
    }

    // Save back to the logged-in user's posts
    localStorage.setItem(storageKey, JSON.stringify(myPostsList));

    // If we are currently viewing our own profile, also update the active posts state so it shows up immediately
    if (isOwnProfile) {
      setPosts(myPostsList);
    }

    alert(isReposted 
      ? '🔄 ¡Has eliminado el repost de tu feed principal!'
      : '🔄 ¡Foto compartida de forma cruzada en tu feed principal de patrocinio con éxito!'
    );
  };

  const handleToggleBookmark = (photoUrl: string) => {
    const isBookmarked = !!bookmarkedPhotos[photoUrl];
    const loggedInUser = realLoggedInUser || userProfile;

    const myBookmarksKey = `bookmarked_photos_${loggedInUser.id}`;
    const myBookmarksSaved = localStorage.getItem(myBookmarksKey) || localStorage.getItem('bookmarked_photos');
    const myBookmarks = myBookmarksSaved ? JSON.parse(myBookmarksSaved) : {};
    
    const newMyBookmarks = { ...myBookmarks, [photoUrl]: !isBookmarked };
    localStorage.setItem(myBookmarksKey, JSON.stringify(newMyBookmarks));
    localStorage.setItem('bookmarked_photos', JSON.stringify(newMyBookmarks)); // keep fallback sync
    
    setBookmarkedPhotos(prev => ({ ...prev, [photoUrl]: !isBookmarked }));

    alert(isBookmarked 
      ? '💾 ¡Foto eliminada de tus colecciones de favoritos!'
      : '💾 ¡Foto agregada y guardada en tus colecciones de favoritos!'
    );
  };

  useEffect(() => {
    const handleStoriesUpdated = () => {
      const raw = localStorage.getItem('active_stories');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setActiveStoriesList(parsed.filter((s: any) => s.expiresAt > Date.now()));
        } catch (e) {}
      }
      const savedArchived = localStorage.getItem(`archived_stories_${userProfile.id}`);
      if (savedArchived) {
        try {
          const parsed = JSON.parse(savedArchived);
          if (Array.isArray(parsed)) {
            setArchivedStories(parsed.filter((s: any) => !isDefaultArchivedStory(s)));
          }
        } catch (e) {}
      } else {
        setArchivedStories([]);
      }
    };
    window.addEventListener('stories-updated', handleStoriesUpdated);
    handleStoriesUpdated();
    return () => window.removeEventListener('stories-updated', handleStoriesUpdated);
  }, [userProfile.id]);

  // Comments & Posts List State
  const [posts, setPosts] = useState<FBPost[]>([]);
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);
  const [activePostMenuId, setActivePostMenuId] = useState<string | null>(null);
  const [newCommentInput, setNewCommentInput] = useState<{[key: string]: string}>({});
  const [activeSocialModal, setActiveSocialModal] = useState<'followers' | 'following' | 'friends' | null>(initialSocialModal || null);

  useEffect(() => {
    if (initialSocialModal !== undefined) {
      setActiveSocialModal(initialSocialModal);
    }
  }, [initialSocialModal]);

  const handleSetSocialModal = (modal: 'followers' | 'following' | 'friends' | null) => {
    setActiveSocialModal(modal);
    if (onSocialModalChange) {
      onSocialModalChange(modal);
    }
  };

  // Redirige al perfil del modelo o creador seleccionado ("todos los usuarios") hacia la captura z.png
  const handleViewFriendProfile = (item: any) => {
    if (!item) return;

    // Buscar si existe en el listado de modelos por id, username o nombre
    const target = models.find(m => 
      (m.id && item.id && m.id.toLowerCase() === item.id.toLowerCase()) ||
      (m.username && item.username && m.username.toLowerCase().replace('@', '') === item.username.toLowerCase().replace('@', '')) ||
      (m.name && item.name && m.name.toLowerCase().trim() === item.name.toLowerCase().trim())
    );

    const modelObj: ModelProfile = target || {
      id: item.id || `friend-${(item.username || item.name || Date.now()).replace(/[^a-zA-Z0-9]/g, '_')}`,
      name: item.name || 'Creador de Contenido',
      username: (item.username || item.name || 'creador').replace('@', '').toLowerCase().replace(/\s+/g, '_'),
      avatar: item.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      bio: item.bio || 'Creador oficial en Fashion Finances. Pasarela y proyectos de moda.',
      role: 'model',
      rating: 5.0,
      followersCount: item.followersCount || 148000,
      verified: true,
      isOnline: !!item.isOnline,
      gender: (item.username?.includes('_m') || item.name?.toLowerCase().includes('david') || item.name?.toLowerCase().includes('alexander') || item.name?.toLowerCase().includes('sean')) ? 'male' : 'female',
      fashionAgency: item.fashionAgency || 'Ford Models',
      totalLikes: 14703,
      referidosCount: 736,
      photos: [
        item.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650'
      ]
    };

    handleSetSocialModal(null);
    if (onGoToModelProfile) {
      onGoToModelProfile(modelObj.id, modelObj, 'friends_modal');
    }
  };

  // Photo Lightbox Interactive States
  const profileContainerRef = useRef<HTMLDivElement>(null);
  const [selectedPhotoForLightbox, setSelectedPhotoForLightbox] = useState<string | null>(null);
  const [enlargedPhotoModal, setEnlargedPhotoModal] = useState<{
    src: string;
    alt?: string;
    gallery?: string[];
    index?: number;
  } | null>(null);
  const [lightboxBounds, setLightboxBounds] = useState<{ left: number; width: number } | null>(null);
  const isClosingLightboxRef = useRef(false);

  const handleOpenEnlargedPhoto = (
    src: string,
    alt?: string,
    gallery?: string[],
    index?: number,
    e?: React.MouseEvent
  ) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!src || isClosingLightboxRef.current) return;
    const validGallery = gallery && gallery.length > 0 ? gallery : undefined;
    const resolvedIndex =
      validGallery !== undefined
        ? typeof index === 'number' && index >= 0
          ? index
          : Math.max(0, validGallery.indexOf(src))
        : undefined;
    setEnlargedPhotoModal({
      src,
      alt: alt || userProfile.name,
      gallery: validGallery,
      index: resolvedIndex,
    });
  };

  useEffect(() => {
    if (!enlargedPhotoModal) return;
    const handleEnlargedKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setEnlargedPhotoModal(null);
      } else if (e.key === 'ArrowRight' && enlargedPhotoModal.gallery && enlargedPhotoModal.gallery.length > 1) {
        e.preventDefault();
        setEnlargedPhotoModal((prev) => {
          if (!prev || !prev.gallery || prev.gallery.length <= 1) return prev;
          const nextIdx = ((prev.index ?? 0) + 1) % prev.gallery.length;
          return { ...prev, src: prev.gallery[nextIdx], index: nextIdx };
        });
      } else if (e.key === 'ArrowLeft' && enlargedPhotoModal.gallery && enlargedPhotoModal.gallery.length > 1) {
        e.preventDefault();
        setEnlargedPhotoModal((prev) => {
          if (!prev || !prev.gallery || prev.gallery.length <= 1) return prev;
          const nextIdx = ((prev.index ?? 0) - 1 + prev.gallery.length) % prev.gallery.length;
          return { ...prev, src: prev.gallery[nextIdx], index: nextIdx };
        });
      }
    };
    window.addEventListener('keydown', handleEnlargedKeyDown);
    return () => window.removeEventListener('keydown', handleEnlargedKeyDown);
  }, [enlargedPhotoModal]);

  const handleOpenPhotoLightbox = (ph: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isClosingLightboxRef.current) return;
    setSelectedPhotoForLightbox(ph);
  };

  const handleClosePhotoLightbox = (e?: React.MouseEvent | KeyboardEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    isClosingLightboxRef.current = true;
    setSelectedPhotoForLightbox(null);
    setLightboxCommentText('');
    setActiveGiftingPhotoUrl(null);
    setHoveredStickersPostId(null);
    // Prevent ghost clicks from bubbling or re-triggering cards underneath
    setTimeout(() => {
      isClosingLightboxRef.current = false;
    }, 400);
  };

  useEffect(() => {
    if (!selectedPhotoForLightbox) {
      setLightboxBounds(null);
      return;
    }
    const updateLightboxBounds = () => {
      const container = profileContainerRef.current || document.getElementById('facebook-profile-view');
      if (!container || window.innerWidth < 768) {
        setLightboxBounds(null);
        return;
      }
      const rect = container.getBoundingClientRect();
      if (rect.width > 0) {
        setLightboxBounds({
          left: Math.max(0, Math.round(rect.left)),
          width: Math.min(window.innerWidth, Math.round(rect.width)),
        });
      }
    };
    updateLightboxBounds();
    window.addEventListener('resize', updateLightboxBounds);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClosePhotoLightbox(e);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updateLightboxBounds);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPhotoForLightbox]);

  // Synchronize with global lightbox: if global image lightbox opens or closes, ensure z1 (split comments lightbox) is closed
  useEffect(() => {
    const handleCloseAllLightboxes = () => {
      setSelectedPhotoForLightbox(null);
    };
    const handleOpenExternalLightbox = () => {
      setSelectedPhotoForLightbox(null);
    };
    window.addEventListener('close-all-photo-lightboxes', handleCloseAllLightboxes);
    window.addEventListener('open-image-lightbox', handleOpenExternalLightbox);
    return () => {
      window.removeEventListener('close-all-photo-lightboxes', handleCloseAllLightboxes);
      window.removeEventListener('open-image-lightbox', handleOpenExternalLightbox);
    };
  }, []);

  const [hoveredPhotoUrl, setHoveredPhotoUrl] = useState<string | null>(null);
  const [hoveredPhotoUrlLightbox, setHoveredPhotoUrlLightbox] = useState<boolean>(false);
  const [lightboxCommentText, setLightboxCommentText] = useState('');
  const [photoInteractions, setPhotoInteractions] = useState<PhotoInteractionsMap>(() => {
    const saved = localStorage.getItem('coll_photo_interactions');
    return saved ? JSON.parse(saved) : {};
  });

  // Real Backoffice balance synced with logged-in user profile (z.png header Backoffice)
  const readLoggedInBackofficeProfile = useCallback((): UserSessionProfile => {
    let stored: Partial<UserSessionProfile> | null = null;
    try {
      const raw = localStorage.getItem('coll_userProfile');
      if (raw) stored = JSON.parse(raw);
    } catch {}
    const base = (realLoggedInUser || (stored && stored.id ? stored : null) || userProfile) as UserSessionProfile;
    const balance =
      typeof realLoggedInUser?.balance === 'number' && !isNaN(realLoggedInUser.balance)
        ? realLoggedInUser.balance
        : typeof stored?.balance === 'number' && !isNaN(stored.balance)
        ? stored.balance
        : typeof userProfile?.balance === 'number' && !isNaN(userProfile.balance)
        ? userProfile.balance
        : 0;
    return { ...base, balance: Number(Math.max(0, balance).toFixed(2)) };
  }, [realLoggedInUser, userProfile]);

  const [backofficeBalance, setBackofficeBalance] = useState<number>(() => {
    const profile = readLoggedInBackofficeProfile();
    return Number(profile.balance) || 0;
  });
  const [giftBalanceError, setGiftBalanceError] = useState<string | null>(null);

  useEffect(() => {
    const syncBackofficeBalance = () => {
      const latest = readLoggedInBackofficeProfile();
      setBackofficeBalance(Number(latest.balance) || 0);
    };
    syncBackofficeBalance();
    window.addEventListener('user-profile-updated', syncBackofficeBalance);
    window.addEventListener('wallet-updated', syncBackofficeBalance);
    window.addEventListener('storage', syncBackofficeBalance);
    return () => {
      window.removeEventListener('user-profile-updated', syncBackofficeBalance);
      window.removeEventListener('wallet-updated', syncBackofficeBalance);
      window.removeEventListener('storage', syncBackofficeBalance);
    };
  }, [readLoggedInBackofficeProfile]);

  useEffect(() => {
    if (!giftBalanceError) return;
    const t = setTimeout(() => setGiftBalanceError(null), 3500);
    return () => clearTimeout(t);
  }, [giftBalanceError]);

  // Keep legacy liveUserCoins mirrored to Backoffice balance for compatibility
  const [liveUserCoins, setLiveUserCoins] = useState(() => {
    const profile = readLoggedInBackofficeProfile();
    return Math.floor(Number(profile.balance) || 0);
  });

  useEffect(() => {
    setLiveUserCoins(Math.floor(backofficeBalance));
    try {
      localStorage.setItem('casting_live_coins_qty', Math.floor(backofficeBalance).toString());
    } catch {}
  }, [backofficeBalance]);

  useEffect(() => {
    const handleGlobalClick = () => {
      setActiveEmojiPicker(null);
      setActiveShareMenuPostId(null);
      pinnedStickersIdRef.current = null;
      pinnedGiftIdRef.current = null;
      setHoveredStickersPostId(null);
      setHoveredHeartAndGiftPhotoUrl(null);
    };
    document.addEventListener('click', handleGlobalClick);
    return () => {
      document.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  // Active photo being gifted with Extra Canal Gifts centered modal
  const [activeGiftingPhotoUrl, setActiveGiftingPhotoUrl] = useState<string | null>(null);
  const [hoveredHeartAndGiftPhotoUrl, setHoveredHeartAndGiftPhotoUrl] = useState<string | null>(null);
  const pinnedGiftIdRef = React.useRef<string | null>(null);

  // Confirmation states for customized gift with optional text message
  const [selectedGiftForConfirm, setSelectedGiftForConfirm] = useState<{ name: string, icon: string, cost: number } | null>(null);
  const [giftConfirmPhotoUrl, setGiftConfirmPhotoUrl] = useState<string | null>(null);
  const [giftCustomMessage, setGiftCustomMessage] = useState<string>('');
  const [activeShareMenuPostId, setActiveShareMenuPostId] = useState<string | null>(null);

  // States for comment replies (responder en los comentarios)
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyInputText, setReplyInputText] = useState<string>('');
  const [activeEmojiPicker, setActiveEmojiPicker] = useState<{ type: 'post' | 'reply' | 'photo'; id: string } | null>(null);
  const POPULAR_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡', '🔥', '👏', '💖', '🙌', '💵', '🎉', '💯', '🥳', '😍', '💬', '💪', '✨', '👑', '💄', '👗', '👠', '🌹', '🥂'];
  const emojiPickerTimeoutRef = React.useRef<any>(null);
  const highlightsSliderRef = React.useRef<HTMLDivElement>(null);

  const handleEmojiPickerMouseEnter = (type: 'post' | 'reply' | 'photo', id: string) => {
    if (emojiPickerTimeoutRef.current) {
      clearTimeout(emojiPickerTimeoutRef.current);
      emojiPickerTimeoutRef.current = null;
    }
    setActiveEmojiPicker({ type, id });
  };

  const handleEmojiPickerMouseLeave = () => {
    if (emojiPickerTimeoutRef.current) {
      clearTimeout(emojiPickerTimeoutRef.current);
    }
    emojiPickerTimeoutRef.current = setTimeout(() => {
      setActiveEmojiPicker(null);
    }, 800); // 800ms safety window
  };

  // Custom timeout to keep gifts popover visible when moving cursor from trigger to popover
  const giftHoverTimeoutRef = React.useRef<any>(null);

  const [hoveredStickersPostId, setHoveredStickersPostId] = useState<string | null>(null);
  const stickersHoverTimeoutRef = React.useRef<any>(null);
  const pinnedStickersIdRef = React.useRef<string | null>(null);

  const [screenRainParticles, setScreenRainParticles] = useState<{ id: string; emoji: string; left: number; top: number; size: number; delay: number; duration: number }[]>([]);

  const handleStickersMouseEnter = (postId: string) => {
    if (stickersHoverTimeoutRef.current) {
      clearTimeout(stickersHoverTimeoutRef.current);
      stickersHoverTimeoutRef.current = null;
    }
    if (!pinnedStickersIdRef.current) {
      setHoveredStickersPostId(postId);
    }
  };

  const handleStickersMouseLeave = () => {
    if (pinnedStickersIdRef.current) return;
    if (stickersHoverTimeoutRef.current) {
      clearTimeout(stickersHoverTimeoutRef.current);
    }
    stickersHoverTimeoutRef.current = setTimeout(() => {
      if (!pinnedStickersIdRef.current) {
        setHoveredStickersPostId(null);
      }
    }, 800); // 800ms safety window
  };

  const [selectedStickerCategory, setSelectedStickerCategory] = useState<'todos' | 'amor' | 'glamour' | 'saludos'>('todos');

  // Rich collection of romantic, glamour, fashion and expression stickers
  const STICKER_PACK: { emojis: string[]; label: string; category: 'amor' | 'glamour' | 'saludos' }[] = [
    // 💖 Amor & Cariño
    { emojis: ['🥰', '🌹'], label: 'Con rosa', category: 'amor' },
    { emojis: ['😍'], label: 'Me encanta', category: 'amor' },
    { emojis: ['😘'], label: 'Beso amor', category: 'amor' },
    { emojis: ['🥰', '❤️'], label: 'Abrazo', category: 'amor' },
    { emojis: ['🧸', '💖'], label: 'Osito', category: 'amor' },
    { emojis: ['💐'], label: 'Ramo', category: 'amor' },
    { emojis: ['💖'], label: 'Te quiero', category: 'amor' },
    { emojis: ['🥺'], label: 'Te extraño', category: 'amor' },
    { emojis: ['💌', '💕'], label: 'Carta amor', category: 'amor' },
    { emojis: ['💍', '✨'], label: 'Promesa', category: 'amor' },
    { emojis: ['👩‍❤️‍💋‍👨'], label: 'Beso dulce', category: 'amor' },
    { emojis: ['💘'], label: 'Flechazo', category: 'amor' },

    // 👑 Glamour & Pasarela (Fashion Finances)
    { emojis: ['💎', '✨'], label: 'Diamante', category: 'glamour' },
    { emojis: ['👑'], label: 'Reina', category: 'glamour' },
    { emojis: ['💄'], label: 'Glamour', category: 'glamour' },
    { emojis: ['👠', '✨'], label: 'Pasarela', category: 'glamour' },
    { emojis: ['👗'], label: 'Alta Moda', category: 'glamour' },
    { emojis: ['📸', '⚡'], label: 'Flash VIP', category: 'glamour' },
    { emojis: ['🌟'], label: 'Estrella', category: 'glamour' },
    { emojis: ['🔥'], label: 'Fuego', category: 'glamour' },
    { emojis: ['🥂', '🍾'], label: 'Brindis VIP', category: 'glamour' },
    { emojis: ['🕶️', '💅'], label: 'Diva', category: 'glamour' },
    { emojis: ['🎀', '✨'], label: 'Lujo', category: 'glamour' },
    { emojis: ['🌹', '💎'], label: 'Exclusiva', category: 'glamour' },

    // 🌸 Expresiones & Saludos
    { emojis: ['☕'], label: 'Café', category: 'saludos' },
    { emojis: ['😴'], label: 'Descanso', category: 'saludos' },
    { emojis: ['👋'], label: 'Hola', category: 'saludos' },
    { emojis: ['😔'], label: 'Lo siento', category: 'saludos' },
    { emojis: ['🎉', '🥳'], label: 'Fiesta', category: 'saludos' },
    { emojis: ['🦋'], label: 'Mariposa', category: 'saludos' },
    { emojis: ['💋'], label: 'Labios', category: 'saludos' },
    { emojis: ['✨', '💫'], label: 'Mágica', category: 'saludos' },
    { emojis: ['🌸'], label: 'Primavera', category: 'saludos' },
    { emojis: ['🍫'], label: 'Bombón', category: 'saludos' },
    { emojis: ['👼'], label: 'Ángel', category: 'saludos' },
    { emojis: ['👏', '💖'], label: 'Bravo', category: 'saludos' }
  ];

  const spawnScreenRain = (emojiString: string) => {
    // Correctly splits surrogate pair emojis into individual strings
    const emojis = Array.from(emojiString.trim().split(' ')[0] || emojiString.trim());
    if (emojis.length === 0) return;

    const newRain = Array.from({ length: 65 }).map((_, i) => {
      const chosenEmoji = emojis[Math.floor(Math.random() * emojis.length)];
      return {
        id: `rain-${Date.now()}-${i}-${Math.random()}`,
        emoji: chosenEmoji,
        left: Math.random() * 100, // percentage of viewport width
        top: -15 - Math.random() * 20, // starts above top edge
        size: 24 + Math.random() * 28, // nice large size
        delay: Math.random() * 1.8, // staggered entrance for full shower effect
        duration: 3.0 + Math.random() * 2.5 // fall speed
      };
    });
    setScreenRainParticles(prev => [...prev, ...newRain]);
  };

  React.useEffect(() => {
    if (screenRainParticles.length > 0) {
      const timer = setTimeout(() => {
        setScreenRainParticles(prev => prev.filter(item => {
          const timestamp = parseFloat(item.id.split('-')[1]);
          return Date.now() - timestamp < 7000;
        }));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [screenRainParticles]);

  const handleStickerReactToPost = (postId: string, stickerEmoji: string, e?: React.MouseEvent) => {
    const cleanEmoji = stickerEmoji.split(' ')[0] || stickerEmoji;
    spawnEmojiParticles(cleanEmoji);
    spawnScreenRain(stickerEmoji);

    const updated = posts.map(p => {
      if (p.id === postId) {
        const nextHasLiked = true;
        const nextLikes = p.hasLiked ? p.likes : p.likes + 1;
        
        const stickerComment: FBComment = {
          id: `comm-sticker-${Date.now()}`,
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          text: `Reaccionó con el sticker: ${stickerEmoji}`,
          date: 'Hace un momento'
        };

        return {
          ...p,
          likes: nextLikes,
          hasLiked: nextHasLiked,
          comments: [...p.comments, stickerComment]
        };
      }
      return p;
    });

    setPosts(updated);
    localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));

    if (currentModel) {
      const alreadyLiked = posts.find(p => p.id === postId)?.hasLiked;
      const updatedModels = models.map(m => {
        if (m.id === currentModel.id) {
          return {
            ...m,
            totalLikes: alreadyLiked ? m.totalLikes : m.totalLikes + 1
          };
        }
        return m;
      });
      onUpdateModels(updatedModels);
      localStorage.setItem('casting_models_data', JSON.stringify(updatedModels));
    }
  };

  const handleStickerReactToPhoto = (photoUrl: string, stickerEmoji: string, e?: React.MouseEvent) => {
    const cleanEmoji = stickerEmoji.split(' ')[0] || stickerEmoji;
    spawnEmojiParticles(cleanEmoji);
    spawnScreenRain(stickerEmoji);

    const current = photoInteractions[photoUrl] || getPhotoInteraction(photoUrl);
    const hasLiked = !!current.likes[userProfile.id];
    
    const nextLikes = { ...current.likes };
    const nextReactions = current.reactions ? { ...current.reactions } : {};
    let nextLikeCount = current.likeCount;

    nextReactions[userProfile.id] = cleanEmoji;
    
    if (!hasLiked) {
      nextLikes[userProfile.id] = true;
      nextLikeCount += 1;
    }

    const stickerComment = {
      id: `comm-sticker-${Date.now()}`,
      authorName: userProfile.name,
      authorAvatar: userProfile.avatar,
      text: `Reaccionó con el sticker: ${stickerEmoji}`,
      date: 'Hace un momento'
    };

    const updatedInteractions = {
      ...photoInteractions,
      [photoUrl]: {
        ...current,
        likes: nextLikes,
        reactions: nextReactions,
        likeCount: nextLikeCount,
        comments: [...(current.comments || []), stickerComment]
      }
    };

    setPhotoInteractions(updatedInteractions);
    localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
  };

  const handleGiftMouseEnter = (photoUrl: string) => {
    if (giftHoverTimeoutRef.current) {
      clearTimeout(giftHoverTimeoutRef.current);
      giftHoverTimeoutRef.current = null;
    }
    if (!pinnedGiftIdRef.current) {
      setHoveredHeartAndGiftPhotoUrl(photoUrl);
    }
  };

  const handleGiftMouseLeave = () => {
    if (pinnedGiftIdRef.current) return;
    if (giftHoverTimeoutRef.current) {
      clearTimeout(giftHoverTimeoutRef.current);
    }
    giftHoverTimeoutRef.current = setTimeout(() => {
      if (!pinnedGiftIdRef.current) {
        setHoveredHeartAndGiftPhotoUrl(null);
      }
    }, 800); // 800ms safety window to smoothly bridge distance between trigger details and popover
  };

  // Extra gifts list exactly matching image.png with complete custom list requested by user
  const EXTRA_GIFTS = [
    { name: 'Certificado prof.', icon: '📜', cost: 500 },
    { name: 'Una estrella', icon: '⭐', cost: 50 },
    { name: 'Varias estrellas', icon: '✨', cost: 100 },
    { name: 'Billetes dólares', icon: '💵', cost: 300 },
    { name: 'Reloj de oro', icon: '⌚', cost: 5000 },
    { name: 'Pulsera', icon: '📿', cost: 800 },
    { name: 'Token', icon: '🪙', cost: 1000 },
    { name: 'Rosa roja', icon: '🌹', cost: 10 },
    { name: 'Beso', icon: '💋', cost: 5 },
    { name: 'Besos', icon: '😘', cost: 15 },
    { name: 'Te adoro', icon: '🥰', cost: 5 },
    { name: 'Osito', icon: '🧸', cost: 1 },
    { name: 'Corazón con lazo', icon: '💝', cost: 5 },
    { name: 'Rosa blanca', icon: '💮', cost: 10 },
    { name: 'Café', icon: '☕', cost: 20 },
    { name: 'Bolso', icon: '👜', cost: 3000 },
    { name: 'Te amo', icon: '💖', cost: 2 },
    { name: 'Te adoro', icon: '😍', cost: 1 },
    { name: 'Corazón blanco', icon: '🤍', cost: 3 },
    { name: 'Perfume', icon: '🧴', cost: 200 },
    { name: 'Collar diamantes', icon: '💎', cost: 2500 },
    { name: 'Collar de oro 18k', icon: '⛓️', cost: 1800 },
    { name: 'Un viaje', icon: '✈️', cost: 5000 },
    { name: 'Un coche', icon: '🚗', cost: 50000 },
    { name: 'Una casa', icon: '🏡', cost: 100000 },
    { name: 'Una copa', icon: '🍷', cost: 5 },
    { name: 'Anillo diamantes', icon: '💍', cost: 3500 },
    { name: 'Gafas de moda', icon: '🕶️', cost: 400 },
    { name: 'Vestido de moda', icon: '👗', cost: 100 },
    { name: 'Un avión', icon: '🛩️', cost: 1000000 },
    { name: 'Dos Alas de ángel', icon: '🪽', cost: 2 },
    { name: 'Ala de ángel VS', icon: '🪽', cost: 1 },
    { name: 'Collar de oro', icon: '🎗️', cost: 100 },
    { name: 'Collar de perlas', icon: '📿', cost: 80 },
    { name: 'Vestido de gala', icon: '💃', cost: 3000 },
    { name: 'Zapatos costura', icon: '👠', cost: 800 },
    { name: 'Ramo de rosas', icon: '💐', cost: 20 },
    { name: 'Bolígrafo de oro', icon: '✒️', cost: 10 },
    { name: 'Reloj', icon: '⏰', cost: 100000 },
    { name: 'Una moneda de oro', icon: '🪙', cost: 2 },
    { name: 'Varias monedas de oro', icon: '💰', cost: 5 },
    { name: 'Tesoro de monedas', icon: '🪙', cost: 10 },
    { name: 'Cena de lujo', icon: '🍽️', cost: 250 },
    { name: 'Manos juntas', icon: '🙏', cost: 1 },
    { name: 'Café', icon: '☕', cost: 2 }
  ];

  // Gift transaction handler (strictly linked to Backoffice balance)
  const handleGiftPhoto = (photoUrl: string, gift: { name: string, icon: string, cost: number }, customMessage?: string): boolean => {
    if (!gift) return false;
    const senderProfile = readLoggedInBackofficeProfile();

    // 1 Coin = 1.00€ deducted directly from Backoffice balance
    const euroCost = Number((gift.cost * 1.0).toFixed(2));
    const curBalance = typeof senderProfile.balance === 'number' && !isNaN(senderProfile.balance)
      ? Number(senderProfile.balance.toFixed(2))
      : 0;

    // Block gift completely if Backoffice balance is insufficient
    if (curBalance < euroCost) {
      const errMsg = `Saldo insuficiente en Backoffice (${curBalance.toFixed(2)}€). Necesitas ${euroCost.toFixed(2)}€ para enviar "${gift.name}".`;
      setGiftBalanceError(errMsg);
      showSocialToast(`❌ ${errMsg}`);
      return false;
    }

    setGiftBalanceError(null);
    const nextBalance = Number(Math.max(0, curBalance - euroCost).toFixed(2));
    const curInvested = typeof senderProfile.totalInvested === 'number' ? senderProfile.totalInvested : 0;
    const updatedSender: UserSessionProfile = {
      ...senderProfile,
      balance: nextBalance,
      totalInvested: Number((curInvested + euroCost).toFixed(2))
    };

    setBackofficeBalance(nextBalance);
    setLiveUserCoins(Math.floor(nextBalance));

    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(updatedSender));
      localStorage.setItem('coll_current_user', JSON.stringify(updatedSender));
      localStorage.setItem('casting_live_coins_qty', Math.floor(nextBalance).toString());
    } catch (_) {}

    if (onUpdateProfile) {
      try {
        onUpdateProfile(updatedSender);
      } catch (err) {
        console.error(err);
      }
    }

    // Close the popovers and active modal immediately upon selecting/sending a gift successfully
    setHoveredHeartAndGiftPhotoUrl(null);
    setActiveGiftingPhotoUrl(null);
    setSelectedGiftForConfirm(null);
    setGiftConfirmPhotoUrl(null);
    setGiftCustomMessage('');

    // Update photo interaction object in active state and localStorage
    const safePhotoUrl = photoUrl || activeGiftingPhotoUrl || 'profile_gift_default';
    const current = photoInteractions[safePhotoUrl] || getPhotoInteraction(safePhotoUrl);
    const nextLikes = { ...(current?.likes || {}) };
    const nextReactions = { ...(current?.reactions || {}) };
    let nextLikeCount = (current?.likeCount || 0) + 1;
    
    if (senderProfile.id) {
      nextLikes[senderProfile.id] = true;
      nextReactions[senderProfile.id] = gift.icon;
    }

    // Push automatic comment in the photo
    const newGiftComment = {
      id: `photo-comm-gift-${Date.now()}`,
      authorName: senderProfile.name || 'Ernesto VS',
      authorAvatar: senderProfile.avatar || '',
      text: `🎁 Enviado Regalo Extra: ¡${gift.name}! (${gift.icon})${customMessage ? ` - Mensaje: "${customMessage}"` : ''}`,
      date: 'Hace un momento'
    };

    const currentComments = Array.isArray(current?.comments) ? current.comments : [];
    const updatedInteractions = {
      ...photoInteractions,
      [safePhotoUrl]: {
        ...current,
        likes: nextLikes,
        reactions: nextReactions,
        likeCount: nextLikeCount,
        comments: [...currentComments, newGiftComment]
      }
    };

    setPhotoInteractions(updatedInteractions);
    try {
      localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
    } catch (_) {}

    // Spawn floating emoji particles
    try {
      if (typeof spawnEmojiParticles === 'function') {
        spawnEmojiParticles(gift.icon);
      }
    } catch (_) {}

    // Dispatch floating heart rain with gift icon & animated celebration banner!
    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: {
        icon: gift.icon,
        name: gift.name,
        cost: euroCost,
        recipientName: userProfile?.name || 'Adriana Lima',
        senderName: senderProfile.name || 'Ernesto VS',
        x: window.innerWidth / 2,
        y: window.innerHeight / 2
      }
    }));

    // Register in ff_received_gifts_v3 so the model receives it in their Victoria's Secret vault tab (z_51d94d2a.png)
    try {
      let recList: any[] = [];
      const rawRec = localStorage.getItem(RECEIVED_GIFTS_STORAGE_KEY);
      if (rawRec) {
        try {
          const parsed = JSON.parse(rawRec);
          if (Array.isArray(parsed) && parsed.length > 0) {
            recList = parsed;
          }
        } catch (_) {}
      }
      if (recList.length === 0) {
        recList = [...INITIAL_RECEIVED_GIFTS];
      }

      recList.unshift({
        id: `rec-gift-${Date.now()}`,
        senderName: senderProfile.name || 'Ernesto VS',
        senderUsername: senderProfile.username || 'ernestovs',
        senderAvatar: senderProfile.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        receiverName: userProfile?.name || 'Adriana Lima',
        receiverUsername: userProfile?.username || 'adrianalima_w1',
        receiverAvatar: userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        giftName: gift.name,
        giftIcon: gift.icon,
        price: gift.cost,
        euroCost: euroCost,
        message: customMessage || `¡Regalo especial "${gift.name}" recibido! 🎉💖`,
        dateFormatted: 'Ahora mismo',
        timestamp: Date.now(),
        status: 'delivered',
        isExclusive: gift.cost >= 1000,
        category: gift.cost >= 1000 ? 'lujo' : (gift.cost >= 100 ? 'intermedio' : 'basico')
      });
      localStorage.setItem(RECEIVED_GIFTS_STORAGE_KEY, JSON.stringify(recList));
      window.dispatchEvent(new CustomEvent('ff-received-gifts-updated', { detail: recList }));
      window.dispatchEvent(new Event('storage'));

      // Register financial movement
      const rawMovements = localStorage.getItem('coll_movements');
      const movements = rawMovements ? JSON.parse(rawMovements) : [];
      movements.unshift({
        id: `mov-gift-${Date.now()}`,
        userId: senderProfile.id,
        type: 'investment',
        amount: -euroCost,
        date: new Date().toISOString(),
        description: `Regalo "${gift.name}" enviado a ${userProfile?.name || 'Adriana Lima'} (Perfil de Modelo)`
      });
      localStorage.setItem('coll_movements', JSON.stringify(movements));
      window.dispatchEvent(new CustomEvent('movements-updated', { detail: movements }));
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: updatedSender }));
      window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { newBalance: updatedSender.balance } }));
    } catch (err) {
      console.error(err);
    }

    // Send direct message to the model so they receive a real record
    if (onSendMessage) {
      try {
        onSendMessage({
          id: `msg-gift-${Date.now()}`,
          senderId: senderProfile.id,
          receiverId: userProfile?.id || 'adriana-lima',
          text: `🎁 ¡Te he enviado un regalo extra! **${gift.name}** ${gift.icon} (Cantidad: 🪙 ${gift.cost} monedas / ${euroCost.toFixed(2)}€).${customMessage ? `\n\nMensaje adjunto:\n"${customMessage}"` : '\n\nEnviado sin mensaje adjunto.'}`,
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        console.error(err);
      }
    }

    // Check if this gift is a Luxury Watch to trigger animated presentation & persistence on both profiles
    const isWatch = gift.name.toLowerCase().includes('reloj') || gift.icon === '⌚' || gift.icon === '⏰';
    if (isWatch) {
      const watchGiftRecord: LuxuryWatchGift = {
        id: `watch-${Date.now()}`,
        senderId: senderProfile.id,
        senderName: senderProfile.name,
        senderAvatar: senderProfile.avatar,
        receiverId: userProfile?.id || 'adriana-lima',
        receiverName: userProfile?.name || 'Adriana Lima',
        receiverAvatar: userProfile?.avatar || '',
        giftName: gift.name,
        giftIcon: gift.icon,
        cost: gift.cost,
        euroCost: euroCost,
        message: customMessage || undefined,
        timestamp: Date.now(),
        modelPhotoUrl: safePhotoUrl
      };
      try {
        saveLuxuryWatchGift(watchGiftRecord);
      } catch (err) {
        console.error(err);
      }
    }

    showSocialToast(`🎁 ¡Regalo "${gift.name}" (${gift.icon}) enviado con éxito a ${userProfile?.name || 'Adriana Lima'}! (-🪙${gift.cost})`);
    return true;
  };

  // Reply handler for comment replies (responder en los comentarios)
  const handleSendReply = (commentId: string, parentId: string | null, isPhotoComment: boolean) => {
    if (!parentId || !replyInputText.trim()) return;

    const sender = realLoggedInUser || userProfile;
    const newReply: FBComment = {
      id: `reply-${Date.now()}`,
      authorName: sender.name,
      authorAvatar: sender.avatar,
      text: replyInputText.trim(),
      date: 'Hace un momento'
    };

    if (isPhotoComment) {
      // Photo Lightbox Comment
      const current = photoInteractions[parentId] || getPhotoInteraction(parentId);
      const updatedComments = current.comments.map(c => {
        if (c.id === commentId) {
          return {
            ...c,
            replies: [...(c.replies || []), newReply]
          };
        }
        return c;
      });

      const updatedInteractions = {
        ...photoInteractions,
        [parentId]: {
          ...current,
          comments: updatedComments
        }
      };
      setPhotoInteractions(updatedInteractions);
      localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
    } else {
      // Post Comment
      const updated = posts.map(p => {
        if (p.id === parentId) {
          const updatedComments = p.comments.map(c => {
            if (c.id === commentId) {
              return {
                ...c,
                replies: [...(c.replies || []), newReply]
              };
            }
            return c;
          });
          return {
            ...p,
            comments: updatedComments
          };
        }
        return p;
      });
      setPosts(updated);
      localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));
    }

    // Reset state
    setReplyInputText('');
    setReplyingToCommentId(null);
    setActiveEmojiPicker(null);
  };

  // Compact Stickers popup rendered right above the action icons bar (or centered fallback)
  const renderCompactStickersPopup = (
    targetId: string,
    isPhoto = false,
    isCentered = false,
    matchImageSize = false,
    overlayRoundedClass = 'rounded-t-2xl'
  ) => {
    const filteredStickers = selectedStickerCategory === 'todos'
      ? STICKER_PACK
      : STICKER_PACK.filter(s => s.category === selectedStickerCategory);

    return (
      <div 
        onMouseEnter={() => {
          if (targetId) handleStickersMouseEnter(targetId);
        }}
        onMouseLeave={() => {
          if (targetId) handleStickersMouseLeave();
        }}
        className={
          matchImageSize
            ? `absolute inset-0 bg-[#12151e]/96 backdrop-blur-md border border-zinc-700/80 shadow-2xl ${overlayRoundedClass} p-2.5 sm:p-3 z-[250] w-full h-full flex flex-col text-left animate-fade-in select-none`
            : isCentered
            ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#12151e]/96 backdrop-blur-md border border-zinc-700/80 shadow-2xl rounded-xl p-2 sm:p-2.5 z-[250] w-[244px] sm:w-[266px] max-w-[92%] max-h-[90%] flex flex-col text-left animate-fade-in select-none"
            : "absolute bottom-full left-1 sm:left-2 mb-11 bg-[#12151e]/96 backdrop-blur-md border border-zinc-700/80 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.55)] rounded-xl p-2 sm:p-2.5 z-[300] w-[244px] sm:w-[266px] max-w-[calc(100vw-2rem)] flex flex-col text-left animate-fade-in select-none after:content-[''] after:absolute after:inset-x-0 after:top-full after:h-12"
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800/80 mb-1.5 shrink-0">
          <span className="text-[9.5px] sm:text-[10px] text-pink-400 font-extrabold uppercase tracking-wide font-sans flex items-center gap-1 select-none">
            💝 STICKERS & REACCIONES
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              pinnedStickersIdRef.current = null;
              setHoveredStickersPostId(null);
            }}
            className="w-4.5 h-4.5 rounded-full bg-zinc-850 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-[9px] font-bold border border-zinc-800 cursor-pointer transition"
            title="Cerrar"
          >
            ✕
          </button>
        </div>
        
        {/* Categories selector pills: Todos, Amor, Glamour, Saludos */}
        <div className={matchImageSize ? "flex items-center flex-wrap gap-1 mb-2 pb-1.5 border-b border-zinc-800/60 shrink-0" : "flex items-center gap-1 mb-1.5 pb-1 border-b border-zinc-800/60 overflow-x-auto no-scrollbar shrink-0"}>
          {[
            { id: 'todos', label: '🌟 Todos', count: STICKER_PACK.length },
            { id: 'amor', label: '💖 Amor', count: STICKER_PACK.filter(s => s.category === 'amor').length },
            { id: 'glamour', label: '👑 Glamour', count: STICKER_PACK.filter(s => s.category === 'glamour').length },
            { id: 'saludos', label: '🌸 Saludos', count: STICKER_PACK.filter(s => s.category === 'saludos').length }
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedStickerCategory(cat.id as any);
              }}
              className={`px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase tracking-tight transition whitespace-nowrap cursor-pointer ${
                selectedStickerCategory === cat.id
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-2xs'
                  : 'bg-zinc-850 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>
        
        {/* 3-per-row Grid of larger stickers */}
        <div className={matchImageSize ? "grid grid-cols-3 gap-1.5 sm:gap-2 flex-1 min-h-0 overflow-y-auto pr-0.5 scrollbar-thin scrollbar-thumb-pink-500/50 scrollbar-track-zinc-850 content-start" : "grid grid-cols-3 gap-1.5 max-h-[188px] sm:max-h-[208px] overflow-y-auto pr-0.5 scrollbar-thin scrollbar-thumb-pink-500/50 scrollbar-track-zinc-850 content-start"}>
          {filteredStickers.map((sticker, sIdx) => {
            const fullEmojiStr = sticker.emojis.join('');
            return (
              <button
                key={sIdx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  const isPhotoTarget = isPhoto || targetId.startsWith('http') || targetId.startsWith('/') || targetId.includes('.') || targetId.startsWith('data:');
                  if (isPhotoTarget) {
                    handleStickerReactToPhoto(targetId, fullEmojiStr, e);
                  } else {
                    handleStickerReactToPost(targetId, fullEmojiStr, e);
                  }
                  pinnedStickersIdRef.current = null;
                  setHoveredStickersPostId(null);
                }}
                className={`flex flex-col items-center justify-center px-1.5 py-2 rounded-xl bg-white hover:bg-rose-50 hover:border-pink-400 hover:-translate-y-0.5 active:scale-95 transition-all border border-zinc-200/90 cursor-pointer w-full shadow-2xs group min-w-0 ${
                  matchImageSize ? 'h-[72px] sm:h-[82px]' : 'h-[58px] sm:h-[64px]'
                }`}
              >
                <div className={`relative flex items-center justify-center w-full ${matchImageSize ? 'h-8 sm:h-10' : 'h-7 sm:h-8'}`}>
                  {sticker.emojis.length > 1 ? (
                    <div className={`relative flex items-center justify-center ${matchImageSize ? 'h-8 w-10 sm:h-9 sm:w-11' : 'h-7 w-9 sm:h-7.5 sm:w-9.5'}`}>
                      <span className={`${matchImageSize ? 'text-[22px] sm:text-[26px]' : 'text-[18px] sm:text-[21px]'} absolute -top-0.5 -left-0.5 transform -rotate-12 select-none z-10 leading-none group-hover:scale-110 transition-transform`}>
                        {sticker.emojis[0]}
                      </span>
                      <span className={`${matchImageSize ? 'text-[22px] sm:text-[26px]' : 'text-[18px] sm:text-[21px]'} absolute -bottom-0.5 -right-0.5 transform rotate-12 select-none z-20 leading-none group-hover:scale-110 transition-transform`}>
                        {sticker.emojis[1]}
                      </span>
                    </div>
                  ) : (
                    <span className={`${matchImageSize ? 'text-[28px] sm:text-[34px]' : 'text-[23px] sm:text-[26px]'} select-none leading-none group-hover:scale-110 transition-transform`}>
                      {sticker.emojis[0]}
                    </span>
                  )}
                </div>
                <span className={`${matchImageSize ? 'text-[8px] sm:text-[9px] mt-1.5' : 'text-[7px] sm:text-[7.5px] mt-1'} font-extrabold text-zinc-700 tracking-tight leading-none truncate max-w-full text-center uppercase block w-full`}>
                  {sticker.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Compact Extra Gifts popup positioned identically to Stickers & Reacciones
  const renderCompactGiftsPopup = (
    targetId: string,
    _isPhoto = false,
    isCentered = false,
    matchImageSize = false,
    overlayRoundedClass = 'rounded-t-2xl'
  ) => {
    return (
      <div 
        onMouseEnter={() => {
          handleGiftMouseEnter(targetId);
        }}
        onMouseLeave={() => {
          handleGiftMouseLeave();
        }}
        className={
          matchImageSize
            ? `absolute inset-0 bg-[#12151e]/96 backdrop-blur-md border border-zinc-700/80 shadow-2xl ${overlayRoundedClass} p-2.5 sm:p-3 z-[250] w-full h-full flex flex-col text-left animate-fade-in select-none`
            : isCentered
            ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#12151e]/98 backdrop-blur-md border border-zinc-700/80 shadow-2xl rounded-xl p-2 sm:p-2.5 z-[250] w-[244px] sm:w-[266px] max-w-[92%] max-h-[90%] flex flex-col text-left animate-fade-in select-none"
            : "absolute bottom-full left-1 sm:left-2 mb-11 bg-[#12151e]/96 backdrop-blur-md border border-zinc-700/80 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.55)] rounded-xl p-2 sm:p-2.5 z-[300] w-[244px] sm:w-[266px] max-w-[calc(100vw-2rem)] flex flex-col text-left animate-fade-in select-none after:content-[''] after:absolute after:inset-x-0 after:top-full after:h-12"
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1.5 pb-1.5 border-b border-zinc-800/80 shrink-0">
          <span className="text-yellow-400 font-extrabold text-[9.5px] sm:text-[10px] tracking-wide uppercase flex items-center gap-1 select-none font-sans">
            🎁 REGALOS EXTRA
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`text-[8.5px] font-black px-1.5 py-0.5 rounded font-mono ${
                backofficeBalance > 0 ? 'bg-zinc-800 text-yellow-300' : 'bg-rose-950 text-rose-300 border border-rose-700/60'
              }`}
              title="Saldo disponible en Backoffice"
            >
              🪙 {backofficeBalance.toFixed(2)}€
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setGiftBalanceError(null);
                pinnedGiftIdRef.current = null;
                setHoveredHeartAndGiftPhotoUrl(null);
                setActiveGiftingPhotoUrl(null);
              }}
              className="w-4.5 h-4.5 rounded-full bg-zinc-850 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-[9px] font-bold border border-zinc-800 cursor-pointer transition"
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {giftBalanceError && (
          <div className="mb-1.5 px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[8.5px] font-bold leading-snug shrink-0">
            ⚠️ {giftBalanceError}
          </div>
        )}

        {/* Compact Grid matching Stickers proportions */}
        <div className={matchImageSize ? "grid grid-cols-3 gap-1.5 sm:gap-2 flex-1 min-h-0 overflow-y-auto scrollbar-none no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden content-start" : "grid grid-cols-3 gap-1 sm:gap-1.5 flex-1 min-h-0 max-h-[148px] sm:max-h-[164px] overflow-y-auto scrollbar-none no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"}>
          {EXTRA_GIFTS.map((gift, gIdx) => {
            const canAfford = backofficeBalance >= gift.cost;
            return (
              <button
                key={gIdx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const sent = handleGiftPhoto(targetId, gift);
                  if (sent) {
                    pinnedGiftIdRef.current = null;
                    setHoveredHeartAndGiftPhotoUrl(null);
                    setActiveGiftingPhotoUrl(null);
                  }
                }}
                className={`group/gift relative flex flex-col items-center justify-center border p-1.5 sm:p-2 rounded-xl aspect-square w-full h-auto transition duration-150 text-center select-none shadow-2xs ${
                  canAfford
                    ? 'bg-white hover:bg-rose-50/70 border-slate-200 hover:border-pink-400 cursor-pointer'
                    : 'bg-slate-100/80 border-slate-300 opacity-55 cursor-not-allowed'
                }`}
                title={canAfford ? `Enviar ${gift.name} (${gift.cost.toFixed(2)}€)` : `Saldo insuficiente en Backoffice (necesitas ${gift.cost.toFixed(2)}€)`}
              >
                <span className={`${matchImageSize ? 'text-[36px] sm:text-[44px]' : 'text-[28px] sm:text-[34px]'} filter drop-shadow ${canAfford ? 'group-hover/gift:scale-110' : 'grayscale-[40%]'} transition transform duration-150 leading-none`}>
                  {gift.icon}
                </span>
                <span className={`${matchImageSize ? 'text-[7.5px] sm:text-[8.5px] mt-1.5' : 'text-[7px] sm:text-[7.5px] mt-1'} font-black text-slate-800 truncate w-full px-0.5 leading-tight select-none uppercase`}>
                  {gift.name.length > 11 ? `${gift.name.substring(0, 10).toUpperCase()}..` : gift.name.toUpperCase()}
                </span>
                <div className="flex items-center gap-0.5 mt-0.5 select-none shrink-0 leading-none">
                  <span className={`${matchImageSize ? 'text-[8px] sm:text-[8.5px]' : 'text-[7.5px] sm:text-[8px]'} font-extrabold font-mono ${canAfford ? 'text-amber-600' : 'text-rose-600'}`}>
                    🪙 {gift.cost}€
                  </span>
                </div>
                {!canAfford && (
                  <span className="text-[6.5px] font-black uppercase text-rose-600 leading-none mt-0.5">
                    Sin saldo
                  </span>
                )}
              </button>
            );
          })}
        </div>
        
        <div className="text-[7px] sm:text-[7.5px] text-zinc-400 text-center mt-1.5 pt-1 border-t border-zinc-800/80 italic leading-tight select-none uppercase font-mono tracking-wider shrink-0">
          Presiona para enviar · Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
        </div>
      </div>
    );
  };

  // Unified Action Row mimicking image.png exactly
  const renderHighFidelityActionRow = (
    id: string,
    likesCount: number,
    commentsCount: number,
    repostsCount: number,
    isLiked: boolean,
    isBookmarked: boolean,
    isReposted: boolean,
    onLikeClick: (e: React.MouseEvent) => void,
    onGiftClick: (e: React.MouseEvent) => void,
    onCommentClick: (e: React.MouseEvent) => void,
    onRepostClick: (e: React.MouseEvent) => void,
    onShareClick: (e: React.MouseEvent) => void,
    onBookmarkClick: (e: React.MouseEvent) => void,
    hoverKey?: string,
    suppressImageOverlays = false
  ) => {
    const effectiveStickerTarget = (hoverKey && hoverKey !== 'none') ? hoverKey : id;
    const isStickersPopupVisible = !suppressImageOverlays && !selectedPhotoForLightbox && (
      hoveredStickersPostId === id ||
      (!!hoverKey && hoverKey !== 'none' && hoveredStickersPostId === hoverKey)
    );
    const isGiftsPopupVisible = !suppressImageOverlays && !selectedPhotoForLightbox && (
      hoveredHeartAndGiftPhotoUrl === id ||
      (!!hoverKey && hoverKey !== 'none' && hoveredHeartAndGiftPhotoUrl === hoverKey)
    );

    return (
      <div className="relative py-2.5 px-3 flex items-center justify-between bg-white select-none border-t border-slate-100 rounded-b-2xl shadow-xs shrink-0 overflow-visible">
        {/* STICKERS HOVER/CLICK POPUP RIGHT ABOVE THE ACTION ICONS ROW */}
        {isStickersPopupVisible &&
          renderCompactStickersPopup(effectiveStickerTarget, effectiveStickerTarget === hoverKey && id === hoverKey, false, false)
        }

        {/* GIFTS HOVER/CLICK POPUP IN THE EXACT SAME POSITION AS STICKERS */}
        {isGiftsPopupVisible &&
          renderCompactGiftsPopup(effectiveStickerTarget, effectiveStickerTarget === hoverKey && id === hoverKey, false)
        }

        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
          
          {/* Cash reaction + gift area */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative">
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  onLikeClick(e);
                }}
                onMouseEnter={() => {
                  if (effectiveStickerTarget) {
                    handleStickersMouseEnter(effectiveStickerTarget);
                  }
                }}
                onMouseLeave={() => {
                  if (id) {
                    handleStickersMouseLeave();
                  }
                }}
                className="flex items-center gap-1.5 bg-[#ffeef2] hover:bg-[#ffd5df] active:scale-95 px-3 py-1.5 rounded-full cursor-pointer transition-all border border-pink-100/50"
                title="Enviar emojis"
              >
                <span className="text-xs select-none">💵</span>
                <span className="text-[12px] font-extrabold text-slate-800 leading-none">{likesCount}</span>
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onGiftClick(e);
                }}
                onMouseEnter={() => {
                  handleGiftMouseEnter(hoverKey || id);
                }}
                onMouseLeave={() => {
                  handleGiftMouseLeave();
                }}
                className="text-pink-500 hover:text-pink-600 hover:scale-110 active:scale-90 transition p-1 cursor-pointer flex items-center justify-center shrink-0"
                title="Regalos Extra del Canal"
              >
                <Gift className="w-5 h-5 text-pink-500 stroke-[1.8]" />
              </button>
            </div>
          </div>

          {/* Comment Bubble trigger */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCommentClick(e);
            }}
            className="flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all cursor-pointer text-slate-800 group shrink-0"
            title="Ver comentarios"
          >
            <MessageSquare className="w-5 h-5 text-slate-800 group-hover:text-pink-500 transition-colors stroke-[1.8]" />
            <span className="text-[12px] font-extrabold text-pink-600 leading-none">{commentsCount}</span>
          </button>

          {/* Repost loops trigger */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRepostClick(e);
            }}
            className={`flex items-center gap-1 hover:scale-105 active:scale-95 transition-all cursor-pointer group shrink-0 ${
              isReposted ? 'text-pink-600 font-bold bg-rose-50/20' : 'text-slate-800'
            }`}
            title="Compartir en mi muro"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5 text-slate-800 group-hover:text-pink-500 transition-colors">
              <path d="M17 1l4 4-4 4" />
              <path d="M3 11V9a4 4 0 014-4h14" />
              <path d="M7 23l-4-4 4-4" />
              <path d="M21 13v2a4 4 0 01-4 4H3" />
            </svg>
          </button>

          {/* Paper Plane Send trigger with floating options menu */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShareClick(e);
              }}
              className={`hover:scale-110 active:scale-90 transition p-1.5 rounded-full cursor-pointer flex items-center justify-center shrink-0 ${
                activeShareMenuPostId === id ? 'text-pink-600 bg-pink-50' : 'text-slate-800'
              }`}
              title="Enviar por mensaje privado"
            >
              <Send className="w-5 h-5 -rotate-12 hover:text-pink-500 transition-colors stroke-[1.8]" />
            </button>
          </div>

          {/* Three Pink Dots indicator - Hidden on desktop view */}
          <div className="flex lg:hidden gap-1 items-center px-1 select-none shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse" style={{ animationDelay: '200ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-pink-300 animate-pulse" style={{ animationDelay: '400ms' }} />
          </div>

        </div>

        {/* Bookmark Ribbon on far right */}
        <div className="shrink-0 mr-1.5 sm:mr-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBookmarkClick(e);
            }}
            className={`hover:scale-110 active:scale-90 p-1.5 rounded-full transition-all cursor-pointer ${
              isBookmarked ? 'text-pink-600' : 'text-slate-800 hover:text-pink-500'
            }`}
            title="Guardar"
          >
            <Bookmark className="w-5 h-5 stroke-[1.8]" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
    );
  };

  // Renderer helper for stickers popover
  const renderStickersPopover = (id: string, contextUrl: string, isLightbox = false) => {
    return renderCompactStickersPopup(id, isLightbox, false, false);
  };

  // Renderer helper for beautiful full-size share overlay matching the size of the background image card container
  const renderShareOverlay = (postId: string, imageUrl: string) => {
    return (
      <div 
        className="absolute inset-0 bg-white/95 rounded-t-2xl z-[100] flex flex-col justify-between p-4 sm:p-5 select-none animate-fade-in text-left border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title Block */}
        <div className="pb-2 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="text-left">
            <h4 className="text-xs font-black text-pink-600 uppercase tracking-wider flex items-center gap-1.5 leading-none">
              <span>📤</span> COMPARTIR PUBLICACIÓN
            </h4>
            <span className="text-[9px] text-slate-400 font-mono mt-1.5 block leading-none">
              Selecciona una red para enviar
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveShareMenuPostId(null);
            }}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer border-none flex items-center justify-center shrink-0"
            title="Cerrar compartir"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Buttons List */}
        <div className="flex-1 flex flex-col justify-center py-2 space-y-1.5 max-h-[220px] overflow-y-auto scrollbar-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onLaunchChat) {
                onLaunchChat(userProfile.id, imageUrl);
              } else {
                alert('💬 Abriendo chat privado para compartir...');
              }
              setActiveShareMenuPostId(null);
            }}
            className="w-full text-left py-1.5 px-2.5 hover:bg-pink-50 text-slate-800 hover:text-pink-600 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer border border-slate-100 bg-white shadow-3xs"
          >
            <span className="text-base font-emoji">✉️</span>
            <span>Compartir en mensajes</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`https://t.me/share/url?url=${encodeURIComponent(imageUrl)}&text=${encodeURIComponent('¡Mira esta increíble publicación!')}`, '_blank');
              setActiveShareMenuPostId(null);
            }}
            className="w-full text-left py-1.5 px-2.5 hover:bg-sky-50 text-slate-800 hover:text-sky-600 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer border border-slate-100 bg-white shadow-3xs"
          >
            <span className="text-base font-emoji">✈️</span>
            <span>Compartir por Telegram</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(imageUrl)}`, '_blank');
              setActiveShareMenuPostId(null);
            }}
            className="w-full text-left py-1.5 px-2.5 hover:bg-blue-50 text-slate-800 hover:text-blue-600 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer border border-slate-100 bg-white shadow-3xs"
          >
            <span className="text-base font-emoji">👥</span>
            <span>Compartir por Facebook</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent('¡Mira esta foto oficial de ' + userProfile.name + '! ' + imageUrl)}`, '_blank');
              setActiveShareMenuPostId(null);
            }}
            className="w-full text-left py-1.5 px-2.5 hover:bg-emerald-50 text-slate-800 hover:text-emerald-600 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer border border-slate-100 bg-white shadow-3xs"
          >
            <span className="text-base font-emoji">💬</span>
            <span>Compartir por WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (navigator.clipboard) {
                navigator.clipboard.writeText(imageUrl);
                alert('📋 ¡Enlace copiado al portapapeles!');
              } else {
                alert('📋 Enlace de la publicación: ' + imageUrl);
              }
              setActiveShareMenuPostId(null);
            }}
            className="w-full text-left py-1.5 px-2.5 hover:bg-slate-50 text-slate-800 hover:text-slate-900 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer border border-slate-100 bg-white shadow-3xs"
          >
            <span className="text-base font-emoji">🔗</span>
            <span>Copiar Enlace de Foto</span>
          </button>
        </div>
      </div>
    );
  };

  // Renderer helper for gifts popover
  const renderGiftsPopover = (photoUrl: string, isLightbox = false) => {
    return renderCompactGiftsPopup(photoUrl, isLightbox, false);
  };

  // Renderer helper for beautiful interactive gifts modal centered in the screen mimicking image.png perfectly
  const renderGiftsModal = () => {
    if (!activeGiftingPhotoUrl) return null;
    
    // Check if we are currently confirming a gift for this specific modal instance:
    const showConfirm = selectedGiftForConfirm && giftConfirmPhotoUrl === activeGiftingPhotoUrl;

    return (
      <div 
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[300] flex items-center justify-center p-4 animate-fade-in"
        onClick={() => {
          setActiveGiftingPhotoUrl(null);
          setSelectedGiftForConfirm(null);
          setGiftConfirmPhotoUrl(null);
        }}
      >
        <div 
          className="bg-[#12151e]/98 border border-zinc-700/60 rounded-2xl p-4 sm:p-5 shadow-2xl relative w-full max-w-[340px] select-none text-left transform scale-100 transition-all duration-300 animate-fade-in flex flex-col justify-between"
          onClick={(e) => e.stopPropagation()}
          style={{
            boxShadow: '0 20px 40px -8px rgba(0, 0, 0, 0.7)',
          }}
        >
          {showConfirm ? (
            /* Beautiful gift confirmation screen inside the dark modal */
            <div className="flex flex-col h-full justify-between gap-3 text-xs text-left text-zinc-100 relative min-h-[300px]">
              {/* Close button */}
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedGiftForConfirm(null);
                  setGiftConfirmPhotoUrl(null);
                  setGiftCustomMessage('');
                }}
                className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer text-xs font-bold border-none z-50 shadow-xs"
                title="Volver"
              >
                ✕
              </button>

              {/* Header */}
              <div className="text-center mt-1 shrink-0">
                <div className="inline-flex items-center gap-1 bg-pink-500/10 px-2.5 py-0.5 rounded-full border border-pink-500/20">
                  <span className="text-[8.5px] font-black text-pink-400 uppercase tracking-wider font-sans">
                    💝 ENVIAR REGALO PERSONALIZADO
                  </span>
                </div>
                <h4 className="text-[11.5px] font-black text-white mt-1.5 leading-tight font-sans">
                  ¿Deseas regalar a {userProfile.name}?
                </h4>
              </div>

              {/* Gift Card Representation */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-2.5 flex flex-col items-center justify-center text-center shadow-inner my-1 shrink-0">
                <span className="text-4xl filter drop-shadow-md animate-bounce select-none mb-1" style={{ animationDuration: '3.5s' }}>
                  {selectedGiftForConfirm.icon}
                </span>
                <span className="text-[11px] font-black text-white leading-tight">
                  {selectedGiftForConfirm.name}
                </span>
                <div className="flex items-center gap-1.5 mt-1 select-none leading-none">
                  <span className="text-[10px] font-extrabold text-amber-500 font-mono">
                    🪙 {selectedGiftForConfirm.cost} <span className="text-[8.5px] font-bold text-amber-500 font-sans">monedas</span>
                  </span>
                  <span className="text-[9px] text-pink-400 font-bold font-sans">
                    ({(selectedGiftForConfirm.cost * 1.0).toFixed(2)}€)
                  </span>
                </div>
              </div>

              {/* Message Textarea Input */}
              <div className="flex-1 flex flex-col min-h-0">
                <label className="block text-[8px] font-black text-pink-400 uppercase tracking-wider mb-1 flex items-center gap-1 shrink-0 font-sans">
                  📝 MENSAJE DEDICADO (OPCIONAL):
                </label>
                <textarea
                  value={giftCustomMessage}
                  onChange={(e) => setGiftCustomMessage(e.target.value)}
                  placeholder="Escribe algo bonito para acompañar tu regalo... (O déjalo en blanco para enviarlo sin mensaje)"
                  maxLength={250}
                  className="w-full flex-1 bg-zinc-900/80 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[10.5px] text-white focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 placeholder-zinc-600 font-sans resize-none min-h-[50px] leading-snug"
                />
                <div className="flex justify-between items-center mt-1 text-[8px] text-zinc-500 font-semibold px-0.5 shrink-0 font-sans">
                  <span>Se enviará solo el regalo si está vacío.</span>
                  <span className="text-pink-400 font-mono">{giftCustomMessage.length}/250</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-1.5 mt-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    handleGiftPhoto(activeGiftingPhotoUrl || 'profile_gift_default', selectedGiftForConfirm, giftCustomMessage);
                    setSelectedGiftForConfirm(null);
                    setGiftConfirmPhotoUrl(null);
                    setGiftCustomMessage('');
                    setActiveGiftingPhotoUrl(null);
                  }}
                  className="w-full py-2 rounded-lg text-[10px] font-black tracking-wider bg-gradient-to-r from-pink-500 via-pink-500 to-rose-500 hover:brightness-[1.04] text-white shadow-md active:scale-[0.99] transition duration-150 flex items-center justify-center gap-1 cursor-pointer select-none border-none uppercase text-center font-sans"
                >
                  <span>🎁 CONFIRMAR Y ENVIAR REGALO</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setSelectedGiftForConfirm(null);
                    setGiftConfirmPhotoUrl(null);
                    setGiftCustomMessage('');
                  }}
                  className="w-full py-1.5 rounded-lg text-[9px] font-black text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 shadow-2xs active:scale-[0.99] transition cursor-pointer text-center select-none uppercase font-sans"
                >
                  VOLVER A REGALOS
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-zinc-850">
                <span className="text-yellow-400 font-extrabold text-[10px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 select-none font-sans">
                  🎁 REGALOS EXTRA DEL CANAL
                </span>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded font-mono ${
                    backofficeBalance > 0 ? 'bg-zinc-800/80 text-yellow-350' : 'bg-rose-950 text-rose-300 border border-rose-700/60'
                  }`}>
                    Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
                  </span>
                  <button 
                    type="button"
                    onClick={() => {
                      setGiftBalanceError(null);
                      setActiveGiftingPhotoUrl(null);
                    }}
                    className="w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-750 text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer text-xs font-bold"
                    title="Cerrar ventana"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {giftBalanceError && (
                <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[10px] font-bold leading-snug">
                  ⚠️ {giftBalanceError}
                </div>
              )}

              {/* Grid matching image.png exactly with elegant items layout */}
              <div className="grid grid-cols-3 gap-2 max-h-[280px] overflow-y-auto scrollbar-none no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                {EXTRA_GIFTS.map((gift, gIdx) => {
                  const canAfford = backofficeBalance >= gift.cost;
                  return (
                    <button
                      key={gIdx}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const sent = handleGiftPhoto(activeGiftingPhotoUrl || 'profile_gift_default', gift);
                        if (sent) {
                          setActiveGiftingPhotoUrl(null);
                        }
                      }}
                      className={`group/gift relative flex flex-col items-center justify-center border p-2 rounded-lg aspect-square w-full h-auto transition-all duration-150 text-center select-none shadow-[0_2px_4px_rgba(0,0,0,0.05)] ${
                        canAfford
                          ? 'bg-white hover:bg-rose-50 border-slate-200 hover:border-pink-500 cursor-pointer'
                          : 'bg-slate-100/80 border-slate-300 opacity-55 cursor-not-allowed'
                      }`}
                      title={canAfford ? `Enviar ${gift.name} (${gift.cost.toFixed(2)}€)` : `Saldo insuficiente en Backoffice (necesitas ${gift.cost.toFixed(2)}€)`}
                    >
                      <span className={`text-2xl filter drop-shadow-md transition transform ${canAfford ? 'group-hover/gift:scale-110' : 'grayscale-[40%]'}`}>
                        {gift.icon}
                      </span>
                      <span className="text-[8.5px] font-black text-slate-800 mt-1 truncate w-full px-0.5 select-none uppercase leading-tight">
                        {gift.name.length > 9 ? `${gift.name.substring(0, 8).toUpperCase()}...` : gift.name.toUpperCase()}
                      </span>
                      <div className="flex items-center gap-0.5 mt-0.5 select-none shrink-0">
                        <span className={`text-[8px] font-extrabold font-mono ${canAfford ? 'text-amber-600' : 'text-rose-600'}`}>
                          🪙 {gift.cost}€
                        </span>
                      </div>
                      {!canAfford && (
                        <span className="text-[7px] font-black uppercase text-rose-600 leading-none mt-0.5">
                          Sin saldo
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              
              <div className="text-[9px] text-zinc-400 text-center mt-3 pt-2.5 border-t border-zinc-800/80 italic leading-tight select-none uppercase font-mono tracking-wider">
                Presiona para enviar instantáneamente · Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  // Renderer helper for the beautiful confirm/message overlay fitting inside the photo card exactly
  const renderConfirmGiftOverlay = (photoUrl: string, isLightbox = false) => {
    if (!selectedGiftForConfirm || giftConfirmPhotoUrl !== photoUrl) return null;
    
    // 1 Coin = 1.00€
    const euroCost = Number((selectedGiftForConfirm.cost * 1.0).toFixed(2));
    
    return (
      <div 
        className={`absolute inset-0 bg-white/98 z-[200] flex flex-col justify-between p-3.5 select-none animate-fade-in text-slate-800 border border-pink-200/80 shadow-2xl overflow-y-auto ${
          isLightbox ? 'rounded-none' : 'rounded-2xl'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        {/* Close button */}
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            setSelectedGiftForConfirm(null);
            setGiftConfirmPhotoUrl(null);
            setGiftCustomMessage('');
          }}
          className="absolute top-3 right-3 w-6 h-6 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-700 flex items-center justify-center transition cursor-pointer text-xs font-bold border-none z-50 shadow-xs"
          title="Cancelar"
        >
          ✕
        </button>

        {/* Content Container */}
        <div className="flex flex-col h-full justify-between gap-2 text-xs text-left">
          {/* Header */}
          <div className="text-center mt-1 shrink-0">
            <div className="inline-flex items-center gap-1 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100/40">
              <span className="text-[8.5px] font-black text-[#db2777] uppercase tracking-wider font-sans">
                💝 ENVIAR REGALO PERSONALIZADO
              </span>
            </div>
            <h4 className="text-[11.5px] font-black text-slate-900 mt-1.5 leading-tight font-sans">
              ¿Deseas regalar a {userProfile.name}?
            </h4>
          </div>

          {/* Gift Card Representation */}
          <div className="bg-gradient-to-b from-rose-50/50 to-pink-50/10 border border-rose-100/60 rounded-xl p-2 sm:p-2.5 flex flex-col items-center justify-center text-center shadow-inner my-1 shrink-0">
            <span className="text-3.5xl filter drop-shadow-md animate-bounce select-none mb-0.5" style={{ animationDuration: '3.5s' }}>
              {selectedGiftForConfirm.icon}
            </span>
            <span className="text-[11px] font-black text-slate-900 leading-tight">
              {selectedGiftForConfirm.name}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5 select-none leading-none">
              <span className="text-[10px] font-extrabold text-amber-600 font-mono">
                🪙 {selectedGiftForConfirm.cost} <span className="text-[8.5px] font-bold text-amber-600 font-sans">monedas</span>
              </span>
              <span className="text-[9px] text-pink-500 font-bold font-sans">
                ({euroCost.toFixed(2)}€)
              </span>
            </div>
          </div>

          {/* Message Textarea Input */}
          <div className="flex-1 flex flex-col min-h-0">
            <label className="block text-[8px] font-black text-[#db2777] uppercase tracking-wider mb-1 flex items-center gap-1 shrink-0 font-sans">
              📝 MENSAJE DEDICADO (OPCIONAL):
            </label>
            <textarea
              value={giftCustomMessage}
              onChange={(e) => setGiftCustomMessage(e.target.value)}
              placeholder="Escribe algo bonito para acompañar tu regalo... (O déjalo en blanco para enviarlo sin mensaje)"
              maxLength={250}
              className="w-full flex-1 bg-slate-50 border border-pink-100 rounded-xl px-2.5 py-1.5 text-[10.5px] text-slate-800 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-100 placeholder-pink-300 font-sans resize-none min-h-[40px] leading-snug"
            />
            <div className="flex justify-between items-center mt-1 text-[8px] text-slate-400 font-semibold px-0.5 shrink-0 font-sans">
              <span>Se enviará solo el regalo si está vacío.</span>
              <span className="text-pink-500 font-mono">{giftCustomMessage.length}/250</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-1 mt-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleGiftPhoto(giftConfirmPhotoUrl || 'profile_gift_default', selectedGiftForConfirm!, giftCustomMessage);
                setSelectedGiftForConfirm(null);
                setGiftConfirmPhotoUrl(null);
                setGiftCustomMessage('');
                setActiveGiftingPhotoUrl(null);
              }}
              className="w-full py-2 rounded-lg text-[10px] font-black tracking-wider bg-gradient-to-r from-pink-500 via-pink-500 to-rose-500 hover:brightness-[1.04] text-white shadow-md active:scale-[0.99] transition duration-150 flex items-center justify-center gap-1 cursor-pointer select-none border-none uppercase text-center font-sans"
            >
              <span>🎁 CONFIRMAR Y ENVIAR REGALO</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setSelectedGiftForConfirm(null);
                setGiftConfirmPhotoUrl(null);
                setGiftCustomMessage('');
              }}
              className="w-full py-1.5 rounded-lg text-[9px] font-black text-pink-600 bg-white hover:bg-pink-50/20 border border-pink-150 shadow-2xs active:scale-[0.99] transition cursor-pointer text-center select-none uppercase font-sans"
            >
              CANCELAR
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Helper to dynamically get or seed photo interactions
  const getPhotoInteraction = (photoUrl: string): PhotoInteraction => {
    const safeUrl = photoUrl && typeof photoUrl === 'string' ? photoUrl : 'profile_gift_default';
    if (photoInteractions[safeUrl]) {
      return photoInteractions[safeUrl];
    }

    // Seed dynamically based on URL length to remain stable per photos
    let hash = 0;
    for (let c = 0; c < safeUrl.length; c++) {
      hash = safeUrl.charCodeAt(c) + ((hash << 5) - hash);
    }
    const seedLikesCount = Math.abs(hash % 80) + 15;
    const numComments = Math.abs(hash % 3) + 2; // 2 to 4 comments
    
    const seededComments = Array.from({ length: numComments }).map((_, i) => {
      const author = DEFAULT_COMMENT_AUTHORS[(Math.abs(hash) + i) % DEFAULT_COMMENT_AUTHORS.length];
      const commentText = DEFAULT_PHOTO_COMMENTS[(Math.abs(hash) * (i + 1)) % DEFAULT_PHOTO_COMMENTS.length];
      const hoursAgo = i + 1;
      return {
        id: `photo-comm-${Math.abs(hash)}-${i}-${Date.now()}`,
        authorName: author.name,
        authorAvatar: author.avatar,
        text: commentText,
        date: `Hace ${hoursAgo}h`
      };
    });

    return {
      likes: {},
      reactions: {},
      likeCount: seedLikesCount,
      comments: seededComments
    };
  };

  const handleToggleWinnerPhoto = (phUrl: string) => {
    if (!currentModel) return;
    const alreadySelected = currentModel.selectedWinnerPhotos || [];
    let nextSelected: string[];
    if (alreadySelected.includes(phUrl)) {
      nextSelected = alreadySelected.filter(url => url !== phUrl);
    } else {
      if (alreadySelected.length >= 6) {
        alert("⚠️ No puedes elegir más de 6 fotos para que salgan en los resultados finales. Por favor, desmarca alguna si deseas elegir esta.");
        return;
      }
      nextSelected = [...alreadySelected, phUrl];
    }

    const updatedModels = models.map((m) => {
      if (m.id === currentModel.id) {
        return {
          ...m,
          selectedWinnerPhotos: nextSelected
        };
      }
      return m;
    });

    onUpdateModels(updatedModels);
  };

  const handleLikePhoto = (photoUrl: string, e?: React.MouseEvent) => {
    const current = photoInteractions[photoUrl] || getPhotoInteraction(photoUrl);
    const hasLiked = !!current.likes[userProfile.id];
    
    const nextLikes = { ...current.likes };
    const nextReactions = current.reactions ? { ...current.reactions } : {};
    let nextLikeCount = current.likeCount;

    if (hasLiked) {
      delete nextLikes[userProfile.id];
      if (nextReactions) delete nextReactions[userProfile.id];
      nextLikeCount = Math.max(0, nextLikeCount - 1);
    } else {
      nextLikes[userProfile.id] = true;
      nextReactions[userProfile.id] = '❤️'; // Default reaction
      nextLikeCount += 1;
      // Trigger visual heart rain effect with click coordinates!
      window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
        detail: { x: e?.clientX, y: e?.clientY }
      }));
    }

    const updatedInteractions = {
      ...photoInteractions,
      [photoUrl]: {
        ...current,
        likes: nextLikes,
        reactions: nextReactions,
        likeCount: nextLikeCount
      }
    };

    setPhotoInteractions(updatedInteractions);
    localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
  };

  const handleReactToPhoto = (photoUrl: string, reactionSymbol: string, e?: React.MouseEvent) => {
    const current = photoInteractions[photoUrl] || getPhotoInteraction(photoUrl);
    const hasLiked = !!current.likes[userProfile.id];
    
    const nextLikes = { ...current.likes };
    const nextReactions = current.reactions ? { ...current.reactions } : {};
    let nextLikeCount = current.likeCount;

    // Set/overwrite reaction
    nextReactions[userProfile.id] = reactionSymbol;
    
    // If they hadn't liked/reacted yet, increment count and mark as liked
    if (!hasLiked) {
      nextLikes[userProfile.id] = true;
      nextLikeCount += 1;
    }

    // Trigger visual reaction rain effect with click coordinates!
    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: { icon: reactionSymbol, x: e?.clientX, y: e?.clientY }
    }));

    const updatedInteractions = {
      ...photoInteractions,
      [photoUrl]: {
        ...current,
        likes: nextLikes,
        reactions: nextReactions,
        likeCount: nextLikeCount
      }
    };

    setPhotoInteractions(updatedInteractions);
    localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
  };

  const handleAddNewHighlight = () => {
    const title = prompt('✍️ Escribe el título o tema para tu nueva Historia (ej. "Milano FW", "Beach Shoot"):');
    if (!title) return;
    const defaultSuggestions = [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400',
      'https://images.unsplash.com/photo-1481824429379-07aa5e5b0739?auto=format&fit=crop&w=400',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=400',
      'https://images.unsplash.com/photo-1549439602-43faec43ae8a?auto=format&fit=crop&w=400',
      'https://images.unsplash.com/photo-1496715976403-7e36dc43f17b?auto=format&fit=crop&w=400'
    ];
    const defaultSuggestion = defaultSuggestions[highlights.length % defaultSuggestions.length];
    const url = prompt('🔗 Introduce el URL de la imagen de tu Historia (deja vacío para usar una aleatoria hermosa de moda):', defaultSuggestion);
    
    const finalUrl = url?.trim() || defaultSuggestion;
    trackUploadedPhoto(finalUrl); // Track photo as user-uploaded
    const newHighlight = {
      id: `h-user-${Date.now()}`,
      title: title.trim().substring(0, 15),
      image: finalUrl
    };

    const nextHighlights = [newHighlight, ...highlights];
    setHighlights(nextHighlights);
    localStorage.setItem(`highlights_${userProfile.id}`, JSON.stringify(nextHighlights));
    
    // Also add to model's photos array so they can see and use it in general grids!
    if (currentModel) {
      const updatedModels = models.map(m => {
        if (m.id === currentModel.id) {
          const exists = m.photos.includes(finalUrl);
          return {
            ...m,
            photos: exists ? m.photos : [finalUrl, ...m.photos]
          };
        }
        return m;
      });
      onUpdateModels(updatedModels);
    } else {
      const exists = investorPhotos.includes(finalUrl);
      if (!exists) {
        const nextPhotos = [finalUrl, ...investorPhotos];
        setInvestorPhotos(nextPhotos);
        localStorage.setItem(`investor_photos_${userProfile.id}`, JSON.stringify(nextPhotos));
      }
    }
    
    alert('✨ ¡Historia creada y añadida con éxito!');
  };

  const handleDeletePhoto = (photoUrl: string) => {
    // 0. Add to deletedPhotoUrls state and persistent storage
    setDeletedPhotoUrls(prev => {
      const next = Array.from(new Set([...prev, photoUrl]));
      try {
        localStorage.setItem(`deleted_photos_${userProfile.id}`, JSON.stringify(next));
        if (currentModel) {
          localStorage.setItem(`deleted_photos_${currentModel.id}`, JSON.stringify(next));
        }
      } catch (e) {}
      return next;
    });

    // 1. Remove from investorPhotos
    setInvestorPhotos(prev => {
      const next = prev.filter(url => url !== photoUrl);
      try {
        localStorage.setItem(`investor_photos_${userProfile.id}`, JSON.stringify(next));
      } catch (e) {}
      return next;
    });

    // 2. Remove from tracked user-uploaded photos
    setUploadedPhotoUrls(prev => {
      const next = prev.filter(url => url !== photoUrl);
      try {
        localStorage.setItem(`uploaded_photo_urls_${userProfile.id}`, JSON.stringify(next));
      } catch (e) {}
      return next;
    });

    // 3. Remove from dynamic highlights
    const nextHighlights = highlights.filter(h => h.image !== photoUrl);
    setHighlights(nextHighlights);
    try {
      localStorage.setItem(`highlights_${userProfile.id}`, JSON.stringify(nextHighlights));
    } catch (e) {}

    // 4. Remove from active photos in models
    const targetId = currentModel?.id || userProfile?.id;
    const updatedModels = models.map(m => {
      if (m.id === targetId || (m.name && userProfile.name && m.name.toLowerCase() === userProfile.name.toLowerCase())) {
        const nextPhotos = (m.photos || []).filter(url => url !== photoUrl);
        const nextWinners = (m.selectedWinnerPhotos || []).filter(url => url !== photoUrl);
        return {
          ...m,
          photos: nextPhotos,
          selectedWinnerPhotos: nextWinners
        };
      }
      return m;
    });
    try {
      localStorage.setItem('coll_models', JSON.stringify(updatedModels));
    } catch (e) {}
    onUpdateModels(updatedModels);
  };

  const handleAddPhotoComment = (photoUrl: string) => {
    if (!lightboxCommentText.trim()) return;
    const current = photoInteractions[photoUrl] || getPhotoInteraction(photoUrl);
    
    const sender = realLoggedInUser || userProfile;

    const newComment = {
      id: `photo-comm-user-${Date.now()}`,
      authorName: sender.name,
      authorAvatar: sender.avatar,
      text: lightboxCommentText.trim(),
      date: 'Hace un momento'
    };

    const updatedInteractions = {
      ...photoInteractions,
      [photoUrl]: {
        ...current,
        comments: [...current.comments, newComment]
      }
    };

    setPhotoInteractions(updatedInteractions);
    localStorage.setItem('coll_photo_interactions', JSON.stringify(updatedInteractions));
    setLightboxCommentText('');
    setActiveEmojiPicker(null);
  };

  // Fetch or Seed Facebook timeline posts for this model
  useEffect(() => {
    const storageKey = `fb_posts_v3_${userProfile.id}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      // Seed initial posts for classic FB profile feel
      const seedPosts: FBPost[] = [
        {
          id: 'fb-seed-1',
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          authorUsername: userProfile.username,
          content: '✨ ¡Bienvenidos a mi perfil oficial en Fashion Finances! He abierto una nueva mesa de inversión de 10€. Suban sus proyectos creativos y participen. ¡Recuerden que el 10% de las ganancias se destina a potenciar mi carrera de modelaje como su patrocinadora directa! 🚀💖',
          linkUrl: '#sessions',
          linkTitle: 'Unirse a Mesas de Inversión En Curso',
          likes: 42,
          hasLiked: false,
          createdAt: 'Hace 2 horas',
          comments: [
            {
              id: 'c-1',
              authorName: 'Marcos Inversor',
              authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
              text: '¡Excelente! Acabo de registrar mi proyecto de marca de ropa y me uní bajo tu patrocinio. ¡Vamos con todo! 💪',
              date: 'Hace 1 hora'
            },
            {
              id: 'c-2',
              authorName: 'Clara Domínguez',
              authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
              text: '¡Qué gran iniciativa! Estaré votando tus fotos para mantenerte en el Top 10 del ranking nacional.',
              date: 'Hace 45 minutos'
            }
          ]
        },
        {
          id: 'fb-seed-2',
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          authorUsername: userProfile.username,
          content: 'Colección de temporada Primavera/Verano. ¡Agradezco enormemente a todos mis patrocinados por el apoyo en la última ronda del simulador financiero, logramos maximizar comisiones! 👗🌸📸',
          image: currentModel?.photos[0] || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
          likes: 89,
          hasLiked: true,
          createdAt: 'Ayer a las 15:40',
          comments: [
            {
              id: 'c-3',
              authorName: 'Ernesto vs',
              authorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
              text: '¡Te ves increíble! Ya eres mi patrocinadora principal. ¡Ese look de pasarela es oro puro!',
              date: 'Ayer a las 18:00'
            }
          ]
        },
        {
          id: 'fb-seed-3',
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          authorUsername: userProfile.username,
          content: '📸 Detrás de escena en el último shooting en Milán. Gracias a las comisiones del 10% de mis patrocinadores, hemos podido cofinanciar los billetes y la producción. ¡Es un honor trabajar con mentes tan brillantes de la inversión digital! 🇮🇹🧥🕶️',
          image: 'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&q=80&w=600',
          likes: 142,
          hasLiked: false,
          createdAt: 'Hace 3 días',
          comments: [
            {
              id: 'c-4',
              authorName: 'Clara Domínguez',
              authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
              text: '¡Espectacular! Sigue triunfando en Milán ✨',
              date: 'Hace 2 días'
            },
            {
              id: 'c-5',
              authorName: 'Marcos Inversor',
              authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
              text: 'Inversión muy bien aprovechada. El retorno de marca es innegable.',
              date: 'Hace 2 días'
            }
          ]
        },
        {
          id: 'fb-seed-4',
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          authorUsername: userProfile.username,
          content: '💡 ¡Próxima Mesa Especial de Alta Costura! Estoy preparando un proyecto exclusivo para la pasarela de París. El objetivo de financiación colectiva es de 200€ ficticios. Todos mis patrocinados actuales tendrán acceso anticipado y un bono del +5% de retorno estimado. ¡Estén atentos al lanzamiento! 🕊️🇫🇷👗',
          likes: 215,
          hasLiked: false,
          createdAt: 'Hace 5 días',
          comments: [
            {
              id: 'c-6',
              authorName: 'Ernesto vs',
              authorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
              text: 'Me apunto de cabeza 🚀',
              date: 'Hace 4 días'
            }
          ]
        },
        {
          id: 'fb-seed-5',
          authorName: userProfile.name,
          authorAvatar: userProfile.avatar,
          authorUsername: userProfile.username,
          content: '📈 Informe de Rendimiento Semanal: ¡Hemos superado todas las expectativas! El volumen de operaciones en nuestras mesas de crowdfunding asociadas ha crecido un 34% esta semana. Esto se traduce en más recompensas distribuidas directamente a las carteras de nuestros inversores de confianza. ¡Gracias por confiar en mí como su patrocinadora preferida! 📊💰',
          likes: 156,
          hasLiked: false,
          createdAt: 'Hace 1 semana',
          comments: [
            {
              id: 'c-7',
              authorName: 'Marcos Inversor',
              authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
              text: 'Las estadísticas hablan por sí solas. La mejor patrocinadora.',
              date: 'Hace 6 días'
            }
          ]
        }
      ];
      setPosts(seedPosts);
      localStorage.setItem(storageKey, JSON.stringify(seedPosts));
    }
  }, [userProfile.id]);

  // Synchronize bio back to modelProfile structure
  const handleBioSave = () => {
    setIsEditingBio(false);
    
    // Update user profile
    const nextProfile = {
      ...userProfile,
      bio: bioText
    };
    onUpdateProfile(nextProfile);
    
    // Update local profile list
    const nextModels = models.map(m => {
      if (m.id === userProfile.id) {
        return {
          ...m,
          bio: bioText
        };
      }
      return m;
    });
    
    onUpdateModels(nextModels);
  };

  // Synchronize avatar back to userProfile and modelProfile
  const handleAvatarSave = () => {
    if (!tempAvatarUrl.trim()) {
      alert('La URL de la imagen de perfil no puede estar vacía.');
      return;
    }
    
    setIsEditingAvatar(false);
    
    // Update user profile with new avatar
    const nextProfile = {
      ...userProfile,
      avatar: tempAvatarUrl.trim()
    };
    onUpdateProfile(nextProfile);
    
    // Update local profile list
    const nextModels = models.map(m => {
      if (m.id === userProfile.id) {
        return {
          ...m,
          avatar: tempAvatarUrl.trim()
        };
      }
      return m;
    });
    
    onUpdateModels(nextModels);
  };

  // Publish dynamic Facebook Post
  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim() && !newPostImage.trim()) return;

    const newPost: FBPost = {
      id: `fb-post-${Date.now()}`,
      authorName: userProfile.name,
      authorAvatar: userProfile.avatar,
      authorUsername: userProfile.username,
      content: newPostText,
      image: newPostImage.trim() ? newPostImage : undefined,
      linkUrl: newPostLink.trim() ? newPostLink : undefined,
      linkTitle: newPostLinkTitle.trim() && newPostLink.trim() ? newPostLinkTitle : (newPostLink.trim() ? 'Enlace Directo' : undefined),
      likes: 0,
      hasLiked: false,
      createdAt: 'Justo ahora',
      comments: []
    };

    const updatedPosts = [newPost, ...posts];
    setPosts(updatedPosts);
    localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updatedPosts));

    // Also push image into Model photos if any image is attached, to show it globally
    if (newPostImage.trim()) {
      trackUploadedPhoto(newPostImage.trim()); // Track post image as user-uploaded
      if (currentModel) {
        const updatedModels = models.map(m => {
          if (m.id === currentModel.id) {
            return {
              ...m,
              photos: [newPostImage, ...m.photos],
              totalLikes: m.totalLikes + 5 // bonus likes inside simulated server
            };
          }
          return m;
        });
        onUpdateModels(updatedModels);
      } else {
        const nextPhotos = [newPostImage, ...investorPhotos];
        setInvestorPhotos(nextPhotos);
        localStorage.setItem(`investor_photos_${userProfile.id}`, JSON.stringify(nextPhotos));
      }
    }

    // Reset Form
    setNewPostText('');
    setNewPostImage('');
    setNewPostLink('');
    setNewPostLinkTitle('');
    setShowImageInput(false);
    setShowLinkInput(false);
  };

  // Toggle Post Like simulator (Simulates fb reaction)
  const handleLikePost = (postId: string, e?: React.MouseEvent) => {
    const updated = posts.map(p => {
      if (p.id === postId) {
        const nextHasLiked = !p.hasLiked;
        if (nextHasLiked) {
          // Trigger visual heart rain effect with click coordinates!
          window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
            detail: { x: e?.clientX, y: e?.clientY }
          }));
        }
        return {
          ...p,
          likes: nextHasLiked ? p.likes + 1 : p.likes - 1,
          hasLiked: nextHasLiked
        };
      }
      return p;
    });
    setPosts(updated);
    localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));

    // Also synchronize overall model profile ranking likes score!
    if (currentModel) {
      const isLiking = !posts.find(p => p.id === postId)?.hasLiked;
      const updatedModels = models.map(m => {
        if (m.id === currentModel.id) {
          return {
            ...m,
            totalLikes: isLiking ? m.totalLikes + 1 : Math.max(0, m.totalLikes - 1)
          };
        }
        return m;
      });
      onUpdateModels(updatedModels);
    }
  };

  // Add Comment simulator inside individual Facebook Post card
  const handleAddComment = (postId: string) => {
    const commentText = newCommentInput[postId];
    if (!commentText || !commentText.trim()) return;

    const sender = realLoggedInUser || userProfile;

    const newComment: FBComment = {
      id: `comm-${Date.now()}`,
      authorName: sender.name,
      authorAvatar: sender.avatar,
      text: commentText,
      date: 'Hace un momento'
    };

    const updated = posts.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [...p.comments, newComment]
        };
      }
      return p;
    });

    setPosts(updated);
    localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));

    // Reset comment field
    setNewCommentInput({
      ...newCommentInput,
      [postId]: ''
    });
    setActiveEmojiPicker(null);
  };

  const renderMuroFeed = () => {
    return (
      <div className="space-y-6">
        {/* CREATE POST CARD (Facebook-style) */}
        {isOwnProfile && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
            <div className="flex gap-3">
              <img 
                src={userProfile.avatar} 
                alt={userProfile.name} 
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-100" 
              />
              <form onSubmit={handleCreatePost} className="flex-1 space-y-3">
                <textarea
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  placeholder={userProfile.role === 'model'
                    ? `¿Qué hay de nuevo en tu modelaje, ${userProfile.name.split(' ')[0]}? Escribe comentarios o publica consejos de atracción...`
                    : `¿Qué estás pensando, ${userProfile.name.split(' ')[0]}? Comparte una idea, consejo de inversión o actualiza tu estado...`
                  }
                  className="w-full bg-slate-100 hover:bg-slate-150/70 focus:bg-white border-0 focus:ring-1 focus:ring-indigo-500 rounded-xl p-3 text-xs text-slate-800 focus:outline-none transition-all placeholder-slate-400 resize-none min-h-[70px]"
                />

                {/* Optional inputs */}
                {showImageInput && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2 animate-fade-in text-[10px]">
                    <label className="block font-bold text-slate-500 uppercase">Cargar Foto desde tu Ordenador:</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const webpDataUrl = await compressAndResizeImage(file);
                              setNewPostImage(webpDataUrl);
                            } catch (err) {
                              console.error('Error converting post image to WebP:', err);
                            }
                          }
                          e.target.value = '';
                        }}
                        className="hidden"
                        id="post-image-upload-desktop"
                      />
                      <label
                        htmlFor="post-image-upload-desktop"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Seleccionar archivo</span>
                      </label>
                      {newPostImage ? (
                        <div className="flex items-center gap-1.5">
                          <img src={newPostImage || undefined} alt="Post attachment preview" className="w-8 h-8 rounded object-cover border" />
                          <button
                            type="button"
                            onClick={() => setNewPostImage('')}
                            className="text-rose-600 hover:text-rose-800 font-bold"
                          >
                            Eliminar
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 font-medium">Ningún archivo cargado</span>
                      )}
                    </div>
                  </div>
                )}

                {showLinkInput && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2 animate-fade-in text-[10px]">
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-500 uppercase">Texto Descriptivo del Enlace:</label>
                      <input
                        type="text"
                        placeholder="Ej. ¡Únete a mí aquí!"
                        value={newPostLinkTitle}
                        onChange={(e) => setNewPostLinkTitle(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-500 uppercase">Enlace URL (Pestaña o campaña de afiliación):</label>
                      <input
                        type="text"
                        placeholder="Ej. #sessions"
                        value={newPostLink}
                        onChange={(e) => setNewPostLink(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none text-slate-850"
                      />
                    </div>
                  </div>
                )}

                {/* Form actions bar */}
                <div className="flex justify-between items-center pt-2 border-t border-slate-100 flex-wrap gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowImageInput(!showImageInput); setShowLinkInput(false); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        showImageInput ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Insertar foto de pasarela"
                    >
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                      <span className="hidden sm:inline">Foto</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setShowLinkInput(!showLinkInput); setShowImageInput(false); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        showLinkInput ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Insertar enlace de captación"
                    >
                      <Link className="w-4 h-4 text-indigo-500" />
                      <span className="hidden sm:inline">Enlace</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="bg-gradient-to-r from-rose-500 to-[#ff2d85] hover:brightness-[1.04] text-white font-black uppercase text-[11px] rounded-xl px-5 py-2.5 transition cursor-pointer border-0 shadow-md active:scale-98"
                  >
                    PUBLICAR ACTUALIZACIÓN
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Muro corporativo invitation text */}
        <div className="bg-gradient-to-r from-rose-50 to-indigo-50/45 p-4 rounded-2xl border border-rose-100 text-center shadow-xs">
          <p className="text-xs sm:text-sm font-serif italic text-rose-950 tracking-wide font-bold">
            Tu muro corporativo, aprovéchalo para exponer tus ofertas.
          </p>
        </div>

        {/* DYNAMIC TIMELINE FEED OF INDIVIDUAL POSTS */}
        <div className="space-y-4 font-sans">
          {posts.map((post) => (
            <div
              key={post.id}
              className={`bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-xs text-left relative ${
                hoveredStickersPostId === post.id ||
                (post.image && hoveredStickersPostId === post.image) ||
                hoveredHeartAndGiftPhotoUrl === post.id ||
                (post.image && hoveredHeartAndGiftPhotoUrl === post.image)
                  ? 'z-40'
                  : ''
              }`}
            >
              
              {/* Post Header with small avatar and verify icons */}
              <div className="flex justify-between items-start">
                <div className="flex gap-3">
                  <img 
                    src={post.authorUsername === userProfile.username ? userProfile.avatar : post.authorAvatar} 
                    alt={post.authorName} 
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-slate-100" 
                  />
                  <div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <strong className="text-slate-900 text-sm font-semibold">{post.authorName}</strong>
                      <span className="bg-indigo-100 text-indigo-600 border border-indigo-200/50 text-[8px] font-bold px-1 rounded-sm">
                        Model ✓
                      </span>
                      {(() => {
                        const postFounder = findConfirmedFounderPos({
                          username: post.authorUsername,
                          name: post.authorName
                        });
                        return postFounder ? (
                          <FoundingModelBadge founderNumber={postFounder.code} variant="inline" />
                        ) : null;
                      })()}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1.5 font-mono">
                      <span>{post.createdAt}</span>
                      <span>•</span>
                      <Globe className="w-3 h-3 text-slate-400" />
                    </div>
                  </div>
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setActivePostMenuId(activePostMenuId === post.id ? null : post.id)}
                    className="w-8 h-8 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-650 flex items-center justify-center transition cursor-pointer shadow-2xs"
                    title="Opciones de publicación"
                  >
                    <MoreHorizontal className="w-4 h-4 font-black" />
                  </button>

                  {activePostMenuId === post.id && (
                    <div className="absolute right-0 top-9 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-40 animate-fade-in text-xs font-semibold text-slate-800">
                      <button
                        onClick={() => {
                          setActivePostMenuId(null);
                          navigator.clipboard.writeText(`https://fashionfinances.platform/post/${post.id}`);
                          alert('🔗 ¡Vínculo de la publicación copiado al portapapeles!');
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2 border-none bg-transparent cursor-pointer"
                      >
                        <span>🔗 Copiar enlace de publicación</span>
                      </button>

                      <button
                        onClick={() => {
                          setActivePostMenuId(null);
                          const nextText = prompt('📝 Editar contenido de la publicación:', post.content);
                          if (nextText !== null) {
                            const updated = posts.map(p => p.id === post.id ? { ...p, content: nextText } : p);
                            setPosts(updated);
                            localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));
                            alert('✨ ¡Publicación editada con éxito!');
                          }
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2 border-none bg-transparent cursor-pointer"
                      >
                        <span>📝 Editar texto</span>
                      </button>

                      <button
                        onClick={() => {
                          setActivePostMenuId(null);
                          if (confirm('¿Estás segura de que deseas eliminar esta publicación de tu muro?')) {
                            const updated = posts.filter(p => p.id !== post.id);
                            setPosts(updated);
                            localStorage.setItem(`fb_posts_v3_${userProfile.id}`, JSON.stringify(updated));
                            alert('🗑️ Publicación eliminada.');
                          }
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-red-600 flex items-center gap-2 border-none bg-transparent cursor-pointer"
                      >
                        <span>🗑️ Eliminar publicación</span>
                      </button>

                      <hr className="border-slate-100 my-1" />

                      <button
                        onClick={() => {
                          setActivePostMenuId(null);
                          alert('🚩 ¡Muchas gracias por tu reporte! La plataforma revisará este contenido por si infringe alguna política.');
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-500 flex items-center gap-2 border-none bg-transparent cursor-pointer"
                      >
                        <span>🚩 Reportar publicación</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Post Text content description */}
              <div className="text-slate-755 text-xs sm:text-sm leading-relaxed whitespace-pre-line text-left">
                {post.content}
              </div>

              {/* Attached image if any */}
              {post.image && (
                <div 
                  className="rounded-2xl overflow-visible bg-slate-900/5 border border-slate-150 cursor-pointer group/postimg relative"
                  title="Ampliar foto"
                >
                  <div className="rounded-2xl overflow-hidden max-h-96">
                    <img 
                      src={post.image} 
                      alt="post attachment" 
                      referrerPolicy="no-referrer"
                      className="w-full max-h-96 object-cover hover:scale-[1.01] transition-transform duration-300"
                      onClick={(e) => {
                        handleOpenEnlargedPhoto(post.image!, 'Foto de publicación', undefined, undefined, e);
                      }}
                    />
                  </div>

                  {!selectedPhotoForLightbox && giftConfirmPhotoUrl === post.image && renderConfirmGiftOverlay(post.image)}

                  {/* 📤 Renders the custom Full-Size Share Overlay covering the image exactly */}
                  {!selectedPhotoForLightbox && activeShareMenuPostId === post.id && renderShareOverlay(post.id, post.image)}

                  {/* 💝 Renders Stickers & Reacciones matching the exact image size */}
                  {!selectedPhotoForLightbox && (hoveredStickersPostId === post.image || hoveredStickersPostId === post.id) &&
                    renderCompactStickersPopup(post.image, true, false, true, 'rounded-2xl')
                  }

                  {/* 🎁 Renders Regalos Extra matching the exact image size */}
                  {!selectedPhotoForLightbox && (hoveredHeartAndGiftPhotoUrl === post.image || hoveredHeartAndGiftPhotoUrl === post.id) &&
                    renderCompactGiftsPopup(post.image, true, false, true, 'rounded-2xl')
                  }
                </div>
              )}

              {/* Attached call to action links (Recruitment buttons) */}
              {post.linkUrl && (
                <div className="bg-slate-50 hover:bg-slate-100 border border-slate-180 rounded-xl p-3 flex justify-between items-center transition">
                  <div className="space-y-0.5 max-w-[80%] text-left">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-500 block font-mono">Enlace para Captar Mecenas</span>
                    <span className="text-xs font-semibold text-slate-800 block truncate">{post.linkTitle || 'Ver detalles'}</span>
                  </div>
                  <a
                    href={post.linkUrl}
                    onClick={() => alert(`Sponsor redirect simulador: El mecenas ha sido guiado a la pestaña para registrar sponsors.`)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 text-xs transition shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* Action Row styled exactly like image.png */}
              {renderHighFidelityActionRow(
                post.id,
                post.likes,
                post.comments.length,
                repostCounts[post.id] ?? Math.floor((post.id.charCodeAt(post.id.length - 1) % 6) + 3),
                !!post.hasLiked,
                !!bookmarkedPhotos[post.id],
                !!repostedPhotos[post.id],
                (e) => {
                  e.stopPropagation();
                  handleLikePost(post.id, e);
                  const targetKey = post.image || post.id;
                  if (stickersHoverTimeoutRef.current) clearTimeout(stickersHoverTimeoutRef.current);
                  if (giftHoverTimeoutRef.current) clearTimeout(giftHoverTimeoutRef.current);
                  pinnedGiftIdRef.current = null;
                  setHoveredHeartAndGiftPhotoUrl(null);
                  setActiveShareMenuPostId(null);
                  if (pinnedStickersIdRef.current === targetKey) {
                    pinnedStickersIdRef.current = null;
                    setHoveredStickersPostId(null);
                  } else {
                    pinnedStickersIdRef.current = targetKey;
                    setHoveredStickersPostId(targetKey);
                  }
                },
                (e) => {
                  e.stopPropagation();
                  const targetKey = post.image || post.id;
                  if (stickersHoverTimeoutRef.current) clearTimeout(stickersHoverTimeoutRef.current);
                  if (giftHoverTimeoutRef.current) clearTimeout(giftHoverTimeoutRef.current);
                  pinnedStickersIdRef.current = null;
                  setHoveredStickersPostId(null);
                  setActiveShareMenuPostId(null);
                  if (pinnedGiftIdRef.current === targetKey) {
                    pinnedGiftIdRef.current = null;
                    setHoveredHeartAndGiftPhotoUrl(null);
                  } else {
                    pinnedGiftIdRef.current = targetKey;
                    setHoveredHeartAndGiftPhotoUrl(targetKey);
                  }
                },
                () => setActiveCommentsPostId(activeCommentsPostId === post.id ? null : post.id),
                () => handleToggleRepost(post.id),
                (e) => {
                  e.stopPropagation();
                  setActiveShareMenuPostId(activeShareMenuPostId === post.id ? null : post.id);
                },
                () => handleToggleBookmark(post.id),
                post.image,
                !!post.image
              )}

              {/* Facebook Comments section wrapper if toggled or default */}
              {activeCommentsPostId === post.id && (
                <div className="pt-3 border-t border-slate-100 space-y-3 animate-fade-in text-left">
                  
                  {/* Add reply input */}
                  <div className="flex gap-2">
                    <img 
                      src={userProfile.avatar} 
                      alt={userProfile.name} 
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0 border" 
                    />
                    <div className="flex-1 flex gap-1 bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-200 relative">
                      <input
                        type="text"
                        placeholder="Escribe una respuesta para tus simpatizantes..."
                        value={newCommentInput[post.id] || ''}
                        onChange={(e) => setNewCommentInput({
                          ...newCommentInput,
                          [post.id]: e.target.value
                        })}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(post.id); }}
                        className="w-full bg-transparent text-xs focus:outline-none text-slate-800"
                      />
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activeEmojiPicker?.type === 'post' && activeEmojiPicker?.id === post.id) {
                            setActiveEmojiPicker(null);
                          } else {
                            setActiveEmojiPicker({ type: 'post', id: post.id });
                          }
                        }}
                        onMouseEnter={() => handleEmojiPickerMouseEnter('post', post.id)}
                        onMouseLeave={handleEmojiPickerMouseLeave}
                        className="text-slate-400 hover:text-slate-600 transition p-0.5 text-xs select-none cursor-pointer"
                      >
                        😊
                      </button>

                      {activeEmojiPicker?.type === 'post' && activeEmojiPicker?.id === post.id && (
                        <div 
                          className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 shadow-xl rounded-xl p-2.5 z-[260] w-60"
                          onClick={(e) => e.stopPropagation()}
                          onMouseEnter={() => handleEmojiPickerMouseEnter('post', post.id)}
                          onMouseLeave={handleEmojiPickerMouseLeave}
                        >
                          <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-2 font-sans text-left">
                            Reacciones Rápidas
                          </div>
                          <div className="grid grid-cols-6 gap-1.5">
                            {POPULAR_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const currentVal = newCommentInput[post.id] || '';
                                  setNewCommentInput({
                                    ...newCommentInput,
                                    [post.id]: currentVal + emoji
                                  });
                                  window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                    detail: {
                                      emoji: emoji,
                                      icon: emoji,
                                      pureEmoji: true,
                                      x: e.clientX,
                                      y: e.clientY
                                    }
                                  }));
                                }}
                                className="text-lg hover:scale-125 hover:bg-slate-50 rounded p-1 transition-transform cursor-pointer flex items-center justify-center"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button 
                        onClick={() => handleAddComment(post.id)}
                        className="text-indigo-600 hover:text-indigo-700 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Pre-seeded list of replies */}
                  {post.comments.length > 0 && (
                    <div className="space-y-3.5 pl-3 pt-1 border-l-2 border-slate-100">
                      {post.comments.map((comm) => (
                        <div key={comm.id} className="flex flex-col gap-1 text-xs">
                          <div className="flex gap-2">
                            <img 
                              src={comm.authorName === userProfile.name ? userProfile.avatar : comm.authorAvatar} 
                              alt={comm.authorName} 
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover shrink-0 border" 
                            />
                            <div className="bg-slate-50 text-slate-800 p-2.5 rounded-xl flex-1 space-y-0.5">
                              <div className="flex justify-between items-baseline">
                                <span className="font-semibold text-slate-900">{comm.authorName}</span>
                                <span className="text-[9px] text-slate-400 font-mono">{comm.date}</span>
                              </div>
                              <p className="text-slate-755 font-medium leading-relaxed">{comm.text}</p>
                            </div>
                          </div>

                          {/* Reply action bar under comment bubble */}
                          <div className="pl-9 flex items-center gap-3 text-[10px] text-slate-500 font-bold select-none">
                            <button
                              type="button"
                              onClick={() => {
                                if (replyingToCommentId === comm.id) {
                                  setReplyingToCommentId(null);
                                  setReplyInputText('');
                                } else {
                                  setReplyingToCommentId(comm.id);
                                  setReplyInputText('');
                                }
                              }}
                              className="hover:text-indigo-600 hover:underline transition cursor-pointer border-none bg-transparent font-bold flex items-center gap-1 text-left"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              <span>Responder</span>
                            </button>
                          </div>

                          {/* Nested replies list */}
                          {comm.replies && comm.replies.length > 0 && (
                            <div className="pl-9 space-y-2 mt-1 border-l border-slate-100/80">
                              {comm.replies.map((reply) => (
                                <div key={reply.id} className="flex gap-2 text-[11px] items-start">
                                  <img 
                                    src={reply.authorName === userProfile.name ? userProfile.avatar : reply.authorAvatar} 
                                    alt={reply.authorName} 
                                    referrerPolicy="no-referrer"
                                    className="w-6 h-6 rounded-full object-cover shrink-0 border" 
                                  />
                                  <div className="bg-slate-50/70 p-2 rounded-xl flex-1 space-y-0.5">
                                    <div className="flex justify-between items-baseline">
                                      <span className="font-bold text-slate-950">{reply.authorName}</span>
                                      <span className="text-[8px] text-slate-400 font-mono">{reply.date}</span>
                                    </div>
                                    <p className="text-slate-600 font-medium leading-snug">{reply.text}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Reply typing input */}
                          {replyingToCommentId === comm.id && (
                            <div className="pl-9 mt-1.5 flex gap-2 items-center">
                              <img 
                                src={(realLoggedInUser || userProfile).avatar} 
                                alt={(realLoggedInUser || userProfile).name} 
                                referrerPolicy="no-referrer"
                                className="w-6 h-6 rounded-full object-cover border shrink-0" 
                              />
                              <div className="flex-1 flex gap-1 items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 relative">
                                <input 
                                  type="text"
                                  value={replyInputText}
                                  onChange={(e) => setReplyInputText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSendReply(comm.id, post.id, false);
                                    }
                                  }}
                                  placeholder="Escribe una respuesta..."
                                  className="w-full bg-transparent text-[11px] focus:outline-none font-sans text-slate-800"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (activeEmojiPicker?.type === 'reply' && activeEmojiPicker?.id === comm.id) {
                                      setActiveEmojiPicker(null);
                                    } else {
                                      setActiveEmojiPicker({ type: 'reply', id: comm.id });
                                    }
                                  }}
                                  onMouseEnter={() => handleEmojiPickerMouseEnter('reply', comm.id)}
                                  onMouseLeave={handleEmojiPickerMouseLeave}
                                  className="text-slate-400 hover:text-slate-600 transition p-0.5 text-xs select-none cursor-pointer"
                                >
                                  😊
                                </button>
                                {activeEmojiPicker?.type === 'reply' && activeEmojiPicker?.id === comm.id && (
                                  <div 
                                    className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 shadow-xl rounded-xl p-2.5 z-[260] w-60"
                                    onClick={(e) => e.stopPropagation()}
                                    onMouseEnter={() => handleEmojiPickerMouseEnter('reply', comm.id)}
                                    onMouseLeave={handleEmojiPickerMouseLeave}
                                  >
                                    <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-2 font-sans text-left">
                                      Reacciones Rápidas
                                    </div>
                                    <div className="grid grid-cols-6 gap-1.5">
                                      {POPULAR_EMOJIS.map((emoji) => (
                                        <button
                                          key={emoji}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setReplyInputText(prev => prev + emoji);
                                            window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                              detail: {
                                                emoji: emoji,
                                                icon: emoji,
                                                pureEmoji: true,
                                                x: e.clientX,
                                                y: e.clientY
                                              }
                                            }));
                                          }}
                                          className="text-lg hover:scale-125 hover:bg-slate-50 rounded p-1 transition-transform cursor-pointer flex items-center justify-center"
                                        >
                                          {emoji}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSendReply(comm.id, post.id, false)}
                                className="px-3 py-1 bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-black cursor-pointer border-none transition shrink-0 uppercase"
                              >
                                Enviar
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Close Comments action ribbon */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveCommentsPostId(null)}
                      className="text-[10px] font-bold text-indigo-650 hover:text-slate-800 flex items-center gap-1 bg-indigo-50/60 hover:bg-indigo-100/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                      title="Contraer los comentarios de esta publicación"
                    >
                      <ChevronUp className="w-3 h-3" />
                      <span>Contraer comentarios</span>
                    </button>
                  </div>

                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div ref={profileContainerRef} className="w-full flex-1 flex flex-col min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px] space-y-6 max-w-full lg:max-w-[92%] xl:max-w-[1060px] 2xl:max-w-[1280px] lg:mx-auto overflow-x-hidden" id="facebook-profile-view">
      {/* 🚀 FACEBOOK PROFILE HEADER CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Cover Photo */}
        <div
          onClick={(e) => {
            const coverSrc = userProfile.banner || currentModel?.banner || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1600";
            handleOpenEnlargedPhoto(coverSrc, `Portada de ${userProfile.name}`, undefined, undefined, e);
          }}
          className="h-52 sm:h-64 md:h-72 lg:h-[300px] relative overflow-hidden bg-slate-100 cursor-pointer group/cover"
          title="Haz clic para ampliar la foto de portada"
        >
          <img 
            src={userProfile.banner || currentModel?.banner || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1600"} 
            alt="Facebook Cover" 
            className="w-full h-full object-cover opacity-100 transition-all duration-300 group-hover/cover:scale-[1.02]"
          />
          
          {isOwnProfile && (
            <>
              <input
                type="file"
                accept="image/*"
                id="model-cover-photo-upload"
                className="hidden"
                onClick={(e) => e.stopPropagation()}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    try {
                      const dataUrl = await compressAndResizeImage(file);
                      // Update current user cover banner
                      const nextProfile = {
                        ...userProfile,
                        banner: dataUrl
                      };
                      onUpdateProfile(nextProfile);

                      // Update this model's cover banner in globals
                      const nextModels = models.map(m => {
                        if (m.id === userProfile.id) {
                          return {
                            ...m,
                            banner: dataUrl
                          };
                        }
                        return m;
                      });
                      onUpdateModels(nextModels);
                      alert('✨ ¡Tu foto de portada de Modelo ha sido actualizada con éxito!');
                    } catch (err) {
                      console.error('Error compressing cover photo:', err);
                      alert('⚠️ Error al procesar la imagen.');
                    }
                  }
                }}
              />
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-4 right-4 flex flex-wrap gap-2 z-10 select-none"
              >
                <label 
                  htmlFor="model-cover-photo-upload"
                  className="bg-black/60 hover:bg-black/80 text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer border border-white/20 shadow-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Editar foto de portada</span>
                </label>


              </div>
            </>
          )}
        </div>

        {/* Profile Details Overlap Panel */}
        <div className="px-6 pt-5 pb-6 relative">

          {/* Ajustes de Privacidad Gear Button - Visible only on user's own profile */}
          {isOwnProfile && (
            <div className="absolute top-2.5 right-6 z-30 group">
              <button
                type="button"
                onClick={() => setShowSettingsDrawer(true)}
                className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 text-[#443a3c] transition cursor-pointer flex items-center justify-center shadow-md hover:scale-105 active:scale-95 duration-200 border border-slate-200"
                title="Ajustes de Privacidad"
                id="settings-gear-button"
              >
                <Settings className="w-5 h-5 shrink-0 hover:rotate-45 duration-300 ease-in-out text-slate-700" />
              </button>
              <div className="absolute right-0 top-full mt-2 bg-slate-900 border border-slate-800 text-white text-[10px] font-black tracking-wide py-1.5 px-3 rounded-xl shadow-xl opacity-0 scale-90 pointer-events-none group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 whitespace-nowrap z-50 flex items-center gap-1.5 font-sans">
                <span>⚙️</span> Ajustes de privacidad
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 mb-4 select-none">
            {/* Avatar overlay */}
            <div 
              onClick={(e) => {
                if (profileActiveStories.length > 0) {
                  setSelectedStoryForPreview({
                    id: profileActiveStories[0].id,
                    title: profileActiveStories[0].title,
                    image: profileActiveStories[0].image,
                    isVideo: profileActiveStories[0].isVideo
                  });
                  setProfileStorySubIndex(0);
                } else if (isOwnProfile) {
                  setTempAvatarUrl(userProfile.avatar);
                  setIsEditingAvatar(true);
                } else {
                  handleOpenEnlargedPhoto(userProfile.avatar, userProfile.name, undefined, undefined, e);
                }
              }}
              className={`w-32 h-32 rounded-full overflow-hidden shadow-md relative bg-slate-100 z-15 group -mt-16 sm:-mt-20 shrink-0 transition-all duration-300 cursor-pointer ${
                profileActiveStories.length > 0 
                  ? 'p-[4px] bg-gradient-to-tr from-yellow-400 via-[#ff2d85] to-purple-600 ring-4 ring-offset-2 ring-[#ff2d85]/80 animate-pulse-subtle' 
                  : 'border-4 border-white hover:ring-4 hover:ring-pink-200/80'
              }`}
              title={profileActiveStories.length > 0 ? 'Ver historia' : isOwnProfile ? 'Cambiar foto de perfil' : 'Haz clic para ampliar'}
            >
              <img 
                src={userProfile.avatar} 
                alt={userProfile.name} 
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover rounded-full ${profileActiveStories.length > 0 ? 'border border-white p-[1px]' : ''}`} 
              />
              {isOwnProfile && profileActiveStories.length === 0 && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setTempAvatarUrl(userProfile.avatar);
                    setIsEditingAvatar(true);
                  }}
                  className="absolute inset-0 bg-black/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition duration-200 cursor-pointer text-[10px] font-bold rounded-full"
                  title="Cambiar foto de perfil"
                >
                  <Camera className="w-5 h-5 mb-1 text-white" />
                  <span>Editar foto</span>
                </button>
              )}
              {profileActiveStories.length > 0 && (
                <div className="absolute bottom-1 right-1 bg-red-650 text-white font-black text-[7px] px-1.5 py-0.5 rounded-full border border-white z-20 uppercase tracking-tighter">
                  Ver 24h
                </div>
              )}
            </div>
            
            {/* Wrapper for details on the left, action buttons on the far right margin */}
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              {/* Text description details */}
              <div className="text-center sm:text-left space-y-1 z-10">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-800 leading-tight whitespace-nowrap">
                    {userProfile.name}
                  </h2>
                  {isProfileVerified && (
                    <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0 animate-fade-in shadow-2xs">
                      Verificado ✓
                    </span>
                  )}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
                    userProfile.role === 'model' 
                      ? 'bg-amber-100 text-amber-700' 
                      : userProfile.role === 'investor'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {userProfile.role === 'model' 
                      ? 'Top 10 Modelo' 
                      : userProfile.role === 'investor'
                      ? 'Inversor Principal'
                      : 'Visitante Autorizado'}
                  </span>
                  {profileFounderPos && (
                    <FoundingModelBadge founderNumber={profileFounderPos.code} variant="inline" />
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <p className="text-xs text-slate-500 font-mono">@{userProfile.username}</p>
                </div>
                {/* 📝 Biografía del Perfil sincronizada con la página de la captura z.png */}
                {bioText && (
                  <div className="space-y-0.5 text-xs sm:text-[13px] text-slate-700 font-medium leading-relaxed max-w-2xl mt-1.5 text-center sm:text-left select-text">
                    {bioText.split('\n').map((line: string, idx: number) => (
                      <p key={idx} className="leading-snug">{line}</p>
                    ))}
                    {creatorWebsite && (
                      <a
                        href={`https://${creatorWebsite.replace(/^https?:\/\//, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#ff2d85] hover:underline font-bold inline-flex items-center gap-1 pt-0.5 cursor-pointer select-none"
                        title="Abrir enlace oficial de la biografía"
                      >
                        <Link className="w-3.5 h-3.5 text-[#ff2d85] shrink-0" />
                        <span>{creatorWebsite}</span>
                      </a>
                    )}
                  </div>
                )}
                {fashionAgency && (
                  <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-slate-700 bg-pink-50/70 border border-pink-100/90 px-3 py-1 rounded-full shadow-3xs animate-fade-in select-none">
                    <span className="text-[#ff2d85] font-extrabold animate-pulse">✦</span>
                    <span>Agencia / Firma: <strong className="text-[#ff2d85] font-bold">{fashionAgency}</strong></span>
                  </div>
                )}
              </div>

              {/* Quick action buttons - PUSHED ALL THE WAY TO THE RIGHT MARGIN & SHIFTED 1 CM DOWN */}
              <div className="flex flex-wrap gap-2.5 items-center justify-center sm:justify-end shrink-0 sm:ml-auto z-10 pr-0 translate-y-7 sm:translate-y-9">
                {isOwnProfile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigateToTab) {
                          onNavigateToTab('sessions');
                        } else {
                          alert('Navegando a Sesiones...');
                        }
                      }}
                      className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 rounded-2xl border border-slate-200 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition cursor-pointer select-none shadow-xs hover:shadow-sm active:scale-[0.98]"
                    >
                      <span>🎬 IR A RONDAS</span>
                    </button>
                  </>
                ) : (
                  <>

                    {/* 👤 Botón Seguir cuando Adriana Lima u otro usuario ve el perfil de otro creador */}
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isFollowingProfileUser;
                        setIsFollowingProfileUser(next);
                        try {
                          localStorage.setItem(`following_user_${userProfile.id}`, String(next));
                        } catch {}
                        setFollowStateFromProfile(
                          {
                            id: userProfile.id,
                            name: userProfile.name,
                            username: userProfile.username,
                            avatar: currentModel?.avatar || userProfile.avatar,
                            bio: bioText || userProfile.bio,
                            role: userProfile.role || 'model',
                          },
                          next
                        );
                      }}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition cursor-pointer select-none border shadow-xs active:scale-[0.98] ${
                        isFollowingProfileUser
                          ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200/80'
                      }`}
                      title={isFollowingProfileUser ? `Siguiendo a ${userProfile.name} (clic para dejar de seguir)` : `Seguir a ${userProfile.name}`}
                    >
                      {isFollowingProfileUser ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-white" />
                          <span>Siguiendo</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5 text-slate-700" />
                          <span>Seguir</span>
                        </>
                      )}
                    </button>

                    {/* 👥 Botón Añadir a Amigos cuando se ve el perfil de otro creador */}
                    <button
                      type="button"
                      onClick={() => {
                        const sender = resolveLoggedInSenderIdentity(realLoggedInUser, userProfile);
                        const senderUsername = sender.username.replace(/^@+/, '').trim();
                        const senderKey = senderUsername.toLowerCase();
                        const recipientUsername = (
                          userProfile.username ||
                          (isAdrianaLimaIdentity(userProfile) ? 'adrianalima_w1' : userProfile.id)
                        )
                          .replace(/^@+/, '')
                          .trim();
                        const recipientKey = recipientUsername.toLowerCase();
                        if (
                          isSameSocialIdentity(sender, {
                            id: userProfile.id,
                            name: userProfile.name,
                            username: recipientUsername
                          })
                        ) {
                          return;
                        }
                        const friendRequestId = `req-${senderKey}-to-${recipientKey}`;
                        const notifId = `notif-friend-req-${senderKey}-to-${recipientKey}`;

                        if (friendshipStatus === 'none') {
                          setFriendshipStatus('pending');
                          try {
                            localStorage.setItem(`friend_status_${senderKey}_${userProfile.id}`, 'pending');
                            localStorage.setItem(`friend_status_${userProfile.id}`, 'pending');

                            // 1. Registrar en solicitudes recibidas pendientes para el destinatario (p. ej. Adriana Lima)
                            const savedPending = localStorage.getItem('ff_pending_received_requests');
                            const pendingList = savedPending ? JSON.parse(savedPending) : [];
                            const pendingEntry = {
                              id: friendRequestId,
                              name: sender.name,
                              username: senderUsername,
                              avatar: sender.avatar,
                              bio: sender.bio,
                              sentAt: 'Ahora mismo',
                              mutualFriends: 4,
                              isOnline: true,
                              recipientId: userProfile.id,
                              recipientName: userProfile.name,
                              recipientUsername
                            };
                            const updatedPending = [
                              pendingEntry,
                              ...(Array.isArray(pendingList) ? pendingList.filter((p: any) => p.id !== friendRequestId) : [])
                            ];
                            localStorage.setItem('ff_pending_received_requests', JSON.stringify(updatedPending));

                            // 2. Registrar en solicitudes enviadas del remitente
                            const savedSent = localStorage.getItem('ff_sent_friend_requests');
                            const sentList = savedSent ? JSON.parse(savedSent) : [];
                            const sentEntry = {
                              id: `sent-${recipientKey}`,
                              friendRequestId,
                              name: userProfile.name,
                              username: recipientUsername,
                              avatar: userProfile.avatar || '',
                              bio: userProfile.bio || 'Creadora oficial en Fashion Finances',
                              sentAt: 'Enviada ahora mismo · Esperando aceptación',
                              mutualFriends: 4,
                              isOnline: true
                            };
                            const updatedSent = [
                              sentEntry,
                              ...(Array.isArray(sentList)
                                ? sentList.filter((s: any) => s.id !== sentEntry.id && s.username?.toLowerCase() !== recipientKey)
                                : [])
                            ];
                            localStorage.setItem('ff_sent_friend_requests', JSON.stringify(updatedSent));
                          } catch {}

                          // 3. Enviar notificación directa a la pestaña "Amigos" de Notificaciones del destinatario
                          pushAppNotification({
                            id: notifId,
                            upsert: true,
                            category: 'amigos',
                            title: '👥 Solicitud de amistad recibida',
                            message: `${sender.name} (@${senderUsername}) te ha enviado una solicitud de amistad.${sender.bio ? ` ${sender.bio}` : ''}`,
                            timestamp: Date.now(),
                            read: false,
                            icon: '👥',
                            avatar: sender.avatar,
                            senderId: sender.id,
                            senderName: sender.name,
                            senderUsername,
                            recipientId: userProfile.id,
                            recipientName: userProfile.name,
                            recipientUsername,
                            friendRequestId,
                            friendRequestType: 'received',
                            friendData: {
                              id: friendRequestId,
                              name: sender.name,
                              username: senderUsername,
                              avatar: sender.avatar,
                              bio: sender.bio,
                              sentAt: 'Ahora mismo',
                              mutualFriends: 4,
                              isOnline: true
                            }
                          });

                          showSocialToast(`🤝 ¡Solicitud de amistad enviada a ${userProfile.name}!`);
                          window.dispatchEvent(new CustomEvent('sync-friend-requests'));
                        } else if (friendshipStatus === 'pending') {
                          // Cancelar solicitud enviada
                          setFriendshipStatus('none');
                          try {
                            localStorage.setItem(`friend_status_${senderKey}_${userProfile.id}`, 'none');
                            localStorage.setItem(`friend_status_${userProfile.id}`, 'none');

                            const savedPending = localStorage.getItem('ff_pending_received_requests');
                            if (savedPending) {
                              const pendingList = JSON.parse(savedPending);
                              if (Array.isArray(pendingList)) {
                                localStorage.setItem(
                                  'ff_pending_received_requests',
                                  JSON.stringify(pendingList.filter((p: any) => p.id !== friendRequestId))
                                );
                              }
                            }

                            const savedSent = localStorage.getItem('ff_sent_friend_requests');
                            if (savedSent) {
                              const sentList = JSON.parse(savedSent);
                              if (Array.isArray(sentList)) {
                                localStorage.setItem(
                                  'ff_sent_friend_requests',
                                  JSON.stringify(
                                    sentList.filter(
                                      (s: any) => s.friendRequestId !== friendRequestId && s.username?.toLowerCase() !== recipientKey
                                    )
                                  )
                                );
                              }
                            }
                          } catch {}

                          removeAppNotificationsByPrefix(notifId);
                          showSocialToast(`Solicitud de amistad a ${userProfile.name} cancelada`);
                          window.dispatchEvent(new CustomEvent('sync-friend-requests'));
                        } else {
                          showSocialToast(`✨ Tú y ${userProfile.name} ya sois amigos`);
                        }
                      }}
                      className={`px-4 py-2.5 rounded-2xl border text-xs font-black uppercase tracking-wider flex items-center gap-2 transition select-none shadow-xs ${
                        friendshipStatus === 'friends'
                          ? 'bg-emerald-600 text-white border-emerald-700 cursor-default'
                          : friendshipStatus === 'pending'
                          ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 cursor-pointer hover:shadow-sm active:scale-[0.98]'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 cursor-pointer hover:shadow-sm active:scale-[0.98]'
                      }`}
                      title={
                        friendshipStatus === 'friends'
                          ? `Ya son amigos con ${userProfile.name}`
                          : friendshipStatus === 'pending'
                          ? "Solicitud enviada (clic para cancelar)"
                          : `Enviar solicitud de amistad a ${userProfile.name}`
                      }
                    >
                      {friendshipStatus === 'friends' ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-white" />
                          <span>Ya son amigos</span>
                        </>
                      ) : friendshipStatus === 'pending' ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Solicitud enviada</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5 text-slate-700" />
                          <span>Añadir a Amigos</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 📊 SECCIÓN DE MÉTRICAS FINANCIERAS Y SOCIALES (z.png) - Ocultable con ajustes de privacidad */}
          {(!hideProfileMetrics || !hideSocialCards) && (
            <div className="animate-fade-in">
              <hr className="border-slate-100 my-4" />

              {/* Model Statistics Metrics Box */}
              {!hideProfileMetrics && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1 animate-fade-in">
                  {userProfile.role === 'model' ? (
                    <>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Referidos Activos</span>
                        <div className="flex items-center justify-center gap-1 mt-0.5">
                          <Users className="w-3.5 h-3.5 text-indigo-500" />
                          <strong className="text-slate-800 text-sm font-mono tabular-nums">
                            {isOwnProfile ? syncedProfilePatrocinados.length : (currentModel?.referidosCount ?? 0)}
                          </strong>
                        </div>
                      </div>

                      <div
                        className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center"
                        title="Likes acumulados en Para Ti y Canales en Vivo"
                      >
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Likes Acumulados</span>
                        <div className="flex items-center justify-center gap-1 mt-0.5">
                          <Heart className="w-3.5 h-3.5 text-[#ff2d85] fill-[#ff2d85]" />
                          <strong className="text-slate-800 text-sm font-mono tabular-nums">
                            {castingLikesSummary.totalLikes.toLocaleString('es-ES')}
                          </strong>
                        </div>
                        <span className="text-[9px] text-slate-400 font-mono block mt-0.5">
                          Para Ti: {castingLikesSummary.paraTiLikes.toLocaleString('es-ES')} · Live: {castingLikesSummary.liveLikes.toLocaleString('es-ES')}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Comisiones Ganadas</span>
                        <strong className="text-emerald-600 text-sm font-mono block mt-0.5 tabular-nums">+{syncedProfileCommissions.toFixed(2)}€</strong>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Miembros Afiliados</span>
                        <strong className="text-indigo-600 text-sm font-mono block mt-0.5">Activado</strong>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Mi Balance</span>
                        <strong className="text-indigo-600 text-sm font-mono block mt-0.5 tabular-nums">{userProfile.balance.toFixed(2)}€</strong>
                      </div>

                      {isModelProfile ? (
                        <div
                          className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center"
                          title="Likes acumulados en Para Ti y Canales en Vivo"
                        >
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Likes Acumulados</span>
                          <div className="flex items-center justify-center gap-1 mt-0.5">
                            <Heart className="w-3.5 h-3.5 text-[#ff2d85] fill-[#ff2d85]" />
                            <strong className="text-slate-800 text-sm font-mono tabular-nums">
                              {castingLikesSummary.totalLikes.toLocaleString('es-ES')}
                            </strong>
                          </div>
                          <span className="text-[9px] text-slate-400 font-mono block mt-0.5">
                            Para Ti: {castingLikesSummary.paraTiLikes.toLocaleString('es-ES')} · Live: {castingLikesSummary.liveLikes.toLocaleString('es-ES')}
                          </span>
                        </div>
                      ) : (
                        <div
                          className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center"
                          title="Sincronizado en tiempo real con Inversión Rondas"
                        >
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Inversión en rondas</span>
                          <strong className="text-emerald-600 text-sm font-mono block mt-0.5 tabular-nums">
                            {(isOwnProfile ? syncedProfileInvested : (Number(userProfile.totalInvested) || 0)).toFixed(2)}€
                          </strong>
                        </div>
                      )}

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Ganancias Totales</span>
                        <strong className="text-slate-800 text-sm font-mono block mt-0.5 tabular-nums">{userProfile.totalEarnings.toFixed(2)}€</strong>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Comisiones Recibidas</span>
                        <strong className="text-[#ff2d85] text-sm font-mono block mt-0.5 tabular-nums">+{syncedProfileCommissions.toFixed(2)}€</strong>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* AMIGOS, SEGUIDORES & SEGUIDOS BUTTONS (HORIZONTAL & COMPACT - Ocultable con hideSocialCards según captura imagen.png) */}
              {!hideSocialCards && (
                <div 
                  className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${!hideProfileMetrics ? 'mt-4 pt-4 border-t border-slate-100' : 'pt-1'} animate-fade-in`}
                  id="profile-social-counters-cards"
                >
                  <button
                    onClick={() => handleSetSocialModal('friends')}
                    className="flex items-center justify-between px-3.5 py-3 rounded-2xl border border-slate-200/90 bg-white hover:bg-pink-50/40 hover:border-pink-300 transition duration-150 cursor-pointer text-left select-none text-slate-800 shadow-xs"
                    id="btn-social-friends-counter"
                    title="Ver todos los amigos sincronizados"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserPlus className="w-5 h-5 text-slate-700 shrink-0 stroke-[2.2]" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-black text-[#ff2d85] tracking-widest font-mono block leading-tight truncate">
                          AMIGOS
                        </span>
                        <span className="text-xl font-black text-slate-800 font-mono leading-none block mt-0.5">
                          {socialFriendsList.length}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#ff2d85] flex items-center gap-1 shrink-0 uppercase tracking-wider font-sans hover:underline">
                      VER TODOS →
                    </span>
                  </button>

                  <button
                    onClick={() => handleSetSocialModal('followers')}
                    className="flex items-center justify-between px-3.5 py-3 rounded-2xl border border-slate-200/90 bg-white hover:bg-pink-50/40 hover:border-pink-300 transition duration-150 cursor-pointer text-left select-none text-slate-800 shadow-xs"
                    id="btn-social-followers-counter"
                    title="Ver todos los seguidores"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Users className="w-5 h-5 text-slate-700 shrink-0 stroke-[2.2]" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-black text-[#ff2d85] tracking-widest font-mono block leading-tight truncate">
                          SEGUIDORES
                        </span>
                        <span className="text-xl font-black text-slate-800 font-mono leading-none block mt-0.5">
                          {socialFollowersList.length}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#ff2d85] flex items-center gap-1 shrink-0 uppercase tracking-wider font-sans hover:underline">
                      VER TODOS →
                    </span>
                  </button>

                  <button
                    onClick={() => handleSetSocialModal('following')}
                    className="flex items-center justify-between gap-2 px-3 py-3 rounded-2xl border border-slate-200/90 bg-white hover:bg-pink-50/40 hover:border-pink-300 transition duration-150 cursor-pointer text-left select-none text-slate-800 shadow-xs"
                    id="btn-social-following-counter"
                    title="Ver todos los usuarios que sigo"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserCheck className="w-5 h-5 text-slate-700 shrink-0 stroke-[2.2]" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-black text-[#ff2d85] tracking-wider font-mono block leading-tight whitespace-nowrap">
                          Siguiendo
                        </span>
                        <span className="text-xl font-black text-slate-800 font-mono leading-none block mt-0.5">
                          {socialFollowingList.length}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-black text-[#ff2d85] flex items-center gap-1 shrink-0 uppercase tracking-wide font-sans hover:underline whitespace-nowrap">
                      VER TODOS →
                    </span>
                  </button>
                </div>
              )}

              {/* 🕊️ INFORMACIÓN Y REDES SOCIALES CON ALAS DE ÁNGEL (captura z2.png) */}
              <div 
                className="mt-4 pt-4 border-t border-slate-100 relative overflow-hidden rounded-[22px] sm:rounded-2.5xl p-4 sm:p-5 bg-gradient-to-r from-[#fff7fa] via-[#ffedf4] to-[#fff0f6] border border-pink-150/90 shadow-xs text-left select-none animate-fade-in"
                id="perfil-social-info-z2-card"
              >
                {/* 🪽 Las alas ocupan todo el espacio del fondo del contenedor y se ven por detrás de las letras */}
                <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden select-none z-0">
                  <img 
                     src="/assets/aistudio/wings_pearl_pink.png" 
                    alt="Alas de Ángel de Fondo" 
                    className="w-full h-full object-cover object-center opacity-75 sm:opacity-85 select-none filter contrast-125 brightness-105 pointer-events-none" 
                  />
                  {/* Overlay muy sutil para asegurar máximo contraste y nitidez en las letras */}
                  <div className="absolute inset-0 bg-white/15 pointer-events-none" />
                </div>

                {/* Left Area Content: 6 rows matching captura z2.png con visibilidad perfecta sobre las alas */}
                <div className="relative z-10 space-y-2 sm:space-y-2.5 max-w-xl text-left drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                  {/* 1. Espacio de Trabajo: España / Remoto */}
                  <div className="flex items-center gap-2.5 text-xs sm:text-[13px] leading-relaxed">
                    <Globe className="w-4.5 h-4.5 text-sky-400 shrink-0" />
                    <span className="text-slate-500 font-medium">Espacio de Trabajo:</span>
                    <strong className="text-sky-500/75 font-semibold tracking-tight">España / Remoto</strong>
                  </div>

                  {(() => {
                    void socialsRevision;
                    const displayIg = resolveProfileSocialHandle('instagram');
                    const displayTt = resolveProfileSocialHandle('tiktok');
                    const displayTw = resolveProfileSocialHandle('twitter');

                    const igHref = displayIg.startsWith('http')
                      ? displayIg
                      : `https://instagram.com/${displayIg.replace(/^@+/, '')}`;
                    const ttHref = displayTt.startsWith('http')
                      ? displayTt
                      : `https://tiktok.com/@${displayTt.replace(/^@+/, '')}`;
                    const twHref = displayTw.startsWith('http')
                      ? displayTw
                      : `https://x.com/${displayTw.replace(/^@+/, '')}`;

                    return (
                      <>
                        {/* 2. Sígueme en Instagram */}
                        <div className="flex items-center gap-2.5 text-xs sm:text-[13px] leading-relaxed">
                          <svg className="w-4.5 h-4.5 text-pink-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                          </svg>
                          <span className="text-slate-500 font-medium">Sígueme en Instagram:</span>
                          <a 
                            href={igHref}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-pink-500/75 font-semibold hover:underline tracking-tight"
                          >
                            {displayIg}
                          </a>
                        </div>

                        {/* 3. Sígueme en TikTok */}
                        <div className="flex items-center gap-2.5 text-xs sm:text-[13px] leading-relaxed">
                          <svg className="w-4.5 h-4.5 text-black shrink-0" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.87-4.47V8.71a8.16 8.16 0 0 0 4.9 1.62v-3.64z"/>
                          </svg>
                          <span className="text-slate-500 font-medium">Sígueme en TikTok:</span>
                          <a 
                            href={ttHref}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-slate-600/85 font-semibold hover:underline tracking-tight"
                          >
                            {displayTt}
                          </a>
                        </div>

                        {/* 4. Sígueme en X / Twitter */}
                        <div className="flex items-center gap-2.5 text-xs sm:text-[13px] leading-relaxed">
                          <svg className="w-4 h-4 text-slate-500 shrink-0 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                          </svg>
                          <span className="text-slate-500 font-medium">Sígueme en X / Twitter:</span>
                          <a 
                            href={twHref}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-slate-600/85 font-semibold hover:underline tracking-tight"
                          >
                            {displayTw}
                          </a>
                        </div>
                      </>
                    );
                  })()}

                  {/* 5. Sponsoring: Comisión 10% activa */}
                  <div className="flex items-center gap-2.5 text-xs sm:text-[13px] leading-relaxed">
                    <Award className="w-4.5 h-4.5 text-amber-500/80 shrink-0" />
                    <span className="text-slate-500 font-medium">Sponsoring:</span>
                    <strong className="text-emerald-600/75 font-semibold tracking-tight">Comisión 10% activa</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ⌚ EXCLUSIVE LUXURY GOLD WATCH SHOWCASE & ANIMATION (EN EL PERFIL DE EMISOR Y RECEPTOR) */}
          <LuxuryWatchShowcase
            userId={userProfile.id}
            userName={userProfile.name}
            isOwnProfile={isOwnProfile}
            onOpenCelebrationModal={(gift) => setSelectedLuxuryWatchCelebration(gift)}
          />
        </div>
      </div>

      {/* 📅 DYNAMIC CALENDAR BOOKING SYSTEM POPUP MODAL (CONECTADA A GOOGLE CALENDAR) */}
      {showBookingSystem && (() => {
        const targetModelForCalendar = userProfile.role === 'model' 
          ? (currentModel || models[0]) 
          : (models.find(m => m.id === userProfile.patrocinadorId) || models[0]);

        if (targetModelForCalendar) {
          return (
            <div className="fixed inset-0 z-[110] flex items-start sm:items-center justify-center bg-slate-950/80 p-2 sm:p-4 animate-fade-in font-sans backdrop-blur-md overflow-y-auto">
              <div className="bg-white border border-indigo-200 rounded-3xl w-full max-w-4xl text-slate-900 shadow-2xl relative my-auto overflow-hidden">
                
                {/* Header connected notice */}
                <div className="bg-gradient-to-r from-[#4285F4] via-[#34A853] to-[#FBBC05] p-0.5" />
                <div className="bg-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white shrink-0">
                      <Calendar className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-emerald-500 text-white text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                          ● GOOGLE CALENDAR ACTIVO
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">Días y horas oficiales</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black uppercase tracking-wide font-display mt-0.5 text-white">
                        Agenda Oficial de @{targetModelForCalendar.username}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-slate-300 font-medium hidden md:inline">
                      Disponibilidad Sincronizada
                    </span>
                    <button
                      onClick={() => setShowBookingSystem(false)}
                      className="px-4 py-1.5 bg-rose-600/90 hover:bg-rose-700 text-white hover:text-white font-bold text-xs rounded-lg transition cursor-pointer border-0"
                    >
                      Ocultar Agenda
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-6 bg-slate-50 max-h-[82vh] overflow-y-auto text-left">
                  <ModelBookingSystem
                    model={targetModelForCalendar}
                    viewerUser={userProfile}
                    onSendMessage={onSendMessage}
                  />
                </div>

              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* 🤝 ACUERDO DE PATROCINIO SECCIÓN */}
      {(showAgreementForm || signedAgreements[userProfile.id]) && (
        <div className="mb-6 animate-fade-in">
          {signedAgreements[userProfile.id] ? (
            <div className="bg-gradient-to-r from-amber-500/10 to-indigo-500/10 border-2 border-amber-500/40 rounded-2xl p-5 space-y-3 text-left relative overflow-hidden bg-white shadow-xs">
              <div className="absolute top-2 right-4 rotate-12 text-amber-500/15 font-black text-3xl uppercase select-none pointer-events-none">
                FIRMADO
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-500" />
                <span className="text-xs font-black text-amber-600 uppercase tracking-widest block font-mono">
                  🤝 Acuerdo Contractual Sellado de Patrocinio
                </span>
              </div>
              <p className="text-slate-700 text-xs leading-normal font-medium">
                ¡Enhorabuena! Se ha establecido y sellado formalmente una alianza de patrocinio y co-branding con <strong>{userProfile.name}</strong>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs font-mono text-slate-800">
                <div>
                  <span className="text-[9px] text-slate-400 block uppercase font-bold">Empresa / Patrocinador</span>
                  <strong className="text-slate-800 font-bold">{signedAgreements[userProfile.id].company}</strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 block uppercase font-bold">Monto del Acuerdo</span>
                  <strong className="text-emerald-600 font-black">{Number(signedAgreements[userProfile.id].amount).toLocaleString()} €</strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 block uppercase font-bold">Campaña Elegida</span>
                  <strong className="text-indigo-600 font-medium">{signedAgreements[userProfile.id].campaign}</strong>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1.5 text-xs text-amber-600 font-semibold pl-1">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Firma Digital Sincronizada y Activa en Blockchain</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...signedAgreements };
                    delete updated[userProfile.id];
                    setSignedAgreements(updated);
                    localStorage.setItem('coll_signed_agreements', JSON.stringify(updated));
                  }}
                  className="text-[10px] text-red-600 hover:underline font-bold bg-transparent border-0 cursor-pointer p-1"
                >
                  Regenerar / Cancelar Acuerdo
                </button>
              </div>
            </div>
          ) : showAgreementForm ? (
            <div className="bg-slate-50 border-2 border-indigo-500/30 rounded-2xl p-5 space-y-4 text-left shadow-xs">
              <div className="border-b border-slate-150 pb-2">
                <strong className="text-sm font-bold text-slate-800 block font-display">📝 Registrar Acuerdo de Patrocinio Oficial</strong>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Crea una propuesta vinculante para asociar y patrocinar de manera oficial las marcas y colecciones con {userProfile.name}.
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="block text-slate-700 font-bold">Nombre de la Empresa o Marca para el Acuerdo:</label>
                  <input 
                    type="text"
                    value={agreementCompany}
                    onChange={(e) => setAgreementCompany(e.target.value)}
                    placeholder="Ej. Eco Builders, Creative Media, o tu marca"
                    className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-slate-700 font-bold">Bolsa de Patrocinio Propuesta (€):</label>
                  <select 
                    value={agreementAmount}
                    onChange={(e) => setAgreementAmount(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="5000">5.000 €</option>
                    <option value="15000">15.000 €</option>
                    <option value="25000">25.000 €</option>
                    <option value="50000">50.000 €</option>
                    <option value="100000">100.000 €</option>
                  </select>
                </div>

                <div className="col-span-1 md:col-span-2 space-y-1">
                  <label className="block text-slate-700 font-bold">Campaña / Línea de Diseño Promocional Asociada:</label>
                  <input 
                    type="text"
                    value={agreementCampaign}
                    onChange={(e) => setAgreementCampaign(e.target.value)}
                    placeholder="Ej. Colección Cápsula Internacional - Verano"
                    className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    if (!agreementCompany.trim()) {
                      alert('⚠️ Por favor escribe el nombre de la Empresa o Marca interesada.');
                      return;
                    }
                    const updated = {
                      ...signedAgreements,
                      [userProfile.id]: {
                        company: agreementCompany,
                        amount: agreementAmount,
                        campaign: agreementCampaign
                      }
                    };
                    setSignedAgreements(updated);
                    localStorage.setItem('coll_signed_agreements', JSON.stringify(updated));
                    setShowAgreementForm(false);
                  }}
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-center transition cursor-pointer"
                >
                  ✍️ Firmar Acuerdo de Patrocinio Oficial
                </button>
                <button
                  type="button"
                  onClick={() => setShowAgreementForm(false)}
                  className="py-2.5 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-center transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* 📹 HISTORIAL DE VÍDEOS SUBIDOS PARA MODELOS Y INVERSORES */}
      {showUploadedVideos && (
        <div className="mb-6 animate-fade-in">
          <UserUploadedVideos userProfile={userProfile} />
        </div>
      )}

      {/* 👥 FACEBOOK TWO-COLUMN PAGE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Facebook Intro Information and Photos */}
        <aside className="lg:col-span-12 space-y-6">
          
          {activeProfileOrWallTab === 'perfil' && (
            <>
              {/* Intro Information & Sponsored Companies Cards (ends with #10 ranking container from z.png) */}
              <div className="mb-6">
                <ProfileIntroAndSponsors
                  userProfile={userProfile}
                  bioText={bioText}
                  signedAgreements={signedAgreements}
                  onNavigateToTab={onNavigateToTab}
                  onOpenRanking={onOpenRanking}
                  models={models}
                  onSelectModel={(m) => onGoToModelProfile && onGoToModelProfile(m.id, m)}
                  friendsCount={socialFriendsList.length}
                />
              </div>

              {/* 📱 VISTA TABLET Y MÓVIL: Sugerencias de amistad (captura z.png) y los 3 anuncios de Salón de la Fama, Vídeos en Directo y Regalos Exclusivos (captura image.png) */}
              <div className="block lg:hidden space-y-4 mb-6" id="contenedor-sugerencias-anuncios-mobile-tablet">
                <ProfileIntroAndSponsors
                  hideIntro={true}
                  hideRanking={true}
                  isFriendSuggestions={true}
                  userProfile={userProfile}
                  onNavigateToTab={onNavigateToTab}
                  onOpenRanking={onOpenRanking}
                  models={models}
                  onSelectModel={(m) => onGoToModelProfile && onGoToModelProfile(m.id, m)}
                  friendsCount={socialFriendsList.length}
                />
              </div>

              {/* 🏆 CONTENIDO DE CAPTURA IMAGE.PNG: RONDAS Y PODIO TOP 100 DEBAJO DEL CONTENEDOR DEL RANKING DE Z.PNG */}
              <div className="space-y-4 mb-6" id="contenedor-podio-rondas-debajo-ranking">
                {/* 🎬 Llamada y Botón de Rondas de Financiación */}
                <div className="flex flex-col items-center justify-center text-center w-full px-4 pt-6 pb-4 sm:pt-8 sm:pb-6 space-y-4">
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 max-w-xl leading-relaxed">
                    ¿Quieres conocer nuestras Rondas de financiación Crowdfunding ? Únete a ellas y comienza a financiar tus proyectos.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateToTab) {
                        onNavigateToTab('sessions');
                      } else {
                        alert('Navegando a Rondas...');
                      }
                    }}
                    className="px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-800 rounded-2xl border border-slate-200 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition cursor-pointer select-none shadow-xs hover:shadow-md active:scale-[0.98] w-auto justify-center"
                  >
                    <span className="text-sm">🎬</span>
                    <span>IR A RONDAS</span>
                  </button>
                </div>

                {/* 🏆 PORTAL DE RANKING & PODIO ELITE (Capa externa de texto separada de la imagen para traducción automática limpia) */}
                <div className="overflow-hidden rounded-[32px] sm:rounded-3xl border-2 border-pink-400/60 text-white shadow-[0_12px_45px_rgba(236,72,153,0.35)] bg-[#261428] flex flex-col md:flex-row items-stretch min-h-[310px] sm:min-h-[330px] md:min-h-[350px]">
                  {/* Capa externa dedicada exclusivamente al texto (sin imagen debajo ni filtros que generen doble capa al traducir) */}
                  <div
                    translate="yes"
                    className="w-full md:w-[54%] bg-gradient-to-b md:bg-gradient-to-r from-[#261428] via-[#3A1B35] to-[#4B2043] p-6 sm:p-9 flex flex-col justify-center text-left space-y-4 shrink-0"
                  >
                    {/* Pills */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 bg-white text-slate-900 border border-white/60 text-[9.5px] font-mono font-black uppercase tracking-[0.16em] px-3.5 py-1.5 rounded-full shadow-md">
                        <span translate="no" aria-hidden="true">🏆</span>
                        <span>SALA DE LA FAMA</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 bg-pink-500 text-white border border-pink-300/50 text-[9.5px] font-mono font-black uppercase tracking-[0.16em] px-3.5 py-1.5 rounded-full shadow-md">
                        <span>GLOBAL ELITE</span>
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-2">
                      <h3 className="text-2xl sm:text-3xl font-serif font-black text-white tracking-wide leading-tight">
                        <span>Podio de Modelos </span>
                        <span className="text-pink-300 antialiased font-mono font-black uppercase text-2.5xl sm:text-3xl tracking-normal ml-1">
                          TOP 100
                        </span>
                      </h3>
                      <p className="text-xs sm:text-[12.5px] text-white/95 font-medium leading-relaxed max-w-md sm:max-w-lg">
                        Visualiza la élite internacional de creadores registrados en Fashion Finances. Desliza horizontalmente para explorar el ranking de 50 mujeres y 50 hombres que lideran las tendencias mundiales.
                      </p>
                    </div>

                    {/* Action Button */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenRanking) {
                            onOpenRanking();
                          } else {
                            const btn = document.getElementById('btn-victoria-secret-ranking') || document.getElementById('btn-victoria-secret-ranking-banner');
                            if (btn) btn.click();
                          }
                        }}
                        className="custom-bg bg-gradient-to-r from-[#FDFBF7] to-[#FFF8E7] hover:from-white hover:to-[#FFF3D6] text-slate-950 rounded-2xl border-2 border-[#D3B470] shadow-[0_4px_20px_rgba(211,180,112,0.4)] hover:shadow-[0_8px_25px_rgba(211,180,112,0.6)] transition-all duration-300 flex items-center justify-center py-2.5 px-6 gap-0 shrink-0 cursor-pointer group active:scale-[0.98] h-fit"
                        title="Explorar el Podio de Modelos TOP 100"
                      >
                        <div className="flex items-center justify-center transition-transform duration-500 group-hover:scale-110">
                          {userProfile?.gender === 'male' ? (
                            <RoyalMaleCrown imgClassName="w-8 h-6.5 object-contain" />
                          ) : (
                            <RoyalFemaleCrown imgClassName="w-8 h-6.5 object-contain" />
                          )}
                        </div>
                        <div className="h-5 w-[1px] bg-[#D3B470]/60 mx-3" />
                        <span className="font-serif text-xs font-black text-[#967838] tracking-[0.18em]">
                          RANKING
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Contenedor puro exclusivo de la imagen (sin texto encima) */}
                  <div className="relative w-full md:w-[46%] min-h-[220px] md:min-h-full overflow-hidden bg-[#ff2ea6]">
                    <img
                      src="/assets/aistudio/runway_model_clean.webp"
                      alt="Victoria's Secret Angel Wings Runway"
                      className="w-full h-full object-cover object-[76%_16%] block transition-transform duration-700 hover:scale-[1.02]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#4B2043] to-transparent hidden md:block pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#4B2043] to-transparent md:hidden pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* 💼 SECCIÓN DE CONTRATACIÓN (Visible para perfiles de usuarios y modelos) */}
              {userProfile.role !== 'visitor' && (
                <div className="bg-gradient-to-b from-[#FFF5F8] via-[#FFF9FA] to-white border border-[#FBCFE8] text-[#171717] rounded-3xl p-5 sm:p-7 space-y-5 shadow-[0_4px_24px_rgba(244,114,182,0.10)] relative overflow-hidden select-none">
              
              <div className="flex items-center justify-between border-b border-[#FCE7F3] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 bg-[#FDF2F8] rounded-md text-[#DB2777] border border-[#F472B6]/40 text-[10px] font-mono font-black uppercase tracking-wider shadow-3xs">
                    B2B
                  </span>
                  <h3 className="text-xs sm:text-[13px] font-bold text-slate-700 uppercase tracking-wider font-sans">
                    Contratación de modelo y partnerships
                  </h3>
                </div>
                {canViewAndRespondHiringOffers && profileReceivedOffers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setContractsPortalTab('inbox');
                      setShowContractsModal(true);
                    }}
                    className="custom-bg inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-rose-500 transition shadow-2xs"
                  >
                    <span>Ofertas</span>
                    <span className="bg-white text-rose-600 px-1.5 py-0.2 rounded-full font-mono text-[9.5px]">
                      {profilePendingOffersCount > 0 ? `${profilePendingOffersCount} nuevas` : profileReceivedOffers.length}
                    </span>
                  </button>
                )}
              </div>

              {isEditingCommercial ? (
                <div className="space-y-4 text-xs bg-white/90 border border-[#FBCFE8] p-4 rounded-2xl shadow-3xs">
                  <div className="space-y-1 text-left">
                    <label className="text-[10px] uppercase font-bold text-[#831843] block font-mono">Email Profesional:</label>
                    <input
                      type="email"
                      value={tempProfEmail}
                      onChange={(e) => setTempProfEmail(e.target.value)}
                      className="w-full bg-white border border-[#FBCFE8] rounded-xl p-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#EC4899] font-mono"
                    />
                  </div>
                  <div className="space-y-1 text-left">
                    <label className="text-[10px] uppercase font-bold text-[#831843] block font-mono">Ciudad / Base:</label>
                    <input
                      type="text"
                      value={tempProfCity}
                      onChange={(e) => setTempProfCity(e.target.value)}
                      className="w-full bg-white border border-[#FBCFE8] rounded-xl p-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#EC4899]"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setProfEmail(tempProfEmail);
                      setProfCity(tempProfCity);
                      localStorage.setItem(`prof_email_${userProfile.id}`, tempProfEmail);
                      localStorage.setItem(`prof_city_${userProfile.id}`, tempProfCity);
                      setIsEditingCommercial(false);
                      alert('✨ ¡Información de perfil comercial guardada correctamente!');
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:from-[#DB2777] hover:to-[#E11D48] text-white font-bold rounded-xl text-xs transition cursor-pointer border-0 shadow-xs active:scale-[0.99]"
                  >
                    Guardar Perfil Comercial
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-left">
                    {/* Fondo Rosa Perla y blanco */}
                    <div className="bg-gradient-to-b from-[#FFF0F5] via-[#FFF7FA] to-white border border-[#F9A8D4]/60 rounded-2xl p-6 text-center space-y-4 shadow-[0_4px_20px_rgba(244,114,182,0.12)] mb-3.5 relative overflow-hidden">
                      {/* Subtle pearlescent glow effect */}
                      <div className="absolute -top-12 -right-12 w-36 h-36 bg-pink-200/30 rounded-full blur-2xl pointer-events-none" />
                      <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-rose-100/40 rounded-full blur-2xl pointer-events-none" />

                      <div className="relative z-10 space-y-1.5">
                        <h4 className="font-bold text-[#831843] text-sm sm:text-base tracking-tight font-sans">
                          Catálogo de Modalidades de Contratación
                        </h4>
                        <p className="text-xs text-[#9d174d]/85 max-w-md mx-auto leading-relaxed font-medium">
                          Cualquier usuario puede consultar los 15 servicios y enviar una oferta directa para contratarte o responder a las propuestas recibidas.
                        </p>
                      </div>

                      <div className="relative z-10 flex flex-wrap justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setContractsPortalTab('catalog');
                            setShowContractsModal(true);
                          }}
                          className="custom-bg px-5 py-2.5 bg-white hover:bg-gradient-to-r hover:from-[#EC4899] hover:to-[#F43F5E] hover:text-white text-[#9d174d] font-bold text-xs tracking-wider rounded-xl transition-all duration-200 cursor-pointer border border-[#F9A8D4] hover:border-transparent shadow-sm hover:shadow-md inline-flex items-center justify-center gap-2.5 active:scale-[0.99] group"
                        >
                          <FileText className="w-4 h-4 text-[#EC4899] group-hover:text-white transition-colors" />
                          <span className="font-bold tracking-wide text-xs">Ver opciones de contratación</span>
                        </button>

                        {canViewAndRespondHiringOffers && (
                          <button
                            type="button"
                            onClick={() => {
                              setContractsPortalTab('inbox');
                              setShowContractsModal(true);
                            }}
                            className="custom-bg px-5 py-2.5 bg-gradient-to-r from-[#ff2d85] to-rose-500 hover:brightness-105 text-white font-bold text-xs tracking-wider rounded-xl transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md inline-flex items-center justify-center gap-2 active:scale-[0.99]"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="font-bold tracking-wide text-xs">
                              {profilePendingOffersCount > 0
                                ? `Ver y responder ofertas (${profilePendingOffersCount})`
                                : 'Ver y responder ofertas'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 📋 LUXURIOUS PORTAL DE OPCIONES DE CONTRATACIÓN OVERLAY PAGE */}
                  <CorporateHiringPortalModal
                    isOpen={showContractsModal}
                    onClose={() => setShowContractsModal(false)}
                    initialTab={contractsPortalTab}
                    targetUser={{
                      id: userProfile.id,
                      name: userProfile.name,
                      username: userProfile.username,
                      avatar: userProfile.avatar,
                    }}
                    currentUser={realLoggedInUser}
                    isOwnProfile={isOwnProfile}
                    canManageOffers={canViewAndRespondHiringOffers}
                  />
                </>
              )}
            </div>
          )}

            {/* 💎 HIGHLY POLISHED SERVICES HIRING MODAL */}
            {selectedService === "Apariciones en los resultados finales" && (
              <div className="fixed inset-0 z-[150] flex items-start sm:items-center justify-center bg-slate-950/80 p-2 sm:p-4 animate-fade-in font-sans backdrop-blur-xs overflow-y-auto">
                <div className="bg-white border border-pink-100 rounded-3xl w-full max-w-4xl p-5 sm:p-8 text-slate-900 space-y-6 shadow-2xl relative my-auto max-h-[92vh] sm:max-h-[94vh] overflow-y-auto">
                  
                  {/* Close button */}
                  <button 
                    onClick={() => {
                      setSelectedService(null);
                      setNewSponsorName('');
                      setNewSponsorSector('');
                      setNewSponsorLogoUrl(null);
                      setNewSponsorLogoFilename(null);
                    }}
                    className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition cursor-pointer border-0 shadow-3xs"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Header */}
                  <div className="text-center space-y-2 border-b border-pink-100 pb-5">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-tr from-amber-500 to-rose-500 rounded-2xl text-white shadow-md">
                      <Award className="w-6 h-6 animate-pulse" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-950 leading-tight uppercase font-display tracking-wide">
                      Sponsors en Resultados Finales 👑
                    </h3>
                    <p className="text-xs text-rose-550 font-mono font-bold uppercase tracking-widest block font-extrabold">
                      Model Sponsorship Management & Podium Assignment
                    </p>
                    <p className="text-xs text-slate-500 max-w-xl mx-auto leading-relaxed pt-1">
                      Las empresas patrocinan tu carrera aportando fondos. Puedes configurar qué marca aparecerá en la gala de resultados finales de entre tus acuerdos comerciales firmados.
                    </p>
                    <div className="max-w-md mx-auto mt-3 text-left">
                      <div className="bg-gradient-to-r from-rose-50/50 to-pink-50/30 border border-pink-100 rounded-xl p-3.5 text-[11px] leading-relaxed shadow-4xs">
                        <span className="font-extrabold text-rose-800 flex items-center gap-1 mb-1">
                          <span>🏆</span> MARCA PATROCINADORA DE LA SESIÓN
                        </span>
                        Para que aparezca un logotipo en el pódium y gala de resultados finales de la sesión, selecciona una única marca habilitada de tus contratos en vigor. Puedes cambiar la marca activa en cualquier momento.
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                    
                    {/* COL 1: CONTRATACIÓN CORPORATIVA */}
                    <div className="space-y-4 bg-slate-50/70 border border-slate-100/80 p-5 rounded-2xl shadow-3xs">
                      <div className="border-b border-pink-100/50 pb-2">
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono">
                          SECCIÓN EMPRESAS
                        </span>
                        <h4 className="text-sm font-black text-slate-900">
                          Firmar Nuevo Contrato de Patrocinio
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Las marcas interesadas pueden contratarte cargando sus fondos simulados y su logotipo oficial.
                        </p>
                      </div>

                        <div className="space-y-4 text-left">
                          {/* Nombre Empresa */}
                          <div className="space-y-1 relative">
                            <label className="text-[10px] uppercase font-bold text-[#ff2d85] block font-mono">Busca tu empresa:</label>
                            <div className="relative">
                              <input
                                type="text"
                                value={newSponsorName}
                                onChange={(e) => {
                                  const term = e.target.value;
                                  setNewSponsorName(term);
                                  setShowStoreDropdown(true);
                                  
                                  const exactMatch = allAvailableStores.find(st => st.name.toLowerCase() === term.toLowerCase().trim());
                                  if (exactMatch) {
                                    setNewSponsorSector(exactMatch.sector);
                                  }
                                }}
                                onFocus={() => setShowStoreDropdown(true)}
                                onBlur={() => setShowStoreDropdown(false)}
                                placeholder="Busca tu empresa"
                                className="w-full bg-white border border-rose-400 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-400/50 font-semibold"
                              />
                              {showStoreDropdown && (
                                <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                                  {filteredStores.length === 0 ? (
                                    <div className="p-3 text-center text-xs text-slate-400">
                                      No se encontraron empresas. ¡Puedes escribir un nombre libre para crearla!
                                    </div>
                                  ) : (
                                    filteredStores.map((store, sIdx) => {
                                      const logoInfo = getBrandLogoInfo(store.name);
                                      return (
                                        <button
                                          key={sIdx}
                                          type="button"
                                          onMouseDown={(e) => {
                                            e.preventDefault(); // Prevents input from losing focus immediately before select
                                            setNewSponsorName(store.name);
                                            setNewSponsorSector(store.sector);
                                            setShowStoreDropdown(false);
                                          }}
                                          className="w-full text-left px-3 py-2.5 hover:bg-rose-50/40 flex items-center gap-3 transition cursor-pointer border-0 bg-transparent focus:outline-none"
                                        >
                                          <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[8.5px] uppercase tracking-wider font-extrabold shadow-4xs ${logoInfo.style}`}>
                                            {logoInfo.initials}
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-slate-900 truncate">{store.name}</p>
                                            <p className="text-[10px] text-slate-400 truncate">{store.sector}</p>
                                          </div>
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Sector / Categoría */}
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Sector o Categoría de Moda:</label>
                            <input
                              type="text"
                              value={newSponsorSector}
                              onChange={(e) => setNewSponsorSector(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none font-medium"
                              placeholder="Ej: Costura Suprema 🇮🇹"
                            />
                          </div>

                          {/* Oferta económica */}
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Presupuesto de Contratación (€):</label>
                            <select
                              value={newSponsorBudget}
                              onChange={(e) => setNewSponsorBudget(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none cursor-pointer font-medium"
                            >
                              <option value="15000">15.000 € (Patrocinio Plata Estándar)</option>
                              <option value="25050">25.000 € (Patrocinio Oro Preferencial)</option>
                              <option value="35000">35.000 € (Sponsorship Diamante Platino)</option>
                              <option value="50000">50.000 € (Sponsorship Titán Máximo)</option>
                              <option value="75000">75.000 € (Alianza Global de Lujo)</option>
                            </select>
                          </div>

                          {/* Fechas de vigencia del patrocinio */}
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Fecha de Inicio:</label>
                              <input
                                type="date"
                                value={newSponsorStartDate}
                                onChange={(e) => setNewSponsorStartDate(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-400 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Fecha de Vencimiento:</label>
                              <input
                                type="date"
                                value={newSponsorEndDate}
                                onChange={(e) => setNewSponsorEndDate(e.target.value)}
                                className="w-full bg-white border border-rose-400 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Bloque de Propuesta de Patrocinio */}
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Propuesta de Patrocinio & Visión Comercial:</label>
                            <textarea
                              value={newSponsorProposalText}
                              onChange={(e) => setNewSponsorProposalText(e.target.value)}
                              rows={3}
                              className="w-full bg-white border border-slate-200 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none transition-all resize-none"
                              placeholder="Ej: Visibilidad優先, desfile otoño-invierno, etc."
                            />
                          </div>

                          {/* Logo upload dropzone */}
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-bold text-slate-600 block font-mono">Subir Logotipo Oficial de la Marca:</label>
                            <div
                              onDragOver={handleDragOver}
                              onDragLeave={handleDragLeave}
                              onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                                  const file = e.dataTransfer.files[0];
                                  const reader = new FileReader();
                                  reader.onload = (ev) => {
                                    setNewSponsorLogoUrl(ev.target?.result as string);
                                    setNewSponsorLogoFilename(file.name);
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition relative flex flex-col justify-center items-center gap-1.5 ${
                                isDragging ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 hover:border-slate-350 bg-white'
                              }`}
                              onClick={() => {
                                document.getElementById('hidden-sponsor-logo-input')?.click();
                              }}
                            >
                              <input
                                type="file"
                                id="hidden-sponsor-logo-input"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files.length > 0) {
                                    const file = e.target.files[0];
                                    const reader = new FileReader();
                                    reader.onload = (ev) => {
                                      setNewSponsorLogoUrl(ev.target?.result as string);
                                      setNewSponsorLogoFilename(file.name);
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                              {newSponsorLogoUrl ? (
                                <div className="space-y-1.5 flex flex-col items-center">
                                  <div className="relative">
                                    <img src={newSponsorLogoUrl || undefined} alt="Logo Preview" className="w-14 h-14 rounded-full object-cover shadow-xs border border-pink-100" />
                                    <span className="text-[9px] font-mono text-[#ff2d85] mt-1 block max-w-[120px] truncate">{newSponsorLogoFilename || 'logo_cargado.png'}</span>
                                  </div>
                                  <span className="text-[8.5px] uppercase font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">Click para Cambiar</span>
                                </div>
                              ) : (
                                <>
                                  <Upload className="w-6 h-6 text-slate-400" />
                                  <div className="text-[10px] text-slate-600">
                                    <span className="font-extrabold text-[#ff2d85]">Arrastra tu logotipo</span> o haz click para buscar
                                  </div>
                                  <span className="text-[8px] text-slate-400 block">Formatos recomendados: PNG transparente o SVG</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Exclusivity Toggle */}
                          <div className="flex items-start gap-2 p-3 bg-amber-50/40 border border-amber-200/40 rounded-xl">
                            <input
                              type="checkbox"
                              id="sponsor-exclusivity-checkbox"
                              checked={newSponsorExclusivity}
                              onChange={(e) => setNewSponsorExclusivity(e.target.checked)}
                              className="w-4 h-4 mt-0.5 rounded text-amber-500 focus:ring-amber-400 border-slate-300 accent-amber-500 cursor-pointer"
                            />
                            <label htmlFor="sponsor-exclusivity-checkbox" className="text-[11px] text-slate-700 font-extrabold cursor-pointer select-none">
                              🌟 Contrato en Exclusividad Comercial
                              <span className="block text-[9px] font-medium text-slate-500 mt-0.5 leading-normal font-sans">
                                Si firmas este contrato en exclusividad, esta marca representará tu único sponsor en el pódium de resultados de la gala, cancelando la visualización del resto.
                              </span>
                            </label>
                          </div>

                          {/* Submit sponsor button */}
                          <button
                            onClick={() => {
                              if (!newSponsorName.trim()) {
                                alert('Por favor, indica el nombre de la empresa contratante.');
                                return;
                              }
                              if (!newSponsorSector.trim()) {
                                alert('Por favor, indica el sector o categoría de la firma.');
                                return;
                              }

                              const logoInfo = getBrandLogoInfo(newSponsorName);

                              // Automatically deselect all other sponsors since only one can be active at a time
                              const nextSponsorsList = modelSponsors.map(s => {
                                return { ...s, isSelectedForResults: false, hasExclusivity: false };
                              });

                              const newSpon = {
                                id: 's-' + Date.now(),
                                name: newSponsorName,
                                amount: Number(newSponsorBudget),
                                logoUrl: newSponsorLogoUrl,
                                logoInitials: logoInfo.initials,
                                logoStyle: logoInfo.style,
                                sector: newSponsorSector,
                                isSelectedForResults: true, // Auto selected as the only one
                                hasExclusivity: true, // Mark as exclusive so the results podium renders with a premium border
                                hiredDate: new Date().toISOString().split('T')[0],
                                startDate: newSponsorStartDate,
                                endDate: newSponsorEndDate,
                                proposalDescription: newSponsorProposalText || 'Propuesta estándar de patrocinio para visualización de marca en resultados.'
                              };

                              const nextList = [...nextSponsorsList, newSpon];
                              setModelSponsors(nextList);
                              localStorage.setItem(`model_sponsors_${userProfile.id}`, JSON.stringify(nextList));

                              alert(`¡Contrato de patrocinio firmado con éxito! ${newSponsorName} se ha unido formalmente a sus representantes oficiales con un presupuesto de ${Number(newSponsorBudget).toLocaleString()} €. ¡Se ha establecido como la marca patrocinadora activa de la sesión!`);

                              setNewSponsorName('');
                              setNewSponsorSector('');
                              setNewSponsorLogoUrl(null);
                              setNewSponsorLogoFilename(null);
                              setNewSponsorExclusivity(false);
                              setNewSponsorStartDate(new Date().toISOString().split('T')[0]);
                              const df = new Date();
                              df.setMonth(df.getMonth() + 6);
                              setNewSponsorEndDate(df.toISOString().split('T')[0]);
                              setNewSponsorProposalText('Alianza estratégica B2B para visualización preferente de logotipo en la gala de resultados finales, pasarelas de alta costura e integración de branding digital multisensorial de alto impacto en todas nuestras redes sociales asociadas.');

                              if (onUpdateProfile) {
                                onUpdateProfile({
                                  ...userProfile,
                                  bio: bioText
                                });
                              }
                            }}
                            className="w-full py-3 bg-gradient-to-r from-rose-500 to-[#ff2d85] hover:brightness-[1.04] text-white font-black text-xs rounded-xl transition cursor-pointer border-0 shadow-md active:scale-98"
                          >
                            Firmar Contrato de Patrocinio Seguro B2B
                          </button>
                        </div>
                    </div>

                    {/* COL 2: GESTIÓN DE PATROCINADORES Y RESULTADOS FINALES */}
                    <div className="space-y-4">
                      <div className="border-b border-pink-100 pb-2">
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono font-bold">
                          PANEL DEL MODELO (GUSTOS DE MARCA)
                        </span>
                        <h4 className="text-sm font-black text-slate-900">
                          Gestión de Patrocinadores Oficiales
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Elige qué marcas aparecerán en los resultados finales del pódium de gala. Si marcas un contrato con <strong>exclusividad</strong>, solo aparecerá esa marca única.
                        </p>
                      </div>

                      {/* Counter progress */}
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono font-bold">Marcas en Red</span>
                        <span className="text-sm font-mono font-black text-slate-800 block mt-0.5">
                          {modelSponsors.length} Patrocinadores
                        </span>
                      </div>

                    {/* List of active sponsors */}
                      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                        {modelSponsors.length === 0 ? (
                          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
                            No tienes patrocinadores actualmente. Completa la firma de un contrato B2B en el panel de la izquierda para comenzar.
                          </div>
                        ) : (
                          modelSponsors.map((sponsor) => {
                            const isExclusive = !!sponsor.hasExclusivity;
                            const isSelected = !!sponsor.isSelectedForResults;
                            
                            return (
                              <div 
                                key={sponsor.id} 
                                className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ${
                                  isExclusive
                                    ? "border-amber-300 bg-amber-50/20 hover:bg-amber-50/30 shadow-xs ring-1 ring-amber-250/30"
                                    : isSelected 
                                      ? "border-emerald-200 bg-emerald-50/10 hover:bg-emerald-50/20 shadow-4xs ring-1 ring-emerald-100/50" 
                                      : "border-slate-100 bg-white hover:border-slate-200 shadow-4xs"
                                }`}
                              >
                                  {/* Left: Logo + Brand Info */}
                                  <div className="flex items-center gap-3 min-w-0 flex-1 max-w-full">
                                    {sponsor.logoUrl ? (
                                      <img 
                                        src={sponsor.logoUrl} 
                                        className={`w-11 h-11 rounded-full object-cover border shadow-3xs cursor-pointer hover:ring-2 transition-all shrink-0 aspect-square ${
                                          isExclusive ? "border-amber-400 hover:ring-amber-400" : "border-slate-200 hover:ring-rose-450"
                                        }`} 
                                        onClick={() => setSelectedContractDetail(sponsor)}
                                        title="Ver Detalle de Patrocinio"
                                      />
                                    ) : (
                                      <div 
                                        className={`w-11 h-11 rounded-full flex items-center justify-center text-center text-[10px] uppercase tracking-wider font-extrabold shadow-4xs cursor-pointer hover:ring-2 transition-all shrink-0 aspect-square ${
                                          isExclusive 
                                            ? "bg-gradient-to-tr from-amber-500 to-yellow-500 text-slate-950 border-2 border-amber-300 hover:ring-amber-400"
                                            : sponsor.logoStyle || "bg-rose-50 text-rose-600 border border-pink-100 hover:ring-rose-450"
                                        }`}
                                        onClick={() => setSelectedContractDetail(sponsor)}
                                        title="Ver Detalle de Patrocinio"
                                      >
                                        {sponsor.logoInitials || sponsor.name.substring(0, 3)}
                                      </div>
                                    )}
                                    <div className="min-w-0 text-left flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h5 
                                          className="font-extrabold text-[12.5px] text-slate-900 truncate cursor-pointer hover:text-rose-600 transition"
                                          onClick={() => setSelectedContractDetail(sponsor)}
                                          title="Ver Detalle de Patrocinio"
                                        >
                                          {sponsor.name}
                                        </h5>
                                        {isSelected ? (
                                          <span className="px-1.5 py-0.5 bg-emerald-500 text-white text-[8px] font-black uppercase rounded-md tracking-wider shadow-4xs flex items-center gap-0.5 whitespace-nowrap shrink-0">
                                            ✓ Activo
                                          </span>
                                        ) : null}
                                      </div>
                                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                                        <span className="text-[9.5px] text-slate-400 block truncate uppercase font-semibold leading-none">{sponsor.sector}</span>
                                        <span className="text-[8.5px] text-rose-500 font-mono font-bold bg-rose-50 px-1.5 rounded hover:bg-rose-100 transition cursor-pointer whitespace-nowrap shrink-0" onClick={() => setSelectedContractDetail(sponsor)}>📄 Contrato</span>
                                      </div>
                                      <span className="text-[10.5px] text-slate-700 font-extrabold font-mono inline-block block leading-tight mt-1.5">
                                        € {Number(sponsor.amount).toLocaleString()}
                                      </span>
                                    </div>
                                  </div>
                                  
                                  {/* Right: Actions */}
                                <div className="flex items-center gap-2 shrink-0 justify-end w-full sm:w-auto mt-2 sm:mt-0 flex-wrap">

                                  {/* Active Session Selector */}
                                  <button 
                                    onClick={() => {
                                      const willBeSelected = !sponsor.isSelectedForResults;
                                      
                                      if (willBeSelected) {
                                        // Enforce SINGLE brand selection: make this the ONLY enabled/exclusive brand!
                                        const next = modelSponsors.map(s => {
                                          const match = s.id === sponsor.id;
                                          return {
                                            ...s,
                                            isSelectedForResults: match,
                                            hasExclusivity: match // Both selected and exclusive so it is highlighted in the final results!
                                          };
                                        });
                                        
                                        setModelSponsors(next);
                                        localStorage.setItem(`model_sponsors_${userProfile.id}`, JSON.stringify(next));
                                      } else {
                                        // Deselecting brand
                                        const next = modelSponsors.map(s => {
                                          if (s.id === sponsor.id) {
                                            return {
                                              ...s,
                                              isSelectedForResults: false,
                                              hasExclusivity: false
                                            };
                                          }
                                          return s;
                                        });
                                        
                                        setModelSponsors(next);
                                        localStorage.setItem(`model_sponsors_${userProfile.id}`, JSON.stringify(next));
                                      }

                                      if (onUpdateProfile) {
                                        onUpdateProfile({
                                          ...userProfile,
                                          bio: bioText
                                        });
                                      }
                                    }}
                                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase transition cursor-pointer border flex items-center gap-1.5 focus:outline-none whitespace-nowrap shrink-0 ${
                                      isSelected 
                                        ? 'bg-rose-50 border-rose-200 text-[#ff2d85] hover:bg-rose-100 shadow-3xs ring-1 ring-rose-200' 
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-4xs'
                                    }`}
                                    title="Habilitar esta marca como el Sponsor Oficial para la gala de resultados finales"
                                  >
                                    {isSelected ? (
                                      <>
                                        <Check className="w-3 h-3 text-[#ff2d85] stroke-[3] shrink-0" />
                                        <span className="whitespace-nowrap">Sponsor Activo</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3 h-3 shrink-0" />
                                        <span className="whitespace-nowrap">Activar</span>
                                      </>
                                    )}
                                  </button>

<button
                                    onClick={() => {
                                      if (window.confirm(`¿Seguro que deseas rescindir el contrato y eliminar el patrocinio comercial de ${sponsor.name}?`)) {
                                        const next = modelSponsors.filter(s => s.id !== sponsor.id);
                                        setModelSponsors(next);
                                        localStorage.setItem(`model_sponsors_${userProfile.id}`, JSON.stringify(next));

                                        if (onUpdateProfile) {
                                          onUpdateProfile({
                                            ...userProfile,
                                            bio: bioText
                                          });
                                        }
                                      }
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition cursor-pointer border-0 shrink-0"
                                    title="Rescindir Patrocinio Comercial"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                  </div>

                  {isOwnProfile && (() => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    
                    // 1. Presentes (Activos hoy): start <= today <= end
                    const presentSponsors = modelSponsors.filter(s => {
                      const start = s.startDate || s.hiredDate || '2026-01-01';
                      const end = s.endDate || '2029-12-31';
                      return start <= todayStr && todayStr <= end;
                    });

                    // 2. Vigentes (Firmados pero para vigencia futura): start > today
                    const upcomingSponsors = modelSponsors.filter(s => {
                      const start = s.startDate || s.hiredDate || '2026-01-01';
                      return start > todayStr;
                    });

                    // 3. Pasados y Expirados (Finalizados): end < today
                    const pastSponsors = modelSponsors.filter(s => {
                      const end = s.endDate;
                      return end && todayStr > end;
                    });

                    const totalAccumulatedEarnings = modelSponsors.reduce((acc, curr) => acc + curr.amount, 0);

                    return (
                      <div className="border-t border-slate-200 pt-6 mt-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pink-100 pb-3">
                          <div className="text-left">
                            <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                              <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                              HISTORIAL PRIVADO DE ACUERDOS DE PATROCINIO (VISTA DEL MODELO)
                            </span>
                            <h4 className="text-sm font-black text-slate-900 mt-1 flex items-center gap-1.5">
                              📄 Acuerdos Firmados por Bloques de Vigencia
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Historial confidencial segmentado. Solo tú como modelo titular puedes visualizar este registro y tus ganancias estimadas por acuerdo.
                            </p>
                          </div>
                          <div className="bg-rose-50 border border-rose-100 rounded-2xl px-3.5 py-2 text-right shrink-0">
                            <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Total Acumulado</span>
                            <span className="text-sm font-mono font-black text-[#ff2d85] block mt-0.5">
                              € {totalAccumulatedEarnings.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                          
                          {/* BLOCK 1: PRESENT AGREEMENTS (PRESENTES) */}
                          <div className="space-y-3 bg-rose-50/20 p-3 rounded-2xl border border-rose-100/40">
                            <div className="flex items-center justify-between border-b border-rose-100 pb-1.5">
                              <span className="text-[11px] font-extrabold text-[#ff2d85] uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2d85] animate-ping" /> Presentes hoy ({presentSponsors.length})
                              </span>
                              <span className="text-[9px] font-mono font-black text-[#ff2d85] bg-rose-100 px-1.5 py-0.2 rounded-full">PRESENTE</span>
                            </div>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                              {presentSponsors.length === 0 ? (
                                <div className="text-center py-8 text-xs text-slate-450 bg-white rounded-xl border border-dashed border-slate-200">
                                  No hay acuerdos activos en el día de hoy.
                                </div>
                              ) : (
                                presentSponsors.map(sponsor => {
                                  const start = sponsor.startDate || sponsor.hiredDate || '2026-06-18';
                                  const end = sponsor.endDate || '2027-06-18';
                                  return (
                                    <div key={sponsor.id} className="bg-white border-2 border-[#ff2d85]/20 rounded-xl p-3 hover:border-[#ff2d85]/50 hover:shadow-4xs transition-all text-left relative overflow-hidden group">
                                      <div className="absolute top-0 right-0 bg-[#ff2d85] text-white text-[7px] font-black uppercase px-2 py-0.5 rounded-bl-lg tracking-wider">
                                        Activo
                                      </div>
                                      <div className="flex items-center justify-between gap-3 pt-1">
                                        <div className="flex items-center gap-2">
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${sponsor.logoStyle || 'bg-slate-100'}`}>
                                            {sponsor.logoInitials}
                                          </div>
                                          <div className="min-w-0">
                                            <h5 className="font-extrabold text-[12px] text-slate-900 leading-tight truncate">{sponsor.name}</h5>
                                            <span className="text-[8.5px] text-slate-400 uppercase font-semibold block mt-0.5">{sponsor.sector}</span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="mt-2 text-left">
                                        <span className="text-[12px] font-mono font-black text-[#ff2d85]">€ {sponsor.amount.toLocaleString()}</span>
                                      </div>
                                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-0.5 text-[9px] font-mono text-slate-500">
                                        <span>Fecha Inicio: <strong className="text-slate-700 font-extrabold">{start}</strong></span>
                                        <span>Vencimiento: <strong className="text-slate-700 font-extrabold">{end}</strong></span>
                                      </div>
                                      <p className="text-[10px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2 mt-2 leading-relaxed font-sans italic">
                                        &ldquo;{sponsor.proposalDescription || 'Acuerdo estándar de patrocinio comercial.'}&rdquo;
                                      </p>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>

                          {/* BLOCK 2: FUTURE AGREEMENTS (VIGENTES) */}
                          <div className="space-y-3 bg-emerald-50/20 p-3 rounded-2xl border border-emerald-100/40">
                            <div className="flex items-center justify-between border-b border-emerald-100 pb-1.5">
                              <span className="text-[11px] font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Vigentes Futuros ({upcomingSponsors.length})
                              </span>
                              <span className="text-[9px] font-mono font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-full">FIRMADO</span>
                            </div>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                              {upcomingSponsors.length === 0 ? (
                                <div className="text-center py-8 text-xs text-slate-450 bg-white rounded-xl border border-dashed border-slate-200">
                                  No hay acuerdos futuros firmados.
                                </div>
                              ) : (
                                upcomingSponsors.map(sponsor => {
                                  const start = sponsor.startDate || sponsor.hiredDate || '2026-12-01';
                                  const end = sponsor.endDate || '2027-12-01';
                                  return (
                                    <div key={sponsor.id} className="bg-white border border-emerald-100 rounded-xl p-3 hover:border-emerald-300 hover:shadow-4xs transition-all text-left relative overflow-hidden">
                                      <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[7px] font-black uppercase px-2 py-0.5 rounded-bl-lg tracking-wider">
                                        Vigente Próximo
                                      </div>
                                      <div className="flex items-center justify-between gap-3 pt-1">
                                        <div className="flex items-center gap-2">
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${sponsor.logoStyle || 'bg-slate-100'}`}>
                                            {sponsor.logoInitials}
                                          </div>
                                          <div className="min-w-0">
                                            <h5 className="font-extrabold text-[12px] text-slate-900 leading-tight truncate">{sponsor.name}</h5>
                                            <span className="text-[8.5px] text-slate-400 uppercase font-semibold block mt-0.5">{sponsor.sector}</span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="mt-2 text-left">
                                        <span className="text-[12px] font-mono font-black text-emerald-700">€ {sponsor.amount.toLocaleString()}</span>
                                      </div>
                                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-0.5 text-[9px] font-mono text-slate-500">
                                        <span>Fecha Inicio: <strong className="text-slate-700 font-extrabold">{start}</strong></span>
                                        <span>Vencimiento: <strong className="text-slate-700 font-extrabold">{end}</strong></span>
                                      </div>
                                      <p className="text-[10px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2 mt-2 leading-relaxed font-sans italic">
                                        &ldquo;{sponsor.proposalDescription || 'Acuerdo de patrocinio comercial firmado para vigencia futura.'}&rdquo;
                                      </p>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>

                          {/* BLOCK 3: PAST AGREEMENTS (FINALIZADOS) */}
                          <div className="space-y-3 bg-slate-50/40 p-3 rounded-2xl border border-slate-200/50">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                              <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" /> Finalizados Pasados ({pastSponsors.length})
                              </span>
                              <span className="text-[9px] font-mono font-black text-slate-600 bg-slate-200 px-1.5 py-0.2 rounded-full">CONCLUIDO</span>
                            </div>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                              {pastSponsors.length === 0 ? (
                                <div className="text-center py-8 text-xs text-slate-450 bg-white rounded-xl border border-dashed border-slate-200">
                                  No hay acuerdos históricos finalizados.
                                </div>
                              ) : (
                                pastSponsors.map(sponsor => {
                                  const start = sponsor.startDate || sponsor.hiredDate || '2025-01-01';
                                  const end = sponsor.endDate || '2025-12-31';
                                  return (
                                    <div key={sponsor.id} className="bg-white/60 border border-slate-200 rounded-xl p-3 hover:border-slate-300 transition-all text-left relative overflow-hidden opacity-85 hover:opacity-100">
                                      <div className="absolute top-0 right-0 bg-slate-500 text-white text-[7px] font-black uppercase px-2 py-0.5 rounded-bl-lg tracking-wider">
                                        Expirado
                                      </div>
                                      <div className="flex items-center justify-between gap-3 pt-1">
                                        <div className="flex items-center gap-2">
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 bg-slate-100 text-slate-400 border border-slate-200`}>
                                            {sponsor.logoInitials}
                                          </div>
                                          <div className="min-w-0">
                                            <h5 className="font-extrabold text-[12px] text-slate-500 leading-tight truncate line-through">{sponsor.name}</h5>
                                            <span className="text-[8.5px] text-slate-400 uppercase font-semibold block mt-0.5">{sponsor.sector}</span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="mt-2 text-left">
                                        <span className="text-[12px] font-mono font-bold text-slate-450 block">€ {sponsor.amount.toLocaleString()}</span>
                                      </div>
                                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-0.5 text-[9px] font-mono text-slate-400">
                                        <span>Fecha Inicio: <span>{start}</span></span>
                                        <span>Vencimiento: <span>{end}</span></span>
                                      </div>
                                      <p className="text-[10px] text-slate-500 bg-slate-50/50 border border-slate-200/40 rounded-lg p-2 mt-2 leading-relaxed font-sans italic">
                                        &ldquo;{sponsor.proposalDescription || 'Acuerdo de patrocinio histórico completado con éxito.'}&rdquo;
                                      </p>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })()}

                  {/* Footer Actions */}
                  <div className="flex justify-end gap-3 border-t border-pink-100 pt-5 mt-2">
                    <button
                      onClick={() => {
                        setSelectedService(null);
                      }}
                      className="px-6 py-2.5 bg-slate-150 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl transition cursor-pointer border-0 shadow-3xs hover:scale-[1.01] active:scale-98"
                    >
                      Cerrar y Ver Resultados
                    </button>
                  </div>

                </div>
              </div>
            )}

            {/* 📜 B2B SPONSORSHIP CONTRACT DETAIL MODAL */}
            {selectedContractDetail && (
              <div className="fixed inset-0 z-[155] flex items-start sm:items-center justify-center bg-slate-950/90 p-2 sm:p-4 animate-fade-in font-sans backdrop-blur-md overflow-y-auto">
                <div className="bg-white border-2 border-emerald-300 rounded-3xl w-full max-w-lg p-6 sm:p-8 text-slate-900 space-y-6 shadow-2xl relative my-auto transform scale-100 transition duration-300">
                  
                  {/* Absolute close button */}
                  <button 
                    onClick={() => setSelectedContractDetail(null)}
                    className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition cursor-pointer border-0 shadow-3xs"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Header & Logo */}
                  <div className="text-center space-y-3 pb-4 border-b border-dashed border-slate-200">
                    {selectedContractDetail.logoUrl ? (
                      <img 
                        src={selectedContractDetail.logoUrl} 
                        alt={selectedContractDetail.name} 
                        className="w-20 h-20 rounded-full object-cover border-2 border-emerald-400 shadow-lg mx-auto" 
                      />
                    ) : (
                      <div className={`w-20 h-20 rounded-full flex items-center justify-center text-xl uppercase tracking-widest font-black shadow-lg mx-auto ${selectedContractDetail.logoStyle || 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
                        {selectedContractDetail.logoInitials || selectedContractDetail.name.substring(0, 3)}
                      </div>
                    )}
                    
                    <div>
                      <span className="bg-emerald-100 text-emerald-850 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full inline-block">
                        ✓ Contrato B2B Homologado
                      </span>
                      <h4 className="text-xl font-black text-slate-950 mt-1.5 uppercase font-display tracking-tight">
                        {selectedContractDetail.name}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium italic mt-0.5">
                        {selectedContractDetail.sector || 'Patrocinio Comercial'}
                      </p>
                    </div>
                  </div>

                  {/* Contract Specific Details */}
                  <div className="space-y-4 text-xs">
                    
                    {/* Presupuesto */}
                    <div className="bg-gradient-to-r from-emerald-50 to-teal-50/50 p-4 rounded-2xl border border-emerald-150 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">FONDOS COMPROMETIDOS</span>
                        <span className="text-lg font-black text-emerald-850 mt-0.5 block font-mono">
                          € {Number(selectedContractDetail.amount).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">RANGO DE FIRMA</span>
                        <span className="text-xs font-bold text-slate-700 mt-0.5 block">
                          Sponsor {selectedContractDetail.amount >= 50000 ? 'Titán Élite' : selectedContractDetail.amount >= 35000 ? 'Platino' : 'Corporativo'}
                        </span>
                      </div>
                    </div>

                    {/* Fechas de Alianza B2B */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">FECHA DE INICIO</span>
                        <span className="text-xs font-black text-slate-800 block mt-0.5 font-mono">
                          {selectedContractDetail.startDate || selectedContractDetail.hiredDate || '2026-06-21'}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">FIN DE ACTIVACIÓN</span>
                        <span className="text-xs font-black text-slate-800 block mt-0.5 font-mono">
                          {selectedContractDetail.endDate || '2026-12-31'}
                        </span>
                      </div>
                    </div>

                    {/* Descripción de la Propuesta (Bloque de texto) */}
                    <div className="space-y-1.5 text-left font-sans">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">DESCRIPCIÓN DE LA PROPUESTA (DEAL TERMS)</span>
                      <div className="bg-amber-50/40 p-4 rounded-xl border border-amber-100 text-slate-700 italic leading-relaxed text-xs relative">
                        <span className="absolute -top-3 left-3 bg-amber-200 text-amber-950 text-[8px] px-1.5 py-0.5 rounded font-black font-mono">PROPUESTA OFICIAL</span>
                        "{selectedContractDetail.proposalDescription || 'Alianza de branding estratégico para el impulso de marcas del sector en los resultados finales del certamen de alta costura, garantizando visibilidad en podium y materiales interactivos.'}"
                      </div>
                    </div>

                    {/* Terminos legales adicionales */}
                    <div className="text-[9.5px] text-slate-400 text-center leading-relaxed pt-2 border-t border-slate-100 font-mono">
                      Este documento certifica legalmente la contratación simulada bajo los términos oficiales del concurso. Alianza revocable en el Panel de Control del modelo por rescisión voluntaria unilateral de servicios.
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-center pt-2">
                    <button
                      onClick={() => setSelectedContractDetail(null)}
                      className="px-8 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs rounded-xl shadow-md transition cursor-pointer border-0 hover:scale-[1.01]"
                    >
                      Entendido y Cerrar Acuerdo
                    </button>
                  </div>

                </div>
              </div>
            )}

            {selectedService && selectedService !== "Apariciones en los resultados finales" && (
              <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/70 p-2 sm:p-4 animate-fade-in font-sans">
                <div className="bg-white border border-pink-100 rounded-3xl w-full max-w-lg p-5 sm:p-7 text-slate-900 shadow-2xl relative my-auto max-h-[90vh] flex flex-col">
                  
                  {/* Absolute close button */}
                  <button 
                    onClick={() => {
                      setSelectedService(null);
                      setHiringSuccessMessage(null);
                    }}
                    className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition cursor-pointer border-0 z-10"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Decorative luxury logo header - remains pinned at top */}
                  <div className="text-center space-y-1 shrink-0 pb-3 border-b border-slate-100">
                    <div className="inline-flex items-center justify-center w-11 h-11 bg-rose-50 border border-rose-100 rounded-2xl text-rose-500 mb-0.5">
                      <Briefcase className="w-5.5 h-5.5 animate-pulse" />
                    </div>
                    <h3 className="text-sm font-black text-slate-950 leading-tight uppercase font-display">
                      CONTRATACIÓN DE SERVICIO
                    </h3>
                    <p className="text-[10.5px] text-rose-500 font-mono font-bold uppercase tracking-wider block">
                      {selectedService}
                    </p>
                    <p className="text-[10.5px] text-slate-500 max-w-sm mx-auto pt-0.5 leading-normal">
                      Inicia una propuesta de contrato comercial seguro con <span className="font-extrabold text-slate-800">@{userProfile.username}</span> para este servicio exclusivo.
                    </p>
                  </div>

                  {/* Scrollable Modal Body */}
                  <div className="overflow-y-auto space-y-4 text-left pr-1 scrollbar-none flex-1 my-3">
                    {hiringSuccessMessage ? (
                      <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4 text-center space-y-3 animate-scale-up">
                        <div className="inline-flex p-1.5 bg-emerald-100 text-emerald-600 rounded-full">
                          <Check className="w-5 h-5 stroke-[3px]" />
                        </div>
                        <h4 className="font-bold text-emerald-950 text-xs font-display uppercase tracking-wide">¡Propuesta de Contrato Emitida!</h4>
                        
                        <div className="text-[11px] text-emerald-850 space-y-2.5 text-left bg-white border border-emerald-100/50 p-4 rounded-xl shadow-3xs leading-relaxed max-w-md mx-auto">
                          <p className="font-medium text-slate-700">{hiringSuccessMessage}</p>
                          <hr className="border-emerald-100/40" />
                          
                          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[9.5px] font-mono">
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Empresa / Marca</span> {hiringCompany}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Representante</span> {hiringRepresentative}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Email Corp</span> {hiringCorpEmail}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Fecha del Evento</span> {hiringDate}</div>
                            <div className="col-span-2 border-t border-slate-50 pt-1.5"><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Colección / Desfile</span> {runwayShowName}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Talla Calzado</span> {footwearSize}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Sesión Ensayos</span> {rehearsalSessions}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Duración / Pases</span> {runwayDuration}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Estilistas (MUA)</span> {makeupInclusion}</div>
                            <div><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Catering / Camerino</span> {cateringInclusion}</div>
                            <div className="col-span-2"><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Alojamiento y Desplazamientos</span> {travelCoverage}</div>
                            <div className="col-span-2 border-t border-slate-50 pt-1.5"><span className="text-emerald-600 block uppercase font-bold text-[8.5px]">Garantía de Saldo</span> Escrow Activo (Backoffice Retenido)</div>
                          </div>
                        </div>

                        <div className="pt-1.5">
                          <button
                            onClick={() => {
                              setSelectedService(null);
                              setHiringSuccessMessage(null);
                            }}
                            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer border-0 shadow-sm"
                          >
                            Entendido y Cerrar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        
                        {/* BLOQUE 1: IDENTIFICACIÓN */}
                        <div className="space-y-2.5 bg-slate-50/50 border border-pink-100/30 p-3.5 rounded-2xl">
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5 border-b border-pink-100/30 pb-1.5">
                            <span>01.</span> Identificación Corporativa
                          </h4>
                          
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Nombre de la Empresa / Marca:</label>
                            <input
                              type="text"
                              required
                              value={hiringCompany}
                              onChange={(e) => setHiringCompany(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                              placeholder="Ej: Versace España, Zara S.A."
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Nombre Representante / Cargo:</label>
                              <input
                                type="text"
                                required
                                value={hiringRepresentative}
                                onChange={(e) => setHiringRepresentative(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                                placeholder="Ej: Sofía Alarcón / CMO"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Correo Electrónico Corporativo:</label>
                              <input
                                type="email"
                                required
                                value={hiringCorpEmail}
                                onChange={(e) => setHiringCorpEmail(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all font-mono"
                                placeholder="Ej: s.alarcon@marca.com"
                              />
                            </div>
                          </div>
                        </div>

                        {/* BLOQUE 2: PROPUESTA ECONÓMICA & EXCLUSIVIDAD */}
                        <div className="space-y-2.5 bg-slate-50/50 border border-pink-100/30 p-3.5 rounded-2xl">
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5 border-b border-pink-100/30 pb-1.5">
                            <span>02.</span> Propuesta Económica & Limitación/Exclusividad
                          </h4>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Bolsa de Contratación Propuesta (Garantía de Saldo Backoffice):</label>
                            <select
                              value={hiringBudget}
                              onChange={(e) => setHiringBudget(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-400 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all cursor-pointer font-medium"
                            >
                              <option value="5000">5.000 € (Propuesta estándar eventos locales)</option>
                              <option value="10000">10.000 € (Propuesta de desfile ganador estándar)</option>
                              <option value="15000">15.000 € (Propuesta de desfile ganador premium)</option>
                              <option value="20000">20.000 € (Propuesta de Gala exclusiva de pasarela)</option>
                              <option value="35000">35.000 € (Campaña internacional completa de desfile)</option>
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <div className="p-2.5 bg-rose-50/40 rounded-xl border border-pink-100/40 space-y-1.5">
                              <p className="text-[9.5px] text-slate-650 leading-normal">
                                📌 <span className="font-bold text-slate-800">Normativa de Cupos Sponsoring:</span> Cada modelo tiene un límite regulado y solo puede patrocinar a un máximo de <strong className="text-rose-600 font-extrabold">10 marcas simultáneamente</strong> en la plataforma, para salvaguardar la exclusividad editorial.
                              </p>
                              
                              <hr className="border-pink-100/30" />

                              <label className="flex items-start gap-2 text-xs text-slate-700 hover:text-slate-950 cursor-pointer select-none py-0.5">
                                <input
                                  type="checkbox"
                                  checked={requestExclusive}
                                  onChange={(e) => setRequestExclusive(e.target.checked)}
                                  className="w-4 h-4 rounded border-slate-300 text-rose-500 focus:ring-rose-400 mt-0.5 shrink-0 accent-rose-550"
                                />
                                <div>
                                  <span className="font-bold text-rose-600 block text-[10.5px]">Solicitar Contrato de Exclusividad Comercial</span>
                                  <span className="text-[9px] text-slate-500 block leading-tight">Omite el límite de 10 marcas y reserva la imagen de este/a modelo de forma absoluta durante la vigencia de este patrocinio.</span>
                                </div>
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* BLOQUE 3: ESPECIFICACIONES DE PASARELA (RUNWAY) */}
                        <div className="space-y-2.5 bg-slate-50/55 border border-pink-100/35 p-3.5 rounded-2xl">
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5 border-b border-pink-100/30 pb-1.5">
                            <span>03.</span> Especificaciones de Pasarela (Runway)
                          </h4>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Nombre de la Colección o Desfile:</label>
                            <input
                              type="text"
                              value={runwayShowName}
                              onChange={(e) => setRunwayShowName(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                              placeholder="Ej: Colección Primavera-Verano, Gala de Estrellas"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Talla de Calzado requerida:</label>
                              <select
                                value={footwearSize}
                                onChange={(e) => setFootwearSize(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-400 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all font-mono"
                              >
                                <option value="36">Talla 36 EU</option>
                                <option value="37">Talla 37 EU</option>
                                <option value="38">Talla 38 EU</option>
                                <option value="39">Talla 39 EU</option>
                                <option value="40">Talla 40 EU</option>
                                <option value="41">Talla 41 EU</option>
                                <option value="42">Talla 42 EU</option>
                                <option value="43">Talla 43 EU</option>
                                <option value="44">Talla 44 EU</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Sesiones de Ensayo requeridas:</label>
                              <select
                                value={rehearsalSessions}
                                onChange={(e) => setRehearsalSessions(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-400 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                              >
                                <option value="1 Sesión (Día anterior)">1 Sesión de Ensayo (Día anterior)</option>
                                <option value="2 Sesiones (Fitting + Pasarela)">2 Sesiones (Fitting + Pasarela)</option>
                                <option value="Ensayos el mismo día del desfile">Ensayos el mismo día del desfile</option>
                                <option value="Sin ensayos (Modelo Senior certificado)">Sin ensayos (Modelo Senior)</option>
                              </select>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Duración Estimada y Pases de Pasarela:</label>
                            <select
                              value={runwayDuration}
                              onChange={(e) => setRunwayDuration(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-400 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                            >
                              <option value="1 Pase de Colección">1 Pase de Colección Único</option>
                              <option value="2 Pases (Apertura y Cierre)">2 Pases (Apertura y Cierre de Show)</option>
                              <option value="2 Pases de Colección + Cierre de Carrusel">2 Pases de Colección + Carrusel Final</option>
                              <option value="3 Pases de Diseñador + Cierre de Carrusel">3 Pases de Diseñador + Cierre Estelar</option>
                              <option value="Show Continuo / Performance de Gala">Show Continuo / Performance de Gala (60 min)</option>
                            </select>
                          </div>
                        </div>

                        {/* BLOQUE 4: LOGÍSTICA, SERVICIOS & IDENTIDAD */}
                        <div className="space-y-2.5 bg-slate-50/50 border border-pink-100/30 p-3.5 rounded-2xl">
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5 border-b border-pink-100/30 pb-1.5">
                            <span>04.</span> Logística, Servicios & Identidad de Marca
                          </h4>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-rose-500 block font-mono font-bold">Fecha del Evento o Desfile (Obligatorio):</label>
                            <input
                              type="date"
                              required
                              value={hiringDate}
                              onChange={(e) => setHiringDate(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all font-mono"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Maquillaje & Peluquería:</label>
                              <select
                                value={makeupInclusion}
                                onChange={(e) => setMakeupInclusion(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                              >
                                <option value="Incluido (Estilistas y Makeup del Evento)">Incluido (A cargo del Evento)</option>
                                <option value="A cargo del propio modelo">A cargo del propio modelo (Bajo guía de marca)</option>
                                <option value="Estilistas patrocinados compartidos">Estilistas compartidos oficiales</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Catering & Camerino:</label>
                              <select
                                value={cateringInclusion}
                                onChange={(e) => setCateringInclusion(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                              >
                                <option value="Catering VIP Completo Incluido en Camerino">Catering VIP Completo en Camerino</option>
                                <option value="Acceso a Catering general de modelos">Catering general de modelos</option>
                                <option value="Dietas compensadas en factura (+150€)">Dietas compensadas (+150€)</option>
                              </select>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Traslados & Alojamiento:</label>
                            <select
                              value={travelCoverage}
                              onChange={(e) => setTravelCoverage(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all"
                            >
                              <option value="Alojamiento 5 estrellas y Vuelos Cubiertos por la Marca">Hotel 5★ y Vuelos cubiertos por Marca</option>
                              <option value="Modelo residente / No requiere traslado">Modelo residente / No requiere traslado</option>
                              <option value="Compensación de kilometraje estándar (+0.25€/km)">Compensación de viaje (+0.25€/km)</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Subir Logotipo o Identidad de Marca (PNG / SVG):</label>
                            
                            <div
                              onDragOver={handleDragOver}
                              onDragLeave={handleDragLeave}
                              onDrop={handleDrop}
                              className={`border-2 border-dashed rounded-xl p-3.5 text-center transition-all cursor-pointer select-none relative ${
                                isDragging 
                                  ? 'border-rose-500 bg-rose-50/40' 
                                  : 'border-pink-200 hover:border-rose-400 bg-white'
                              }`}
                            >
                              <input
                                type="file"
                                accept=".png,.svg,.jpg,.jpeg"
                                id="logo-upload"
                                className="hidden"
                                onChange={handleFileSelect}
                              />
                              <label htmlFor="logo-upload" className="cursor-pointer block space-y-1 mb-0 pb-0">
                                <div className="mx-auto w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                                  <Upload className="w-4.5 h-4.5" />
                                </div>
                                <p className="text-xs font-semibold text-slate-800">
                                  {uploadedLogoName ? '✓ Logotipo cargado con éxito' : 'Suelte su logotipo aquí o examine archivos'}
                                </p>
                                <p className="text-[9.5px] text-slate-500">
                                  {uploadedLogoName ? (
                                    <span className="font-mono text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100/50 block max-w-[220px] mx-auto truncate mt-1">
                                      {uploadedLogoName}
                                    </span>
                                  ) : (
                                    'Soporta archivos PNG, SVG o JPEG para el pódium/redes.'
                                  )}
                                </p>
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* BLOQUE 5: BRIEFING */}
                        <div className="space-y-2.5 bg-slate-50/50 border border-pink-100/30 p-3.5 rounded-2xl">
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest font-mono flex items-center gap-1.5 border-b border-pink-100/30 pb-1.5">
                            <span>05.</span> Especificaciones de Vestuario, Briefing & Notas
                          </h4>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500 block font-mono">Briefing del servicio & Notas Claves:</label>
                            <textarea
                              value={hiringDetails}
                              onChange={(e) => setHiringDetails(e.target.value)}
                              rows={3}
                              className="w-full bg-white border border-slate-200 focus:border-rose-450 focus:ring-1 focus:ring-rose-400/20 rounded-xl p-2 text-xs text-slate-900 focus:outline-hidden transition-all resize-none"
                              placeholder="Indique detalles adicionales de vestuario, catering, traslados o estipulaciones contractuales..."
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {!hiringSuccessMessage && (
                        <>
                          {/* AVISO LEGAL PROFESIONAL (ESTRUCTURADO SALDO BACKOFFICE DE CONFIANZA) */}
                          <div className="bg-[#fff9f4] border border-[#ffecd1] rounded-2xl p-4 text-left shadow-2xs space-y-1">
                        <span className="text-[10px] font-black text-orange-850 block font-sans tracking-wide uppercase leading-tight">
                          ⚖️ Aviso de Oferta Vinculante:
                        </span>
                        <p className="text-[10.5px] text-amber-900 leading-normal font-medium">
                          Al enviar esta propuesta, usted emite una oferta comercial en firme sujeta a los Términos de Patrocinio de Fashion Finances. De ser aceptada por el/la modelo, los fondos serán retenidos en garantía (<span className="font-extrabold text-[#5433ff] font-sans">Garantía Escrow de Saldo Backoffice</span>) hasta el cumplimiento de los plazos clave declarados.
                        </p>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex gap-3 pt-2">
                        <button
                          onClick={() => {
                            setSelectedService(null);
                            setHiringSuccessMessage(null);
                          }}
                          className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer border-0 active:scale-98"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            if (!hiringCompany.trim()) {
                              alert('Por favor, indique el nombre de la Empresa / Marca.');
                              return;
                            }
                            if (!hiringRepresentative.trim()) {
                              alert('Por favor, indique el nombre y cargo del Representante.');
                              return;
                            }
                            if (!hiringCorpEmail.includes('@')) {
                              alert('Por favor, indique un correo electrónico corporativo válido.');
                              return;
                            }
                            if (!hiringDate) {
                              alert('La fecha de la campaña/evento es obligatoria.');
                              return;
                            }

                            const val = Number(hiringBudget);
                            const exclusiveText = requestExclusive 
                              ? 'con términos de EXCLUSIVIDAD ABSOLUTA COMERCIAL (bloqueo integral de competencia)' 
                              : 'bajo términos de patrocinio estándar (Sujeto a Cupos Limitados de 10 marcas)';

                            const customBidsText = selectedService === "Apariciones en los resultados finales"
                              ? `bajo una oferta competitiva multi-puja de (Oro: ${Number(offerGold || 50000).toLocaleString()} €, Plata: ${Number(offerSilver || 25000).toLocaleString()} €, Bronce: ${Number(offerBronze || 12000).toLocaleString()} €)`
                              : `por un valor de ${val.toLocaleString()} €`;

                            setHiringSuccessMessage(`Tu oferta para el servicio de "${selectedService}" ha sido enviada oficialmente a ${userProfile.name} ${customBidsText} en nombre de ${hiringCompany}, bajo la supervisión de ${hiringRepresentative} (correo: ${hiringCorpEmail}) ${exclusiveText}. La fecha clave asignada para activar el escrow es el ${hiringDate}. El sistema de contratos ha pre-registrado este flujo y procesará los pagos mediante el saldo de su Backoffice de forma segura.`);
                            
                            // Save this proposal in local storage compiled logs
                            const savedAgreements = localStorage.getItem('coll_signed_agreements') || '{}';
                            const currentAgreements = JSON.parse(savedAgreements);
                            currentAgreements[userProfile.id] = {
                              company: hiringCompany,
                              amount: selectedService === "Apariciones en los resultados finales" ? `${offerGold}/${offerSilver}/${offerBronze}` : hiringBudget,
                              campaign: `${selectedService} - Contratación B2B (${hiringDate})`,
                              representative: hiringRepresentative,
                              email: hiringCorpEmail,
                              exclusive: requestExclusive ? 'Sí' : 'No',
                              uploadedLogo: uploadedLogoName || 'Ninguno',
                              bids: selectedService === "Apariciones en los resultados finales" ? { gold: offerGold, silver: offerSilver, bronze: offerBronze } : null
                            };
                            localStorage.setItem('coll_signed_agreements', JSON.stringify(currentAgreements));

                            // Synchronize and write into coll_tiktok_shop_leads so that it shows up in CastingLiveSection's direct offers box!
                            const cachedLeadsStr = localStorage.getItem('coll_tiktok_shop_leads');
                            let leadsArr = [];
                            try {
                              leadsArr = cachedLeadsStr ? JSON.parse(cachedLeadsStr) : [];
                            } catch (e) {
                              leadsArr = [];
                            }

                            const isOtras = selectedService === "Contratación General B2B / Partnerships" || selectedService === "Contratación General B2B";
                            let newLeadType: 'Compra' | 'Sponsor' | 'Alquiler' | 'Venta' | 'Marca' | 'CastingLive' | 'Otras' = 'Sponsor';
                            if (isOtras) {
                              newLeadType = 'Otras';
                            } else if (selectedService === 'Apariciones en los resultados finales') {
                              newLeadType = 'Marca';
                            } else if (selectedService === 'Pasarela (Runway)') {
                              newLeadType = 'Sponsor';
                            } else if (selectedService === 'Apariciones en eventos') {
                              newLeadType = 'CastingLive';
                            } else if (selectedService === 'Integración de logos') {
                              newLeadType = 'Marca';
                            }

                            leadsArr.unshift({
                              id: `lead-auto-${Date.now()}`,
                              itemId: isOtras ? 'general-b2b' : 'shop-1',
                              itemName: selectedService || 'Propuesta Comercial General',
                              buyerName: hiringCompany,
                              buyerRole: `${hiringRepresentative} (B2B)`,
                              buyerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100',
                              offerType: newLeadType,
                              offeredAmount: selectedService === "Apariciones en los resultados finales" ? 50000 : Number(hiringBudget || 15000),
                              message: hiringDetails || `Propuesta enviada formalmente en nombre de ${hiringCompany}. Representante: ${hiringRepresentative}. Correo corporativo: ${hiringCorpEmail}.`,
                              status: 'pendiente',
                              date: 'Hace un momento',
                              isDirectProfileOffer: true
                            });
                            localStorage.setItem('coll_tiktok_shop_leads', JSON.stringify(leadsArr));

                            if (onUpdateProfile) {
                              onUpdateProfile({
                                 ...userProfile,
                                 bio: bioText // trigger state refresh
                              });
                            }
                          }}
                          className="flex-1 py-3 bg-gradient-to-r from-rose-500 to-[#ff2d85] hover:brightness-[1.04] text-white font-black text-xs rounded-xl transition cursor-pointer border-0 shadow-md active:scale-98"
                        >
                          Emitir con Saldo de Backoffice
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
            </>
          )}

          {/* 🔍 BUSCADOR DE USUARIOS (Contenedor rosa pink encima de Mis Fotos Publicadas) */}
          <div
            id="contenedor-buscador-usuarios-perfil"
            className="bg-pink-100 rounded-2xl border-2 border-pink-300 p-4 sm:p-5 space-y-3 shadow-xs text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-pink-500 text-white flex items-center justify-center shadow-2xs shrink-0">
                  <Search className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <h3 className="text-xs font-black text-pink-950 uppercase tracking-widest m-0">
                  Buscador de usuarios
                </h3>
              </div>
              <span className="text-[10px] font-bold text-pink-800 bg-white/80 border border-pink-200 px-2.5 py-0.5 rounded-full font-mono">
                {searchableDirectoryUsers.length} usuarios
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="input-buscador-usuarios-perfil"
                type="text"
                value={userDirectorySearchQuery}
                onChange={(e) => setUserDirectorySearchQuery(e.target.value)}
                placeholder="Buscar en toda la plataforma por nombre, apellidos o @usuario..."
                className="w-full bg-white border border-pink-300 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-pink-400 font-medium focus:outline-none focus:ring-2 focus:ring-pink-400/30 focus:border-pink-500 transition shadow-2xs"
              />
              {userDirectorySearchQuery.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setUserDirectorySearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-pink-500 hover:text-pink-700 hover:bg-pink-50 transition cursor-pointer"
                  aria-label="Limpiar búsqueda de usuarios"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {userDirectorySearchQuery.trim() !== '' && (() => {
              const filteredUsers = searchPlatformUsers<PlatformDirectoryUser>(
                searchableDirectoryUsers,
                userDirectorySearchQuery
              ).slice(0, 20);

              return (
                <div className="bg-white/95 border border-pink-200 rounded-xl divide-y divide-pink-100 overflow-hidden shadow-2xs max-h-72 overflow-y-auto">
                  <div className="bg-pink-50/90 px-3.5 py-1.5 text-[10px] uppercase font-bold text-pink-700 flex items-center justify-between">
                    <span>Resultados ({filteredUsers.length})</span>
                    <span>Haz clic para abrir el perfil</span>
                  </div>
                  {filteredUsers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-pink-800/80 font-medium">
                      No se encontraron usuarios que coincidan con "{userDirectorySearchQuery}".
                    </div>
                  ) : (
                    filteredUsers.map((u) => (
                      <div
                        key={`${u.id}-${u.username}`}
                        onClick={() => {
                          if (document.activeElement instanceof HTMLElement) {
                            document.activeElement.blur();
                          }
                          setActiveProfileOrWallTab('perfil');
                          if (u.rawModel && onGoToModelProfile) {
                            onGoToModelProfile(u.rawModel.id, u.rawModel, 'profile');
                          } else {
                            window.dispatchEvent(new CustomEvent('open-user-profile', {
                              detail: { username: u.username, name: u.name, model: u.rawModel }
                            }));
                          }
                          setUserDirectorySearchQuery('');
                        }}
                        className="flex items-center justify-between gap-3 p-2.5 sm:p-3 hover:bg-pink-50/80 cursor-pointer transition group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="relative shrink-0">
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-9 h-9 rounded-full object-cover border border-pink-200 group-hover:scale-105 transition"
                              referrerPolicy="no-referrer"
                            />
                            {u.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-xs font-bold text-slate-900 truncate group-hover:text-pink-700 transition">
                                {u.name}
                              </span>
                              {u.isVerified && (
                                <span className="text-[10px] text-sky-500 font-extrabold shrink-0" title="Verificado">
                                  ✓
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 truncate">
                              <span className="font-mono text-pink-600">@{u.username}</span>
                              <span>•</span>
                              <span className="truncate">{u.roleLabel}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {onLaunchChat && !isSelfContact(u) && (
                            <button
                              type="button"
                              onClick={() => onLaunchChat(u.id)}
                              className="p-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200 transition cursor-pointer"
                              title={`Enviar mensaje a ${u.name}`}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (document.activeElement instanceof HTMLElement) {
                                document.activeElement.blur();
                              }
                              setActiveProfileOrWallTab('perfil');
                              if (u.rawModel && onGoToModelProfile) {
                                onGoToModelProfile(u.rawModel.id, u.rawModel, 'profile');
                              } else {
                                window.dispatchEvent(new CustomEvent('open-user-profile', {
                                  detail: { username: u.username, name: u.name, model: u.rawModel }
                                }));
                              }
                              setUserDirectorySearchQuery('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold transition cursor-pointer shadow-2xs"
                          >
                            Ver perfil
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}
          </div>

          {/* Model Gallery Component (My Photos showcase) */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4 shadow-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">
                Mis Fotos publicadas
              </h3>
              <span className="text-[11px] text-slate-500 font-mono">
                {(currentModel ? currentModel.photos.length : investorPhotos.length)} fotos
              </span>
            </div>

            {/* Direct Upload Form inside Gallery (Desktop uploads) */}
            <div className="space-y-1.5">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const fileName = file.name || '';
                    const fileExt = fileName.split('.').pop()?.toLowerCase() || '';
                    const isImageMime = file.type.startsWith('image/');
                    if (!isImageMime && fileExt !== 'jpg' && fileExt !== 'jpeg' && fileExt !== 'png' && fileExt !== 'webp') {
                      alert(`⚠️ Tipo de archivo no permitido.\n\nHas intentado subir un archivo con extensión .${fileExt.toUpperCase() || 'desconocida'}.\nPor favor, selecciona una imagen válida (JPG, PNG, WebP, etc.).`);
                      e.target.value = '';
                      return;
                    }
                    try {
                      const dataUrl = await compressAndResizeImage(file);
                      trackUploadedPhoto(dataUrl); // Track as user uploaded
                      if (currentModel) {
                        const updatedModels = models.map(m => {
                          if (m.id === currentModel.id) {
                            return {
                              ...m,
                              photos: [dataUrl, ...m.photos],
                              totalLikes: m.totalLikes + 10 // Give bonus likes for uploading new content!
                            };
                          }
                          return m;
                        });
                        onUpdateModels(updatedModels);
                        alert('📸 ¡Nueva foto subida con éxito desde tu ordenador! Tu exposición ha aumentado y ganaste 10 likes adicionales en el ranking.');
                      } else {
                        const nextPhotos = [dataUrl, ...investorPhotos];
                        setInvestorPhotos(nextPhotos);
                        try {
                          localStorage.setItem(`investor_photos_${userProfile.id}`, JSON.stringify(nextPhotos));
                        } catch (err) {
                          console.warn('Storage quota exceeded:', err);
                        }
                        alert('📸 ¡Nueva foto subida con éxito a tu galería social!');
                      }
                    } catch (err) {
                      console.error('Error uploading/compressing photo:', err);
                      alert('⚠️ Error al procesar la imagen.');
                    }
                    e.target.value = '';
                  }
                }}
                className="hidden"
                id="gallery-photo-upload-facebook"
              />
              <label
                htmlFor="gallery-photo-upload-facebook"
                className="w-full bg-slate-50 hover:bg-rose-50/70 border border-slate-200 text-slate-700 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Camera className="w-4 h-4 text-slate-400" />
                <span>Subir imagen</span>
              </label>
            </div>

            {/* Tab selection buttons: Perfil and Muro */}
            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                type="button"
                onClick={() => setActiveProfileOrWallTab('perfil')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  activeProfileOrWallTab === 'perfil'
                    ? 'bg-rose-50 border-rose-200 text-[#ff2d85] shadow-xs font-black'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-650'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Perfil</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveProfileOrWallTab('muro')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  activeProfileOrWallTab === 'muro'
                    ? 'bg-rose-50 border-rose-200 text-[#ff2d85] shadow-xs font-black'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-650'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 font-bold" />
                <span>Muro</span>
              </button>
            </div>

            {activeProfileOrWallTab === 'perfil' ? (
              <>
            {(() => {
              const defaultFillPhotos = [
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
                'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650'
              ];
              const sourcePhotos = (currentModel?.photos && currentModel.photos.length > 0)
                ? currentModel.photos 
                : (investorPhotos && investorPhotos.length > 0)
                  ? investorPhotos 
                  : defaultFillPhotos;
              const uniquePhotos: string[] = Array.from(new Set<string>(sourcePhotos)).filter(ph => !deletedPhotoUrls.includes(ph));
              const profilePhotos = uniquePhotos;

              return (
                <div className="space-y-4">
                  {/* Circular Highlights Section (za.png format) with navigation arrows */}
                  <div className="relative group/stories-slider w-full border-b border-slate-100">
                    {/* Left Slider Arrow */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (highlightsSliderRef.current) {
                          highlightsSliderRef.current.scrollBy({ left: -220, behavior: 'smooth' });
                        }
                      }}
                      className="absolute left-2 top-[44px] -translate-y-1/2 w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-slate-800 shadow-md border border-slate-200 flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-110 active:scale-90 z-20"
                      title="Historias anteriores"
                    >
                      <ChevronLeft className="w-4.5 h-4.5 text-slate-700 stroke-[2.5px]" />
                    </button>

                    {/* Right Slider Arrow */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (highlightsSliderRef.current) {
                          highlightsSliderRef.current.scrollBy({ left: 220, behavior: 'smooth' });
                        }
                      }}
                      className="absolute right-2 top-[44px] -translate-y-1/2 w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-slate-800 shadow-md border border-slate-200 flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-110 active:scale-90 z-20"
                      title="Historias siguientes"
                    >
                      <ChevronRight className="w-4.5 h-4.5 text-slate-700 stroke-[2.5px]" />
                    </button>

                    <div 
                      ref={highlightsSliderRef}
                      className="py-4.5 flex items-center gap-5 overflow-x-auto scrollbar-none select-none w-full scroll-smooth px-10"
                    >
                      
                      {/* Array of active stories from highlights state */}
                      <div className="flex items-center gap-4 flex-1">
                      {/* USER ACTIVE STORIES */}
                      {profileActiveStories.length > 0 && (
                        <div className="flex flex-col items-center gap-1 shrink-0 group/story relative">
                          <div 
                            onClick={() => {
                              setSelectedStoryForPreview({
                                id: profileActiveStories[0].id,
                                title: profileActiveStories[0].title,
                                image: profileActiveStories[0].image,
                                isVideo: profileActiveStories[0].isVideo
                              });
                              setProfileStorySubIndex(0);
                            }}
                            className="relative w-20 h-20 rounded-full p-[3px] bg-gradient-to-tr from-green-400 via-emerald-500 to-indigo-600 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center shrink-0 animate-pulse-subtle"
                          >
                            <div className="w-full h-full rounded-full bg-white p-[2px] flex items-center justify-center">
                              <div className="w-full h-full rounded-full overflow-hidden relative border border-slate-150">
                                {profileActiveStories[0].isVideo ? (
                                  <video src={profileActiveStories[0].image} className="w-full h-full object-cover" muted />
                                ) : (
                                  <img 
                                    src={profileActiveStories[0].image} 
                                    className="w-full h-full object-cover transition duration-300 group-hover/story:scale-110" 
                                    alt="mi historia"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                                <div className="absolute inset-0 bg-black/10 group-hover/story:bg-transparent transition duration-200" />
                                <span className="absolute bottom-1.5 right-1.5 bg-green-500 w-3 h-3 rounded-full border border-white" />
                              </div>
                            </div>
                          </div>
                          
                          <span className="text-[11px] font-extrabold text-emerald-800 tracking-tight block max-w-[80px] truncate lowercase mt-1 text-center">
                            mi historia
                          </span>
                        </div>
                      )}

                      {highlights.map((hi) => (
                        <div 
                          key={hi.id} 
                          className="flex flex-col items-center gap-1 shrink-0 group/story relative"
                        >
                          {/* Story circle card (za.png) */}
                          <div 
                            onClick={() => {
                              const username = (hi as any).username || hi.title.toLowerCase().replace(/\s+/g, '');
                              let mockTime = (hi as any).time || '10 h';
                              if (!(hi as any).time) {
                                if (username.includes('ann')) mockTime = '13h';
                                if (username.includes('lovelehee')) mockTime = '4h';
                                if (username.includes('marii')) mockTime = '6h';
                                if (username.includes('salamakss')) mockTime = '8h';
                                if (username.includes('plievazz')) mockTime = '9h';
                                if (username.includes('laviniader')) mockTime = '10 h';
                                if (username.includes('milano')) mockTime = '18h';
                                if (username.includes('paris.haute')) mockTime = '2h';
                                if (username.includes('valeria.m')) mockTime = '3h';
                                if (username.includes('voguestyle')) mockTime = '5h';
                                if (username.includes('atelier.lux')) mockTime = '7h';
                                if (username.includes('camille_off')) mockTime = '9h';
                                if (username.includes('runway.nyc')) mockTime = '11h';
                                if (username.includes('bianca.couture')) mockTime = '12h';
                                if (username.includes('marco_shoot')) mockTime = '14h';
                                if (username.includes('sofiastyling')) mockTime = '16h';
                                if (username.includes('london.catwalk')) mockTime = '19h';
                              }
                              setSelectedStoryForPreview({
                                id: hi.id,
                                title: hi.title,
                                image: hi.image,
                                isVideo: (hi as any).isVideo || false,
                                username: username,
                                name: (hi as any).name || hi.title,
                                avatar: (hi as any).avatar || hi.image,
                                time: mockTime
                              });
                              setProfileStorySubIndex(0);
                            }}
                            className="relative w-20 h-20 rounded-full p-[2.5px] bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center shrink-0"
                          >
                            <div className="w-full h-full rounded-full bg-white p-[2px] flex items-center justify-center">
                              <div className="w-full h-full rounded-full overflow-hidden relative border border-slate-100">
                                <img 
                                  src={hi.image} 
                                  className="w-full h-full object-cover transition duration-300 group-hover/story:scale-110" 
                                  alt={hi.title}
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.currentTarget.src = 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150';
                                  }} 
                                />
                                <div className="absolute inset-0 bg-black/5 group-hover/story:bg-transparent transition duration-200" />
                              </div>
                            </div>
                          </div>
                          
                          {/* Lowercase Space-Grotesk style Labels */}
                          <span className="text-[11px] font-medium text-slate-700 tracking-tight block max-w-[80px] truncate lowercase mt-1 text-center">
                            {hi.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                  {/* Navigation Tabs supporting saved videos, watched videos, reposts, and tagged */}
                  <div className="grid grid-cols-6 py-2.5 text-center select-none gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('grid')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'grid' 
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Cuadrícula de fotos"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5 shrink-0">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('saved')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'saved' 
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Guardado"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5 shrink-0">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                      </svg>
                    </button>

                    {/* Interactive Tab Icon: Vídeos Publicados (actualizado según captura z.png) */}
                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('saved_videos')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'saved_videos' 
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102 ring-2 ring-pink-400/30' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Vídeos Publicados"
                      aria-label="Vídeos Publicados"
                      id="tab-profile-videos-publicados"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5 shrink-0">
                        <path d="M23 7l-7 5 7 5V7z" />
                        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        <polygon points="6 9 11 12 6 15 6 9" fill="currentColor" />
                      </svg>
                    </button>

                    {/* Botón de Videos vistos (reemplaza botón compartir según petición del usuario) */}
                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('watched_videos')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'watched_videos' || activeGalleryTab === 'shared'
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102 ring-2 ring-pink-400/30' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Videos vistos"
                      aria-label="Videos vistos"
                      id="tab-profile-videos-vistos"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('reposts')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'reposts' 
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Reposts"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5 shrink-0">
                        <path d="M17 1l4 4-4 4" />
                        <path d="M3 11V9a4 4 0 014-4h14" />
                        <path d="M7 23l-4-4 4-4" />
                        <path d="M21 13v2a4 4 0 01-4 4H3" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveGalleryTab('tagged')}
                      className={`tab-trigger py-2.5 px-1.5 flex justify-center items-center gap-2 transition-all duration-150 cursor-pointer rounded-xl ${
                        activeGalleryTab === 'tagged' 
                          ? 'bg-pink-50 text-pink-600 font-extrabold border border-pink-200/40 shadow-3xs scale-102' 
                          : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'
                      }`}
                      title="Etiquetado"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5 shrink-0">
                        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </button>

                  </div>

                  {/* Filtered Active Tab Display */}
                  {(() => {
                    if (activeGalleryTab === ('stories_archive' as any)) {
                      return (
                        <div className="space-y-4 text-left">
                          {archivedStories.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                              <svg className="w-8 h-8 mx-auto mb-2 opacity-50 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="21 8 21 21 3 21 3 8" />
                                <rect x="1" y="3" width="22" height="5" />
                                <line x1="10" y1="12" x2="14" y2="12" strokeWidth="3" />
                              </svg>
                              <span className="text-xs font-bold block text-slate-705">No hay ninguna historia en tu archivo</span>
                              <span className="text-[10px] text-slate-500">Sube una historia de 24h con el archivo activado para verla aquí.</span>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1.5">
                              {archivedStories.map((s: any) => (
                                <div 
                                  key={s.id}
                                  onClick={() => {
                                    setSelectedStoryForPreview({
                                      id: s.id,
                                      title: s.title,
                                      image: s.image,
                                      isVideo: s.isVideo
                                    });
                                    const idx = archivedStories.findIndex((a: any) => a.id === s.id);
                                    if (idx !== -1) {
                                      setProfileStorySubIndex(idx);
                                    } else {
                                      setProfileStorySubIndex(0);
                                    }
                                  }}
                                  className="relative aspect-[9/16] bg-slate-950 rounded-xl overflow-hidden group shadow-xs border border-slate-200 animate-scale-up cursor-pointer hover:border-indigo-500 hover:scale-[1.02] hover:shadow-md transition-all duration-300"
                                >
                                  {s.isVideo ? (
                                    <video src={s.image} className="w-full h-full object-cover" muted playsInline />
                                  ) : (
                                    <img src={s.image} className="w-full h-full object-cover" alt={s.title} referrerPolicy="no-referrer" />
                                  )}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                                  
                                  {/* Quick Actions overlay */}
                                  <div className="absolute inset-x-2 top-2 flex justify-between z-10">
                                    <span className="text-[8px] bg-slate-950/80 text-white px-2 py-0.5 rounded-full font-mono font-bold tracking-tight">
                                      {new Date(s.createdAt).toLocaleDateString()}
                                    </span>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const next = archivedStories.filter((a: any) => a.id !== s.id);
                                        setArchivedStories(next);
                                        localStorage.setItem(`archived_stories_${userProfile.id}`, JSON.stringify(next));
                                        window.dispatchEvent(new Event('stories-updated'));
                                      }}
                                      className="w-5.5 h-5.5 rounded-full bg-black/50 text-white flex items-center justify-center transition shadow-sm cursor-pointer hover:bg-rose-600 hover:scale-110 active:scale-95"
                                      title="Eliminar del archivo"
                                    >
                                      <X className="w-3.5 h-3.5 stroke-[3.5]" />
                                    </button>
                                  </div>

                                  <div className="absolute inset-x-2.5 bottom-2.5 text-white space-y-1 text-left z-10">
                                    <p className="text-[11px] font-black truncate drop-shadow-sm">{s.title}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (activeGalleryTab === 'saved_videos') {
                      const normalizeVideoCatKey = (raw: string) => {
                        const c = (raw || '').toLowerCase().trim();
                        if (!c) return '';
                        if (c === 'todos') return 'todos';
                        if (c.includes('jewel') || c.includes('invest') || c.includes('joyer')) return 'jewellery';
                        if (c.includes('runway') || c.includes('model')) return 'runway';
                        if (c.includes('backstage') || c.includes('back stage')) return 'backstage';
                        if (c.includes('casting') || c.includes('catwalk')) return 'casting';
                        if (c.includes('finanz')) return 'finanzas';
                        if (c.includes('fash')) return 'fashion';
                        if (c.includes('fitn')) return 'fitnes';
                        if (c.includes('beauty') || c.includes('belleza')) return 'beauty';
                        if (c.includes('influenc')) return 'influencer';
                        if (c.includes('luxur') || c.includes('lujo')) return 'luxury';
                        if (c.includes('interview') || c.includes('entrevist')) return 'interview';
                        return c;
                      };

                      const rawFiltered = savedVideos.filter((vid: any) => {
                        const filterKey = normalizeVideoCatKey(savedVideoCategoryFilter || 'todos');
                        if (filterKey === 'todos') {
                          return true;
                        }
                        const vidKey = normalizeVideoCatKey(vid.videoCategory || vid.category || '');
                        return vidKey === filterKey;
                      });

                      const filteredSavedVideos: any[] = [];
                      const seenVidUrls = new Set<string>();
                      const seenVidIds = new Set<string>();
                      for (const item of rawFiltered) {
                        if (!item || !item.id) continue;
                        const urlKey = (item.videoUrl || '').trim();
                        if (seenVidIds.has(item.id)) continue;
                        if (urlKey && seenVidUrls.has(urlKey)) continue;
                        seenVidIds.add(item.id);
                        if (urlKey) seenVidUrls.add(urlKey);
                        filteredSavedVideos.push(item);
                      }

                      return (
                        <div className="space-y-6 w-full text-left">
                          {/* Category Selector Bar matching exact requested categories */}
                          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-1.5 shadow-2xs">
                            {[
                              { id: 'Todos', label: 'Todos 🪐' },
                              { id: 'Fashion', label: 'Fashion ✨' },
                              { id: 'Finanzas', label: 'Finanzas 📈' },
                              { id: 'Modelos', label: 'Runway 👑' },
                              { id: 'BackStage', label: 'BackStage 🎬' },
                              { id: 'Investors', label: 'Jewellery 💎' },
                              { id: 'Casting', label: 'Casting 👠' },
                              { id: 'Fitnes', label: 'Fitnes 💪' },
                              { id: 'Beauty', label: 'Beauty 💄' },
                              { id: 'Influencer', label: 'Influencer 📱' },
                              { id: 'Luxury', label: 'Luxury 🍸' },
                              { id: 'Interview', label: 'Interview 🎙️' }
                            ].map(cat => {
                              const isActive = savedVideoCategoryFilter === cat.id;
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => setSavedVideoCategoryFilter(cat.id as any)}
                                  className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-black tracking-wide uppercase border cursor-pointer transition-all duration-200 active:scale-95 ${
                                    isActive 
                                      ? 'bg-[#ff2d85] border-[#ff2d85] text-white shadow-sm scale-105' 
                                      : 'bg-white border-slate-200 text-slate-900 hover:bg-pink-50/50 hover:border-pink-200 shadow-2xs'
                                  }`}
                                >
                                  {cat.label}
                                </button>
                              );
                            })}
                          </div>

                          {filteredSavedVideos.length === 0 ? (
                            <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200 w-full">
                              <span className="text-4xl block mb-2">📹</span>
                              <p className="text-xs font-black text-slate-700">
                                {savedVideoCategoryFilter === 'Todos'
                                  ? 'No tienes vídeos publicados'
                                  : `No hay vídeos publicados en la categoría ${
                                      savedVideoCategoryFilter === 'Investors'
                                        ? 'Jewellery'
                                        : savedVideoCategoryFilter === 'Modelos'
                                          ? 'Runway'
                                          : savedVideoCategoryFilter === 'BackStage'
                                            ? 'Backstage'
                                            : savedVideoCategoryFilter === 'Catwalk'
                                              ? 'Casting'
                                              : savedVideoCategoryFilter
                                    }`}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1">
                                {savedVideoCategoryFilter === 'Todos'
                                  ? 'Publica vídeos desde Casting Live para verlos aquí.'
                                  : 'Publica vídeos desde Casting Live asignando esta categoría para que se muestren aquí.'}
                              </p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-5">
                              {filteredSavedVideos.map((vid) => (
                                <div 
                                  key={vid.id}
                                  className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 shadow-sm group relative flex flex-col justify-between aspect-[9/16] transition-all duration-300 hover:shadow-md cursor-pointer"
                                  onMouseEnter={(e) => {
                                    const video = e.currentTarget.querySelector('video');
                                    if (video) {
                                      video.muted = isProfileVideoMuted;
                                      video.volume = profileVideoVolume;
                                      video.play().catch((err) => console.log('Error playing video:', err));
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    const video = e.currentTarget.querySelector('video');
                                    if (video) {
                                      video.pause();
                                    }
                                  }}
                                >
                                  {/* Video Delete Button */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteVideo(vid.id);
                                    }}
                                    className="absolute top-2.5 right-2.5 z-45 w-8 h-8 rounded-full bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-all duration-200 active:scale-90 hover:scale-110 cursor-pointer shadow-md"
                                    title="Eliminar este video"
                                  >
                                    <X className="w-5 h-5 stroke-[2.5] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                                  </button>

                                  <video 
                                    src={vid.videoUrl} 
                                    className="absolute inset-0 w-full h-full object-cover saved-video-element" 
                                    loop 
                                    muted={isProfileVideoMuted} 
                                    playsInline 
                                    ref={(el) => {
                                      if (el) {
                                        el.volume = profileVideoVolume;
                                        el.muted = isProfileVideoMuted;
                                      }
                                    }}
                                  />

                                  {/* 🔊 Volume Bar Zone on the left margin, appears on hover */}
                                  <div 
                                    className="absolute left-0 top-0 bottom-0 w-[54px] sm:w-[60px] z-30 flex flex-col items-center justify-center pointer-events-auto group/volume-hover-zone"
                                    onClick={(e) => e.stopPropagation()} // Prevent card click
                                  >
                                    {/* Mute/Volume icon visible on left edge when inactive */}
                                    <div className="absolute left-1.5 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 opacity-100 group-hover/volume-hover-zone:opacity-0 transition-opacity duration-300 pointer-events-none z-20">
                                      {isProfileVideoMuted ? (
                                        <VolumeX className="w-4.5 h-4.5 text-rose-500 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                                      ) : profileVideoVolume < 0.45 ? (
                                        <Volume1 className="w-4.5 h-4.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                                      ) : (
                                        <Volume2 className="w-4.5 h-4.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                                      )}
                                      <span className="text-[6.5px] text-slate-300 font-black tracking-widest uppercase [writing-mode:vertical-lr] select-none rotate-180 opacity-80 mt-1">
                                        SONIDO
                                      </span>
                                    </div>

                                    {/* The actual slider panel that appears smoothly on hover */}
                                    <div className="w-12 h-[220px] bg-black/75 backdrop-blur-xs py-3 px-1 rounded-l-2xl border-r border-white/10 flex flex-col items-center justify-between select-none shadow-2xl transition-all duration-300 ease-out opacity-0 -translate-x-4 pointer-events-none group-hover/volume-hover-zone:opacity-100 group-hover/volume-hover-zone:translate-x-0 group-hover/volume-hover-zone:pointer-events-auto">
                                      {/* Mute Button Toggle */}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const nextMute = !isProfileVideoMuted;
                                          setIsProfileVideoMuted(nextMute);
                                          localStorage.setItem('profile_video_muted', String(nextMute));
                                        }}
                                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer border-0 p-0"
                                        title={isProfileVideoMuted ? "Activar sonido" : "Silenciar"}
                                      >
                                        {isProfileVideoMuted ? (
                                          <VolumeX className="w-4.5 h-4.5 text-rose-500" />
                                        ) : profileVideoVolume < 0.45 ? (
                                          <Volume1 className="w-4.5 h-4.5 text-white" />
                                        ) : (
                                          <Volume2 className="w-4.5 h-4.5 text-white" />
                                        )}
                                      </button>

                                      {/* Vertical Slider Track */}
                                      <div 
                                        className="relative h-28 w-2 bg-white/15 hover:bg-white/20 rounded-full cursor-ns-resize transition-colors flex flex-col justify-end overflow-visible group/vol-track"
                                        onMouseDown={(e) => {
                                          e.stopPropagation();
                                          const rect = e.currentTarget.getBoundingClientRect();
                                          const updateVolume = (mouseY: number) => {
                                            const relativeY = rect.bottom - mouseY;
                                            const percentage = Math.max(0, Math.min(1, relativeY / rect.height));
                                            setProfileVideoVolume(percentage);
                                            setIsProfileVideoMuted(false);
                                            localStorage.setItem('profile_video_volume', String(percentage));
                                            localStorage.setItem('profile_video_muted', 'false');
                                          };

                                          updateVolume(e.clientY);

                                          const handleMouseMove = (moveEvent: MouseEvent) => {
                                            updateVolume(moveEvent.clientY);
                                          };

                                          const handleMouseUp = () => {
                                            window.removeEventListener('mousemove', handleMouseMove);
                                            window.removeEventListener('mouseup', handleMouseUp);
                                          };

                                          window.addEventListener('mousemove', handleMouseMove);
                                          window.addEventListener('mouseup', handleMouseUp);
                                        }}
                                      >
                                        {/* Filled level indicator */}
                                        <div 
                                          className="bg-rose-500 rounded-full transition-all duration-75 pointer-events-none"
                                          style={{ height: `${isProfileVideoMuted ? 0 : profileVideoVolume * 100}%` }}
                                        />
                                        
                                        {/* Handle node */}
                                        <div 
                                          className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-md border border-rose-400 left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-75"
                                          style={{ bottom: `calc(${isProfileVideoMuted ? 0 : profileVideoVolume * 100}% - 7px)` }}
                                        />
                                      </div>

                                      {/* Numeric Volume indicator percentage */}
                                      <span className="text-[9px] font-mono font-black text-slate-350 tracking-tight">
                                        {isProfileVideoMuted ? '0%' : `${Math.round(profileVideoVolume * 100)}%`}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/35 z-10 animate-fade-in" />

                                  {/* Centered TikTok-style Play Button */}
                                  <div className="absolute inset-0 flex items-center justify-center z-25 pointer-events-none group-hover:opacity-0 transition-opacity duration-300">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedStoryForPreview({ id: vid.id, title: vid.title, image: vid.videoUrl, isVideo: true })}
                                      className="pointer-events-auto w-14 h-14 rounded-full bg-black/60 hover:bg-[#ff2d85] text-white border border-white/20 hover:border-transparent flex items-center justify-center shadow-xl transition-all duration-300 hover:scale-115 active:scale-95 cursor-pointer backdrop-blur-xs group/play"
                                      title="Reproducir Vídeo"
                                    >
                                      <Play className="w-5.5 h-5.5 text-white fill-current translate-x-0.5 transition-transform duration-300 group-hover/play:scale-110" />
                                    </button>
                                  </div>

                                  <div className="p-3.5 z-20 flex items-center justify-between text-white relative">
                                    <span className="text-[10px] font-mono text-slate-200 bg-black/40 px-2 py-0.5 rounded-full flex items-center gap-1 select-none">
                                      👁️ {vid.views}
                                    </span>
                                    <div />
                                  </div>

                                  <div className="p-4 z-20 text-white space-y-1.5 relative mt-auto text-left select-none pr-[58px]">
                                    <div className="flex items-center gap-1.5">
                                      <img 
                                        src={vid.avatar} 
                                        className="w-4.5 h-4.5 rounded-full object-cover border border-white/20" 
                                        alt={vid.name || 'Anonymous'} 
                                      />
                                      <span className="text-[10px] font-bold">@{(vid.name || 'Anonymous').toLowerCase()}</span>
                                    </div>
                                    <h4 className="text-xs font-black leading-snug line-clamp-1">{vid.title}</h4>
                                    <p className="text-[9.5px] text-slate-300 leading-normal line-clamp-2">{vid.description}</p>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSoundSheetVideo({
                                          id: vid.id,
                                          username: (vid.username || vid.name || 'creator').toLowerCase().replace(/\s+/g, ''),
                                          name: vid.name || 'Creador',
                                          avatar: vid.avatar,
                                          videoUrl: vid.videoUrl,
                                          likes: vid.likes,
                                          description: vid.description || vid.title,
                                          music: vid.music || `Música Original - @${(vid.username || vid.name || 'studio').toLowerCase().replace(/\s+/g, '')}`,
                                          videoCategory: vid.category || vid.videoCategory || 'Fashion',
                                          musicRights: vid.musicRights,
                                          allowAudioReuse: vid.allowAudioReuse,
                                        });
                                      }}
                                      className="custom-bg text-[9px] font-bold text-slate-300 hover:text-white flex items-center gap-1 pt-0.5 bg-transparent border-0 p-0 cursor-pointer pointer-events-auto text-left hover:underline"
                                      title="Ver ficha del sonido y vídeos con esta música"
                                    >
                                      <span>🎵 {vid.music || 'Música Original - Fashion Finances Studio'}</span>
                                    </button>


                                  </div>

                              {/* 💖 High-fidelity Actions Column INSIDE the video container (Identical to image.png) */}
                              <div className="absolute right-1.5 sm:right-2.5 bottom-6 sm:bottom-10 z-30 flex flex-col items-center gap-2.5 sm:gap-3 pointer-events-auto select-none" id={`saved-vid-actions-column-${vid.id}`}>

                                {/* 1. Creator Avatar with follow (+) badge */}
                                <div className="relative group/creator-avatar cursor-pointer mb-0.5 shrink-0">
                                  <img
                                    src={vid.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                                    alt={vid.name || 'Creador'}
                                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-white shadow-xl transition-transform group-hover/creator-avatar:scale-105"
                                    referrerPolicy="no-referrer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedStoryForPreview({ id: vid.id, title: vid.title, image: vid.videoUrl, isVideo: true });
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleFollowSavedVideo(vid.id, e)}
                                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4.5 h-4.5 rounded-full flex items-center justify-center text-white text-[10px] font-black border border-slate-900 shadow-md transition-all cursor-pointer ${
                                      vid.isFollowing ? 'bg-emerald-500 scale-90' : 'bg-[#ff2d85] hover:scale-110 active:scale-90'
                                    }`}
                                    title={vid.isFollowing ? "Siguiendo" : "Seguir a este creador"}
                                  >
                                    {vid.isFollowing ? '✓' : '+'}
                                  </button>
                                </div>

                                {/* 2. Like / Me gusta button */}
                                <div className="flex flex-col items-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleLikeSavedVideo(vid.id, e)}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 active:scale-75 cursor-pointer backdrop-blur-md ${
                                      vid.isLiked
                                        ? 'bg-[#0b101d]/90 ring-2 ring-[#ff2d85] border-2 border-rose-500 shadow-[0_0_20px_rgba(254,44,85,0.85)] scale-105'
                                        : 'bg-black/50 hover:bg-black/70 text-white border border-white/20'
                                    }`}
                                    title={vid.isLiked ? "¡Marcado con Me Gusta!" : "Me gusta"}
                                  >
                                    <Heart className={`w-5 h-5 ${vid.isLiked ? 'fill-[#ff2d85] text-[#ff2d85] drop-shadow-[0_0_6px_rgba(254,44,85,0.9)] animate-heart-beat' : 'text-white'}`} />
                                  </button>
                                  <span className={`text-[10px] sm:text-[11px] font-black mt-1 drop-shadow-md select-none ${vid.isLiked ? 'text-[#ff2d85]' : 'text-white'}`}>
                                    {vid.likes || 842}
                                  </span>
                                </div>

                                {/* 3. Comment / Comentarios button */}
                                <div className="flex flex-col items-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenCommentsVideoId(openCommentsVideoId === vid.id ? null : vid.id);
                                    }}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md ${
                                      openCommentsVideoId === vid.id
                                        ? 'bg-rose-600 text-white ring-2 ring-rose-400'
                                        : 'bg-black/50 hover:bg-black/70 text-white border border-white/20'
                                    }`}
                                    title="Comentarios"
                                  >
                                    <MessageCircle className="w-5 h-5 text-white" />
                                  </button>
                                  <span className="text-[10px] sm:text-[11px] font-black text-white mt-1 drop-shadow-md select-none">
                                    {(customComments[vid.id]?.length || 0) + (mockCommentsMap[vid.id]?.length || 29)}
                                  </span>
                                </div>

                                {/* 4. Share / Compartir button */}
                                <div className="flex flex-col items-center shrink-0 relative">
                                  <button
                                    type="button"
                                    onClick={(e) => handleShareSavedVideo(vid.id, e)}
                                    className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 border border-white/20 text-white flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md"
                                    title="Compartir enlace de vídeo"
                                  >
                                    <Share2 className="w-4.5 h-4.5 text-white" />
                                  </button>
                                  <span className="text-[10px] sm:text-[11px] font-black text-white mt-1 drop-shadow-md select-none">
                                    {vid.shares || 12}
                                  </span>
                                </div>

                                {/* 5. Bookmark / Guardar vídeo button */}
                                <div className="flex flex-col items-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleFavoriteSavedVideo(vid.id, e)}
                                    className={`w-10 h-10 rounded-full border text-white flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md ${
                                      vid.isFavorited
                                        ? 'bg-amber-500/30 border-amber-400 text-amber-400 shadow-amber-500/30'
                                        : 'bg-black/50 hover:bg-black/70 border-white/20'
                                    }`}
                                    title="Guardar vídeo"
                                  >
                                    <Bookmark className={`w-4.5 h-4.5 ${vid.isFavorited ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
                                  </button>
                                  <span className="text-[10px] sm:text-[11px] font-black text-white mt-1 drop-shadow-md select-none">
                                    {vid.favoritesCount || 55}
                                  </span>
                                </div>

                                {/* 6. Spinning Music Disc -> Ficha del Sonido */}
                                <div className="flex flex-col items-center shrink-0 mt-0.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSoundSheetVideo({
                                        id: vid.id,
                                        username: (vid.username || vid.name || 'creator').toLowerCase().replace(/\s+/g, ''),
                                        name: vid.name || 'Creador',
                                        avatar: vid.avatar,
                                        videoUrl: vid.videoUrl,
                                        likes: vid.likes,
                                        description: vid.description || vid.title,
                                        music: vid.music || `Música Original - @${(vid.username || vid.name || 'studio').toLowerCase().replace(/\s+/g, '')}`,
                                        videoCategory: vid.category || vid.videoCategory || 'Fashion',
                                        musicRights: vid.musicRights,
                                        allowAudioReuse: vid.allowAudioReuse,
                                      });
                                    }}
                                    className={`custom-bg w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/85 hover:bg-black border-2 border-slate-700/80 hover:border-[#ff2d85] p-1 flex items-center justify-center shadow-xl cursor-pointer hover:scale-110 active:scale-95 transition backdrop-blur-md ${
                                      !isProfileVideoMuted ? 'animate-spin duration-[4000ms]' : ''
                                    }`}
                                    title="Ver ficha del sonido, vídeos con esta música y usar audio"
                                    aria-label="Ver ficha del sonido"
                                    id={`btn-profile-sound-sheet-${vid.id}`}
                                  >
                                    <Music className="w-4.5 h-4.5 text-[#ff2d85]" />
                                  </button>
                                </div>

                              </div>

                              {/* 🎁 VIRTUAL GIFT EXPLOSION OVERLAY */}
                              {giftExplosions[vid.id]?.show && (
                                <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none bg-black/45 animate-fade-in rounded-2xl">
                                  <div className="text-center space-y-2 animate-bounce">
                                    <div className="text-5xl drop-shadow-[0_4px_12px_rgba(251,191,36,0.8)] animate-pulse">
                                      {giftExplosions[vid.id].emoji}
                                    </div>
                                    <div className="bg-amber-500 text-black text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-lg border border-white/25">
                                      ¡REGALO ENVIADO!
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* 🔔 BELL NOTIFICATION / CHANNEL ACTIVITY OVERLAY */}
                              {bellNotifications[vid.id] && (
                                <div className="absolute top-12 inset-x-2 z-40 bg-slate-950/95 border border-indigo-500/40 text-white rounded-xl p-2.5 shadow-xl animate-scale-up text-left">
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                                    <span className="text-[8px] font-black uppercase text-indigo-400 tracking-wider">Actividad del Canal</span>
                                  </div>
                                  <p className="text-[9.5px] font-semibold text-slate-200 mt-1 leading-normal">
                                    🔔 @{(vid.name || 'Anonymous').toLowerCase()} ha subido nuevo material hoy. ¡Suscríbete para apoyarla!
                                  </p>
                                </div>
                              )}

                              {/* 🔗 VENTANA COMPARTIR VÍDEO DENTRO DE LA PANTALLA DEL TELÉFONO */}
                              <VideoShareModal
                                embedded={true}
                                isOpen={Boolean(shareModalVideo && shareModalVideo.id === vid.id)}
                                video={shareModalVideo}
                                onClose={() => setShareModalVideo(null)}
                                onShared={() => {
                                  const sharedId = shareModalVideo?.id;
                                  if (!sharedId) return;
                                  setCopiedVideoId(sharedId);
                                  setTimeout(() => setCopiedVideoId(null), 2000);
                                  setSavedVideos((prev: any[]) => {
                                    const next = prev.map((v: any) =>
                                      v.id === sharedId ? { ...v, shares: (v.shares || 12) + 1 } : v
                                    );
                                    try {
                                      localStorage.setItem(`saved_videos_${userProfile.id}`, JSON.stringify(next));
                                    } catch (_) {}
                                    return next;
                                  });
                                }}
                              />

                              {/* 🌐 SHARE COPIED TOAST OVERLAY */}
                              {copiedVideoId === vid.id && (
                                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-emerald-550 text-white px-2.5 py-1 rounded-full text-[9px] font-extrabold flex items-center gap-1 shadow-lg animate-scale-up">
                                  <span>✅</span>
                                  <span>¡Enlace copiado!</span>
                                </div>
                              )}

                              {/* 💬 INTERACTIVE COMMENTS OVERLAY (MOBILE COM-PANEL STYLE) */}
                              {openCommentsVideoId === vid.id && (
                                <div className="absolute inset-0 bg-black/60 z-35 flex flex-col justify-end rounded-2xl overflow-hidden animate-fade-in">
                                  <div 
                                    className="absolute inset-0 -z-10 cursor-pointer" 
                                    onClick={() => setOpenCommentsVideoId(null)} 
                                  />
                                  <div className="bg-white text-slate-900 rounded-t-2xl p-2.5 h-[70%] flex flex-col space-y-2 animate-slide-up relative">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                      <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider">
                                        Comentarios ({(customComments[vid.id]?.length || 0) + (mockCommentsMap[vid.id]?.length || 3)})
                                      </span>
                                      <button 
                                        onClick={() => setOpenCommentsVideoId(null)}
                                        className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Comment List */}
                                    <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                                      {/* Custom comments added by the user */}
                                      {(customComments[vid.id] || []).map((comm, cIdx) => (
                                        <div key={`custom-${cIdx}`} className="text-left space-y-0.5">
                                          <div className="flex items-center gap-1">
                                            <span className="text-[9px] font-extrabold text-indigo-600">@{comm.user}</span>
                                            <span className="text-[7.5px] text-slate-400">{comm.time}</span>
                                          </div>
                                          <p className="text-[10px] text-slate-700 leading-normal">{comm.text}</p>
                                        </div>
                                      ))}
                                      {/* Predefined mock comments */}
                                      {(mockCommentsMap[vid.id] || []).map((comm, cIdx) => (
                                        <div key={`mock-${cIdx}`} className="text-left space-y-0.5">
                                          <div className="flex items-center gap-1">
                                            <span className="text-[9px] font-extrabold text-slate-700">@{comm.user}</span>
                                            <span className="text-[7.5px] text-slate-400">{comm.time}</span>
                                          </div>
                                          <p className="text-[10px] text-slate-600 leading-normal">{comm.text}</p>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Input zone */}
                                    <div className="border-t border-slate-100 pt-1.5 flex gap-1 items-center">
                                      <input 
                                        type="text" 
                                        value={newCommentText}
                                        onChange={(e) => setNewCommentText(e.target.value)}
                                        placeholder="Escribe algo..."
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            handleVideoAddComment(vid.id);
                                          }
                                        }}
                                        className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[10px] focus:outline-hidden focus:ring-1 focus:ring-[#ff2d85] text-slate-900"
                                      />
                                      <button
                                        onClick={() => handleVideoAddComment(vid.id)}
                                        className="p-1 bg-[#ff2d85] hover:bg-rose-600 text-white rounded-lg transition active:scale-95 cursor-pointer"
                                        title="Enviar"
                                      >
                                        <Send className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}

                            </div>
                          ))}
                        </div>
                      )}
                      </div>
                      );
                    }

                    if (activeGalleryTab === 'watched_videos' || activeGalleryTab === 'shared') {
                      const categories = ['todos', 'Pasarela', 'Casting', 'Backstage', 'Joyería'];
                      const filteredVideos = watchedVideosList.filter(item => {
                        if (watchedCategoryFilter === 'todos') return true;
                        return (item.category || '').toLowerCase() === watchedCategoryFilter.toLowerCase();
                      });

                      return (
                        <div className="space-y-6 w-full text-left animate-fade-in" id="profile-watched-videos-section">
                          {/* Top Header Card */}
                          <div className="bg-gradient-to-r from-pink-50 via-rose-50 to-sky-50 border border-pink-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-sky-500 text-white flex items-center justify-center shadow-md shrink-0">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                  <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
                                </svg>
                              </div>
                              <div>
                                <h3 className="text-xs sm:text-sm font-black uppercase text-slate-900 tracking-wide flex items-center gap-2">
                                  <span>VIDEOS VISTOS</span>
                                  <span className="text-[10px] font-mono bg-pink-500 text-white px-2 py-0.5 rounded-full shadow-3xs">
                                    {filteredVideos.length} {filteredVideos.length === 1 ? 'vídeo' : 'vídeos'}
                                  </span>
                                </h3>
                                <p className="text-[11px] text-slate-500 font-medium">
                                  Historial de reproducciones y vídeos visualizados en desfiles, directos y canales.
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {watchedVideosList.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm('¿Deseas vaciar todo tu historial de vídeos vistos?')) {
                                      setWatchedVideosList([]);
                                      try {
                                        localStorage.removeItem(`user_watched_videos_${userProfile.id}`);
                                        localStorage.removeItem('user_watched_videos');
                                      } catch (_) {}
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 text-[11px] font-bold tracking-wide flex items-center justify-center gap-1 shadow-3xs transition active:scale-95 cursor-pointer"
                                  title="Vaciar historial de reproducción"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Vaciar historial</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (onNavigateToTab) {
                                    onNavigateToTab('casting_live');
                                  } else {
                                    window.dispatchEvent(new CustomEvent('navigate-to-tab', { detail: 'casting_live' }));
                                  }
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 cursor-pointer shrink-0"
                              >
                                <span>📺</span> Ver Canales
                              </button>
                            </div>
                          </div>

                          {/* Filter Categories */}
                          {watchedVideosList.length > 0 && (
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                              {categories.map((cat) => {
                                const count = cat === 'todos' 
                                  ? watchedVideosList.length 
                                  : watchedVideosList.filter(v => (v.category || '').toLowerCase() === cat.toLowerCase()).length;
                                const isSelected = watchedCategoryFilter.toLowerCase() === cat.toLowerCase();
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setWatchedCategoryFilter(cat.toLowerCase())}
                                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all cursor-pointer shrink-0 ${
                                      isSelected
                                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs scale-102'
                                        : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                                    }`}
                                  >
                                    {cat === 'todos' ? 'Todos' : cat} ({count})
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {filteredVideos.length === 0 ? (
                            <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200 w-full p-6">
                              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center border border-pink-200/60 shadow-xs">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
                                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                  <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
                                </svg>
                              </div>
                              <p className="text-sm font-black text-slate-800 mb-1">
                                No tienes vídeos vistos {watchedCategoryFilter !== 'todos' ? 'en esta categoría' : 'todavía'}
                              </p>
                              <p className="text-xs text-slate-500 max-w-md mx-auto mb-4 leading-relaxed">
                                Los vídeos que reproduzcas en los canales en directo, pasarelas de moda y castings se guardarán automáticamente aquí.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  if (onNavigateToTab) {
                                    onNavigateToTab('casting_live');
                                  } else {
                                    window.dispatchEvent(new CustomEvent('navigate-to-tab', { detail: 'casting_live' }));
                                  }
                                }}
                                className="px-4 py-2 bg-gradient-to-r from-pink-500 via-rose-500 to-sky-500 hover:opacity-95 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95 cursor-pointer inline-flex items-center gap-2"
                              >
                                <span>📺 Ir a los Canales en Directo</span>
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.5 w-full">
                              {filteredVideos.map((item, idx) => (
                                <div
                                  key={item.id || idx}
                                  className="group bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
                                >
                                  {/* Media Thumbnail */}
                                  <div 
                                    className="relative aspect-[9/14] bg-slate-950 overflow-hidden cursor-pointer"
                                    onClick={() => setSelectedWatchedVideo(item)}
                                  >
                                    <video
                                      src={item.videoUrl}
                                      poster={item.poster || item.thumbnail}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      muted
                                      playsInline
                                      loop
                                      onMouseEnter={(e) => {
                                        try { e.currentTarget.play(); } catch (_) {}
                                      }}
                                      onMouseLeave={(e) => {
                                        try { e.currentTarget.pause(); e.currentTarget.currentTime = 0; } catch (_) {}
                                      }}
                                    />
                                    {/* Gradient overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/35 pointer-events-none" />

                                    {/* Play button center hover hint */}
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                                      <div className="w-12 h-12 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg backdrop-blur-xs transform scale-90 group-hover:scale-100 transition-transform">
                                        <Play className="w-5 h-5 ml-0.5 fill-current" />
                                      </div>
                                    </div>

                                    {/* Category Badge */}
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-black/60 backdrop-blur-md text-white border border-white/20">
                                      {item.category || 'Pasarela'} 👑
                                    </span>

                                    {/* Watched Badge */}
                                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-black bg-pink-500/90 backdrop-blur-xs text-white flex items-center gap-1 shadow-sm">
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-2.5 h-2.5">
                                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                        <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
                                      </svg>
                                      <span>Visto {item.progress ? `${item.progress}%` : '100%'}</span>
                                    </span>

                                    {/* Progress bar at bottom of video thumbnail */}
                                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                                      <div 
                                        className="h-full bg-gradient-to-r from-pink-500 to-rose-400"
                                        style={{ width: `${item.progress || 100}%` }}
                                      />
                                    </div>

                                    {/* Author Info bottom overlay */}
                                    <div className="absolute bottom-2.5 inset-x-2.5 flex items-center gap-2 text-white">
                                      <img
                                        src={item.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                                        alt={item.username || 'user'}
                                        className="w-7 h-7 rounded-full object-cover border border-white/40 shadow-sm shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p 
                                          className="text-[11px] font-black truncate drop-shadow-md hover:underline cursor-pointer"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (onGoToModelProfile) {
                                              const targetM = (models || []).find((m: any) => m.username?.toLowerCase() === (item.username || '').toLowerCase() || m.name?.toLowerCase() === (item.name || '').toLowerCase());
                                              if (targetM) onGoToModelProfile(targetM.id, targetM);
                                            }
                                          }}
                                        >
                                          @{item.username || 'modelo'}
                                        </p>
                                        <p className="text-[9.5px] text-slate-300 truncate drop-shadow-sm font-medium">
                                          {item.duration ? `⏱ ${item.duration}` : ''} • {item.watchedAt || 'Reciente'}
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Details Card */}
                                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5 bg-white">
                                    <h4 className="text-[12px] font-bold text-slate-900 line-clamp-2 leading-snug">
                                      {item.title}
                                    </h4>

                                    {/* Stats row */}
                                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-100">
                                      <span className="flex items-center gap-1 font-bold text-slate-700">
                                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                                        {(item.likes || 1200).toLocaleString()}
                                      </span>
                                      <span className="flex items-center gap-1 font-bold text-slate-700">
                                        <Eye className="w-3 h-3 text-sky-500" />
                                        {(item.views || 4500).toLocaleString()} vistas
                                      </span>
                                      <span className="text-[9px] text-pink-600 font-bold bg-pink-50 px-1.5 py-0.5 rounded">
                                        {item.watchedAt || 'Visto'}
                                      </span>
                                    </div>

                                    {/* Action buttons */}
                                    <div className="flex items-center gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedWatchedVideo(item)}
                                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shadow-3xs"
                                        title="Ver vídeo completo"
                                      >
                                        <Play className="w-3 h-3 fill-current" />
                                        <span>Ver vídeo</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextList = watchedVideosList.filter((v: any) => (v.id || v.videoUrl) !== (item.id || item.videoUrl));
                                          setWatchedVideosList(nextList);
                                          try {
                                            localStorage.setItem(`user_watched_videos_${userProfile.id}`, JSON.stringify(nextList));
                                            localStorage.setItem('user_watched_videos', JSON.stringify(nextList));
                                          } catch (_) {}
                                        }}
                                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition active:scale-95 cursor-pointer"
                                        title="Quitar de vídeos vistos"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    let displayedPhotos = profilePhotos;
                    if (activeGalleryTab === 'saved') {
                      const savedKeys = Object.keys(bookmarkedPhotos).filter(k => bookmarkedPhotos[k]);
                      if (savedKeys.length > 0) {
                        displayedPhotos = savedKeys;
                      } else {
                        displayedPhotos = [profilePhotos[0], profilePhotos[3], profilePhotos[5]]
                          .filter(Boolean)
                          .filter(ph => bookmarkedPhotos[ph] !== false);
                      }
                    }
                    if (activeGalleryTab === 'reposts') {
                      const repostedKeys = Object.keys(repostedPhotos).filter(k => repostedPhotos[k]);
                      if (repostedKeys.length > 0) {
                        displayedPhotos = repostedKeys;
                      } else {
                        displayedPhotos = [profilePhotos[2], profilePhotos[4], profilePhotos[7]]
                          .filter(Boolean)
                          .filter(ph => repostedPhotos[ph] !== false);
                      }
                    }
                    if (activeGalleryTab === 'tagged') {
                      displayedPhotos = [profilePhotos[1], profilePhotos[6], profilePhotos[8]]
                        .filter(Boolean)
                        .filter(ph => !hiddenTaggedPhotos.includes(ph));
                    }

                    displayedPhotos = displayedPhotos.filter(ph => ph && !deletedPhotoUrls.includes(ph));

                    return (
                      <div className="space-y-5 w-full text-left">
                        {/* Categories Bar matching image.png & z.png request */}
                        {activeGalleryTab === 'saved' && (
                          <div className="bg-white border border-slate-200/80 rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-center gap-1.5 shadow-2xs w-full">
                            {[
                              { id: 'Todos', label: 'TODOS 💅' },
                              { id: 'Fashion', label: 'FASHION ✈️' },
                              { id: 'Finanzas', label: 'FINANZAS 📉' },
                              { id: 'Modelos', label: 'RUNWAY 👑' },
                              { id: 'BackStage', label: 'BACKSTAGE 🎬' },
                              { id: 'Investors', label: 'JEWELLERY 💎' },
                              { id: 'Casting', label: 'CASTING 👠' },
                              { id: 'Fitnes', label: 'FITNES 💪' },
                              { id: 'Beauty', label: 'BEAUTY 💄' },
                              { id: 'Influencer', label: 'INFLUENCER 🏢' },
                              { id: 'Luxury', label: 'LUXURY 🍸' },
                              { id: 'Interview', label: 'INTERVIEW 🎙️' }
                            ].map(cat => {
                              const isActive = savedCategoryFilter === cat.id;
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => setSavedCategoryFilter(cat.id as any)}
                                  className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-black tracking-wide border cursor-pointer transition-all duration-200 active:scale-95 uppercase ${
                                    isActive 
                                      ? 'bg-[#ff2d85] border-[#ff2d85] text-white shadow-sm scale-105' 
                                      : 'bg-white border-slate-200 text-slate-900 hover:bg-pink-50/50 hover:border-pink-200 shadow-2xs'
                                  }`}
                                >
                                  {cat.label}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {activeGalleryTab === 'saved' ? (() => {
                          const displayedSavedItems = savedBookmarksList.filter((item: any) => {
                            if (savedCategoryFilter === 'Todos') return true;
                            const itemCat = normalizeSavedCategory(item.category || item.videoCategory || '');
                            const filterCat = normalizeSavedCategory(savedCategoryFilter);
                            return itemCat === filterCat;
                          });

                          return displayedSavedItems.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                              {displayedSavedItems.map((item, idx) => (
                                <div
                                  key={item.id || idx}
                                  className="relative aspect-[4/5] sm:aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 group shadow-md border border-slate-200/60 cursor-pointer select-none"
                                  onClick={(e) => {
                                    if (item.videoUrl) {
                                      setPlayingSavedVideoUrl(item.videoUrl);
                                    } else {
                                      handleOpenEnlargedPhoto(item.url || item.poster, item.title || 'Foto Guardada', undefined, undefined, e);
                                    }
                                  }}
                                >
                                  {item.videoUrl ? (
                                    <div className="w-full h-full relative">
                                      <video
                                        src={item.videoUrl}
                                        poster={item.poster || item.thumbnail}
                                        className="w-full h-full object-cover"
                                        muted
                                        playsInline
                                        loop
                                        onMouseEnter={(e) => (e.target as HTMLVideoElement).play().catch(() => {})}
                                        onMouseLeave={(e) => {
                                          const v = e.target as HTMLVideoElement;
                                          v.pause();
                                          v.currentTime = 0;
                                        }}
                                      />
                                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all pointer-events-none" />
                                      <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/70 backdrop-blur-md text-white text-[10px] sm:text-[11px] font-bold shadow-md pointer-events-none">
                                        <span>🎬</span>
                                        <span className="truncate max-w-[110px] sm:max-w-[140px]">{item.title || item.name || 'Vídeo'}</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <img
                                      src={item.url || item.poster}
                                      alt={item.title || 'Foto Guardada'}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      referrerPolicy="no-referrer"
                                    />
                                  )}

                                  {/* Botón X superior derecho para eliminar (idéntico a la captura z.png) */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteSavedBookmark(item.id || item.url);
                                    }}
                                    className="absolute top-2.5 right-2.5 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-all duration-200 active:scale-90 hover:scale-110 cursor-pointer shadow-md backdrop-blur-xs"
                                    title="Eliminar de guardados"
                                  >
                                    <X className="w-4 h-4 stroke-[3]" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 w-full col-span-2">
                              <span className="text-3xl block mb-2">🔖</span>
                              <p className="text-xs font-black text-slate-700">
                                No hay vídeos guardados en la categoría {savedCategoryFilter}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1">
                                Haz clic en el icono guardar de cualquier vídeo de {savedCategoryFilter} para que quede guardado aquí.
                              </p>
                              <button
                                type="button"
                                onClick={() => setSavedCategoryFilter('Todos')}
                                className="mt-3 px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-[11px] font-bold cursor-pointer hover:bg-slate-800 transition active:scale-95"
                              >
                                Ver todos los guardados
                              </button>
                            </div>
                          );
                        })() : displayedPhotos.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {displayedPhotos.map((ph, idx) => {
                          const interaction = getPhotoInteraction(ph);
                          const hasLiked = !!interaction.likes[userProfile.id];
                          const userReaction = interaction.reactions?.[userProfile.id] || (hasLiked ? '❤️' : null);
                          const isSelectedForWinner = currentModel?.selectedWinnerPhotos?.includes(ph);

                          return (
                            <div
                              key={idx}
                              onMouseEnter={() => setHoveredPhotoUrl(ph)}
                              onMouseLeave={() => {
                                setHoveredPhotoUrl(null);
                                if (pinnedGiftIdRef.current !== ph) {
                                  setHoveredHeartAndGiftPhotoUrl(null);
                                }
                                if (pinnedStickersIdRef.current !== ph) {
                                  setHoveredStickersPostId(null);
                                }
                              }}
                              className={`flex flex-col bg-white rounded-2xl overflow-visible border border-slate-200 group transition duration-300 hover:shadow-md relative ${
                                hoveredStickersPostId === ph || hoveredHeartAndGiftPhotoUrl === ph ? 'z-40' : 'hover:z-30'
                              }`}
                            >

                              {/* Interactive Image Box: clicking enlarges the photo */}
                              <div 
                                onClick={(e) => {
                                  handleOpenEnlargedPhoto(
                                    ph,
                                    `${userProfile.name} - Foto ${idx + 1}`,
                                    displayedPhotos,
                                    idx,
                                    e
                                  );
                                }}
                                className="aspect-square w-full rounded-t-2xl relative overflow-hidden bg-slate-100 select-none cursor-pointer group/imgbox"
                                title="Haz clic para ver en tamaño ampliado"
                              >
                                <div className="w-full h-full rounded-t-2xl overflow-hidden">
                                  <img 
                                    src={ph} 
                                    alt={`fashion ${idx}`} 
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover block transition-transform duration-300 group-hover/imgbox:scale-[1.03]"
                                  />
                                </div>

                                {/* Deletion button in top-right of the image */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleDeletePhoto(ph);
                                    if (activeGalleryTab === 'saved') {
                                      handleToggleBookmark(ph);
                                    } else if (activeGalleryTab === 'reposts') {
                                      handleToggleRepost(ph);
                                    } else if (activeGalleryTab === 'tagged') {
                                      handleRemoveTaggedPhoto(ph);
                                    }
                                  }}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  className="absolute top-2.5 right-2.5 z-30 w-8 h-8 rounded-full bg-black/45 text-white hover:text-white hover:bg-rose-600 flex items-center justify-center transition-all duration-200 active:scale-90 hover:scale-115 cursor-pointer shadow-md"
                                  title={
                                    activeGalleryTab === 'saved' ? "Eliminar de guardados" :
                                    activeGalleryTab === 'reposts' ? "Eliminar repost" :
                                    activeGalleryTab === 'tagged' ? "Quitar etiqueta" :
                                    "Eliminar esta foto"
                                  }
                                >
                                  <X className="w-4.5 h-4.5 stroke-[3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
                                </button>

                                {/* 📤 SHARE OVERLAY: Covering the image */}
                                {!selectedPhotoForLightbox && activeShareMenuPostId === ph && renderShareOverlay(ph, ph)}

                                {/* 💝 STICKERS & REACCIONES OVERLAY: Matching the exact size of the image */}
                                {!selectedPhotoForLightbox && hoveredStickersPostId === ph &&
                                  renderCompactStickersPopup(ph, true, false, true, 'rounded-t-2xl')
                                }

                                {/* 🎁 REGALOS EXTRA OVERLAY: Matching the exact size of the image */}
                                {!selectedPhotoForLightbox && hoveredHeartAndGiftPhotoUrl === ph &&
                                  renderCompactGiftsPopup(ph, true, false, true, 'rounded-t-2xl')
                                }
                              </div>
 
                              {/* Action Row styled exactly like image.png */}
                              {renderHighFidelityActionRow(
                                ph,
                                interaction.likeCount,
                                interaction.comments.length,
                                repostCounts[ph] ?? Math.floor((ph.length % 7) + 2),
                                hasLiked,
                                !!bookmarkedPhotos[ph],
                                !!repostedPhotos[ph],
                                (e) => {
                                  e.stopPropagation();
                                  handleLikePhoto(ph, e);
                                  if (stickersHoverTimeoutRef.current) clearTimeout(stickersHoverTimeoutRef.current);
                                  if (giftHoverTimeoutRef.current) clearTimeout(giftHoverTimeoutRef.current);
                                  pinnedGiftIdRef.current = null;
                                  setHoveredHeartAndGiftPhotoUrl(null);
                                  setActiveShareMenuPostId(null);
                                  if (pinnedStickersIdRef.current === ph) {
                                    pinnedStickersIdRef.current = null;
                                    setHoveredStickersPostId(null);
                                  } else {
                                    pinnedStickersIdRef.current = ph;
                                    setHoveredStickersPostId(ph);
                                  }
                                },
                                (e) => {
                                  e.stopPropagation();
                                  if (stickersHoverTimeoutRef.current) clearTimeout(stickersHoverTimeoutRef.current);
                                  if (giftHoverTimeoutRef.current) clearTimeout(giftHoverTimeoutRef.current);
                                  pinnedStickersIdRef.current = null;
                                  setHoveredStickersPostId(null);
                                  setActiveShareMenuPostId(null);
                                  if (pinnedGiftIdRef.current === ph) {
                                    pinnedGiftIdRef.current = null;
                                    setHoveredHeartAndGiftPhotoUrl(null);
                                  } else {
                                    pinnedGiftIdRef.current = ph;
                                    setHoveredHeartAndGiftPhotoUrl(ph);
                                  }
                                },
                                (e) => handleOpenPhotoLightbox(ph, e),
                                () => handleToggleRepost(ph),
                                (e) => {
                                  e.stopPropagation();
                                  pinnedStickersIdRef.current = null;
                                  pinnedGiftIdRef.current = null;
                                  setHoveredStickersPostId(null);
                                  setHoveredHeartAndGiftPhotoUrl(null);
                                  setActiveShareMenuPostId(activeShareMenuPostId === ph ? null : ph);
                                },
                                () => handleToggleBookmark(ph),
                                ph,
                                true
                              )}
                              
                              {!selectedPhotoForLightbox && giftConfirmPhotoUrl === ph && renderConfirmGiftOverlay(ph)}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic py-6 text-center">No hay fotos en esta sección.</p>
                    )}
                  </div>
                );
                  })()}
                </div>
              );
            })()}
              </>
            ) : (
              renderMuroFeed()
            )}

            {/* Legacy block disabled */}
            {false && (() => {
              const profilePhotos = currentModel ? currentModel.photos : investorPhotos;
              return profilePhotos && profilePhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-2.5">
                  {profilePhotos.map((ph, idx) => {
                    const interaction = getPhotoInteraction(ph);
                    const hasLiked = !!interaction.likes[userProfile.id];
                    return (
                      <div 
                        key={idx} 
                        className="flex flex-col bg-slate-50 rounded-xl overflow-hidden border border-slate-200 group transition duration-200 hover:shadow-xs relative"
                      >
                      {/* Interactive Image box */}
                      <div 
                        onClick={(e) => handleOpenPhotoLightbox(ph, e)}
                        className="aspect-square w-full overflow-hidden bg-slate-200 relative cursor-pointer"
                        title="Haz clic para ampliar la foto"
                      >
                        <img 
                          src={ph} 
                          alt={`fashion ${idx}`} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      </div>

                      {/* Photo Selection check row to choose photos for final slider */}
                      {currentModel && (
                        <div className="bg-white border-t border-slate-150 py-1.5 px-1.5 flex items-center justify-between shrink-0 select-none">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleWinnerPhoto(ph);
                            }}
                            className={`w-full py-1 px-1.5 rounded-md text-[9px] font-extrabold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                              currentModel.selectedWinnerPhotos?.includes(ph)
                                ? 'bg-amber-500/15 text-amber-700 border-amber-500/40 shadow-xs'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-500/5 hover:text-amber-700 hover:border-amber-300'
                            }`}
                            title="Selecciona esta foto para que sea mostrada en el slider de patrocinador za.png en las votaciones finales"
                          >
                            <span className="truncate flex items-center gap-1">
                              {currentModel.selectedWinnerPhotos?.includes(ph)
                                ? '🏆 Elegida para Finales'
                                : 'Elegir para Votaciones'}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Info & Action Bar Directly Below */}
                      <div className="p-1 flex items-center justify-between bg-white border-t border-slate-150 text-[10px] font-semibold text-slate-500 gap-0.5 shrink-0">
                        {/* Interactive Like action */}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLikePhoto(ph);
                          }}
                          className={`flex items-center gap-0.5 justify-center hover:bg-slate-100 rounded-md p-1 transition cursor-pointer grow shrink-0 min-w-0 ${
                            hasLiked ? 'text-rose-600' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title={hasLiked ? 'Quitar Me gusta' : 'Me gusta'}
                        >
                          <Heart className={`w-3 h-3 shrink-0 ${hasLiked ? 'fill-current text-rose-500' : ''}`} />
                          <span className="font-mono text-[9px] truncate">{interaction.likeCount}</span>
                        </button>

                        {/* Interactive Comments preview to open lightbox */}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPhotoLightbox(ph, e);
                          }}
                          className="flex items-center gap-0.5 justify-center hover:bg-slate-100 rounded-md p-1 text-slate-500 hover:text-slate-800 transition cursor-pointer grow shrink-0 min-w-0"
                          title="Comentar"
                        >
                          <MessageSquare className="w-3" />
                          <span className="font-mono text-[9px] truncate">{interaction.comments.length}</span>
                        </button>

                        {/* Share photo url connection */}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleRepost(ph);
                          }}
                          className={`rounded-md p-1 transition cursor-pointer shrink-0 ${
                            repostedPhotos[ph]
                              ? 'bg-rose-50/40 text-pink-500 hover:bg-rose-100/40'
                              : 'hover:bg-slate-100 text-slate-400 hover:text-indigo-600'
                          }`}
                          title="Compartir en mi muro"
                        >
                          <Share2 className={`w-3 ${repostedPhotos[ph] ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No tienes fotos en tu colección.</p>
            );
            })()}
          </div>
        </aside>
      </div>

      {/* 📸 UPDATE AVATAR URL MODAL DIALOG */}
      {isEditingAvatar && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-150 animate-fade-in">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-indigo-600 animate-pulse" />
                <span>Actualizar Imagen de Perfil</span>
              </h3>
              <button 
                onClick={() => { setIsEditingAvatar(false); setTempAvatarUrl(userProfile.avatar); }}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-500">
                Carga un archivo de imagen desde tu ordenador para actualizar tu foto de perfil.
              </p>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Seleccionar Foto desde tu ordenador (Escritorio):</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const dataUrl = await compressAndResizeImage(file);
                          setTempAvatarUrl(dataUrl);
                          // Immediately apply and save the uploaded profile picture
                          const nextProfile = {
                            ...userProfile,
                            avatar: dataUrl
                          };
                          onUpdateProfile(nextProfile);
                          
                          const nextModels = models.map(m => {
                            if (m.id === userProfile.id) {
                              return { ...m, avatar: dataUrl };
                            }
                            return m;
                          });
                          onUpdateModels(nextModels);
                          setIsEditingAvatar(false);
                        } catch (err) {
                          console.error('Error compressing avatar:', err);
                        }
                      }
                    }}
                    className="hidden"
                    id="avatar-photo-upload-desktop"
                  />
                  <label
                    htmlFor="avatar-photo-upload-desktop"
                    className="bg-indigo-650 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-white" />
                    <span>Seleccionar Foto</span>
                  </label>
                </div>
              </div>

              {tempAvatarUrl.trim() && (
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase">Vista Previa:</span>
                  <div className="flex justify-center">
                    <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-indigo-500/30 p-0.5">
                      <img 
                        src={tempAvatarUrl.trim() || undefined} 
                        alt="Preview Avatar" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover" 
                        onError={(e) => { 
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setIsEditingAvatar(false); setTempAvatarUrl(userProfile.avatar); }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleAvatarSave}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar nueva foto</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 📹 SELECT COVER VIDEO MODAL DIALOG */}
      {isSelectingCoverVideo && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-xl border border-slate-150 animate-fade-in text-left overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center pb-2.5 border-b border-rose-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-display uppercase tracking-wide">
                <Film className="w-4 h-4 text-[#ff2d85] animate-pulse" />
                <span>Gestión de Vídeos de Portada (Landing Page)</span>
              </h3>
              <button 
                onClick={() => setIsSelectingCoverVideo(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-base bg-transparent border-0 cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {/* Crucial Instructions Banner */}
            <div className="bg-gradient-to-br from-pink-50 to-indigo-50/70 p-4 rounded-xl border border-pink-100 space-y-3 shadow-xs">
              <div>
                <p className="text-xs font-black text-rose-750 uppercase tracking-wide">📢 Información Oficial para Modelos Patrocinadoras</p>
                <div className="text-xs text-slate-700 font-semibold leading-relaxed mt-1">
                  Sube aquí el vídeo que se verá en el ranking de la página de inicio. ¡Este vídeo es tu carta de presentación inmediata ante marcas, inversores y patrocinadores!
                </div>
              </div>
              <div className="border-t border-white/60 pt-2">
                <p className="text-[11px] font-bold text-indigo-750 flex items-center gap-1">
                  📸 REQUISITO DE GRABACIÓN EN PRIMER PLANO:
                </p>
                <p className="text-xs text-slate-600 leading-normal pl-4 mt-0.5">
                  El vídeo debe grabarse obligatoria y exclusivamente en <strong className="text-slate-800">primer plano (con zoom en rostro y hombros, en formato selfie/vertical)</strong> para que se vea claro y profesional.
                </p>
              </div>
            </div>

            {/* Content Examples Section */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black tracking-widest text-[#cf1946] uppercase">💡 Ejemplos de Contenido que debes Expresar en el Vídeo:</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                  <strong className="text-slate-850 block">🔥 Captación de Referidos</strong>
                  <p className="text-slate-600 leading-relaxed">
                    "Unete a mi equipo de inversores. Con nuestro sistema ganas un 50% de comisiones pasivas de todos los afiliados. ¡Apóyame para conseguir mejores ganancias!"
                  </p>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                  <strong className="text-slate-850 block">👗 Pasarela y Atelier</strong>
                  <p className="text-slate-600 leading-relaxed">
                    "Consigue acceso a mis fotos exclusivas de pasarela y apadrina mis eventos de moda comprando mis vestidos digitales en el catálogo del Atelier."
                  </p>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                  <strong className="text-slate-850 block">✨ Mensaje de Bienvenida</strong>
                  <p className="text-slate-600 leading-relaxed">
                    "Hola, soy tu modelo favorita. Patrocina mi próximo desfile VIP de Milán y obtén recompensas exclusivas que te enviaré directamente."
                  </p>
                </div>
              </div>
            </div>

            {/* Video Slot Management (Upto 3 slots) */}
            <div className="space-y-3">
              <div className="flex justify-between items-baseline">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Tus 3 Vídeos Guardados de Portada:
                </label>
                <span className="text-[10px] text-slate-400 font-mono">Guarda hasta 3 vídeos y elige cuál sale activo</span>
              </div>
              
              <div className="space-y-3">
                {coverVideoSlots.map((slot, sIdx) => {
                  const isActive = activeSlotId === slot.id;
                  return (
                    <div 
                      key={slot.id}
                      className={`p-3.5 rounded-xl border-2 transition duration-200 ${
                        isActive 
                          ? 'border-indigo-600 bg-indigo-50/20' 
                          : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                            isActive ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'
                          }`}>
                            {sIdx + 1}
                          </span>
                          <input 
                            type="text"
                            value={slot.name}
                            onChange={(e) => {
                              const nextSlots = coverVideoSlots.map(s => s.id === slot.id ? { ...s, name: e.target.value } : s);
                              setCoverVideoSlots(nextSlots);
                              localStorage.setItem(`cover_video_slots_${userProfile.id}`, JSON.stringify(nextSlots));
                            }}
                            className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-0 outline-none p-0.5 w-[220px]"
                            placeholder="Nombre del vídeo"
                            title="Haz clic para renombrar el vídeo"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSlotId(slot.id);
                            localStorage.setItem(`active_cover_slot_id_${userProfile.id}`, slot.id);
                            localStorage.setItem('landing_page_cover_video_url', slot.url);
                          }}
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border-0 cursor-pointer transition ${
                            isActive 
                              ? 'bg-indigo-600 text-white font-sans' 
                              : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 shadow-xs font-sans'
                          }`}
                        >
                          {isActive ? '✓ Seleccionado' : 'Elegir para Inicio'}
                        </button>
                      </div>

                      {/* 16:9 Video Upload and Preview Container */}
                      <div className="mt-3.5">
                        <div className="aspect-video w-full bg-slate-950 rounded-xl overflow-hidden relative border border-slate-200 flex flex-col items-center justify-center text-center p-4">
                          {slot.url ? (
                            <>
                              <video 
                                src={slot.url} 
                                className="absolute inset-0 w-full h-full object-cover" 
                                controls 
                                muted 
                                loop 
                                playsInline
                              />
                              <div className="absolute top-2 right-2 flex gap-1.5 z-30">
                                <label className="bg-black/70 hover:bg-black/90 text-white p-2 rounded-lg text-[10px] font-bold cursor-pointer transition flex items-center gap-1 border border-white/20 select-none">
                                  <span>🔄 Cambiar</span>
                                  <input 
                                    type="file" 
                                    accept="video/*" 
                                    className="hidden" 
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const fileUrl = URL.createObjectURL(file);
                                        const nextSlots = coverVideoSlots.map(s => s.id === slot.id ? { ...s, url: fileUrl, filename: file.name } : s);
                                        setCoverVideoSlots(nextSlots);
                                        localStorage.setItem(`cover_video_slots_${userProfile.id}`, JSON.stringify(nextSlots.map(s => ({ id: s.id, name: s.name, url: s.url.startsWith('blob:') ? '' : s.url, filename: s.filename }))));
                                        if (isActive) {
                                          localStorage.setItem('landing_page_cover_video_url', fileUrl);
                                        }
                                        alert(`🎉 Vídeo "${file.name}" cargado con éxito en esta ranura.`);
                                      }
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextSlots = coverVideoSlots.map(s => s.id === slot.id ? { ...s, url: '', filename: '' } : s);
                                    setCoverVideoSlots(nextSlots);
                                    localStorage.setItem(`cover_video_slots_${userProfile.id}`, JSON.stringify(nextSlots.map(s => ({ id: s.id, name: s.name, url: '', filename: '' }))));
                                    if (isActive) {
                                      localStorage.removeItem('landing_page_cover_video_url');
                                    }
                                  }}
                                  className="bg-red-650 hover:bg-red-700 text-white p-2 rounded-lg text-[10px] font-bold cursor-pointer transition border border-red-500 flex items-center justify-center"
                                >
                                  Quitar
                                </button>
                              </div>
                              {isActive && (
                                <div className="absolute top-2 left-2 bg-[#db2777] text-white text-[9px] font-black tracking-wide px-2 py-1 rounded-md z-30">
                                  ACTIVO EN PORTADA
                                </div>
                              )}
                              {slot.filename && (
                                <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] font-mono px-2 py-0.5 rounded-md backdrop-blur-xs max-w-[80%] truncate z-30">
                                  📄 {slot.filename}
                                </div>
                              )}
                            </>
                          ) : (
                            <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-6 hover:bg-slate-900/[0.04] transition group">
                              <Film className="w-10 h-10 text-red-600 animate-pulse mb-2 group-hover:scale-110 duration-200" />
                              <span className="text-xs font-black text-slate-800 uppercase tracking-wide">Cargar vídeo de escritorio</span>
                              <span className="text-[10px] text-slate-500 mt-1">Soporta formato MP4, WebM (Grabación selfie vertical o landscape)</span>
                              <span className="text-[9px] text-[#db2777] font-bold mt-2.5 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-100 font-mono">
                                Relación de aspecto: 16:9 (Recomendado: 1920 x 1080 píxeles)
                              </span>
                              <input 
                                type="file" 
                                accept="video/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const fileUrl = URL.createObjectURL(file);
                                    const nextSlots = coverVideoSlots.map(s => s.id === slot.id ? { ...s, url: fileUrl, filename: file.name } : s);
                                    setCoverVideoSlots(nextSlots);
                                    localStorage.setItem(`cover_video_slots_${userProfile.id}`, JSON.stringify(nextSlots.map(s => ({ id: s.id, name: s.name, url: s.url.startsWith('blob:') ? '' : s.url, filename: s.filename }))));
                                    if (isActive) {
                                      localStorage.setItem('landing_page_cover_video_url', fileUrl);
                                    }
                                    alert(`🎉 Vídeo "${file.name}" cargado con éxito en esta ranura.`);
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setIsSelectingCoverVideo(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition animate-fade-in"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const activeSlot = coverVideoSlots.find(s => s.id === activeSlotId);
                  if (activeSlot && activeSlot.url) {
                    localStorage.setItem('landing_page_cover_video_url', activeSlot.url);
                    alert(`✨ ¡El vídeo "${activeSlot.name}" ha sido asignado y activado para la Landing Page!`);
                  } else {
                    localStorage.removeItem('landing_page_cover_video_url');
                    alert('✨ Se ha restablecido el fondo animado por defecto para la Landing Page.');
                  }
                  setIsSelectingCoverVideo(false);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition animate-fade-in flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5 text-[#db2777]" />
                <span>Aplicar a Portada de Inicio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🎬 MODAL REPRODUCTOR DE VÍDEOS VISTOS */}
      {selectedWatchedVideo && (
        <div 
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in"
          onClick={() => setSelectedWatchedVideo(null)}
        >
          <div 
            className="relative bg-slate-900 border border-white/10 rounded-2xl sm:rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top modal bar */}
            <div className="p-3 sm:p-4 bg-slate-950/80 border-b border-white/10 flex items-center justify-between z-10">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={selectedWatchedVideo.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                  alt={selectedWatchedVideo.username || 'modelo'}
                  className="w-8 h-8 rounded-full object-cover border border-pink-400 shrink-0"
                />
                <div className="min-w-0">
                  <p 
                    className="text-white text-xs font-black truncate hover:underline cursor-pointer"
                    onClick={() => {
                      if (onGoToModelProfile) {
                        const targetM = (models || []).find((m: any) => m.username?.toLowerCase() === (selectedWatchedVideo.username || '').toLowerCase() || m.name?.toLowerCase() === (selectedWatchedVideo.name || '').toLowerCase());
                        if (targetM) {
                          setSelectedWatchedVideo(null);
                          onGoToModelProfile(targetM.id, targetM);
                        }
                      }
                    }}
                  >
                    @{selectedWatchedVideo.username || 'modelo'}
                  </p>
                  <p className="text-slate-400 text-[10px] truncate">
                    {selectedWatchedVideo.title || 'Vídeo visto'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-pink-500/20 text-pink-300 border border-pink-500/30">
                  {selectedWatchedVideo.category || 'Pasarela'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedWatchedVideo(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                  title="Cerrar reproductor"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Video player */}
            <div className="relative bg-black flex items-center justify-center flex-1 min-h-[350px] max-h-[60vh] overflow-hidden">
              <video
                src={selectedWatchedVideo.videoUrl}
                poster={selectedWatchedVideo.poster || selectedWatchedVideo.thumbnail}
                controls
                autoPlay
                playsInline
                className="w-full h-full max-h-[60vh] object-contain"
              />
            </div>

            {/* Bottom info */}
            <div className="p-3.5 sm:p-4 bg-slate-950/90 text-left space-y-2 border-t border-white/10">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-bold text-rose-400">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  {(selectedWatchedVideo.likes || 1200).toLocaleString()} Me gusta
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-400">
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  {(selectedWatchedVideo.views || 4500).toLocaleString()} reproducciones
                </span>
                <span className="text-[10px] text-pink-400 bg-pink-950/50 px-2 py-0.5 rounded-full border border-pink-500/30">
                  {selectedWatchedVideo.watchedAt || 'Visto recientemente'}
                </span>
              </div>
              <p className="text-white text-xs font-medium leading-relaxed">
                {selectedWatchedVideo.title}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 🖼️ INTERACTIVE PHOTO LIGHTBOX MODEL WITH LIKES AND COMMENTS */}
      {selectedPhotoForLightbox && (() => {
        const activeInteraction = getPhotoInteraction(selectedPhotoForLightbox);
        const hasLiked = !!activeInteraction.likes[userProfile.id];

        return (
          <div 
            className="fixed inset-0 z-[120] bg-transparent"
            onClick={handleClosePhotoLightbox}
          >
            {/* Lightbox backdrop strictly constrained to the profile page width on desktop */}
            <div
              className="fixed inset-y-0 z-[121] bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fade-in duration-200 rounded-none sm:rounded-2xl"
              style={
                lightboxBounds
                  ? { left: `${lightboxBounds.left}px`, width: `${lightboxBounds.width}px` }
                  : { left: 0, right: 0 }
              }
              onClick={handleClosePhotoLightbox}
            >
              {/* Top-Right Close Button positioned inside the page-width overlay */}
              <button
                type="button"
                onClick={handleClosePhotoLightbox}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="hidden md:flex absolute top-3 right-3 z-[130] bg-slate-900/90 hover:bg-black text-white px-3 py-1.5 rounded-full items-center gap-1.5 shadow-xl transition-all duration-150 cursor-pointer text-xs font-bold border border-white/20 backdrop-blur-md hover:scale-105 active:scale-95"
                title="Cerrar (Esc)"
              >
                <X className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Cerrar</span>
              </button>

              {/* Lightbox Container */}
              <div 
                className="bg-white rounded-3xl overflow-hidden max-w-3xl w-full max-h-[85vh] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] border border-slate-200/40 relative z-10 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-150 transition-all duration-300"
                onClick={(e) => e.stopPropagation()}
              >
              
                {/* Close Button on Mobile Stage */}
                <button 
                  type="button"
                  onClick={handleClosePhotoLightbox}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="absolute top-3 right-3 md:hidden z-30 bg-slate-950/80 hover:bg-slate-950 text-white w-8 h-8 rounded-full flex items-center justify-center transition duration-150 shadow-md cursor-pointer"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* LEFT: Image Stage */}
                <div className="md:w-[54%] bg-[#0d0f14] flex items-center justify-center p-0 relative min-h-[200px] sm:min-h-[280px] md:h-[410px] lg:h-[460px] overflow-hidden rounded-t-3xl md:rounded-l-3xl md:rounded-tr-none group/stage">
                  {/* Ambient Blur Glow Background */}
                  <img 
                    src={selectedPhotoForLightbox} 
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-25 scale-110 pointer-events-none select-none"
                  />

                  <img 
                    src={selectedPhotoForLightbox} 
                    alt="Muestra de moda en grande"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain max-h-[34vh] sm:max-h-[38vh] md:max-h-[460px] relative z-10 transition-all duration-300 group-hover/stage:scale-[1.015] cursor-pointer"
                    onClick={(e) => {
                      const ph = selectedPhotoForLightbox;
                      const allPhotos = (currentModel ? currentModel.photos : investorPhotos) || [];
                      handleOpenEnlargedPhoto(ph, userProfile.name, allPhotos, allPhotos.indexOf(ph), e);
                    }}
                  />

                  {giftConfirmPhotoUrl === selectedPhotoForLightbox && renderConfirmGiftOverlay(selectedPhotoForLightbox, true)}
                </div>

                {/* RIGHT: Feed panel with Likes and comments */}
                <div className="md:w-[46%] flex flex-col h-[420px] md:h-[410px] lg:h-[460px] justify-between bg-white relative">
                
                {/* Header (Model profile card link) */}
                <div className="p-4 border-b border-slate-150 flex justify-between items-center bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <img 
                      src={userProfile.avatar} 
                      alt={userProfile.name} 
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-2xs"
                    />
                    <div className="text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800 text-xs block leading-none">{userProfile.name}</span>
                        {isProfileVerified && (
                          <div className="w-3.5 h-3.5 rounded-full bg-blue-500 flex items-center justify-center shrink-0" title="Verificado">
                            <Check className="w-2 text-white stroke-[4px]" />
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">@{userProfile.username}</span>
                    </div>
                  </div>

                  {/* Close button in header */}
                  <button 
                    type="button"
                    onClick={handleClosePhotoLightbox}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    className="flex text-slate-400 hover:text-slate-800 p-1.5 hover:bg-slate-100 rounded-full transition duration-150 cursor-pointer items-center justify-center"
                    title="Cerrar (Esc)"
                  >
                    <X className="w-5 h-5 stroke-[2]" />
                  </button>
                </div>

                {/* Main Scrollable Comments Thread */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/20 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                  {activeInteraction.comments.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                      <MessageSquare className="w-8 h-8 text-slate-300 stroke-[1.5] mb-2" />
                      <p className="text-[11px] font-bold text-slate-500">No hay comentarios en esta foto.</p>
                      <p className="text-[9.5px] text-slate-400">¡Sé el primero en redactar tu opinión!</p>
                    </div>
                  ) : (
                    activeInteraction.comments.map((comm) => (
                      <div key={comm.id} className="flex flex-col gap-1 text-xs text-left">
                        <div className="flex gap-2.5 items-start group/comm">
                          <img 
                            src={comm.authorAvatar} 
                            alt={comm.authorName} 
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border border-slate-250/60 shrink-0 shadow-3xs"
                          />
                          <div className="flex-1 min-w-0 bg-slate-50/80 hover:bg-slate-50 border border-slate-100 p-2.5 rounded-2xl transition duration-150">
                            <div className="flex justify-between items-baseline mb-0.5">
                              <span className="font-bold text-slate-800 text-[11px] truncate">{comm.authorName}</span>
                              <span className="text-[8.5px] text-slate-400 font-mono shrink-0 ml-1">{comm.date}</span>
                            </div>
                            <p className="text-slate-600 text-[11px] leading-relaxed break-words font-medium">{comm.text}</p>
                          </div>
                        </div>

                        {/* Reply / Responder action link under comment bubble */}
                        <div className="pl-10.5 flex items-center gap-3 text-[10px] text-slate-500 font-bold select-none shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (replyingToCommentId === comm.id) {
                                setReplyingToCommentId(null);
                                setReplyInputText('');
                              } else {
                                setReplyingToCommentId(comm.id);
                                setReplyInputText('');
                              }
                            }}
                            className="hover:text-indigo-650 hover:underline transition cursor-pointer border-none bg-transparent font-bold flex items-center gap-1 text-left"
                          >
                            <MessageSquare className="w-2.5 h-2.5" />
                            <span>Responder</span>
                          </button>
                        </div>

                        {/* Render Replies list under comment if any */}
                        {comm.replies && comm.replies.length > 0 && (
                          <div className="pl-10.5 space-y-2.5 mt-1 border-l border-slate-100/80">
                            {comm.replies.map((reply) => (
                              <div key={reply.id} className="flex gap-2.5 text-[11px] items-start">
                                <img 
                                  src={reply.authorAvatar} 
                                  alt={reply.authorName} 
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-250/40" 
                                />
                                <div className="bg-slate-50/70 p-2 rounded-xl flex-1 min-w-0">
                                  <div className="flex justify-between items-baseline">
                                    <span className="font-bold text-slate-800 text-[10.5px]">{reply.authorName}</span>
                                    <span className="text-[8px] text-slate-400 font-mono">{reply.date}</span>
                                  </div>
                                  <p className="text-slate-600 font-medium leading-normal break-words">{reply.text}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Reply Input Box */}
                        {replyingToCommentId === comm.id && (
                          <div className="pl-10.5 mt-1.5 flex gap-2 items-center">
                            <img 
                              src={(realLoggedInUser || userProfile).avatar} 
                              alt={(realLoggedInUser || userProfile).name} 
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border shrink-0" 
                            />
                            <div className="flex-1 flex gap-1 items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 relative">
                              <input 
                                type="text"
                                value={replyInputText}
                                onChange={(e) => setReplyInputText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleSendReply(comm.id, selectedPhotoForLightbox, true);
                                  }
                                }}
                                placeholder="Escribe una respuesta..."
                                className="w-full bg-transparent text-[11px] focus:outline-none font-sans text-slate-800"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (activeEmojiPicker?.type === 'reply' && activeEmojiPicker?.id === comm.id) {
                                    setActiveEmojiPicker(null);
                                  } else {
                                    setActiveEmojiPicker({ type: 'reply', id: comm.id });
                                  }
                                }}
                                onMouseEnter={() => handleEmojiPickerMouseEnter('reply', comm.id)}
                                onMouseLeave={handleEmojiPickerMouseLeave}
                                className="text-slate-400 hover:text-slate-600 transition p-0.5 text-xs select-none cursor-pointer"
                              >
                                😊
                              </button>
                              {activeEmojiPicker?.type === 'reply' && activeEmojiPicker?.id === comm.id && (
                                <div 
                                  className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 shadow-xl rounded-xl p-2.5 z-[260] w-60"
                                  onClick={(e) => e.stopPropagation()}
                                  onMouseEnter={() => handleEmojiPickerMouseEnter('reply', comm.id)}
                                  onMouseLeave={handleEmojiPickerMouseLeave}
                                >
                                  <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-2 font-sans text-left">
                                    Reacciones Rápidas
                                  </div>
                                  <div className="grid grid-cols-6 gap-1.5">
                                    {POPULAR_EMOJIS.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setReplyInputText(prev => prev + emoji);
                                          window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                            detail: {
                                              emoji: emoji,
                                              icon: emoji,
                                              pureEmoji: true,
                                              x: e.clientX,
                                              y: e.clientY
                                            }
                                          }));
                                        }}
                                        className="text-lg hover:scale-125 hover:bg-slate-50 rounded p-1 transition-transform cursor-pointer flex items-center justify-center"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSendReply(comm.id, selectedPhotoForLightbox, true)}
                              className="px-3 py-1 bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-black cursor-pointer border-none transition shrink-0 uppercase"
                            >
                              Enviar
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Interactive Actions bar with dynamic gifts modal support */}
                <div className="px-4 py-2.5 border-t border-slate-150 bg-white flex items-center justify-between text-xs shrink-0 relative overflow-visible">
                  {selectedPhotoForLightbox && hoveredStickersPostId === selectedPhotoForLightbox && (
                    renderCompactStickersPopup(selectedPhotoForLightbox, true, false, false)
                  )}
                  {selectedPhotoForLightbox && hoveredHeartAndGiftPhotoUrl === selectedPhotoForLightbox && (
                    renderCompactGiftsPopup(selectedPhotoForLightbox, true, false)
                  )}
                  <div 
                    className="relative flex items-center"
                    id="gifts-hover-target-lightbox"
                  >
                    <div className="relative">
                      <button 
                        onClick={(e) => handleLikePhoto(selectedPhotoForLightbox, e)}
                        onMouseEnter={() => {
                          if (selectedPhotoForLightbox) {
                            handleStickersMouseEnter(selectedPhotoForLightbox);
                          }
                        }}
                        onMouseLeave={() => {
                          if (selectedPhotoForLightbox) {
                            handleStickersMouseLeave();
                          }
                        }}
                        className={`py-1.5 px-3 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer hover:bg-slate-50 ${
                          hasLiked ? 'text-rose-600 bg-rose-50/30' : 'text-slate-700 hover:text-rose-600'
                        }`}
                        title={hasLiked ? "Quitar Me gusta" : "Dar Me gusta"}
                      >
                        <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current text-rose-500 animate-pulse' : 'text-slate-400'}`} />
                        <span>{activeInteraction.likeCount} Me gusta</span>
                      </button>
                    </div>

                    {/* Simple bouncing Gift icon as indicator */}
                    <div className="relative">
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (selectedPhotoForLightbox) {
                            setHoveredHeartAndGiftPhotoUrl(prev => prev === selectedPhotoForLightbox ? null : selectedPhotoForLightbox);
                          }
                        }}
                        onMouseEnter={() => {
                          if (selectedPhotoForLightbox) {
                            handleGiftMouseEnter(selectedPhotoForLightbox);
                          }
                        }}
                        onMouseLeave={() => {
                          if (selectedPhotoForLightbox) {
                            handleGiftMouseLeave();
                          }
                        }}
                        className="text-pink-500 hover:text-rose-600 transition cursor-pointer flex items-center justify-center p-1.5 rounded-full animate-bounce shrink-0" 
                        style={{ animationDuration: '3.5s' }} 
                        title="Ver Regalos Extra"
                      >
                        <Gift className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => {
                      if (selectedPhotoForLightbox) {
                        handleToggleRepost(selectedPhotoForLightbox);
                      }
                    }}
                    className={`py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer ${
                      selectedPhotoForLightbox && repostedPhotos[selectedPhotoForLightbox]
                        ? 'text-pink-600 bg-rose-50/25 hover:bg-rose-100/40'
                        : 'text-slate-650 hover:text-indigo-600 hover:bg-indigo-50/50'
                    }`}
                    title="Compartir en mi muro"
                  >
                    <Share2 className={`w-3.5 h-3.5 ${selectedPhotoForLightbox && repostedPhotos[selectedPhotoForLightbox] ? 'text-pink-500 fill-current' : ''}`} />
                    <span>{selectedPhotoForLightbox && repostedPhotos[selectedPhotoForLightbox] ? 'Compartido' : 'Compartir'}</span>
                  </button>
                </div>

                {/* Add Comment Input */}
                <div className="p-3 bg-slate-50/80 border-t border-slate-150 flex items-center gap-2 shrink-0">
                  <img 
                    src={(realLoggedInUser || userProfile).avatar} 
                    alt={(realLoggedInUser || userProfile).name} 
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 flex gap-1 items-center shadow-2xs focus-within:ring-1 focus-within:ring-indigo-500/30 transition-all relative">
                    <input
                      type="text"
                      placeholder="Escribe un comentario..."
                      value={lightboxCommentText}
                      onChange={(e) => setLightboxCommentText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddPhotoComment(selectedPhotoForLightbox); }}
                      className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-0 font-medium"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeEmojiPicker?.type === 'photo' && activeEmojiPicker?.id === selectedPhotoForLightbox) {
                          setActiveEmojiPicker(null);
                        } else {
                          setActiveEmojiPicker({ type: 'photo', id: selectedPhotoForLightbox });
                        }
                      }}
                      onMouseEnter={() => handleEmojiPickerMouseEnter('photo', selectedPhotoForLightbox)}
                      onMouseLeave={handleEmojiPickerMouseLeave}
                      className="text-slate-400 hover:text-slate-600 transition p-0.5 text-xs select-none cursor-pointer"
                    >
                      😊
                    </button>
                    {activeEmojiPicker?.type === 'photo' && activeEmojiPicker?.id === selectedPhotoForLightbox && (
                      <div 
                        className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 shadow-xl rounded-xl p-2.5 z-[260] w-60"
                        onClick={(e) => e.stopPropagation()}
                        onMouseEnter={() => handleEmojiPickerMouseEnter('photo', selectedPhotoForLightbox)}
                        onMouseLeave={handleEmojiPickerMouseLeave}
                      >
                        <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-2 font-sans text-left">
                          Reacciones Rápidas
                        </div>
                        <div className="grid grid-cols-6 gap-1.5">
                          {POPULAR_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightboxCommentText(prev => prev + emoji);
                                window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                  detail: {
                                    emoji: emoji,
                                    icon: emoji,
                                    pureEmoji: true,
                                    x: e.clientX,
                                    y: e.clientY
                                  }
                                }));
                              }}
                              className="text-lg hover:scale-125 hover:bg-slate-50 rounded p-1 transition-transform cursor-pointer flex items-center justify-center"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <button 
                      onClick={() => handleAddPhotoComment(selectedPhotoForLightbox)}
                      className="text-indigo-600 hover:text-indigo-700 disabled:opacity-30 disabled:pointer-events-none p-0.5 cursor-pointer"
                      disabled={!lightboxCommentText.trim()}
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 👥 PÁGINA COMPLETA DE SEGUIDORES / SEGUIDOS / AMIGOS */}
      {activeSocialModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-[#FDFBF7] z-[99999] flex flex-col text-slate-900 animate-fade-in overflow-hidden">
          {/* Header Bar */}
          <div className="bg-white border-b border-slate-150 px-4 py-4 sm:px-6 flex items-center justify-between shadow-xs shrink-0">
            <button
              onClick={() => handleSetSocialModal(null)}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Volver al Perfil</span>
            </button>
            
            <div className="text-center">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Página Social de Cuenta</span>
              <h3 className="text-sm sm:text-base font-black text-slate-950 font-display flex items-center gap-1.5 justify-center">
                {activeSocialModal === 'friends' ? 'Mis amigos' :
                 activeSocialModal === 'followers' ? `Mis Seguidores (${socialFollowersList.length})` : 
                 `Usuarios que sigo (${socialFollowingList.length})`}
              </h3>
            </div>

            <div className="w-24 hidden sm:block text-right">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Usuario</span>
              <span className="text-xs font-bold text-slate-850 truncate block max-w-[100px]">{userProfile.name}</span>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto bg-slate-50/50 relative">
            {/* Floating Toast Notification */}
            {socialToastMessage && (
              <div className="sticky top-4 z-[99999] mx-auto max-w-md bg-slate-900 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center justify-center gap-2.5 border border-slate-700 animate-slide-up text-center mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>{socialToastMessage}</span>
              </div>
            )}

            <div className="max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-5">
              {/* Cover Info Box */}
              <div className="bg-white p-6 rounded-2xl border border-slate-150/80 shadow-3xs flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left justify-between">
                <div className="flex flex-col sm:flex-row items-center gap-4 animate-fade-in w-full">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shrink-0 ${
                    activeSocialModal === 'friends' ? 'bg-pink-50 border-pink-100 text-pink-600' :
                    activeSocialModal === 'followers' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' : 
                    'bg-emerald-50 border-emerald-100 text-emerald-600'
                  }`}>
                    {activeSocialModal === 'friends' ? (
                      friendsSubTab === 'pending' ? <Clock className="w-7 h-7 text-pink-600" /> :
                      friendsSubTab === 'sent' ? <Send className="w-7 h-7 text-indigo-600" /> :
                      <UserPlus className="w-7 h-7" />
                    ) :
                     activeSocialModal === 'followers' ? <Users className="w-7 h-7" /> : 
                     <UserCheck className="w-7 h-7" />}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-black text-slate-900 leading-tight">
                      {activeSocialModal === 'friends' ? (
                        friendsSubTab === 'pending' ? `Solicitudes de Amistad · Pendientes de Aceptar (${visiblePendingReceivedRequests.length})` :
                        friendsSubTab === 'sent' ? `Solicitudes de Amistad · Enviadas (${sentRequestsList.length})` :
                        'Mis Amigos'
                      ) :
                       activeSocialModal === 'followers' ? `Seguidores de mi Canal (${socialFollowersList.length})` : 
                       `Perfiles del ecosistema que sigo (${socialFollowingList.length})`}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {activeSocialModal === 'friends' ? (
                        friendsSubTab === 'pending' ? 'Perfiles que te han enviado solicitud de amistad. Acéptalas para incluirlos en tu círculo social y chatear.' :
                        friendsSubTab === 'sent' ? 'Solicitudes que has enviado a otros usuarios de Fashion Finances y aún están a la espera de ser aceptadas.' :
                        'Gestiona tu círculo social, inicia conversaciones premium o apoya a tus colegas de Fashion Finances de forma directa.'
                      ) : (
                        'Gestiona tu círculo social, inicia conversaciones premium o apoya a tus colegas de Fashion Finances de forma directa.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* 🏷️ SUBPESTAÑAS DE MIS AMIGOS: Amigos, Pendientes de Aceptar y Solicitudes Enviadas */}
              {activeSocialModal === 'friends' && (
                <div className="bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-3xs flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('friends');
                      setSocialSearchQuery('');
                    }}
                    className={`flex-1 min-w-[130px] py-3 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer border ${
                      friendsSubTab === 'friends'
                        ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-transparent'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0 text-slate-800" />
                    <span className="tracking-wide">AMIGOS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('pending');
                      setSocialSearchQuery('');
                    }}
                    className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer border ${
                      friendsSubTab === 'pending'
                        ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-transparent'
                    }`}
                  >
                    <UserPlus className="w-4 h-4 shrink-0 text-pink-600" />
                    <span>Pendientes de Aceptar</span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80">
                      {visiblePendingReceivedRequests.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('sent');
                      setSocialSearchQuery('');
                    }}
                    className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer border ${
                      friendsSubTab === 'sent'
                        ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-transparent'
                    }`}
                  >
                    <Send className="w-4 h-4 shrink-0 text-slate-500" />
                    <span className="tracking-wide">SOLICITUDES ENVIADAS</span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80">
                      {sentRequestsList.length}
                    </span>
                  </button>
                </div>
              )}

              {/* 📬 Banner de aviso rápido si hay solicitudes pendientes */}
              {activeSocialModal === 'friends' && friendsSubTab === 'friends' && visiblePendingReceivedRequests.length > 0 && (
                <div className="bg-gradient-to-r from-pink-50 via-rose-50/70 to-pink-50/40 border border-pink-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-3xs animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ff2d85] text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
                      📬
                    </div>
                    <div className="text-left">
                      <p className="text-xs sm:text-sm font-black text-slate-900 m-0">
                        Tienes {visiblePendingReceivedRequests.length} solicitudes de amistad pendientes de aceptar
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium m-0">
                        Otros miembros quieren conectar contigo en Fashion Finances.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('pending');
                      setSocialSearchQuery('');
                    }}
                    className="px-4 py-2 bg-[#ff2d85] hover:bg-rose-600 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-sm shrink-0 active:scale-95"
                  >
                    Ver Solicitudes ({visiblePendingReceivedRequests.length}) →
                  </button>
                </div>
              )}

              {/* Search input inside full page */}
              <div className="relative">
                <input
                  type="text"
                  value={socialSearchQuery}
                  placeholder={
                    activeSocialModal === 'friends'
                      ? (friendsSubTab === 'pending'
                          ? 'Buscar entre solicitudes pendientes por nombre, apellidos o @usuario...'
                          : friendsSubTab === 'sent'
                          ? 'Buscar entre solicitudes enviadas por nombre, apellidos o @usuario...'
                          : 'Buscar en toda la plataforma por nombre, apellidos o @usuario...')
                      : 'Buscar en toda la plataforma por nombre, apellidos o @usuario...'
                  }
                  className="w-full bg-white border border-slate-200 shadow-3xs rounded-2xl px-5 pr-11 py-3.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/10 focus:border-pink-500 text-slate-800 placeholder-slate-400 font-medium transition"
                  onChange={(e) => {
                    const val = e.target.value;
                    setSocialSearchQuery(val);
                  }}
                />
                {socialSearchQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSocialSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Friends/Followers/Requests Rows Container */}
              <div className="bg-white rounded-2xl border border-slate-150 shadow-sm divide-y divide-slate-100 overflow-hidden">
                {(() => {
                  // VISTA 1: SOLICITUDES PENDIENTES DE ACEPTAR
                  if (activeSocialModal === 'friends' && friendsSubTab === 'pending') {
                    const q = socialSearchQuery.trim();
                    const list = visiblePendingReceivedRequests.filter(item => {
                      if (!q) return true;
                      return matchesPlatformUserQuery(item, q);
                    });

                    if (list.length === 0) {
                      return (
                        <div className="p-12 text-center space-y-2">
                          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#ff2d85] flex items-center justify-center mx-auto text-xl font-bold">
                            ✓
                          </div>
                          <p className="text-sm font-black text-slate-800 m-0">No tienes solicitudes pendientes de aceptar</p>
                          <p className="text-xs text-slate-400 font-medium m-0">
                            Cuando otros usuarios te envíen una solicitud de amistad, aparecerán aquí para que puedas aceptarlas o rechazarlas.
                          </p>
                        </div>
                      );
                    }

                    return list.map(item => (
                      <div key={item.id} className="social-item-row flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 hover:bg-slate-50/50 transition text-left">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src={item.avatar}
                              alt={item.name}
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-150 shrink-0 bg-slate-50"
                            />
                            {item.isOnline && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate leading-tight">{item.name}</h4>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-rose-50 text-[#ff2d85] border border-rose-150 tracking-wide shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2d85] animate-ping" />
                                Solicitud Recibida
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-semibold">
                              {(item.username || '').toLowerCase().replace(/^@/, '') === 'alessandraambrosio_w2' ? (
                                <span
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-mono text-slate-500 inline-flex items-center"
                                >
                                  @{item.username}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: item.username, model: item } }));
                                  }}
                                  className="font-mono text-pink-600 hover:text-pink-800 hover:underline cursor-pointer inline-flex items-center gap-0.5"
                                  title={`Ver perfil de @${item.username}`}
                                >
                                  <span>@{item.username}</span>
                                  <span className="text-[9px]">↗</span>
                                </button>
                              )}
                              <span>•</span>
                              <span>👥 {item.mutualFriends || 3} amigos en común</span>
                              <span>•</span>
                              <span className="text-slate-400">🕒 {item.sentAt}</span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-1 leading-snug line-clamp-2 pr-4">{item.bio}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleAcceptFriendRequest(item)}
                            className="px-4 py-2 bg-gradient-to-r from-pink-500 to-[#ff2d85] hover:from-pink-600 hover:to-rose-600 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Aceptar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRejectFriendRequest(item.id, item.name)}
                            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleViewFriendProfile(item)}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition cursor-pointer"
                          >
                            Ver perfil
                          </button>
                        </div>
                      </div>
                    ));
                  }

                  // VISTA 2: SOLICITUDES ENVIADAS PENDIENTES
                  if (activeSocialModal === 'friends' && friendsSubTab === 'sent') {
                    const q = socialSearchQuery.trim();
                    const list = sentRequestsList.filter(item => {
                      if (!q) return true;
                      return matchesPlatformUserQuery(item, q);
                    });

                    if (list.length === 0) {
                      return (
                        <div className="p-12 text-center space-y-2">
                          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-xl font-bold">
                            <Send className="w-5 h-5" />
                          </div>
                          <p className="text-sm font-black text-slate-800 m-0">No tienes solicitudes enviadas pendientes</p>
                          <p className="text-xs text-slate-400 font-medium m-0">
                            Cuando envíes una solicitud de amistad a otro modelo o inversor, aparecerá aquí hasta que sea respondida.
                          </p>
                        </div>
                      );
                    }

                    return list.map(item => (
                      <div key={item.id} className="social-item-row flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 hover:bg-slate-50/50 transition text-left">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src={item.avatar}
                              alt={item.name}
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-150 shrink-0 bg-slate-50"
                            />
                            {item.isOnline && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate leading-tight">{item.name}</h4>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-50 text-amber-700 border border-amber-200 tracking-wide shrink-0">
                                <Clock className="w-2.5 h-2.5" />
                                Enviada · En Espera
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-semibold">
                              {(item.username || '').toLowerCase().replace(/^@/, '') === 'alessandraambrosio_w2' ? (
                                <span
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-mono text-slate-500 inline-flex items-center"
                                >
                                  @{item.username}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: item.username, model: item } }));
                                  }}
                                  className="font-mono text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer inline-flex items-center gap-0.5"
                                  title={`Ver perfil de @${item.username}`}
                                >
                                  <span>@{item.username}</span>
                                  <span className="text-[9px]">↗</span>
                                </button>
                              )}
                              <span>•</span>
                              <span>👥 {item.mutualFriends || 4} amigos en común</span>
                              <span>•</span>
                              <span className="text-slate-400">{item.sentAt}</span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-1 leading-snug line-clamp-2 pr-4">{item.bio}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleCancelSentRequest(item.id, item.name)}
                            className="px-3.5 py-2 border border-rose-200 hover:border-rose-300 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-extrabold transition cursor-pointer active:scale-95 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Cancelar Solicitud</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleViewFriendProfile(item)}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition cursor-pointer"
                          >
                            Ver perfil
                          </button>
                        </div>
                      </div>
                    ));
                  }

                  // VISTA 3: MIS AMIGOS / SEGUIDORES / SEGUIDOS (O BÚSQUEDA GLOBAL EN TODA LA PLATAFORMA)
                  const rawList = 
                    activeSocialModal === 'friends' ? socialFriendsList :
                    activeSocialModal === 'followers' ? socialFollowersList : 
                    socialFollowingList;

                  const q = socialSearchQuery.trim();
                  const isGlobalSearch = q.length > 0;
                  const globalPool = isGlobalSearch
                    ? getAllPlatformUsers({
                        models,
                        extraLists: [
                          DEFAULT_FRIEND_SUGGESTIONS,
                          socialFriendsList,
                          socialFollowersList,
                          socialFollowingList
                        ]
                      })
                    : rawList;

                  const currentList: any[] = isGlobalSearch
                    ? searchPlatformUsers(globalPool, q)
                    : rawList;

                  const getModelStatus = (item: any) => {
                    const modelRef = models.find(m => m.id === item.id || m.username === item.username);
                    if (modelRef) {
                      return {
                        isOnline: !!modelRef.isOnline,
                        isCastingLive: !!modelRef.isCastingLive
                      };
                    }
                    const isOnline = Boolean(item.isOnline) || item.id === 'user-investor' || item.username?.includes('w1') || item.username?.includes('w4') || item.username?.includes('m1');
                    const isCastingLive = Boolean(item.isCastingLive) || item.id === 'fol-sophia' || item.username?.includes('w3') || item.username?.includes('m2');
                    return { isOnline, isCastingLive };
                  };

                  if (currentList.length === 0) {
                    return (
                      <div className="p-12 text-center text-slate-400 font-medium">
                        {socialSearchQuery ? 'No se encontraron usuarios en la plataforma para tu búsqueda.' : 'No hay perfiles en esta lista todavía.'}
                      </div>
                    );
                  }

                  return (
                    <>
                      {isGlobalSearch && (
                        <div className="px-5 py-2.5 bg-pink-50/70 text-[11px] font-bold text-pink-700 flex items-center justify-between">
                          <span>Resultados en toda la plataforma ({currentList.length})</span>
                          <span className="font-medium text-pink-600/80">Nombre, apellidos o @usuario</span>
                        </div>
                      )}
                      {currentList.map(item => {
                    const { isOnline, isCastingLive } = getModelStatus(item);
                    const isAlreadyFollowed = socialFollowingList.some(
                      f =>
                        (f.id && item.id && f.id === item.id) ||
                        (f.username && item.username && normalizeUsernameHandle(f.username) === normalizeUsernameHandle(item.username))
                    );
                    return (
                      <div key={`${item.id}-${item.username}`} className="social-item-row flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 hover:bg-slate-50/50 transition text-left">
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={item.avatar}
                            alt={item.name}
                            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-150 shrink-0 bg-slate-50"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate leading-tight">{item.fullName || item.name}</h4>
                              
                              {/* Newly accepted friend badge */}
                              {item.isNew && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-[#ffeef2] text-[#ff2d85] border border-pink-200 tracking-wide shrink-0">
                                  ✨ NUEVO AMIGO
                                </span>
                              )}

                              {/* Online / Casting Live indicators replacing mock roles */}
                              {isCastingLive ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase bg-rose-500 text-white animate-pulse tracking-wide shadow-3xs shrink-0">
                                  <span className="w-1 h-1 rounded-full bg-white animate-ping" />
                                  🎥 Casting Live
                                </span>
                              ) : isOnline ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-50 text-emerald-600 border border-emerald-150 tracking-wide shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Online
                                </span>
                              ) : null}
                            </div>
                            {(item.username || '').toLowerCase().replace(/^@/, '') === 'alessandraambrosio_w2' ? (
                              <span
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] text-slate-500 font-semibold font-mono inline-flex items-center select-text"
                              >
                                @{item.username}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: item.username, name: item.fullName || item.name, model: item.rawModel || item } }));
                                }}
                                className="text-[11px] text-slate-500 hover:text-pink-600 hover:underline font-semibold font-mono cursor-pointer inline-flex items-center gap-0.5"
                                title={`Ver perfil de @${item.username}`}
                              >
                                <span>@{item.username}</span>
                                <span className="text-[9px]">↗</span>
                              </button>
                            )}
                            <p className="text-xs text-slate-500 font-medium mt-1 leading-snug line-clamp-2 pr-4">{item.bio}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
                          {activeSocialModal === 'following' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = toggleFollowUserInStorage({
                                    id: item.id,
                                    name: item.fullName || item.name,
                                    username: item.username,
                                    avatar: item.avatar,
                                    bio: item.bio,
                                    role: item.role,
                                  });
                                  setSyncedFollowingList(res.nextList);
                                }}
                                className={
                                  isAlreadyFollowed
                                    ? 'custom-bg px-4 py-2 border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-xs font-bold transition cursor-pointer text-center'
                                    : 'px-4 py-2 border border-pink-500 text-white bg-[#ff2d85] hover:bg-pink-600 rounded-xl text-xs font-bold transition cursor-pointer text-center shadow-2xs'
                                }
                              >
                                {isAlreadyFollowed ? 'Dejar de seguir' : 'Seguir'}
                              </button>
                              {isGlobalSearch && (
                                <button
                                  type="button"
                                  onClick={() => handleViewFriendProfile(item)}
                                  className="px-4 py-2 border border-slate-200 text-slate-900 bg-white hover:bg-slate-50 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer text-center"
                                >
                                  VER PERFIL
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const isModel = models.some(m => m.id === item.id);
                                  if (isModel && onLaunchChat) {
                                    onLaunchChat(item.id);
                                  } else if (onSendMessage) {
                                    onSendMessage({
                                      id: `msg-${Date.now()}`,
                                      senderId: userProfile.id,
                                      receiverId: item.id,
                                      text: `¡Hola, ${item.name}! Vi tu perfil en mis conexiones social.`,
                                      timestamp: new Date().toISOString()
                                    });
                                    if (onNavigateToTab) onNavigateToTab('chat');
                                  } else {
                                    alert(`Iniciaste contacto con @${item.username}. Un asesor agilizará el chat pronto.`);
                                  }
                                }}
                                className="px-4 py-2 border border-pink-200 text-[#ff2d85] bg-white hover:bg-pink-50 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                              >
                                Mensaje
                              </button>
                              <button
                                type="button"
                                onClick={() => handleViewFriendProfile(item)}
                                className="px-4 py-2 border border-slate-200 text-slate-900 bg-white hover:bg-slate-50 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer text-center"
                              >
                                VER PERFIL
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ⚙️ AJUSTES Y PRIVACIDAD DIALOG MODAL (yz.png) */}
      {showSettingsDrawer && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-50 flex flex-col text-slate-800 border-0 no-scrollbar scrollbar-none">
          <div className="w-full h-full border-0 shadow-none flex flex-col overflow-hidden relative">
            
            {/* Header aligned with main application width */}
            <div className="w-full border-b border-slate-100 bg-white shrink-0 shadow-2xs">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-2 sm:px-4 lg:px-6 py-3.5 sm:py-4 flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-sm font-black font-display text-slate-950 leading-tight">Ajustes y Privacidad</h3>
                    <p className="text-[10px] text-slate-400 font-mono">Configura tu perfil @{userProfile.username}</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowSettingsDrawer(false)}
                  className="text-slate-800 hover:text-slate-950 font-bold border border-slate-200 hover:bg-slate-100 px-3.5 py-1.5 rounded-xl transition text-xs sm:text-sm cursor-pointer shadow-3xs flex items-center gap-1.5 uppercase tracking-wide"
                >
                  <span>✕</span>
                  <span>CERRAR</span>
                </button>
              </div>
            </div>

            {/* Main content body matching the exact width, padding, and sidebar/content proportions of the main layout */}
            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto flex-1 flex flex-col md:flex-row min-h-0 p-2 sm:p-4 lg:p-6 gap-4 lg:gap-6 overflow-y-auto md:overflow-hidden">
              
              {/* BUTTONS NAVIGATION: Full width on mobile, left sidebar (w-64) matching main app sidebar on desktop */}
              <div id="settings-menu-nav" className="w-full md:w-64 lg:w-64 bg-white rounded-2xl border border-slate-100 shadow-xs p-3.5 sm:p-4 text-left space-y-4 shrink-0 md:overflow-y-auto">
                
                {/* Section header */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase px-2 block">
                    Cómo usas la aplicación
                  </span>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('profile')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'profile'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Camera className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Editar Perfil</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('notifications')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'notifications'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Bell className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Notificaciones</span>
                    </button>
                  </div>
                </div>

                {/* Section 2: yz.png "Quién puede ver tu contenido" */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase px-2 block">
                    Quién puede ver tu contenido
                  </span>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('privacy')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'privacy'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Lock className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Privacidad de la cuenta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('friends')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'friends'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Star className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Mejores Amigos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('blocked')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'blocked'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Ban className="w-4 h-4 text-rose-500 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Cuentas Bloqueadas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('history')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'history'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-sky-500 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Historia y Ubicación</span>
                    </button>
                  </div>
                </div>

                {/* Section 3: yz.png "Cómo pueden interactuar contigo..." */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase px-2 block">
                    Cómo pueden interactuar contigo
                  </span>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('messages')}
                      className={`settings-menu-btn w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'messages'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Send className="w-4 h-4 text-pink-600 shrink-0" />
                        <span className="truncate sm:whitespace-normal">Mensajes e Historias</span>
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          messageSettings.activeStatusEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={messageSettings.activeStatusEnabled ? 'Estado activo habilitado' : 'Estado activo pausado'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('tags')}
                      className={`settings-menu-btn w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'tags'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Type className="w-4 h-4 text-pink-600 shrink-0" />
                        <span className="truncate sm:whitespace-normal">Etiquetas y Menciones</span>
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          tagSettings.activeStatusEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={tagSettings.activeStatusEnabled ? 'Estado activo habilitado' : 'Estado activo pausado'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('comments')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'comments'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Comentarios</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('sharing')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'sharing'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Compartiendo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('restricted')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'restricted'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <ShieldAlert className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Cuentas Restringidas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSettingsTabClick('filters')}
                      className={`settings-menu-btn w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold uppercase tracking-wide transition-all cursor-pointer !border-0 !shadow-none ${
                        activeSettingsTab === 'filters'
                          ? 'active-tab bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <EyeOff className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="truncate sm:whitespace-normal">Palabras Filtradas</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* RIGHT DETAIL CONTENT VIEW: Full width on mobile, right panel matching main content column on desktop */}
              <div id="settings-tab-content" className="w-full flex-1 min-w-0 bg-white rounded-2xl border border-slate-100 shadow-xs md:overflow-y-auto p-4 sm:p-7 text-left space-y-6">
                
                {/* Mobile helper indicator to quickly jump back to top buttons if desired */}
                <div className="md:hidden flex items-center justify-between pb-2.5 border-b border-slate-100 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                    <span className="text-[11px] font-black text-slate-800 uppercase font-mono">
                      Contenido de la pestaña
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nav = document.getElementById('settings-menu-nav');
                      if (nav) nav.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="text-[10px] font-black uppercase text-indigo-600 hover:text-indigo-800 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer transition"
                  >
                    ↑ Ver todos los botones
                  </button>
                </div>
                
                {activeSettingsTab === 'profile' && (
                  <div className="space-y-5 animate-fade-in">
                    {/* Cabecera Elegante en Rosa */}
                    <div className="border-b-[1.5px] border-[#ec176f]/75 pb-4">
                      <div className="w-full flex items-center justify-center gap-3.5 sm:gap-4 pt-1 mb-6 sm:mb-8">
                        <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 text-[#ec176f] shrink-0 stroke-[1.8]" />
                        <span className="h-10 sm:h-12 w-[1.5px] bg-[#ec176f]/65 shrink-0" aria-hidden="true" />
                        <h3 className="text-lg sm:text-2xl font-extrabold text-[#ec176f] tracking-tight leading-snug text-center max-w-lg text-balance">
                          Completa todo tu perfil para activar tu cuenta de modelo.
                        </h3>
                      </div>
                      <h4 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                        Editar Perfil
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Actualiza tus detalles públicos y de contacto.
                      </p>
                    </div>

                    <div className="space-y-5 pt-1">
                      {/* Tarjeta de Foto de Perfil con borde rosa y botón pill */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 p-4 sm:p-5 bg-[#fff8fb] border border-[#f26da3] rounded-[22px]">
                        <div className="relative group shrink-0 self-start sm:self-center">
                          <img
                            src={editingAvatar || undefined}
                            alt="Avatar de Edición"
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover ring-2 ring-[#ec176f] border-2 border-white shadow-sm bg-slate-100"
                          />
                          <label className="absolute inset-0 bg-black/45 hover:bg-black/55 rounded-full flex items-center justify-center text-white text-[10px] font-bold cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                            <span>Cambiar</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  try {
                                    const compressed = await compressAndResizeImage(file);
                                    setEditingAvatar(compressed);
                                  } catch (err) {
                                    console.error('Error compressing avatar:', err);
                                  }
                                }
                              }}
                            />
                          </label>
                        </div>
                        <div className="space-y-1.5 min-w-0">
                          <span className="block text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                            Foto de Perfil
                          </span>
                          <span className="block text-xs sm:text-[13px] text-slate-500 leading-snug">
                            Sube una foto JPG, PNG o GIF. El tamaño se ajustará automáticamente.
                          </span>

                          <label className="inline-flex items-center gap-1.5 bg-[#ec176f] hover:bg-[#d61262] text-white px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold cursor-pointer shadow-sm hover:shadow transition-all active:scale-95 mt-2 select-none whitespace-nowrap">
                            <UploadCloud className="w-3.5 h-3.5 text-white shrink-0" />
                            <span>Seleccionar archivo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  try {
                                    const compressed = await compressAndResizeImage(file);
                                    setEditingAvatar(compressed);
                                  } catch (err) {
                                    console.error('Error compressing avatar:', err);
                                  }
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {/* NOMBRE COMPLETO */}
                      <div>
                        <label className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">
                          <span>Nombre Completo:</span>
                          <span className="text-[#ec176f]">*</span>
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-4 text-[#ec176f] pointer-events-none">
                            <User className="w-[18px] h-[18px] stroke-[2]" />
                          </span>
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="w-full bg-white border border-slate-300/90 hover:border-pink-300 focus:border-[#ec176f] focus:ring-2 focus:ring-[#ec176f]/15 rounded-full pl-12 pr-5 py-3 text-sm sm:text-[15px] focus:outline-none font-medium text-slate-900 transition-colors"
                          />
                        </div>
                      </div>

                      {/* NOMBRE DE USUARIO (SLUG) */}
                      <div>
                        <label className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">
                          <span>Nombre de Usuario (Slug):</span>
                          <span className="text-[#ec176f]">*</span>
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-4 text-[#ec176f] pointer-events-none">
                            <AtSign className="w-[18px] h-[18px] stroke-[2.2]" />
                          </span>
                          <input
                            type="text"
                            value={editingUsername}
                            onChange={(e) => setEditingUsername(e.target.value)}
                            className="w-full bg-white border border-slate-300/90 hover:border-pink-300 focus:border-[#ec176f] focus:ring-2 focus:ring-[#ec176f]/15 rounded-full pl-12 pr-5 py-3 text-sm sm:text-[15px] focus:outline-none font-medium text-slate-900 transition-colors"
                          />
                        </div>
                      </div>

                      {/* FIRMA DE MODA / AGENCIA */}
                      <div>
                        <label className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">
                          <span>Firma de moda / Agencia:</span>
                          <span className="text-[#ec176f]">*</span>
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-4 text-[#ec176f] pointer-events-none">
                            <Gem className="w-[18px] h-[18px] stroke-[2]" />
                          </span>
                          <input
                            type="text"
                            value={editingFashionAgency}
                            onChange={(e) => setEditingFashionAgency(e.target.value)}
                            className="w-full bg-white border border-slate-300/90 hover:border-pink-300 focus:border-[#ec176f] focus:ring-2 focus:ring-[#ec176f]/15 rounded-full pl-12 pr-5 py-3 text-sm sm:text-[15px] focus:outline-none font-medium text-slate-900 transition-colors"
                            placeholder="Por ejemplo: Ford Models, Victoria's Secret, Elite, etc."
                          />
                        </div>
                      </div>

                      {/* BIOGRAFÍA DEL PERFIL */}
                      <div>
                        <label className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">
                          <span>Biografía del Perfil:</span>
                          <span className="text-[#ec176f]">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-3.5 text-[#ec176f] pointer-events-none">
                            <FileText className="w-[18px] h-[18px] stroke-[2]" />
                          </span>
                          <textarea
                            rows={4}
                            value={editingBio}
                            onChange={(e) => setEditingBio(e.target.value)}
                            className="w-full bg-white border border-slate-300/90 hover:border-pink-300 focus:border-[#ec176f] focus:ring-2 focus:ring-[#ec176f]/15 rounded-2xl pl-12 pr-5 py-3 text-sm sm:text-[15px] focus:outline-none font-medium text-slate-900 leading-relaxed transition-colors"
                            placeholder="Escribe tu biografía comercial para patrocinadores..."
                          />
                        </div>
                      </div>

                      {/* PÁGINA WEB / LINK OFICIAL (ENLACE EN BIO) */}
                      <div>
                        <label className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">
                          <span>Página Web / Link Oficial (Enlace en Bio):</span>
                          <span className="text-[#ec176f]">*</span>
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-4 text-[#ec176f] pointer-events-none">
                            <Link className="w-[18px] h-[18px] stroke-[2.2]" />
                          </span>
                          <input
                            type="text"
                            value={editingWebsite}
                            onChange={(e) => setEditingWebsite(e.target.value)}
                            className="w-full bg-white border border-slate-300/90 hover:border-pink-300 focus:border-[#ec176f] focus:ring-2 focus:ring-[#ec176f]/15 rounded-full pl-12 pr-5 py-3 text-sm sm:text-[15px] focus:outline-none font-medium text-slate-900 transition-colors"
                            placeholder="adrianalima.com/runway-vip... o https://tuweb.com"
                          />
                        </div>
                        <div className="flex items-start gap-2.5 mt-2.5">
                          <Info className="w-5 h-5 text-[#ec176f] shrink-0 mt-0.5 stroke-[2]" />
                          <span className="text-xs sm:text-[13px] text-slate-600 font-normal leading-snug">
                            Este link aparecerá automáticamente con el icono de enlace debajo de tu biografía y sincronizado en todo el portal.
                          </span>
                        </div>
                      </div>

                      {/* 💎 PANEL GLAMUROSO DE REDES SOCIALES CON DIAMANTES (SIN BOTÓN INFERIOR DE GUARDAR REDES SOCIALES) */}
                      <div className="my-5 w-full max-w-[720px] mx-auto">
                        <div className="relative w-full aspect-[1750/722] rounded-[20px] sm:rounded-[26px] overflow-hidden select-none bg-transparent">
                          <div
                            style={{ containerType: 'inline-size' }}
                            className="relative w-full aspect-[1750/899] select-none bg-transparent"
                          >
                            {/* 1. Fondo de Arte Oficial de Alta Resolución (recortado justo encima del botón eliminado) */}
                            <img 
                              src="/assets/aistudio/Panel_glamuroso_de_redes_sociales_blanco_difuminado.webp"
                              alt="Panel Glamuroso de Redes Sociales con Diamantes"
                              className="w-full h-full object-contain block pointer-events-none"
                              referrerPolicy="no-referrer"
                            />

                            {/* 2. Capa Interactiva de Entradas superpuestas con precisión milimétrica */}
                            <div className="absolute inset-0 w-full h-full">
                              {/* --- FILA 1: INSTAGRAM EDITABLE --- */}
                              <label
                                htmlFor="social-panel-instagram"
                                style={{ top: '22.8%', left: '16.8%', width: '36%', height: '15.2%' }}
                                className="group absolute flex flex-col justify-center gap-[0.2cqw] px-1 cursor-text z-10"
                              >
                                <span
                                  style={{ fontSize: 'clamp(9px, 2.15cqw, 15px)', lineHeight: 1.05 }}
                                  className="flex items-center gap-1 font-sans font-black tracking-wide text-slate-900 uppercase"
                                >
                                  <span>INSTAGRAM</span>
                                  <Edit className="w-[1.8cqw] h-[1.8cqw] min-w-[10px] min-h-[10px] max-w-[13px] max-h-[13px] text-pink-500 opacity-75 group-hover:opacity-100 transition" />
                                </span>
                                <input
                                  id="social-panel-instagram"
                                  type="text"
                                  value={editingInstagram}
                                  onChange={(e) => setEditingInstagram(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveSocialsOnly();
                                    }
                                  }}
                                  placeholder="@tu_instagram"
                                  style={{ fontSize: 'clamp(10px, 2.55cqw, 17px)', lineHeight: 1.15 }}
                                  className="w-full bg-transparent hover:bg-white/45 focus:bg-white/85 rounded-lg px-1 -mx-1 py-0.5 font-sans font-extrabold text-[#ff1b7c] placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400/70 transition"
                                />
                              </label>

                              {/* --- FILA 2: TIKTOK EDITABLE --- */}
                              <label
                                htmlFor="social-panel-tiktok"
                                style={{ top: '42.6%', left: '16.8%', width: '36%', height: '15.2%' }}
                                className="group absolute flex flex-col justify-center gap-[0.2cqw] px-1 cursor-text z-10"
                              >
                                <span
                                  style={{ fontSize: 'clamp(9px, 2.15cqw, 15px)', lineHeight: 1.05 }}
                                  className="flex items-center gap-1 font-sans font-black tracking-wide text-slate-900 uppercase"
                                >
                                  <span>TIKTOK</span>
                                  <Edit className="w-[1.8cqw] h-[1.8cqw] min-w-[10px] min-h-[10px] max-w-[13px] max-h-[13px] text-pink-500 opacity-75 group-hover:opacity-100 transition" />
                                </span>
                                <input
                                  id="social-panel-tiktok"
                                  type="text"
                                  value={editingTikTok}
                                  onChange={(e) => setEditingTikTok(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveSocialsOnly();
                                    }
                                  }}
                                  placeholder="@tu_tiktok"
                                  style={{ fontSize: 'clamp(10px, 2.55cqw, 17px)', lineHeight: 1.15 }}
                                  className="w-full bg-transparent hover:bg-white/45 focus:bg-white/85 rounded-lg px-1 -mx-1 py-0.5 font-sans font-extrabold text-[#ff1b7c] placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400/70 transition"
                                />
                              </label>

                              {/* --- FILA 3: X (TWITTER) EDITABLE --- */}
                              <label
                                htmlFor="social-panel-twitter"
                                style={{ top: '62.0%', left: '16.8%', width: '36%', height: '15.2%' }}
                                className="group absolute flex flex-col justify-center gap-[0.2cqw] px-1 cursor-text z-10"
                              >
                                <span
                                  style={{ fontSize: 'clamp(9px, 2.15cqw, 15px)', lineHeight: 1.05 }}
                                  className="flex items-center gap-1 font-sans font-black tracking-wide text-slate-900 uppercase"
                                >
                                  <span>X (TWITTER)</span>
                                  <Edit className="w-[1.8cqw] h-[1.8cqw] min-w-[10px] min-h-[10px] max-w-[13px] max-h-[13px] text-pink-500 opacity-75 group-hover:opacity-100 transition" />
                                </span>
                                <input
                                  id="social-panel-twitter"
                                  type="text"
                                  value={editingTwitter}
                                  onChange={(e) => setEditingTwitter(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveSocialsOnly();
                                    }
                                  }}
                                  placeholder="@tu_usuario_x"
                                  style={{ fontSize: 'clamp(10px, 2.55cqw, 17px)', lineHeight: 1.15 }}
                                  className="w-full bg-transparent hover:bg-white/45 focus:bg-white/85 rounded-lg px-1 -mx-1 py-0.5 font-sans font-extrabold text-[#ff1b7c] placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400/70 transition"
                                />
                              </label>
                            </div>
                          </div>

                          {/* Marco difuminado suave en los cuatro bordes fundido con el fondo blanco */}
                          <div className="absolute inset-0 pointer-events-none rounded-[20px] sm:rounded-[26px] shadow-[inset_0_0_22px_10px_rgba(255,255,255,0.92)] z-20" />
                          <div className="absolute inset-x-0 bottom-0 h-5 pointer-events-none bg-gradient-to-t from-white via-white/75 to-transparent z-20" />
                        </div>

                        {/* Botón Guardar Cambios centrado debajo del contenedor de redes sociales */}
                        <div className="flex justify-center items-center pt-4 pb-3 my-2 border-b border-pink-100 w-full">
                          <button
                            type="button"
                            onClick={() => {
                              const trimmedBio = editingBio.trim();
                              const trimmedWebsite = editingWebsite.trim();
                              const trimmedName = editingName.trim() || userProfile.name;
                              const trimmedUsername = (editingUsername.trim() || userProfile.username).replace(/^@/, '');
                              const trimmedAgency = editingFashionAgency.trim();
                              const { nextIg, nextTt, nextTw } = persistSocialHandlesToStorage(
                                editingInstagram,
                                editingTikTok,
                                editingTwitter,
                                trimmedUsername
                              );
                              const updatedUser = {
                                ...userProfile,
                                name: trimmedName,
                                username: trimmedUsername,
                                fashionAgency: trimmedAgency,
                                bio: trimmedBio,
                                website: trimmedWebsite,
                                avatar: editingAvatar || userProfile.avatar,
                                instagram: nextIg,
                                tiktok: nextTt,
                                twitter: nextTw
                              };
                              setBioText(trimmedBio);
                              setCreatorWebsite(trimmedWebsite);
                              setFashionAgency(trimmedAgency);
                              syncModelsSocialHandles(nextIg, nextTt, nextTw, {
                                name: trimmedName,
                                username: trimmedUsername,
                                bio: trimmedBio,
                                avatar: updatedUser.avatar,
                                fashionAgency: trimmedAgency
                              });
                              try {
                                localStorage.setItem('coll_userProfile', JSON.stringify(updatedUser));
                                localStorage.setItem('coll_current_user', JSON.stringify(updatedUser));
                                localStorage.setItem('custom_model_bio', trimmedBio);
                                localStorage.setItem(`custom_model_bio_${userProfile.id}`, trimmedBio);
                                localStorage.setItem(`custom_model_website_${userProfile.id}`, trimmedWebsite);
                                if (userProfile.username) {
                                  localStorage.setItem(`custom_model_bio_${userProfile.username.toLowerCase()}`, trimmedBio);
                                  localStorage.setItem(`custom_model_website_${userProfile.username.toLowerCase()}`, trimmedWebsite);
                                }
                                localStorage.setItem('custom_model_fashion_agency', trimmedAgency);
                                window.dispatchEvent(new CustomEvent('custom_socials_updated'));
                              } catch (e) {}
                              saveSynchronizedBioAndWebsite(trimmedUsername, trimmedBio, trimmedWebsite, userProfile.id);
                              if (onUpdateProfile) {
                                onUpdateProfile(updatedUser);
                              }
                              setSocialsRevision(prev => prev + 1);
                              setSocialsSavedFeedback(true);
                              setTimeout(() => {
                                setSocialsSavedFeedback(false);
                              }, 3500);
                              showSocialToast("✅ ¡Cambios guardados con éxito!");
                            }}
                            className="px-5 py-2 bg-[#ec176f] hover:bg-[#d61262] active:bg-[#be0e56] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider rounded-full transition-all cursor-pointer shadow-sm hover:shadow-md active:scale-95 flex items-center justify-center gap-1.5 select-none whitespace-nowrap"
                          >
                            <Check className="w-4 h-4 stroke-[2.6] text-white" />
                            <span>Guardar cambios</span>
                          </button>
                        </div>

                        {/* Mensaje de confirmación cuando se guardan los cambios */}
                        {socialsSavedFeedback && (
                          <div className="mt-3 p-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm animate-fade-in font-sans">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>¡Cambios y redes sociales guardados con éxito!</span>
                          </div>
                        )}
                      </div>

                      {/* Frase centrada con tamaño de letra más chico */}
                      <div className="pt-6 pb-3 my-2 text-center flex items-center justify-center w-full">
                        <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight block font-sans">
                          Sección Landing Page.
                        </span>
                      </div>

                      {/* 📋 CONTENEDOR EXACTO A CAPTURA IMAGE.PNG: MENSAJE DE BIENVENIDA Y SOBRE MÍ (EDITABLE) */}
                      <div className="bg-[#fbf9f5] border border-stone-200/90 rounded-[28px] p-5 sm:p-6 shadow-sm space-y-4 my-2">
                        {/* Barra superior con indicación y botón para editar o guardar */}
                        <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 pb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-rose-500 shrink-0" />
                            <span className="text-[11px] sm:text-xs font-sans font-bold text-stone-800 uppercase tracking-wider">
                              Presentación Oficial y Perfil
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {isEditingWelcomeAndBio && (
                              <button
                                type="button"
                                onClick={() => setIsEditingWelcomeAndBio(false)}
                                className="px-3 py-1.5 rounded-xl border border-stone-300 text-stone-600 hover:text-stone-900 text-xs font-semibold cursor-pointer transition active:scale-95 bg-white"
                              >
                                Cancelar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingWelcomeAndBio) {
                                  handleSaveWelcomeAndBio();
                                } else {
                                  setIsEditingWelcomeAndBio(true);
                                }
                              }}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-xs ${
                                isEditingWelcomeAndBio 
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                                  : 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                              }`}
                            >
                              {isEditingWelcomeAndBio ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Guardar</span>
                                </>
                              ) : (
                                <>
                                  <Edit className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Editar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* 1. MENSAJE DE BIENVENIDA */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-[#1e293b] uppercase tracking-wider font-sans">
                              MENSAJE DE BIENVENIDA
                            </span>
                            <span className="text-[10px] sm:text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider font-sans">
                              ESPACIO OFICIAL
                            </span>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-[22px] p-4.5 sm:p-5 relative font-sans shadow-xs transition-all">
                            {/* Comillas decorativas exactas a la captura image.png */}
                            <span className="absolute top-2.5 right-4 text-sky-200/80 font-serif text-3xl sm:text-4xl select-none leading-none pointer-events-none">
                              “
                            </span>

                            {isEditingWelcomeAndBio ? (
                              <textarea
                                rows={4}
                                value={editingWelcomeMessage}
                                onChange={(e) => setEditingWelcomeMessage(e.target.value)}
                                className="w-full bg-slate-50 border border-indigo-200 rounded-xl p-3 text-xs sm:text-[13.5px] font-sans text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 leading-relaxed italic pr-8"
                                placeholder="Escribe tu mensaje de bienvenida oficial..."
                              />
                            ) : (
                              <p 
                                className="text-slate-700 text-xs sm:text-[13.5px] font-normal leading-relaxed font-sans italic pr-6 select-text cursor-pointer"
                                onClick={() => setIsEditingWelcomeAndBio(true)}
                                title="Haz clic para editar"
                              >
                                {editingWelcomeMessage}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* 2. SOBRE MÍ */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-[#ff2d85] uppercase tracking-wider font-sans">
                              SOBRE MÍ
                            </span>
                          </div>

                          <div className="bg-white border border-slate-200/80 rounded-[22px] p-4 sm:p-4.5 font-sans shadow-xs transition-all">
                            {isEditingWelcomeAndBio ? (
                              <textarea
                                rows={3}
                                value={editingAboutMe}
                                onChange={(e) => {
                                  setEditingAboutMe(e.target.value);
                                  setEditingBio(e.target.value);
                                }}
                                className="w-full bg-slate-50 border border-pink-200 rounded-xl p-3 text-xs sm:text-[13.5px] font-sans text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400/50 leading-relaxed font-medium"
                                placeholder="Escribe tu biografía o presentación..."
                              />
                            ) : (
                              <p 
                                className="text-slate-700 text-xs sm:text-[13.5px] font-medium leading-relaxed font-sans select-text cursor-pointer"
                                onClick={() => setIsEditingWelcomeAndBio(true)}
                                title="Haz clic para editar"
                              >
                                {editingAboutMe}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* 3. GALERÍA DE IMÁGENES / BOOK OFICIAL (HASTA 10 IMÁGENES) */}
                        <div className="border-t border-stone-200/80 pt-3">
                          <PresentationGallery
                            modelId={targetModelId}
                            modelUsername={targetModelUsername}
                            modelName={currentModel?.name || userProfile?.name || 'Adriana Lima'}
                            defaultPhotos={currentModel?.photos || (currentModel?.avatar ? [currentModel.avatar] : undefined)}
                            isEditingParent={isEditingWelcomeAndBio}
                          />
                        </div>

                        {/* Botón Guardar cuando se está editando */}
                        {isEditingWelcomeAndBio && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={handleSaveWelcomeAndBio}
                              className="w-full bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-sans font-bold text-xs sm:text-[13px] uppercase tracking-wider py-3 px-6 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" />
                              <span>GUARDAR PRESENTACIÓN Y SOBRE MÍ</span>
                            </button>
                          </div>
                        )}

                        {welcomeAndBioSavedFeedback && (
                          <p className="text-xs font-bold text-emerald-600 text-center animate-fade-in font-mono mt-1 flex items-center justify-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            ¡Presentación y Sobre Mí guardados y actualizados con éxito!
                          </p>
                        )}
                      </div>

                      {/* 🎥 SUBIR VÍDEO PARA EL RANKING DE LA LANDING PAGE */}
                      {(() => {
                        const applyRankingVideo = (targetVideoUrl: string) => {
                          if (!targetVideoUrl) return;

                          // 1. Identify target model and gender
                          const targetGender = currentModel?.gender || userProfile?.gender || 'female';
                          const targetId = currentModel?.id || userProfile?.id || (targetGender === 'male' ? 'topm-1' : 'topf-1');
                          const targetUsername = currentModel?.username || userProfile?.username || (targetGender === 'male' ? 'alexandervance_m1' : 'adrianalima');
                          const targetName = currentModel?.name || userProfile?.name || (targetGender === 'male' ? 'Alexander Vance' : 'Adriana Lima');

                          // Store gender-specific key and cover video
                          try {
                            if (targetGender === 'male') {
                              localStorage.setItem('coll_custom_ranking_video_male', targetVideoUrl);
                            } else {
                              localStorage.setItem('coll_custom_ranking_video_female', targetVideoUrl);
                              localStorage.setItem('coll_custom_ranking_video', targetVideoUrl);
                              localStorage.removeItem('coll_custom_ranking_video_male');
                            }
                            localStorage.setItem('landing_page_cover_video_url', targetVideoUrl);
                            localStorage.setItem('vs_ranking_podium_video_1', targetVideoUrl);
                          } catch (err) {}

                          try {
                            localStorage.setItem(`custom_model_video_${targetId}`, targetVideoUrl);
                            localStorage.setItem(`custom_model_video_${targetUsername.toLowerCase()}`, targetVideoUrl);
                            if (targetGender === 'female') {
                              localStorage.setItem(`custom_model_video_adrianalima`, targetVideoUrl);
                              localStorage.setItem(`custom_model_video_adrianalima_w1`, targetVideoUrl);
                              localStorage.setItem(`custom_model_video_topf-1`, targetVideoUrl);
                              localStorage.setItem(`custom_model_video_model-1`, targetVideoUrl);
                            }
                            localStorage.setItem(`model_verified_by_video_upload_${targetId}`, 'true');
                            localStorage.setItem(`model_verified_by_video_upload_${targetUsername.toLowerCase()}`, 'true');
                            if (userProfile?.id) localStorage.setItem(`model_verified_by_video_upload_${userProfile.id}`, 'true');
                            if (userProfile?.username) localStorage.setItem(`model_verified_by_video_upload_${userProfile.username.toLowerCase()}`, 'true');
                            if (targetGender === 'female') {
                              localStorage.setItem('model_verified_by_video_upload_adrianalima', 'true');
                              localStorage.setItem('model_verified_by_video_upload_adrianalima_w1', 'true');
                              localStorage.setItem('model_verified_by_video_upload_topf-1', 'true');
                            }
                          } catch (err) {}

                          setIsProfileVerified(true);
                          if (onUpdateProfile) {
                            onUpdateProfile({ ...userProfile, verified: true });
                          }

                          // 2. Update in-memory models array and localStorage coll_models
                          const rawModels = localStorage.getItem('coll_models');
                          let currentList = models && models.length > 0 ? [...models] : [];
                          if (rawModels) {
                            try {
                              const parsed = JSON.parse(rawModels);
                              if (Array.isArray(parsed) && parsed.length > 0) currentList = parsed;
                            } catch (e) {}
                          }

                          let updatedAny = false;
                          const nextModels = currentList.map(m => {
                            // If female upload, ensure male models NEVER receive this video
                            if (targetGender === 'female' && m.gender === 'male') {
                              if (m.videoUrl === targetVideoUrl || (m.videoUrl && m.videoUrl.includes('adrianalima'))) {
                                updatedAny = true;
                                return { ...m, videoUrl: undefined };
                              }
                              return m;
                            }

                            if (targetGender === 'male' && m.gender === 'female') {
                              return m;
                            }

                            const isTarget = 
                              m.id === targetId || 
                              (targetGender === 'female' && (m.id === 'topf-1' || m.id === 'model-1')) ||
                              (m.username && m.username.toLowerCase() === targetUsername.toLowerCase()) ||
                              (m.name && m.name.toLowerCase().includes(targetName.toLowerCase())) ||
                              (targetGender === 'female' && m.name.toLowerCase().includes('adriana'));
                            
                            if (isTarget) {
                              updatedAny = true;
                              return {
                                ...m,
                                videoUrl: targetVideoUrl,
                                totalLikes: Math.max(m.totalLikes || 15000, 99999),
                                isOnline: true
                              };
                            }
                            return m;
                          });

                          if (updatedAny) {
                            try {
                              localStorage.setItem('coll_models', JSON.stringify(nextModels));
                            } catch (e) {}
                            if (onUpdateModels) {
                              onUpdateModels(nextModels);
                            }
                          }

                          // 3. Update coll_top_100_ranking so Top100 and LandingPage sliders update
                          const cachedRankingsRaw = localStorage.getItem('coll_top_100_ranking');
                          if (cachedRankingsRaw) {
                            try {
                              const rankingsData = JSON.parse(cachedRankingsRaw);
                              if (rankingsData) {
                                if (targetGender === 'female' && Array.isArray(rankingsData.females)) {
                                  rankingsData.females = rankingsData.females.map((m: any) => {
                                    if (
                                      m.id === targetId ||
                                      m.id === 'topf-1' ||
                                      m.id === 'model-1' ||
                                      (m.username && m.username.toLowerCase() === targetUsername.toLowerCase()) ||
                                      (m.name && m.name.toLowerCase().includes(targetName.toLowerCase())) ||
                                      (m.name && m.name.toLowerCase().includes('adriana'))
                                    ) {
                                      return {
                                        ...m,
                                        videoUrl: targetVideoUrl,
                                        totalLikes: Math.max(m.totalLikes || 15000, 99999),
                                        isOnline: true
                                      };
                                    }
                                    return m;
                                  });
                                }
                                // Ensure male rankings do not hold female video
                                if (Array.isArray(rankingsData.males)) {
                                  rankingsData.males = rankingsData.males.map((m: any) => {
                                    if (targetGender === 'female' && (m.videoUrl === targetVideoUrl || (m.videoUrl && m.videoUrl.includes('adrianalima')))) {
                                      return { ...m, videoUrl: undefined };
                                    }
                                    return m;
                                  });
                                }
                                localStorage.setItem('coll_top_100_ranking', JSON.stringify(rankingsData));
                              }
                            } catch (e) {}
                          }

                          // 5. Sync coverVideoSlots if present
                          if (coverVideoSlots && coverVideoSlots.length > 0) {
                            const nextSlots = [...coverVideoSlots];
                            let targetIdx = nextSlots.findIndex(s => !s.url);
                            if (targetIdx === -1) targetIdx = 0;
                            nextSlots[targetIdx] = {
                              ...nextSlots[targetIdx],
                              name: "Vídeo del Ranking",
                              url: targetVideoUrl,
                              filename: 'ranking_video.mp4'
                            };
                            setCoverVideoSlots(nextSlots);
                          }

                          // 6. Broadcast custom and standard sync events
                          window.dispatchEvent(new Event('ranking_videos_updated'));
                          window.dispatchEvent(new CustomEvent('ranking_video_changed', { detail: { videoUrl: targetVideoUrl, modelId: targetId } }));
                          window.dispatchEvent(new CustomEvent('model-profile-video-published', { detail: { videoUrl: targetVideoUrl, modelId: targetId } }));
                        };

                        return (
                          <div className="border-t border-slate-100 pt-5 mt-5 space-y-4">
                            <div className="flex items-center gap-2 text-rose-600">
                              <Sparkles className="w-4 h-4 text-rose-500 animate-pulse shrink-0" />
                              <span className="text-[11px] font-black uppercase tracking-wider font-mono">Vídeo de competencia en el Ranking de la Landing Page</span>
                            </div>
                            
                            <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4 flex gap-4 items-start text-left shadow-2xs">
                              <span className="text-xl select-none leading-none shrink-0">📸</span>
                              <div className="space-y-1">
                                <h5 className="text-[10px] font-black uppercase tracking-wider text-rose-800 flex items-center gap-2 font-mono">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse"></span>
                                  RECORDATORIO IMPRESCINDIBLE PARA EL MODELO
                                </h5>
                                <p className="text-[10.5px] leading-relaxed text-slate-650 font-medium">
                                  Esta sección está diseñada <strong className="text-rose-700 uppercase font-black">exclusivamente</strong> para que subas tu vídeo de competencia al Ranking de la Landing Page. Es un requisito obligatorio elegir o subir un vídeo grabado en <strong className="text-slate-900 border-b-2 border-rose-300 pb-0.5 font-bold">Primer plano</strong> (zoom extremo facial a tu rostro o mirada destacable). Los vídeos que no cumplan con esta directriz no se calificarán para aparecer en el ranking de moda.
                                </p>
                              </div>
                            </div>

                            {/* Combined Grid of Presets and Custom Uploaded Videos */}
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">1. Seleccionar Vídeo para el Ranking</label>
                              <div className="grid grid-cols-2 gap-2 font-sans">
                                {userRankingVideos.map((preset, pIdx) => {
                                  const isSelected = rankingFormVideoUrl === preset.url;
                                  
                                  return (
                                    <div key={pIdx} className="relative group">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const chosenUrl = preset.url;
                                          setRankingFormVideoUrl(chosenUrl);
                                          setNewCustomVideoUrl(chosenUrl);
                                          applyRankingVideo(chosenUrl);

                                          const playWithSound = () => {
                                            if (demoRankingVideoRef.current) {
                                              try {
                                                demoRankingVideoRef.current.src = chosenUrl;
                                                demoRankingVideoRef.current.muted = false;
                                                demoRankingVideoRef.current.volume = 1.0;
                                                demoRankingVideoRef.current.play().catch(() => {
                                                  if (demoRankingVideoRef.current) {
                                                    demoRankingVideoRef.current.muted = true;
                                                    demoRankingVideoRef.current.play().then(() => {
                                                      if (demoRankingVideoRef.current) {
                                                        demoRankingVideoRef.current.muted = false;
                                                        demoRankingVideoRef.current.volume = 1.0;
                                                      }
                                                    }).catch(() => {});
                                                  }
                                                });
                                              } catch (err) {}
                                            }
                                            const videoElements = document.querySelectorAll('video');
                                            videoElements.forEach((vid) => {
                                              if (vid.src === chosenUrl || vid.currentSrc === chosenUrl || vid.src.includes(chosenUrl)) {
                                                vid.muted = false;
                                                vid.volume = 1.0;
                                                vid.play().catch(() => {});
                                              }
                                            });
                                          };

                                          playWithSound();
                                          [20, 60, 120, 250, 450, 750].forEach((delay) => setTimeout(playWithSound, delay));
                                        }}
                                        className={`w-full p-2.5 cursor-pointer border rounded-xl text-left transition-all duration-200 flex flex-col justify-center ${
                                          isSelected 
                                            ? 'border-rose-500 bg-rose-50/30 text-rose-900 shadow-xs shadow-rose-100/50 font-bold ring-1 ring-rose-500/30' 
                                            : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700 hover:bg-slate-50/50'
                                        }`}
                                      >
                                        <p className="text-xs font-extrabold uppercase truncate pr-5">{preset.label}</p>
                                        <span className="text-[9px] text-slate-400 font-medium mt-0.5">
                                          Vídeo Guardado
                                        </span>
                                      </button>
                                      
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const updated = userRankingVideos.filter(v => v.url !== preset.url);
                                          setUserRankingVideos(updated);
                                          if (rankingFormVideoUrl === preset.url) {
                                            setRankingFormVideoUrl('');
                                          }
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 flex items-center justify-center transition-all cursor-pointer z-20 border border-rose-200 shadow-2xs"
                                        title="Eliminar este vídeo permanentemente"
                                      >
                                        <span className="text-[9px] font-black leading-none">✕</span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Interactive Premium Video Player - Marco Rosa Perla y Blanco */}
                            {(rankingFormVideoUrl || newCustomVideoUrl) ? (
                              <div className="p-2.5 bg-gradient-to-br from-white via-[#fff0f5] to-[#fce7f3] rounded-2xl border-2 border-[#fbcfe8] shadow-md shadow-pink-100/60 overflow-hidden relative ring-2 ring-white/90">
                                <span className="absolute top-3.5 left-3.5 bg-gradient-to-r from-[#f472b6] to-[#ec4899] text-[8.5px] text-white font-mono font-black uppercase px-2.5 py-0.5 rounded-full z-10 shadow-sm border border-white/60 tracking-wider">
                                  REPRODUCTOR DEMO
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (demoRankingVideoRef.current) {
                                      demoRankingVideoRef.current.muted = false;
                                      demoRankingVideoRef.current.volume = 1.0;
                                      demoRankingVideoRef.current.play().catch(() => {});
                                    }
                                  }}
                                  className="absolute top-3.5 right-3.5 bg-white/95 hover:bg-rose-50 text-[8.5px] text-rose-600 font-mono font-black uppercase px-2.5 py-0.5 rounded-full z-10 shadow-sm border border-rose-200 tracking-wider flex items-center gap-1 cursor-pointer transition-all"
                                  title="Haz clic para activar sonido"
                                >
                                  <span>🔊</span> Sonido Activado
                                </button>
                                <div className="relative w-full aspect-video bg-white/30 rounded-xl overflow-hidden flex items-center justify-center border border-[#ffd1dc]/80 shadow-inner">
                                  <video
                                    ref={(videoEl) => {
                                      demoRankingVideoRef.current = videoEl;
                                      if (videoEl) {
                                        videoEl.muted = false;
                                        videoEl.volume = 1.0;
                                        const playPromise = videoEl.play();
                                        if (playPromise !== undefined) {
                                          playPromise.catch(() => {
                                            videoEl.muted = true;
                                            videoEl.play().then(() => {
                                              videoEl.muted = false;
                                              videoEl.volume = 1.0;
                                            }).catch(() => {});
                                          });
                                        }
                                      }
                                    }}
                                    key={rankingFormVideoUrl || newCustomVideoUrl}
                                    src={rankingFormVideoUrl || newCustomVideoUrl}
                                    autoPlay
                                    loop
                                    controls
                                    playsInline
                                    onLoadedMetadata={(e) => {
                                      const el = e.currentTarget;
                                      el.muted = false;
                                      el.volume = 1.0;
                                      el.play().catch(() => {});
                                    }}
                                    onCanPlay={(e) => {
                                      const el = e.currentTarget;
                                      el.muted = false;
                                      el.volume = 1.0;
                                      el.play().catch(() => {});
                                    }}
                                    onPlaying={(e) => {
                                      const el = e.currentTarget;
                                      el.muted = false;
                                      el.volume = 1.0;
                                    }}
                                    className="w-full h-full object-cover rounded-lg object-center transition-transform duration-700 bg-black"
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="p-6 bg-gradient-to-br from-white via-[#fff9fb] to-[#fdf2f8] rounded-2xl border-2 border-dashed border-[#fbcfe8] text-center space-y-2 select-none">
                                <div className="w-10 h-10 mx-auto rounded-full bg-pink-50 border border-pink-200 flex items-center justify-center text-pink-500 text-lg">
                                  🎬
                                </div>
                                <p className="text-xs font-bold text-slate-700">Ningún vídeo seleccionado</p>
                                <p className="text-[10.5px] text-slate-400 max-w-xs mx-auto">
                                  Haz clic en uno de los vídeos guardados arriba o sube un archivo local para previsualizarlo aquí.
                                </p>
                              </div>
                            )}

                            {/* Subir archivo de vídeo local */}
                            <div className="p-4 bg-slate-50 border border-slate-200/85 rounded-2xl space-y-3">
                              <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1 font-mono">
                                <span>📁</span> Subir Archivo de Vídeo Local
                              </p>
                              <div>
                                <label className="w-full cursor-pointer bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-black py-2.5 rounded-xl text-center uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-3xs">
                                  <span>📁 Subir vídeo local</span>
                                  <input
                                    type="file"
                                    accept="video/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const objectUrl = URL.createObjectURL(file);
                                        const label = file.name.substring(0, 15);
                                        setNewCustomVideoUrl(objectUrl);
                                        setRankingFormVideoUrl(objectUrl);
                                        setNewCustomVideoLabel(label);
                                        setRankingFormConfirmCloseup(true);
                                        setUserRankingVideos(prev => {
                                          if (prev.some(v => v.url === objectUrl)) return prev;
                                          return [{ label, url: objectUrl, isCustom: true }, ...prev];
                                        });
                                        applyRankingVideo(objectUrl);
                                        setTimeout(() => {
                                          const videoElements = document.querySelectorAll('video');
                                          videoElements.forEach((vid) => {
                                            if (vid.src === objectUrl || vid.currentSrc === objectUrl || vid.src.includes(objectUrl)) {
                                              vid.muted = false;
                                              vid.volume = 1.0;
                                              vid.play().catch(() => {});
                                            }
                                          });
                                        }, 50);
                                        showSocialToast(`📹 Vídeo "${file.name}" cargado con éxito y reproduciéndose con sonido.`);
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Hashtags o Descripción del Vídeo</label>
                              <input
                                type="text"
                                value={rankingFormDescription}
                                onChange={(e) => setRankingFormDescription(e.target.value)}
                                placeholder="Añade hashtags como #Gucci #Estrella..."
                                className="w-full bg-slate-50 border border-slate-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/30 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:outline-none placeholder:text-slate-400"
                              />
                            </div>

                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const targetVideoUrl = rankingFormVideoUrl || newCustomVideoUrl;
                                  if (!targetVideoUrl) {
                                    showSocialToast("⚠️ Por favor selecciona un vídeo o introduce una URL.");
                                    return;
                                  }
                                  applyRankingVideo(targetVideoUrl);
                                  setShowSettingsDrawer(false);
                                  showSocialToast("🎬 ¡Vídeo publicado con éxito en el Ranking y en el Podio de la pasarela!");
                                  if (onOpenRanking) {
                                    onOpenRanking();
                                  } else if (onNavigateToTab) {
                                    onNavigateToTab('home');
                                  }
                                }}
                                className="w-full bg-gradient-to-r from-[#ffd1dc] via-[#fbcfe8] to-[#f9a8d4] hover:from-[#fbcfe8] hover:via-[#f9a8d4] hover:to-[#f472b6] text-rose-950 font-black text-[11px] py-3 rounded-xl uppercase tracking-wider transition-all duration-200 shadow-sm shadow-pink-200/50 border border-[#f472b6]/40 cursor-pointer text-center active:scale-[0.99] flex items-center justify-center gap-1.5"
                              >
                                <span>🚀</span> Publicar en el Ranking de la Landing Page
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'notifications' && (
                  <div className="space-y-4 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-850">Filtros de Notificaciones</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Controla las alertas generadas por tu actividad.</p>
                    </div>

                    <div className="divide-y divide-slate-100">
                      <div className="py-3 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-800 block">Notificaciones push activas</span>
                          <span className="text-[10px] text-slate-400">Recibe notificaciones inmediatas al vender boletas.</span>
                        </div>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-indigo-600" />
                      </div>

                      <div className="py-3 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-800 block">Correos electrónicos de patrocinios</span>
                          <span className="text-[10px] text-slate-400">Recibe una notificación cuando se libere el pago de una sesión.</span>
                        </div>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-indigo-600" />
                      </div>

                      <div className="py-3 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-800 block">Mensajes internos instantáneos</span>
                          <span className="text-[10px] text-slate-400">Alertas de nuevos comentarios y debates en tus fotos públicas.</span>
                        </div>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-indigo-600" />
                      </div>
                    </div>
                    
                    <div className="pt-4 flex justify-end">
                      <button 
                        onClick={() => {
                          alert('🔔 ¡Preferencia de Notificaciones guardada!');
                          setShowSettingsDrawer(false);
                        }}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold cursor-pointer hover:bg-indigo-700 transition"
                      >
                        Confirmar Ajustes
                      </button>
                    </div>

                  </div>
                )}

                {activeSettingsTab === 'privacy' && (
                  <div className="space-y-4 animate-fade-in text-xs">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-850">Privacidad de la cuenta</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Decide quién puede ver tu portafolio de modelaje.</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-center justify-between">
                      <div className="text-left space-y-1">
                        <span className="font-bold text-slate-800 block">Cuenta Privada de Sponsor</span>
                        <p className="text-[10px] text-slate-500 leading-relaxed max-w-md">
                          Cuando tu cuenta es privada, sólo las personas que apruebes puedan ver tus fotos, reservas históricas y portafolio final.
                        </p>
                      </div>
                      <button 
                        onClick={() => {
                          setIsAccountPrivate(!isAccountPrivate);
                          alert(`🔒 Cuenta configurada como ${!isAccountPrivate ? 'PRIVADA' : 'PÚBLICA'}`);
                        }}
                        className={`px-4 py-2 rounded-xl font-bold text-xs cursor-pointer transition-all ${
                          isAccountPrivate ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {isAccountPrivate ? 'Establecida Privada' : 'Establecida Pública'}
                      </button>
                    </div>

                    <div className="py-2 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Privacidad adicional:</span>
                      <div className="flex justify-between items-center text-xs py-1.5">
                        <span className="text-slate-700 font-semibold">Ocultar mi edad y ubicación en busquedas</span>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                      </div>
                      <div className="flex justify-between items-center text-xs py-1.5">
                        <span className="text-slate-700 font-semibold">Sólo permitir ofertas comerciales verificadas</span>
                        <input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                      </div>
                      <div className="flex justify-between items-center text-xs py-2 border-t border-slate-100 mt-2">
                        <div>
                          <span className="text-slate-800 font-bold block">Ocultar balance y contadores en el perfil</span>
                          <span className="text-[10px] text-slate-400 block">Oculta las tarjetas de balance, inversión, ganancias y comisiones.</span>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={hideProfileMetrics} 
                          onChange={(e) => handleToggleHideProfileMetrics(e.target.checked)}
                          className="w-4 h-4 accent-indigo-600 cursor-pointer" 
                          id="checkbox-hide-profile-metrics"
                        />
                      </div>
                      <div className="flex justify-between items-center text-xs py-2 border-t border-slate-100 mt-2">
                        <div>
                          <span className="text-slate-800 font-bold block">Ocultar amigos, seguidores y seguidos en el perfil</span>
                          <span className="text-[10px] text-slate-400 block">Oculta en tu perfil las tarjetas de Amigos, Seguidores y Seguidos (con acceso a Ver todos).</span>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={hideSocialCards} 
                          onChange={(e) => handleToggleHideSocialCards(e.target.checked)}
                          className="w-4 h-4 accent-indigo-600 cursor-pointer" 
                          id="checkbox-hide-social-cards"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'friends' && (
                  <div className="space-y-4 animate-fade-in text-xs">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-850">Mejores amigos de Patrocinio</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Contactos VIP que reciben ofertas y fotos exclusivas.</p>
                    </div>
                    <p className="text-slate-500 leading-relaxed">
                      Elige a tus patrocinadores principales para agregarlos a tu lista de mejores amigos. Ellos verán una estrella verde junto a tu nombre y tendrán prioridad en reservas.
                    </p>
                    <div className="space-y-2">
                      {models.slice(0, 4).map((m) => (
                        <div key={m.id} className="flex justify-between items-center p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-150">
                          <div className="flex items-center gap-2">
                            <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover" />
                            <div className="text-left">
                              <span className="font-bold text-slate-805 block leading-tight">{m.name}</span>
                              <span className="text-[9px] font-mono text-slate-400">@{m.username}</span>
                            </div>
                          </div>
                          <button 
                            onClick={() => alert(`⭐ ${m.name} agregado a tus Consejeros VIP`)}
                            className="text-[10px] px-2.5 py-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 font-bold rounded-lg border border-yellow-200"
                          >
                            Agregar VIP
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'blocked' && (
                  <div className="space-y-5 animate-fade-in text-xs">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-850">Cuentas Bloqueadas</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Perfiles restringidos que no podrán acceder a tus reservas, enviarte mensajes directos ni dejar comentarios en tu muro.</p>
                    </div>

                    {/* Buscador de cuentas para bloquear (Buscador "ze.png") */}
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Buscar usuarios para bloquear:</label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-2.5" />
                        <input
                          type="text"
                          placeholder="Escribe el nombre o @usuario para bloquear..."
                          value={blockedSearchQuery}
                          onChange={(e) => setBlockedSearchQuery(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-pink-500 font-medium text-slate-800"
                        />
                      </div>

                      {/* Resultados de búsqueda */}
                      {blockedSearchQuery.trim() !== '' && (() => {
                        const filtered = models.filter(m => 
                          m.id !== userProfile.id &&
                          !blockedUserIds.includes(m.id) &&
                          (m.name.toLowerCase().includes(blockedSearchQuery.toLowerCase()) ||
                           m.username.toLowerCase().includes(blockedSearchQuery.toLowerCase()))
                        ).slice(0, 5);

                        return (
                          <div className="bg-white border border-slate-150 rounded-xl divide-y divide-slate-100 overflow-hidden shadow-2xs max-h-60 overflow-y-auto">
                            <div className="bg-slate-50/70 px-3 py-1.5 text-[9px] uppercase font-bold text-slate-400">
                              Resultados de la búsqueda ({filtered.length})
                            </div>
                            {filtered.length === 0 ? (
                              <div className="p-3 text-center text-slate-400 italic">
                                No se encontraron cuentas que coincidan.
                              </div>
                            ) : (
                              filtered.map(m => (
                                <div key={m.id} className="flex justify-between items-center p-2.5 hover:bg-slate-50/50 transition">
                                  <div className="flex items-center gap-2">
                                    <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover border border-slate-100" />
                                    <div className="text-left">
                                      <span className="font-bold text-slate-800 block leading-none mb-0.5">{m.name}</span>
                                      <span className="text-[9px] font-mono text-slate-400">@{m.username}</span>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => {
                                      handleBlockUser(m.id);
                                      setBlockedSearchQuery('');
                                      alert(`🚫 Has bloqueado a ${m.name}. Ya no tiene acceso a tus contenidos.`);
                                    }}
                                    className="text-[10px] px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg border border-rose-150 flex items-center gap-1 transition"
                                  >
                                    <Ban className="w-3 h-3" />
                                    <span>Bloquear</span>
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Lista de Cuentas Bloqueadas */}
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-500 uppercase">Cuentas que has bloqueado:</span>
                      {blockedUserIds.length === 0 ? (
                        <div className="bg-slate-50 p-4 rounded-xl text-center border border-slate-150 text-slate-400 italic select-none">
                          No has bloqueado a ningún patrocinador ni modelo hasta la fecha.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {blockedUserIds.map(id => {
                            const m = models.find(item => item.id === id);
                            if (!m) return null;
                            return (
                              <div key={id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-150 transition">
                                <div className="flex items-center gap-2">
                                  <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover border border-slate-100" />
                                  <div className="text-left">
                                    <span className="font-bold text-slate-800 block leading-tight">{m.name}</span>
                                    <span className="text-[9px] font-mono text-slate-400">@{m.username}</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    handleUnblockUser(id);
                                    alert(`✅ Has desbloqueado a ${m.name}. Ahora puede volver a interactuar con tu perfil.`);
                                  }}
                                  className="text-[10px] px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg border border-slate-300 transition"
                                >
                                  Desbloquear
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Opciones familiares de otras plataformas (Seguridad Avanzada) */}
                    <div className="border-t border-slate-100 pt-3.5 space-y-3">
                      <h5 className="text-xs font-bold text-slate-850 flex items-center gap-1.5 uppercase tracking-wider text-[10px] text-slate-500">
                        <ShieldAlert className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Seguridad y Privacidad Avanzada</span>
                      </h5>

                      <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl space-y-3">
                        {/* Control de Comentarios */}
                        <div className="flex flex-col gap-1 text-left">
                          <label className="font-bold text-slate-800 text-xs">Permitir Comentarios de:</label>
                          <select 
                            className="bg-white border border-slate-200 rounded-lg p-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                            defaultValue="all"
                            onChange={(e) => alert(`💬 Control de comentarios establecido a: ${e.target.value === 'all' ? 'Todos' : e.target.value === 'sponsors' ? 'Solo Patrocinadores VIP' : 'Nadie'}`)}
                          >
                            <option value="all">Cualquier usuario de la plataforma (Todos)</option>
                            <option value="sponsors">Únicamente patrocinadores registrados</option>
                            <option value="none">Desactivar comentarios por completo</option>
                          </select>
                        </div>

                        {/* Filtro Automático de Spam */}
                        <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/60">
                          <div>
                            <span className="font-bold text-slate-800 block">Filtro automático de spam / ofensas</span>
                            <span className="text-[10px] text-slate-400">Oculta automáticamente comentarios duplicados o con palabras no deseadas.</span>
                          </div>
                          <input 
                            type="checkbox" 
                            defaultChecked 
                            onChange={(e) => alert(`⚙️ Filtro automático de spam ${e.target.checked ? 'ACTIVADO' : 'DESACTIVADO'}`)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer" 
                          />
                        </div>

                        {/* Modo Sigilo */}
                        <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/60">
                          <div>
                            <span className="font-bold text-slate-800 block">Modo Sigilo (Incógnito)</span>
                            <span className="text-[10px] text-slate-400">No mostrar mi estado "En línea" ni el punto verde en la plataforma.</span>
                          </div>
                          <input 
                            type="checkbox" 
                            onChange={(e) => alert(`⚙️ Modo Sigilo ${e.target.checked ? 'ACTIVADO (Ya no mostrarás indicador activo)' : 'DESACTIVADO'}`)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer" 
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'history' && (
                  <div className="space-y-4 animate-fade-in text-xs">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-850">Historia y Ubicación</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Políticas de caducidad de historias temporales de modelaje.</p>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center py-2">
                        <div>
                          <span className="font-bold text-slate-800 block">Guardar historias en el archivo histórico</span>
                          <span className="text-[10px] text-slate-400">Guarda automáticamente las historias para que no se pierdan tras las 24 horas.</span>
                        </div>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-indigo-600" />
                      </div>
                      <div className="flex justify-between items-center py-2">
                        <div>
                          <span className="font-bold text-slate-800 block">Compartir tu ubicación de desfile en directo</span>
                          <span className="text-[10px] text-slate-400">Permite a los patrocinadores ver si estás en la ciudad del showroom.</span>
                        </div>
                        <input type="checkbox" className="w-4 h-4 accent-indigo-600" />
                      </div>
                    </div>
                  </div>
                )}

                {settingsSavedToast && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2 animate-fade-in">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{settingsSavedToast}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSettingsSavedToast(null)}
                      className="custom-bg text-emerald-700 hover:text-emerald-900 p-0.5 cursor-pointer"
                      aria-label="Cerrar aviso"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {activeSettingsTab === 'messages' && (
                  <div className="space-y-5 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Configuración de Mensajes e Historias</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Controla quién puede enviarte mensajes directos, responder a tus historias y ver tu estado activo.
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          messageSettings.activeStatusEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            messageSettings.activeStatusEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        {messageSettings.activeStatusEnabled ? 'Estado Activo Habilitado' : 'Estado Activo Desactivado'}
                      </span>
                    </div>

                    {/* Estado Activo (Mostrar cuándo estás en línea) */}
                    <div className="p-4 rounded-2xl border border-pink-100 bg-pink-50/40 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 text-xs">Mostrar estado activo (En línea)</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-pink-200 text-pink-600">
                              {messageSettings.activeStatusEnabled ? 'Activo' : 'Oculto'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            Permite que las cuentas que sigues y las personas con las que chateas vean cuándo estás activa o cuándo te conectaste por última vez.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={messageSettings.activeStatusEnabled}
                          onClick={() =>
                            updateMessageSettings(
                              { activeStatusEnabled: !messageSettings.activeStatusEnabled },
                              !messageSettings.activeStatusEnabled
                                ? 'Estado activo habilitado en Mensajes.'
                                : 'Estado activo ocultado en Mensajes.'
                            )
                          }
                          className={`custom-bg relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                            messageSettings.activeStatusEnabled ? 'bg-pink-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              messageSettings.activeStatusEnabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="pt-2.5 border-t border-pink-100/80 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Mostrar cuándo estáis activos juntos</span>
                          <span className="text-[10px] text-slate-500">Indica en tiempo real cuando ambos habéis abierto la misma conversación.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={messageSettings.showActiveTogether}
                          disabled={!messageSettings.activeStatusEnabled}
                          onChange={(e) => updateMessageSettings({ showActiveTogether: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer disabled:opacity-40"
                        />
                      </div>
                    </div>

                    {/* Quién puede enviarte mensajes */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                      <div>
                        <h5 className="font-black text-slate-900 text-xs">Quién puede enviarte mensajes</h5>
                        <p className="text-[10px] text-slate-500">Filtra quién llega directamente a tu bandeja principal y evita spammers.</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {[
                          { id: 'everyone', label: 'Todos los usuarios', desc: 'Cualquier persona registrada puede iniciar chat' },
                          { id: 'followers', label: 'Seguidores y verificados', desc: 'Solo cuentas que sigues o verificadas' },
                          { id: 'sponsors', label: 'Solo Patrocinadores VIP', desc: 'Prioridad exclusiva para patrocinadores' },
                          { id: 'none', label: 'No recibir solicitudes', desc: 'Solo responder a conversaciones abiertas' }
                        ].map((opt) => {
                          const selected = messageSettings.whoCanMessage === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateMessageSettings({ whoCanMessage: opt.id as any })}
                              className={`custom-bg text-left p-3 rounded-xl border transition cursor-pointer ${
                                selected
                                  ? 'border-pink-500 bg-pink-50/70 ring-1 ring-pink-200'
                                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-bold text-xs ${selected ? 'text-pink-700' : 'text-slate-800'}`}>
                                  {opt.label}
                                </span>
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                    selected ? 'border-pink-600 bg-pink-600' : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                              </div>
                              <span className="block text-[10px] text-slate-500 mt-1">{opt.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Respuestas a historias y seguridad del chat */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 divide-y divide-slate-200/70">
                      <div className="pb-2">
                        <span className="font-black text-slate-900 block mb-2">Respuestas a tus historias</span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { id: 'everyone', label: 'Todos' },
                            { id: 'followers', label: 'Solo seguidores' },
                            { id: 'off', label: 'Desactivadas' }
                          ].map((opt) => {
                            const active = messageSettings.storyReplies === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateMessageSettings({ storyReplies: opt.id as any })}
                                className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                                  active
                                    ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Confirmaciones de lectura (Visto)</span>
                          <span className="text-[10px] text-slate-500">Muestra a tus contactos cuando has leído sus mensajes.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={messageSettings.readReceipts}
                          onChange={(e) => updateMessageSettings({ readReceipts: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Filtro inteligente anti-spam en solicitudes</span>
                          <span className="text-[10px] text-slate-500">Envía mensajes repetitivos o con enlaces sospechosos a la carpeta oculta.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={messageSettings.antiSpamFilter}
                          onChange={(e) => updateMessageSettings({ antiSpamFilter: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>

                      <div className="pt-3 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <span className="font-bold text-slate-800 block">Respuesta automática de bienvenida</span>
                            <span className="text-[10px] text-slate-500">Se envía cuando un patrocinador o contacto nuevo te escribe por primera vez.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={messageSettings.autoReplyEnabled}
                            onChange={(e) => updateMessageSettings({ autoReplyEnabled: e.target.checked })}
                            className="w-4 h-4 accent-pink-600 cursor-pointer"
                          />
                        </div>
                        {messageSettings.autoReplyEnabled && (
                          <textarea
                            rows={2}
                            value={messageSettings.autoReplyText}
                            onChange={(e) => updateMessageSettings({ autoReplyText: e.target.value })}
                            placeholder="Escribe tu mensaje automático de bienvenida..."
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                          />
                        )}
                      </div>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateMessageSettings(
                            { activeStatusEnabled: true },
                            'Ajustes de Mensajes y Estado Activo guardados correctamente.'
                          )
                        }
                        className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar ajustes de mensajes</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'tags' && (
                  <div className="space-y-5 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Configuración de Etiquetas y Menciones</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Controla quién puede etiquetar o mencionar a @{userProfile.username} en publicaciones, fotos e historias.
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          tagSettings.activeStatusEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            tagSettings.activeStatusEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        {tagSettings.activeStatusEnabled ? 'Estado Activo Habilitado' : 'Etiquetas Pausadas'}
                      </span>
                    </div>

                    {/* Estado Activo de Etiquetas y Menciones */}
                    <div className="p-4 rounded-2xl border border-pink-100 bg-pink-50/40 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900 text-xs">Estado activo de etiquetas y menciones</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-pink-200 text-pink-600">
                            {tagSettings.activeStatusEnabled ? 'Activo' : 'Pausado'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Mantén habilitado este ajuste para recibir menciones (@{userProfile.username}) y etiquetas en colaboraciones de pasarela y contenido público.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={tagSettings.activeStatusEnabled}
                        onClick={() =>
                          updateTagSettings(
                            { activeStatusEnabled: !tagSettings.activeStatusEnabled },
                            !tagSettings.activeStatusEnabled
                              ? 'Estado activo habilitado para Etiquetas y Menciones.'
                              : 'Recepción de etiquetas y menciones pausada.'
                          )
                        }
                        className={`custom-bg relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                          tagSettings.activeStatusEnabled ? 'bg-pink-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            tagSettings.activeStatusEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Quién puede etiquetarte */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                      <div>
                        <h5 className="font-black text-slate-900 text-xs">Quién puede etiquetarte en fotos y reels</h5>
                        <p className="text-[10px] text-slate-500">Define qué cuentas tienen permiso para vincular tu perfil en sus publicaciones.</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'everyone', label: 'Todos', desc: 'Cualquier usuario del portal' },
                          { id: 'following', label: 'Personas que sigues', desc: 'Solo cuentas seguidas y verificadas' },
                          { id: 'none', label: 'Nadie', desc: 'No permitir nuevas etiquetas' }
                        ].map((opt) => {
                          const selected = tagSettings.whoCanTag === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateTagSettings({ whoCanTag: opt.id as any })}
                              className={`custom-bg text-left p-3 rounded-xl border transition cursor-pointer ${
                                selected
                                  ? 'border-pink-500 bg-pink-50/70 ring-1 ring-pink-200'
                                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-bold text-xs ${selected ? 'text-pink-700' : 'text-slate-800'}`}>
                                  {opt.label}
                                </span>
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                    selected ? 'border-pink-600 bg-pink-600' : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                              </div>
                              <span className="block text-[10px] text-slate-500 mt-1">{opt.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Aprobación manual, menciones y protección anti-spam */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 divide-y divide-slate-200/70">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Aprobar etiquetas manualmente</span>
                          <span className="text-[10px] text-slate-500">Revisa y aprueba las publicaciones donde te etiqueten antes de mostrarlas en tu perfil.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={tagSettings.manualTagApproval}
                          onChange={(e) => updateTagSettings({ manualTagApproval: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Mostrar pestaña de fotos etiquetadas</span>
                          <span className="text-[10px] text-slate-500">Permite ver tu colección de etiquetas aprobadas en la galería del perfil.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={tagSettings.showTaggedOnProfile}
                          onChange={(e) => updateTagSettings({ showTaggedOnProfile: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>

                      <div className="pt-3">
                        <span className="font-black text-slate-900 block mb-2">Quién puede mencionarte con @{userProfile.username}</span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { id: 'everyone', label: 'Todos' },
                            { id: 'following', label: 'Solo cuentas que sigues' },
                            { id: 'none', label: 'Nadie' }
                          ].map((opt) => {
                            const active = tagSettings.whoCanMention === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateTagSettings({ whoCanMention: opt.id as any })}
                                className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                                  active
                                    ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Notificarme cuando me etiqueten o mencionen</span>
                          <span className="text-[10px] text-slate-500">Recibe un aviso inmediato para revisar nuevas menciones.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={tagSettings.notifyOnTag}
                          onChange={(e) => updateTagSettings({ notifyOnTag: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Bloqueo automático de etiquetas spam</span>
                          <span className="text-[10px] text-slate-500">Rechaza etiquetas masivas y menciones comerciales no verificadas.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={tagSettings.hideSpamTags}
                          onChange={(e) => updateTagSettings({ hideSpamTags: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateTagSettings(
                            { activeStatusEnabled: true },
                            'Ajustes de Etiquetas, Menciones y Estado Activo guardados correctamente.'
                          )
                        }
                        className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar ajustes de etiquetas</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'comments' && (() => {
                  const activeAudienceLabel =
                    interactionExtraSettings.commentsFrom === 'everyone'
                      ? 'Todos los usuarios'
                      : interactionExtraSettings.commentsFrom === 'followers'
                        ? 'Solo seguidores'
                        : interactionExtraSettings.commentsFrom === 'following'
                          ? 'Personas que sigues'
                          : interactionExtraSettings.commentsFrom === 'verified'
                            ? 'Solo cuentas verificadas'
                            : 'Comentarios desactivados';
                  const activeModerationCount = [
                    interactionExtraSettings.hideOffensiveComments,
                    interactionExtraSettings.blockLinksInComments,
                    interactionExtraSettings.requireCommentApproval,
                    interactionExtraSettings.limitUnfollowedComments
                  ].filter(Boolean).length;
                  const blockedCommentIds = Array.isArray(interactionExtraSettings.commentBlockedUserIds)
                    ? interactionExtraSettings.commentBlockedUserIds
                    : [];
                  const suggestedKeywords = ['spam', 'estafa', 'bot', 'enlace externo', 'promoción', 'dm barato'].filter(
                    (kw) => !commentFilteredKeywords.some((existing) => existing.toLowerCase() === kw.toLowerCase())
                  );

                  return (
                    <div className="space-y-5 animate-fade-in text-xs text-slate-700">
                      {/* Encabezado y resumen limpio */}
                      <div className="border-b border-slate-100 pb-3.5 space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Comentarios</h4>
                          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                            {activeAudienceLabel} · {activeModerationCount} filtros activos · {commentFilteredKeywords.length} palabras bloqueadas · {blockedCommentIds.length} silenciados
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Define quién puede comentar en tus publicaciones y reels, configura filtros de moderación automática, bloquea palabras clave y gestiona excepciones por cuenta.
                        </p>
                      </div>

                      {/* 1. Alcance y Permisos */}
                      <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4 divide-y divide-slate-100">
                        <div className="space-y-2.5">
                          <div>
                            <h5 className="font-black text-slate-900 text-xs">Permitir comentarios en publicaciones de</h5>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Elige qué grupos de la comunidad pueden dejar comentarios en tus fotos, lookbooks y proyectos.
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {[
                              { id: 'everyone', label: 'Todos los usuarios' },
                              { id: 'followers', label: 'Solo seguidores' },
                              { id: 'following', label: 'Personas que sigues' },
                              { id: 'verified', label: 'Solo verificados' },
                              { id: 'off', label: 'Desactivar comentarios' }
                            ].map((opt) => {
                              const active = interactionExtraSettings.commentsFrom === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    updateInteractionExtraSettings(
                                      { commentsFrom: opt.id as any },
                                      `Permiso de comentarios actualizado: ${opt.label}.`
                                    )
                                  }
                                  className={`custom-bg px-3.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                                    active
                                      ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div>
                              <span className="font-bold text-slate-900 block">Comentarios en Reels y Pasarelas</span>
                              <span className="text-[10px] text-slate-500">Regla independiente para tus vídeos verticales y desfiles.</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { id: 'same', label: 'Igual que publicaciones' },
                                { id: 'everyone', label: 'Todos' },
                                { id: 'followers', label: 'Solo seguidores' },
                                { id: 'off', label: 'Desactivados' }
                              ].map((opt) => {
                                const active = interactionExtraSettings.reelsCommentsFrom === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      updateInteractionExtraSettings(
                                        { reelsCommentsFrom: opt.id as any },
                                        'Preferencia de comentarios en Reels actualizada.'
                                      )
                                    }
                                    className={`custom-bg px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                                      active
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div>
                              <span className="font-bold text-slate-900 block">Orden predeterminado de visualización</span>
                              <span className="text-[10px] text-slate-500">Define cómo verán los visitantes los comentarios al abrir un post.</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { id: 'featured', label: 'Destacados primero' },
                                { id: 'newest', label: 'Más recientes' },
                                { id: 'oldest', label: 'Más antiguos' }
                              ].map((opt) => {
                                const active = interactionExtraSettings.commentSortOrder === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      updateInteractionExtraSettings(
                                        { commentSortOrder: opt.id as any },
                                        `Orden de comentarios fijado en: ${opt.label}.`
                                      )
                                    }
                                    className={`custom-bg px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                                      active
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 2. Moderación y Seguridad Automática */}
                      <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 divide-y divide-slate-100">
                        <div>
                          <h5 className="font-black text-slate-900 text-xs">Moderación y seguridad automática</h5>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Protege tu reputación filtrando automáticamente comentarios no deseados antes de que aparezcan en tu perfil.
                          </p>
                        </div>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Ocultar comentarios ofensivos y spam automáticamente</span>
                            <span className="text-[10px] text-slate-500">Filtra insultos, acoso y mensajes repetitivos enviados por cuentas automatizadas.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.hideOffensiveComments}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { hideOffensiveComments: e.target.checked },
                                e.target.checked ? 'Filtro antispam activado.' : 'Filtro antispam desactivado.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Bloquear enlaces externos y URLs promocionales</span>
                            <span className="text-[10px] text-slate-500">Evita que terceros publiquen enlaces sospechosos o publicidad sin autorización.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.blockLinksInComments}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { blockLinksInComments: e.target.checked },
                                e.target.checked ? 'Bloqueo de enlaces activado.' : 'Bloqueo de enlaces desactivado.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Aprobar comentarios manualmente antes de publicarlos</span>
                            <span className="text-[10px] text-slate-500">Los comentarios nuevos quedan en revisión privada hasta que los autorices.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.requireCommentApproval}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { requireCommentApproval: e.target.checked },
                                e.target.checked ? 'Aprobación manual previa activada.' : 'Aprobación manual previa desactivada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Limitar comentarios de cuentas nuevas o sin verificar</span>
                            <span className="text-[10px] text-slate-500">Restringe temporalmente perfiles recién creados o sin actividad previa.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.limitUnfollowedComments}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { limitUnfollowedComments: e.target.checked },
                                'Regla de cuentas nuevas actualizada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Permitir GIFs, stickers y reacciones visuales</span>
                            <span className="text-[10px] text-slate-500">Autoriza respuestas con stickers animados y reacciones enriquecidas en tus hilos.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.allowGifAndStickerComments}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { allowGifAndStickerComments: e.target.checked },
                                'Preferencia de GIFs y stickers actualizada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>
                      </div>

                      {/* 3. Palabras Bloqueadas y Silenciar Cuentas (2 columnas en desktop) */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                        {/* Palabras bloqueadas */}
                        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h5 className="font-black text-slate-900 text-xs">Palabras y frases bloqueadas</h5>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                Oculta automáticamente cualquier comentario que contenga estos términos.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSettingsTabClick('filters')}
                              className="custom-bg text-[10px] font-bold text-pink-600 hover:text-pink-700 hover:underline cursor-pointer whitespace-nowrap shrink-0 bg-transparent border-0 p-0"
                            >
                              Ver lista completa
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newCommentKeyword}
                              onChange={(e) => setNewCommentKeyword(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCommentKeyword(newCommentKeyword);
                                }
                              }}
                              placeholder="Añadir palabra o frase..."
                              className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddCommentKeyword(newCommentKeyword)}
                              disabled={!newCommentKeyword.trim()}
                              className="custom-bg px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Añadir</span>
                            </button>
                          </div>

                          {commentFilteredKeywords.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic py-2">
                              No has añadido palabras bloqueadas todavía.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {commentFilteredKeywords.map((word) => (
                                <button
                                  key={word}
                                  type="button"
                                  onClick={() => handleRemoveCommentKeyword(word)}
                                  title={`Quitar "${word}"`}
                                  className="custom-bg inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-[11px] font-semibold cursor-pointer transition"
                                >
                                  <span>{word}</span>
                                  <X className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          )}

                          {suggestedKeywords.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 space-y-1.5">
                              <span className="text-[10px] font-semibold text-slate-400 block">
                                Sugerencias rápidas:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {suggestedKeywords.slice(0, 4).map((kw) => (
                                  <button
                                    key={kw}
                                    type="button"
                                    onClick={() => handleAddCommentKeyword(kw)}
                                    className="custom-bg px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 text-slate-600 hover:text-pink-700 border border-dashed border-slate-300 hover:border-pink-300 text-[10px] font-semibold cursor-pointer transition"
                                  >
                                    + {kw}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Bloquear comentarios de cuentas específicas */}
                        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                          <div>
                            <h5 className="font-black text-slate-900 text-xs">Bloquear comentarios de cuentas específicas</h5>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Sus comentarios futuros permanecerán ocultos para el resto sin enviarles aviso.
                            </p>
                          </div>

                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type="text"
                              value={commentBlockedSearchQuery}
                              onChange={(e) => setCommentBlockedSearchQuery(e.target.value)}
                              placeholder="Buscar por nombre o @usuario..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                            />
                          </div>

                          {commentBlockedSearchQuery.trim() !== '' && (() => {
                            const q = commentBlockedSearchQuery.trim().toLowerCase();
                            const matches = models
                              .filter(
                                (m) =>
                                  m.id !== userProfile.id &&
                                  !blockedCommentIds.includes(m.id) &&
                                  (m.name.toLowerCase().includes(q) || m.username.toLowerCase().includes(q))
                              )
                              .slice(0, 4);

                            return (
                              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden bg-white">
                                {matches.length === 0 ? (
                                  <div className="p-3 text-center text-[11px] text-slate-400">
                                    No se encontraron usuarios disponibles.
                                  </div>
                                ) : (
                                  matches.map((m) => (
                                    <div key={m.id} className="flex items-center justify-between gap-2 p-2 hover:bg-slate-50">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <img
                                          src={m.avatar}
                                          alt={m.name}
                                          referrerPolicy="no-referrer"
                                          className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                                        />
                                        <div className="min-w-0">
                                          <span className="font-bold text-slate-800 block truncate text-[11px]">{m.name}</span>
                                          <span className="text-[10px] text-slate-400 font-mono">@{m.username}</span>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleBlockUserComments(m.id, m.name);
                                          setCommentBlockedSearchQuery('');
                                        }}
                                        className="custom-bg px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                                      >
                                        Silenciar
                                      </button>
                                    </div>
                                  ))
                                )}
                              </div>
                            );
                          })()}

                          {blockedCommentIds.length === 0 ? (
                            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-[11px] text-slate-500">
                              No has silenciado comentarios de ninguna cuenta todavía.
                            </div>
                          ) : (
                            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                              {blockedCommentIds.map((uid) => {
                                const found = models.find((m) => m.id === uid);
                                if (!found) return null;
                                return (
                                  <div
                                    key={uid}
                                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/80"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <img
                                        src={found.avatar}
                                        alt={found.name}
                                        referrerPolicy="no-referrer"
                                        className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <span className="font-bold text-slate-800 block truncate text-[11px]">{found.name}</span>
                                        <span className="text-[10px] text-slate-400 font-mono">@{found.username}</span>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleUnblockUserComments(uid, found.name)}
                                      className="custom-bg px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 text-pink-700 border border-pink-200 text-[10px] font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                                    >
                                      Permitir
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 4. Notificaciones y Mensaje de Bienvenida Fijado */}
                      <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 divide-y divide-slate-100">
                        <div>
                          <h5 className="font-black text-slate-900 text-xs">Notificaciones y guía de conversación</h5>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Configura qué avisos recibes y si deseas mostrar una norma de convivencia fijada al inicio de tus comentarios.
                          </p>
                        </div>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Notificarme cada nuevo comentario</span>
                            <span className="text-[10px] text-slate-500">Recibe un aviso en el centro de notificaciones al comentar en tus posts.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.notifyOnAllComments}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { notifyOnAllComments: e.target.checked },
                                'Preferencia de alertas de comentarios guardada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Notificarme respuestas y menciones en hilos</span>
                            <span className="text-[10px] text-slate-500">Te avisa cuando alguien responde directamente a un comentario tuyo.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.notifyOnRepliesAndMentions}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { notifyOnRepliesAndMentions: e.target.checked },
                                'Preferencia de respuestas actualizada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                          <div>
                            <span className="font-bold text-slate-900 block">Priorizar comentarios de patrocinadores y cuentas verificadas</span>
                            <span className="text-[10px] text-slate-500">Resalta los mensajes de marcas, agencias y creadores verificados.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={interactionExtraSettings.notifyOnCreatorLikes}
                            onChange={(e) =>
                              updateInteractionExtraSettings(
                                { notifyOnCreatorLikes: e.target.checked },
                                'Prioridad de comentarios verificados actualizada.'
                              )
                            }
                            className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                          />
                        </label>

                        <div className="pt-3 space-y-2.5">
                          <label className="flex items-center justify-between gap-4 cursor-pointer">
                            <div>
                              <span className="font-bold text-slate-900 block">Mostrar mensaje fijado de bienvenida en comentarios</span>
                              <span className="text-[10px] text-slate-500">Se muestra en la parte superior del cajón de comentarios para orientar a tu audiencia.</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={interactionExtraSettings.autoReplyGreetingEnabled}
                              onChange={(e) =>
                                updateInteractionExtraSettings(
                                  { autoReplyGreetingEnabled: e.target.checked },
                                  e.target.checked ? 'Mensaje fijado activado.' : 'Mensaje fijado desactivado.'
                                )
                              }
                              className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                            />
                          </label>

                          {interactionExtraSettings.autoReplyGreetingEnabled && (
                            <div className="space-y-1.5">
                              <textarea
                                rows={2}
                                maxLength={180}
                                value={interactionExtraSettings.autoReplyGreetingText}
                                onChange={(e) =>
                                  updateInteractionExtraSettings({ autoReplyGreetingText: e.target.value })
                                }
                                placeholder="Escribe el mensaje fijado para tus visitantes..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-pink-500 focus:bg-white transition"
                              />
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>Visible para quienes puedan comentar en tu perfil</span>
                                <span className="tabular-nums font-mono">
                                  {(interactionExtraSettings.autoReplyGreetingText || '').length}/180
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Barra de acciones final */}
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={handleResetCommentSettings}
                          className="custom-bg px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                        >
                          Restablecer valores recomendados
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            triggerSettingsToast('Todos los ajustes de Comentarios han sido guardados correctamente.')
                          }
                          className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Guardar ajustes de comentarios</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {activeSettingsTab === 'sharing' && (
                  <div className="space-y-5 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3 flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Compartiendo</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Controla dónde y cómo los demás pueden compartir tus historias, reels, lookbooks y publicaciones.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-pink-50 text-pink-700 border border-pink-200">
                        <Share2 className="w-3 h-3" />
                        <span>Atribución @{userProfile.username}</span>
                      </span>
                    </div>

                    {/* Historias y Publicaciones */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 divide-y divide-slate-100">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Permitir compartir tus publicaciones en historias</span>
                          <span className="text-[10px] text-slate-500">Los usuarios pueden difundir tus looks manteniendo el crédito a tu perfil.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.allowProfilePostShare}
                          onChange={(e) => updateInteractionExtraSettings({ allowProfilePostShare: e.target.checked }, 'Ajuste de difusión en historias actualizado.')}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Permitir reenviar historias por mensaje</span>
                          <span className="text-[10px] text-slate-500">Autoriza a tus seguidores a enviar enlaces de tus historias por chat privado.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.allowStoryReshare}
                          onChange={(e) => updateInteractionExtraSettings({ allowStoryReshare: e.target.checked }, 'Ajuste de reenvío de historias actualizado.')}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Permitir compartir en redes y feeds externos</span>
                          <span className="text-[10px] text-slate-500">Habilita enlaces compartibles fuera del portal con tarjeta de vista previa oficial.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.allowExternalEmbedShare}
                          onChange={(e) => updateInteractionExtraSettings({ allowExternalEmbedShare: e.target.checked }, 'Preferencia de enlaces externos actualizada.')}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Descarga en alta calidad para patrocinadores verificados</span>
                          <span className="text-[10px] text-slate-500">Permite a agencias y sponsors autorizados descargar material de campaña desde tu portafolio.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.allowSponsorDownloads}
                          onChange={(e) => updateInteractionExtraSettings({ allowSponsorDownloads: e.target.checked }, 'Permiso de descarga comercial actualizado.')}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>
                    </div>

                    {/* Remixes y Reutilización */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                      <div>
                        <h5 className="font-black text-slate-900 text-xs">Remixes y reutilización de pasarelas / reels</h5>
                        <p className="text-[10px] text-slate-500">Elige quién puede usar fragmentos de tus vídeos o sesiones en formato dúo o remix.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: 'everyone', label: 'Todos' },
                          { id: 'followers', label: 'Solo seguidores' },
                          { id: 'vip', label: 'Patrocinadores VIP' },
                          { id: 'off', label: 'Desactivado' }
                        ].map((opt) => {
                          const active = interactionExtraSettings.allowRemixReels === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateInteractionExtraSettings({ allowRemixReels: opt.id as any })}
                              className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                                active
                                  ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Marca de agua y Copia de enlace */}
                    <div className="p-4 rounded-2xl border border-pink-100 bg-pink-50/40 space-y-3 divide-y divide-pink-100/80">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Incluir marca de agua y crédito @{userProfile.username}</span>
                          <span className="text-[10px] text-slate-600">Añade tu firma verificada automáticamente al compartir o exportar imágenes de tus looks.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.autoWatermarkCredit}
                          onChange={(e) => updateInteractionExtraSettings({ autoWatermarkCredit: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-900 block">Mostrar botón de copiar enlace en publicaciones</span>
                          <span className="text-[10px] text-slate-600">Facilita compartir el link directo de tu galería o portafolio público.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.allowQuickLinkCopy}
                          onChange={(e) => updateInteractionExtraSettings({ allowQuickLinkCopy: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-slate-500 truncate">
                          Enlace oficial: fashionfinances.app/@{userProfile.username}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              navigator.clipboard.writeText(`${window.location.origin}/?model=${userProfile.username}`).catch(() => {});
                            }
                            triggerSettingsToast('Enlace del perfil copiado al portapapeles.');
                          }}
                          className="custom-bg px-3 py-1.5 rounded-xl bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 text-[11px] font-bold cursor-pointer transition flex items-center gap-1.5"
                        >
                          <Link className="w-3 h-3" />
                          <span>Copiar enlace</span>
                        </button>
                      </div>
                    </div>

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => triggerSettingsToast('Ajustes de compartición guardados correctamente.')}
                        className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar ajustes de compartición</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'restricted' && (
                  <div className="space-y-5 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3 flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Cuentas Restringidas</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Limita interacciones no deseadas de forma discreta sin bloquear ni notificar al otro usuario.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-pink-50 text-pink-700 border border-pink-200">
                        <ShieldAlert className="w-3 h-3" />
                        <span>{restrictedUserIds.length} restringidas</span>
                      </span>
                    </div>

                    {/* Buscador para añadir cuentas restringidas */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        Buscar usuario para restringir:
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-2.5" />
                        <input
                          type="text"
                          placeholder="Escribe el nombre o @usuario para restringir..."
                          value={restrictedSearchQuery}
                          onChange={(e) => setRestrictedSearchQuery(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-pink-500 font-medium text-slate-800"
                        />
                      </div>

                      {restrictedSearchQuery.trim() !== '' && (() => {
                        const filtered = models.filter(m =>
                          m.id !== userProfile.id &&
                          !restrictedUserIds.includes(m.id) &&
                          (m.name.toLowerCase().includes(restrictedSearchQuery.toLowerCase()) ||
                           m.username.toLowerCase().includes(restrictedSearchQuery.toLowerCase()))
                        ).slice(0, 5);

                        return (
                          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden shadow-2xs max-h-56 overflow-y-auto">
                            <div className="bg-slate-50 px-3 py-1.5 text-[9px] uppercase font-bold text-slate-400">
                              Resultados ({filtered.length})
                            </div>
                            {filtered.length === 0 ? (
                              <div className="p-3 text-center text-slate-400 italic">
                                No se encontraron cuentas disponibles para restringir.
                              </div>
                            ) : (
                              filtered.map(m => (
                                <div key={m.id} className="flex justify-between items-center p-2.5 hover:bg-slate-50 transition">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0" />
                                    <div className="text-left min-w-0">
                                      <span className="font-bold text-slate-800 block leading-tight truncate">{m.name}</span>
                                      <span className="text-[9px] font-mono text-slate-400">@{m.username}</span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleRestrictUser(m.id, m.name);
                                      setRestrictedSearchQuery('');
                                    }}
                                    className="custom-bg text-[10px] px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-lg flex items-center gap-1 cursor-pointer transition shrink-0"
                                  >
                                    <ShieldAlert className="w-3 h-3" />
                                    <span>Restringir</span>
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Lista de Cuentas Restringidas */}
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-500 uppercase">
                        Cuentas actualmente restringidas:
                      </span>
                      {restrictedUserIds.length === 0 ? (
                        <div className="bg-slate-50 p-4 rounded-2xl text-center border border-slate-200 text-slate-500 space-y-1">
                          <p className="font-bold text-slate-700">No tienes cuentas restringidas</p>
                          <p className="text-[10px] text-slate-400">
                            Usa el buscador superior para limitar comentarios y mensajes de cualquier usuario sin que reciba notificación.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {restrictedUserIds.map(id => {
                            const m = models.find(item => item.id === id);
                            if (!m) return null;
                            return (
                              <div key={id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200 transition">
                                <div className="flex items-center gap-2 min-w-0">
                                  <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0" />
                                  <div className="text-left min-w-0">
                                    <span className="font-bold text-slate-800 block leading-tight truncate">{m.name}</span>
                                    <span className="text-[9px] font-mono text-slate-400">@{m.username} · Restringida</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleUnrestrictUser(id, m.name)}
                                  className="custom-bg text-[10px] px-2.5 py-1.5 bg-white hover:bg-pink-50 text-pink-700 font-bold rounded-lg border border-pink-200 cursor-pointer transition shrink-0"
                                >
                                  Quitar restricción
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Cómo funciona la protección de cuentas restringidas */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 divide-y divide-slate-200/70">
                      <div>
                        <h5 className="font-black text-slate-900 text-xs">Comportamiento de cuentas restringidas</h5>
                        <p className="text-[10px] text-slate-500">Estas reglas protegen tu muro y mensajería automáticamente:</p>
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Ocultar sus comentarios al público</span>
                          <span className="text-[10px] text-slate-500">Los comentarios de cuentas restringidas solo son visibles para ellas salvo que los apruebes.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.hideRestrictedCommentsFromOthers}
                          onChange={(e) => updateInteractionExtraSettings({ hideRestrictedCommentsFromOthers: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Mover sus mensajes a Solicitudes</span>
                          <span className="text-[10px] text-slate-500">Sus mensajes se archivan en solicitudes ocultas y no reciben confirmación de lectura.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.moveRestrictedDmsToRequests}
                          onChange={(e) => updateInteractionExtraSettings({ moveRestrictedDmsToRequests: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Ocultar mi estado activo ("En línea")</span>
                          <span className="text-[10px] text-slate-500">Las cuentas restringidas nunca verán cuándo estás conectada ni tu última hora activa.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.hideActiveStatusFromRestricted}
                          onChange={(e) => updateInteractionExtraSettings({ hideActiveStatusFromRestricted: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-bold text-slate-800 block">Silenciar alertas y notificaciones</span>
                          <span className="text-[10px] text-slate-500">Evita avisos de etiquetas, menciones o likes de estas cuentas.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={interactionExtraSettings.muteRestrictedNotifications}
                          onChange={(e) => updateInteractionExtraSettings({ muteRestrictedNotifications: e.target.checked })}
                          className="w-4 h-4 accent-pink-600 cursor-pointer shrink-0"
                        />
                      </div>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSettingsTabClick('blocked')}
                        className="custom-bg px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Gestionar cuentas bloqueadas ({blockedUserIds.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerSettingsToast('Reglas de cuentas restringidas guardadas correctamente.')}
                        className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer shadow-xs transition flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar cambios</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'filters' && (
                  <div className="space-y-4 animate-fade-in text-xs text-slate-700">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="text-sm font-black text-slate-900 uppercase">Palabras Filtradas</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Oculta comentarios y solicitudes que contengan términos personalizados separados por coma.</p>
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                      <textarea
                        rows={3}
                        value={interactionExtraSettings.filteredWordsRaw}
                        onChange={(e) => updateInteractionExtraSettings({ filteredWordsRaw: e.target.value })}
                        placeholder="Escribe palabras o frases separadas por comas..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => triggerSettingsToast('Lista de palabras filtradas guardada correctamente.')}
                          className="custom-bg px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer transition"
                        >
                          Guardar palabras filtradas
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              </div>

            </div>

          </div>
        </div>,
        document.body
      )}

      {renderGiftsModal()}

      {/* 🌧️ STICKER RAIN EFFECT OVERLAY */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes rainFallAnimation {
          0% {
            transform: translateY(0) rotate(0deg) scale(0.6);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(115vh) rotate(420deg) scale(1.1);
            opacity: 0;
          }
        }
        .animate-sticker-rain {
          animation-name: rainFallAnimation;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }
      ` }} />

      {screenRainParticles.length > 0 && (
        <div className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden select-none">
          {screenRainParticles.map((pt) => (
            <div
              key={pt.id}
              className="absolute font-sans select-none animate-sticker-rain"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top}vh`,
                fontSize: `${pt.size}px`,
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            >
              {pt.emoji}
            </div>
          ))}
        </div>
      )}

      {selectedStoryForPreview && (
        <ModelStoryLightbox
          selectedStoryForPreview={selectedStoryForPreview}
          setSelectedStoryForPreview={setSelectedStoryForPreview}
          profileActiveStories={profileActiveStories}
          highlights={highlights}
          archivedStories={archivedStories}
          profileStorySubIndex={profileStorySubIndex}
          setProfileStorySubIndex={setProfileStorySubIndex}
          profileStoryMuted={profileStoryMuted}
          setProfileStoryMuted={setProfileStoryMuted}
          floatingParticles={floatingParticles}
          setFloatingParticles={setFloatingParticles}
          userProfile={userProfile}
          liveUserCoins={liveUserCoins}
          setLiveUserCoins={setLiveUserCoins}
          onGoToModelProfile={onGoToModelProfile}
          models={models}
          realLoggedInUser={realLoggedInUser}
          onNavigateToTab={onNavigateToTab}
        />
      )}

      {/* ⌚ LUXURY GOLD WATCH CELEBRATION PRESENTATION MODAL */}
      <LuxuryWatchCelebrationModal
        gift={selectedLuxuryWatchCelebration}
        onClose={() => setSelectedLuxuryWatchCelebration(null)}
      />

      {/* 🎬 Modal de reproducción para vídeos guardados en la página z.png */}
      {playingSavedVideoUrl && (
        <div
          className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPlayingSavedVideoUrl(null)}
        >
          <div
            className="relative max-w-sm sm:max-w-md w-full aspect-[9/16] max-h-[90vh] bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/20 flex flex-col justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={playingSavedVideoUrl}
              className="w-full h-full object-cover"
              autoPlay
              controls
              playsInline
            />
            <button
              type="button"
              onClick={() => setPlayingSavedVideoUrl(null)}
              className="absolute top-4 right-4 z-50 w-9 h-9 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer shadow-lg backdrop-blur-md transition active:scale-90"
              title="Cerrar reproductor"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}
      {/* 🎵 FICHA DEL SONIDO MODAL */}
      <SoundTrackSheetModal
        isOpen={Boolean(soundSheetVideo)}
        sourceVideo={soundSheetVideo}
        allVideos={(() => {
          let storedVideos: SoundVideoReference[] = [];
          try {
            const raw = localStorage.getItem('coll_casting_live_videos');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) storedVideos = parsed;
            }
          } catch (_) {}
          const mappedSaved: SoundVideoReference[] = (savedVideos || []).map((sv: any) => ({
            id: sv.id,
            username: (sv.username || sv.name || 'creator').toLowerCase().replace(/\s+/g, ''),
            name: sv.name || 'Creador',
            avatar: sv.avatar,
            videoUrl: sv.videoUrl,
            likes: sv.likes,
            description: sv.description || sv.title,
            music: sv.music || `Música Original - @${(sv.username || sv.name || 'studio').toLowerCase().replace(/\s+/g, '')}`,
            videoCategory: sv.category || sv.videoCategory || 'Fashion',
            musicRights: sv.musicRights,
            allowAudioReuse: sv.allowAudioReuse,
          }));
          const mappedWatched: SoundVideoReference[] = (watchedVideosList || []).map((wv: any) => ({
            id: wv.id,
            username: (wv.username || wv.name || 'creator').toLowerCase().replace(/\s+/g, ''),
            name: wv.name || 'Creador',
            avatar: wv.avatar,
            videoUrl: wv.videoUrl,
            likes: wv.likes,
            description: wv.description || wv.title,
            music: wv.music || 'Música Original - Fashion Finances Studio',
            videoCategory: wv.category || 'Fashion',
          }));
          return [...mappedSaved, ...mappedWatched, ...storedVideos];
        })()}
        onClose={() => setSoundSheetVideo(null)}
        onSelectVideo={(selectedVid) => {
          if (selectedVid?.videoUrl) {
            setPlayingSavedVideoUrl(selectedVid.videoUrl);
          }
        }}
        onUseAudioForNewVideo={(trackFullTitle, audioUrl) => {
          setSoundSheetVideo(null);
          if (onNavigateToTab) {
            onNavigateToTab('casting_live');
          }
          setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent('open-casting-upload-modal', {
                detail: {
                  category: 'Fashion',
                  music: trackFullTitle,
                  audioUrl,
                },
              })
            );
          }, 50);
        }}
      />
      {/* 🔍 ENLARGED PROFILE IMAGE MODAL */}
      {enlargedPhotoModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100000] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-fade-in select-none"
          onClick={() => setEnlargedPhotoModal(null)}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setEnlargedPhotoModal(null);
            }}
            className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white hover:bg-pink-600 text-pink-600 hover:text-white border border-pink-200 flex items-center justify-center transition-all duration-150 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
            title="Cerrar (Esc)"
            aria-label="Cerrar imagen ampliada"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Previous photo arrow */}
          {enlargedPhotoModal.gallery && enlargedPhotoModal.gallery.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEnlargedPhotoModal((prev) => {
                  if (!prev || !prev.gallery || prev.gallery.length <= 1) return prev;
                  const nextIdx = ((prev.index ?? 0) - 1 + prev.gallery.length) % prev.gallery.length;
                  return { ...prev, src: prev.gallery[nextIdx], index: nextIdx };
                });
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white hover:bg-pink-600 text-pink-600 hover:text-white border border-pink-200 flex items-center justify-center transition-all duration-150 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
              title="Foto anterior"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
            </button>
          )}

          {/* Enlarged Image */}
          <div
            className="relative flex flex-col items-center justify-center max-w-[82vw] max-h-[75vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={enlargedPhotoModal.src}
              alt={enlargedPhotoModal.alt || 'Imagen ampliada'}
              referrerPolicy="no-referrer"
              className="max-w-[78vw] sm:max-w-[520px] md:max-w-[560px] max-h-[62vh] w-auto h-auto object-contain rounded-2xl shadow-[0_20px_55px_rgba(236,72,153,0.18),0_10px_28px_rgba(15,23,42,0.12)] border border-pink-200/80"
            />
            {enlargedPhotoModal.gallery && enlargedPhotoModal.gallery.length > 1 && (
              <div className="mt-3 px-3.5 py-1 rounded-full bg-white border border-pink-200 text-pink-600 text-xs font-bold font-mono shadow-sm">
                {(enlargedPhotoModal.index ?? 0) + 1} / {enlargedPhotoModal.gallery.length}
              </div>
            )}
          </div>

          {/* Next photo arrow */}
          {enlargedPhotoModal.gallery && enlargedPhotoModal.gallery.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEnlargedPhotoModal((prev) => {
                  if (!prev || !prev.gallery || prev.gallery.length <= 1) return prev;
                  const nextIdx = ((prev.index ?? 0) + 1) % prev.gallery.length;
                  return { ...prev, src: prev.gallery[nextIdx], index: nextIdx };
                });
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white hover:bg-pink-600 text-pink-600 hover:text-white border border-pink-200 flex items-center justify-center transition-all duration-150 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
              title="Foto siguiente"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="w-6 h-6 stroke-[2.5]" />
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}


interface ModelStoryLightboxProps {
  selectedStoryForPreview: any;
  setSelectedStoryForPreview: (s: any) => void;
  profileActiveStories: any[];
  highlights: any[];
  archivedStories?: any[];
  profileStorySubIndex: number;
  setProfileStorySubIndex: React.Dispatch<React.SetStateAction<number>>;
  profileStoryMuted: boolean;
  setProfileStoryMuted: (m: boolean) => void;
  floatingParticles: any[];
  setFloatingParticles: React.Dispatch<React.SetStateAction<any[]>>;
  userProfile: any;
  liveUserCoins: number;
  setLiveUserCoins: React.Dispatch<React.SetStateAction<number>>;
  onGoToModelProfile?: (modelId: string, modelObj?: any) => void;
  models: any[];
  realLoggedInUser?: any;
  onNavigateToTab?: (tab: any, targetStoreId?: string) => void;
}

function ModelStoryLightbox({
  selectedStoryForPreview,
  setSelectedStoryForPreview,
  profileActiveStories,
  highlights,
  archivedStories = [],
  profileStorySubIndex,
  setProfileStorySubIndex,
  setProfileStoryMuted,
  profileStoryMuted,
  floatingParticles,
  setFloatingParticles,
  userProfile,
  liveUserCoins,
  setLiveUserCoins,
  onGoToModelProfile,
  models,
  realLoggedInUser,
  onNavigateToTab
}: ModelStoryLightboxProps) {

  // Check if user is Online
  const isOnlineUser = (username: string) => {
    const onlineUsernames = [
      'valentinarossi_w1', 'isabelladubois_w2', 'sophialoren_w3', 'miakincaid_w4', 'laviniader', 'lovelehee', 'marii2121', 'plievazz', 'ann_______', 'salamakss', 'milano',
      'paris.haute', 'valeria.m', 'voguestyle', 'atelier.lux', 'camille_off', 'runway.nyc', 'bianca.couture', 'marco_shoot', 'sofiastyling', 'london.catwalk'
    ];
    return onlineUsernames.some(u => username && username.toLowerCase().includes(u.toLowerCase())) || username === userProfile?.username;
  };

  // Construct master combined list of profile stories/highlights
  const combinedList: any[] = [];
  
  if (profileActiveStories && profileActiveStories.length > 0) {
    profileActiveStories.forEach((s: any, idx: number) => {
      combinedList.push({
        id: s.id,
        title: s.title || 'mi historia',
        image: s.image,
        isVideo: s.isVideo || false,
        username: userProfile.username,
        name: userProfile.name,
        avatar: userProfile.avatar,
        isOwnProfileActive: true,
        time: `${idx + 2}h`
      });
    });
  }
  
  const mappedHighlights = highlights.map((hi: any) => {
    const rawUsername = hi.username || hi.title || 'historia';
    const username = rawUsername.toLowerCase().replace(/\s+/g, '');
    
    // Give them mock times/or special indicators like in ZW.PNG or imagen.PNG
    let time = hi.time || '10 h';
    if (!hi.time) {
      if (username.includes('ann')) time = '13h';
      if (username.includes('yascherie')) time = '15h';
      if (username.includes('harley')) time = 'Publicidad';
      if (username.includes('emma')) time = '1h';
      if (username.includes('alnahyan')) time = '1h';
      if (username.includes('lovelehee')) time = '4h';
      if (username.includes('marii')) time = '6h';
      if (username.includes('salamakss')) time = '8h';
      if (username.includes('plievazz')) time = '9h';
      if (username.includes('laviniader')) time = '10 h';
      if (username.includes('milano')) time = '18h';
      if (username.includes('paris.haute')) time = '2h';
      if (username.includes('valeria.m')) time = '3h';
      if (username.includes('voguestyle')) time = '5h';
      if (username.includes('atelier.lux')) time = '7h';
      if (username.includes('camille_off')) time = '9h';
      if (username.includes('runway.nyc')) time = '11h';
      if (username.includes('bianca.couture')) time = '12h';
      if (username.includes('marco_shoot')) time = '14h';
      if (username.includes('sofiastyling')) time = '16h';
      if (username.includes('london.catwalk')) time = '19h';
    }

    return {
      id: hi.id,
      title: hi.title,
      image: hi.image,
      isVideo: hi.isVideo || false,
      username: username,
      name: hi.name || hi.title,
      avatar: hi.avatar || hi.image || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
      isHighlight: true,
      time: time
    };
  });
  combinedList.push(...mappedHighlights);

  const mappedArchived = (archivedStories || []).map((s: any) => ({
    id: s.id,
    title: s.title || 'Historia archivada',
    image: s.image,
    isVideo: s.isVideo || false,
    username: userProfile.username,
    name: userProfile.name,
    avatar: userProfile.avatar,
    isArchivedStory: true,
    time: s.createdAt ? new Date(s.createdAt).toLocaleDateString() : 'Archivo'
  }));
  combinedList.push(...mappedArchived);

  const isOwnActiveViewing = profileActiveStories.some((as: any) => as.id === selectedStoryForPreview.id);
  const isArchivedViewing = (archivedStories || []).some((as: any) => as.id === selectedStoryForPreview.id);
  const matchedInCombined = combinedList.find(s => s.id === selectedStoryForPreview.id);
  const fallbackStory = {
    ...selectedStoryForPreview,
    username: selectedStoryForPreview.username || selectedStoryForPreview.title?.toLowerCase().replace(/\s+/g, '') || 'historia',
    name: selectedStoryForPreview.name || selectedStoryForPreview.title || 'Historia',
    avatar: selectedStoryForPreview.avatar || selectedStoryForPreview.image || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
    time: selectedStoryForPreview.time || '10 h'
  };
  const pubStories = isOwnActiveViewing 
    ? profileActiveStories 
    : isArchivedViewing 
      ? archivedStories 
      : [matchedInCombined || fallbackStory];
  const safeSubIndex = Math.min(Math.max(0, profileStorySubIndex), pubStories.length - 1);
  const currentActiveSubStory = pubStories[safeSubIndex];

  const [replyText, setReplyText] = React.useState('');
  const [isReplyFocused, setIsReplyFocused] = React.useState(false);
  const [sentFeedbackToast, setSentFeedbackToast] = React.useState<string | null>(null);
  const [storyCommentsMap, setStoryCommentsMap] = React.useState<Record<string, Array<{ id: string; user: string; avatar: string; text: string; time: string }>>>(() => {
    try {
      const saved = localStorage.getItem('ff_story_comments_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const desktopReplyInputRef = React.useRef<HTMLInputElement>(null);
  const mobileReplyInputRef = React.useRef<HTMLInputElement>(null);
  const QUICK_STORY_REACTIONS = ['😂', '😮', '😍', '😢', '👏', '🔥', '🎉', '💯'];

  const activeStoryKey = String(currentActiveSubStory?.id || selectedStoryForPreview?.id || 'story-default');
  const activeStoryComments = storyCommentsMap[activeStoryKey] || [];
  const replyRecipientUsername = currentActiveSubStory?.username || currentActiveSubStory?.name || currentActiveSubStory?.title || (isOwnActiveViewing || isArchivedViewing ? userProfile.username : 'usuario');

  const showStoryFeedback = (msg: string) => {
    setSentFeedbackToast(msg);
    setTimeout(() => {
      setSentFeedbackToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleQuickReactionClick = (emoji: string, e: React.MouseEvent) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: { icon: emoji }
    }));
    spawnEmojiParticles(emoji);
    showStoryFeedback(`Reacción ${emoji} enviada a @${replyRecipientUsername}`);
  };

  const handleSendStoryComment = (e?: React.FormEvent, focusFallback?: 'desktop' | 'mobile') => {
    if (e) e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) {
      if (focusFallback === 'mobile') {
        mobileReplyInputRef.current?.focus();
      } else {
        desktopReplyInputRef.current?.focus();
      }
      return;
    }
    const sender = realLoggedInUser || userProfile;
    const newEntry = {
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user: sender?.username || sender?.name || 'tú',
      avatar: sender?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      text: trimmed,
      time: 'Ahora'
    };
    setStoryCommentsMap((prev) => {
      const updated = {
        ...prev,
        [activeStoryKey]: [...(prev[activeStoryKey] || []), newEntry]
      };
      try {
        localStorage.setItem('ff_story_comments_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setReplyText('');
    spawnEmojiParticles('💬');
    showStoryFeedback(`Comentario enviado a @${replyRecipientUsername} ✓`);
  };

  // Custom timer for story progression (pauses while typing or viewing gifts)
  React.useEffect(() => {
    if (isReplyFocused || replyText.trim().length > 0) {
      return;
    }
    const isVid = currentActiveSubStory?.isVideo || (currentActiveSubStory?.image && (currentActiveSubStory.image.endsWith('.mp4') || currentActiveSubStory.image.includes('mixkit.co')));
    // Duración en tiempo: Vídeos hasta 60s continuos, Fotos fijas 5-7s (6s predeterminado)
    const duration = isVid 
      ? (currentActiveSubStory?.duration ? Math.min(60000, currentActiveSubStory.duration * 1000) : 60000)
      : 6000;
    const timer = setTimeout(() => {
      if (safeSubIndex < pubStories.length - 1) {
        setProfileStorySubIndex(prev => prev + 1);
      } else {
        handleNextItem();
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [selectedStoryForPreview, safeSubIndex, pubStories.length, isReplyFocused, replyText]);

  const handleNextItem = () => {
    const currentIdx = combinedList.findIndex(s => s.id === selectedStoryForPreview.id);
    if (isOwnActiveViewing) {
      if (mappedHighlights.length > 0) {
        setSelectedStoryForPreview(mappedHighlights[0]);
        setProfileStorySubIndex(0);
      } else {
        setSelectedStoryForPreview(null);
      }
    } else if (isArchivedViewing) {
      if (profileStorySubIndex < archivedStories.length - 1) {
        setProfileStorySubIndex(prev => prev + 1);
      } else {
        setSelectedStoryForPreview(null);
      }
    } else {
      if (currentIdx !== -1 && currentIdx < combinedList.length - 1) {
        setSelectedStoryForPreview(combinedList[currentIdx + 1]);
        setProfileStorySubIndex(0);
      } else {
        setSelectedStoryForPreview(null);
      }
    }
  };

  const handlePrevItem = () => {
    if (isOwnActiveViewing) {
      if (safeSubIndex > 0) {
        setProfileStorySubIndex(safeSubIndex - 1);
      }
    } else if (isArchivedViewing) {
      if (profileStorySubIndex > 0) {
        setProfileStorySubIndex(prev => prev - 1);
      }
    } else {
      const currentIdx = combinedList.findIndex(s => s.id === selectedStoryForPreview.id);
      if (currentIdx > 0) {
        const prevItem = combinedList[currentIdx - 1];
        if (prevItem.isOwnProfileActive) {
          setSelectedStoryForPreview(prevItem);
          setProfileStorySubIndex(profileActiveStories.length - 1);
        } else {
          setSelectedStoryForPreview(prevItem);
          setProfileStorySubIndex(0);
        }
      }
    }
  };

  const currentIdx = combinedList.findIndex(s => s.id === selectedStoryForPreview.id);

  React.useEffect(() => {
    if (floatingParticles.length > 0) {
      const timer = setTimeout(() => {
        setFloatingParticles(p => p.filter(item => Date.now() - parseFloat(item.id.split('-')[1]) < 3000));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [floatingParticles]);

  function spawnEmojiParticles(emoji: string) {
    const newParticles = Array.from({ length: 24 }).map((_, i) => ({
      id: `part-${Date.now()}-${i}-${Math.random()}`,
      emoji: emoji,
      left: 10 + Math.random() * 80,
      bottom: 12 + Math.random() * 10,
      size: 20 + Math.random() * 24,
      delay: Math.random() * 0.4,
      duration: 1.5 + Math.random() * 1.5
    }));
    setFloatingParticles(prev => [...prev, ...newParticles]);
  }

  const [showGiftsPopup, setShowGiftsPopup] = React.useState(false);
  const giftsHoverTimeoutRef = React.useRef<any>(null);

  const readLoggedInBackofficeProfile = React.useCallback((): UserSessionProfile => {
    let stored: Partial<UserSessionProfile> | null = null;
    try {
      const raw = localStorage.getItem('coll_userProfile');
      if (raw) stored = JSON.parse(raw);
    } catch {}
    const base = (realLoggedInUser || (stored && stored.id ? stored : null) || userProfile) as UserSessionProfile;
    const balance =
      typeof realLoggedInUser?.balance === 'number' && !isNaN(realLoggedInUser.balance)
        ? realLoggedInUser.balance
        : typeof stored?.balance === 'number' && !isNaN(stored.balance)
        ? stored.balance
        : typeof userProfile?.balance === 'number' && !isNaN(userProfile.balance)
        ? userProfile.balance
        : 0;
    return { ...base, balance: Number(Math.max(0, balance).toFixed(2)) };
  }, [realLoggedInUser, userProfile]);

  const [backofficeBalance, setBackofficeBalance] = React.useState<number>(() => {
    const profile = readLoggedInBackofficeProfile();
    return Number(profile.balance) || 0;
  });
  const [giftBalanceError, setGiftBalanceError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const syncBackofficeBalance = () => {
      const latest = readLoggedInBackofficeProfile();
      setBackofficeBalance(Number(latest.balance) || 0);
    };
    syncBackofficeBalance();
    window.addEventListener('user-profile-updated', syncBackofficeBalance);
    window.addEventListener('wallet-updated', syncBackofficeBalance);
    window.addEventListener('storage', syncBackofficeBalance);
    return () => {
      window.removeEventListener('user-profile-updated', syncBackofficeBalance);
      window.removeEventListener('wallet-updated', syncBackofficeBalance);
      window.removeEventListener('storage', syncBackofficeBalance);
    };
  }, [readLoggedInBackofficeProfile]);

  React.useEffect(() => {
    if (!giftBalanceError) return;
    const t = setTimeout(() => setGiftBalanceError(null), 3500);
    return () => clearTimeout(t);
  }, [giftBalanceError]);

  const handleGiftsMouseEnter = () => {
    if (giftsHoverTimeoutRef.current) {
      clearTimeout(giftsHoverTimeoutRef.current);
      giftsHoverTimeoutRef.current = null;
    }
    setShowGiftsPopup(true);
  };

  const handleGiftsMouseLeave = () => {
    if (giftsHoverTimeoutRef.current) {
      clearTimeout(giftsHoverTimeoutRef.current);
    }
    giftsHoverTimeoutRef.current = setTimeout(() => {
      setShowGiftsPopup(false);
    }, 1500);
  };

  const EXTRA_GIFTS_STORY = [
    { name: 'Certificado prof.', icon: '📜', cost: 500 },
    { name: 'Una estrella', icon: '⭐', cost: 50 },
    { name: 'Varias estrellas', icon: '✨', cost: 100 },
    { name: 'Billetes dólares', icon: '💵', cost: 300 },
    { name: 'Reloj de oro', icon: '⌚', cost: 5000 },
    { name: 'Pulsera', icon: '📿', cost: 800 },
    { name: 'Token', icon: '🪙', cost: 1000 },
    { name: 'Rosa roja', icon: '🌹', cost: 10 },
    { name: 'Beso', icon: '💋', cost: 5 },
    { name: 'Besos', icon: '😘', cost: 15 },
    { name: 'Te adoro', icon: '🥰', cost: 5 },
    { name: 'Osito', icon: '🧸', cost: 1 },
    { name: 'Corazón con lazo', icon: '💝', cost: 5 },
    { name: 'Rosa blanca', icon: '💮', cost: 10 },
    { name: 'Café', icon: '☕', cost: 20 },
    { name: 'Bolso', icon: '👜', cost: 3000 },
    { name: 'Te amo', icon: '💖', cost: 2 },
    { name: 'Te adoro', icon: '😍', cost: 1 },
    { name: 'Corazón blanco', icon: '🤍', cost: 3 },
    { name: 'Perfume', icon: '🧴', cost: 200 },
    { name: 'Collar diamantes', icon: '💎', cost: 2500 },
    { name: 'Collar de oro 18k', icon: '⛓️', cost: 1800 },
    { name: 'Un viaje', icon: '✈️', cost: 5000 },
    { name: 'Un coche', icon: '🚗', cost: 50000 },
    { name: 'Una casa', icon: '🏡', cost: 100000 },
    { name: 'Una copa', icon: '🍷', cost: 5 },
    { name: 'Anillo diamantes', icon: '💍', cost: 3500 },
    { name: 'Gafas de moda', icon: '🕶️', cost: 400 },
    { name: 'Vestido de moda', icon: '👗', cost: 100 },
    { name: 'Un avión', icon: '🛩️', cost: 1000000 },
    { name: 'Dos Alas de ángel', icon: '🪽', cost: 2 },
    { name: 'Ala de ángel VS', icon: '🪽', cost: 1 },
    { name: 'Collar de oro', icon: '🎗️', cost: 100 },
    { name: 'Collar de perlas', icon: '📿', cost: 80 },
    { name: 'Vestido de gala', icon: '💃', cost: 3000 },
    { name: 'Zapatos costura', icon: '👠', cost: 800 },
    { name: 'Ramo de rosas', icon: '💐', cost: 20 },
    { name: 'Bolígrafo de oro', icon: '✒️', cost: 10 },
    { name: 'Reloj', icon: '⏰', cost: 100000 },
    { name: 'Una moneda de oro', icon: '🪙', cost: 2 },
    { name: 'Varias monedas de oro', icon: '💰', cost: 5 },
    { name: 'Tesoro de monedas', icon: '🪙', cost: 10 },
    { name: 'Cena de lujo', icon: '🍽️', cost: 250 },
    { name: 'Manos juntas', icon: '🙏', cost: 1 },
    { name: 'Café', icon: '☕', cost: 2 }
  ];

  const handleStoryGiftClick = (gift: { name: string, icon: string, cost: number }): boolean => {
    if (!gift) return false;
    const euroCost = Number((gift.cost * 1.0).toFixed(2));
    const senderProfile = readLoggedInBackofficeProfile();
    const curBalance = typeof senderProfile.balance === 'number' && !isNaN(senderProfile.balance)
      ? Number(senderProfile.balance.toFixed(2))
      : 0;

    if (curBalance < euroCost) {
      const errMsg = `Saldo insuficiente en Backoffice (${curBalance.toFixed(2)}€). Necesitas ${euroCost.toFixed(2)}€ para enviar "${gift.name}".`;
      setGiftBalanceError(errMsg);
      showStoryFeedback(`❌ ${errMsg}`);
      return false;
    }

    setGiftBalanceError(null);
    const nextBalance = Number(Math.max(0, curBalance - euroCost).toFixed(2));
    const curInvested = typeof senderProfile.totalInvested === 'number' ? senderProfile.totalInvested : 0;
    const updatedSender: UserSessionProfile = {
      ...senderProfile,
      balance: nextBalance,
      totalInvested: Number((curInvested + euroCost).toFixed(2))
    };

    setBackofficeBalance(nextBalance);
    setLiveUserCoins(Math.floor(nextBalance));

    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(updatedSender));
      localStorage.setItem('coll_current_user', JSON.stringify(updatedSender));
      localStorage.setItem('casting_live_coins_qty', Math.floor(nextBalance).toString());
    } catch (_) {}

    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: updatedSender }));
    window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { newBalance: nextBalance } }));

    // Trigger visual heart rain of the gift icon and celebration banner!
    try {
      if (typeof spawnEmojiParticles === 'function') {
        spawnEmojiParticles(gift.icon);
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: {
        icon: gift.icon,
        name: gift.name,
        cost: euroCost,
        recipientName: userProfile?.name || 'Adriana Lima',
        senderName: senderProfile.name || 'Ernesto VS',
        x: window.innerWidth / 2,
        y: window.innerHeight / 2
      }
    }));

    // Register in received gifts storage for the model vault (z_51d94d2a.png)
    try {
      let recList: any[] = [];
      const rawRec = localStorage.getItem(RECEIVED_GIFTS_STORAGE_KEY);
      if (rawRec) {
        try {
          const parsed = JSON.parse(rawRec);
          if (Array.isArray(parsed) && parsed.length > 0) recList = parsed;
        } catch (_) {}
      }
      if (recList.length === 0) {
        recList = [...INITIAL_RECEIVED_GIFTS];
      }
      recList.unshift({
        id: `rec-gift-${Date.now()}`,
        senderName: senderProfile.name || 'Ernesto VS',
        senderUsername: senderProfile.username || 'ernestovs',
        senderAvatar: senderProfile.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        receiverName: userProfile?.name || 'Adriana Lima',
        receiverUsername: userProfile?.username || 'adrianalima_w1',
        receiverAvatar: userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        giftName: gift.name,
        giftIcon: gift.icon,
        price: gift.cost,
        euroCost: euroCost,
        message: `¡Regalo especial "${gift.name}" recibido en tu historia! ✨💖`,
        dateFormatted: 'Ahora mismo',
        timestamp: Date.now(),
        status: 'delivered',
        isExclusive: gift.cost >= 1000,
        category: gift.cost >= 1000 ? 'lujo' : (gift.cost >= 100 ? 'intermedio' : 'basico')
      });
      localStorage.setItem(RECEIVED_GIFTS_STORAGE_KEY, JSON.stringify(recList));
      window.dispatchEvent(new CustomEvent('ff-received-gifts-updated', { detail: recList }));
      window.dispatchEvent(new Event('storage'));

      // Register movement
      const rawMovements = localStorage.getItem('coll_movements');
      const movements = rawMovements ? JSON.parse(rawMovements) : [];
      movements.unshift({
        id: `mov-gift-${Date.now()}`,
        userId: senderProfile.id,
        type: 'investment',
        amount: -euroCost,
        date: new Date().toISOString(),
        description: `Regalo "${gift.name}" enviado en historia a ${userProfile?.name || 'Adriana Lima'}`
      });
      localStorage.setItem('coll_movements', JSON.stringify(movements));
      window.dispatchEvent(new CustomEvent('movements-updated', { detail: movements }));
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: updatedSender }));
      window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { newBalance: updatedSender.balance } }));
    } catch (err) {
      console.error(err);
    }

    // Check if this gift is a Luxury Watch
    const isWatch = gift.name.toLowerCase().includes('reloj') || gift.icon === '⌚' || gift.icon === '⏰';
    if (isWatch) {
      const watchGiftRecord: LuxuryWatchGift = {
        id: `watch-${Date.now()}`,
        senderId: senderProfile.id,
        senderName: senderProfile.name,
        senderAvatar: senderProfile.avatar,
        receiverId: userProfile?.id || 'adriana-lima',
        receiverName: userProfile?.name || 'Adriana Lima',
        receiverAvatar: userProfile?.avatar || '',
        giftName: gift.name,
        giftIcon: gift.icon,
        cost: gift.cost,
        euroCost: euroCost,
        timestamp: Date.now()
      };
      try {
        saveLuxuryWatchGift(watchGiftRecord);
      } catch (err) {
        console.error(err);
      }
    }
    setShowGiftsPopup(false);
    return true;
  };

  const resolveStoryUserProfile = (storyItem: any) => {
    if (!storyItem) return null;

    const rawTarget = storyItem.username || storyItem.name || storyItem.title || '';
    const targetUsername = String(rawTarget).trim().replace(/^@/, '');
    const targetUserId = storyItem.userId || storyItem.id;

    // 1. Is it the logged-in user?
    if (
      storyItem.isOwnProfileActive || 
      storyItem.isArchivedStory ||
      targetUserId === userProfile.id ||
      (targetUsername && targetUsername.toLowerCase() === (userProfile.username || '').toLowerCase()) ||
      (targetUsername && targetUsername.toLowerCase() === (userProfile.name || '').toLowerCase())
    ) {
      return {
        ...userProfile,
        isSelf: true
      };
    }

    // 2. Exact match in models by username, id, or name
    const exactModelMatch = models.find(m => 
      (targetUserId && m.id === targetUserId) ||
      (m.username && m.username.toLowerCase() === targetUsername.toLowerCase()) ||
      (m.name && m.name.toLowerCase() === targetUsername.toLowerCase())
    );
    if (exactModelMatch) {
      return exactModelMatch;
    }

    // 3. Known story profiles dictionary with distinct identities
    const lower = targetUsername.toLowerCase();
    
    if (lower.includes('ann')) {
      return {
        id: 'model-ann-stories',
        name: 'Ann Miller',
        username: 'ann_______',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200',
        bio: 'Fashion Influencer, Top Creator y Modelo urbana internacional. Creando estilo y colaborando con grandes marcas.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 185000,
        totalLikes: 34200,
        referidosCount: 52,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Next Models NYC',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('marii')) {
      return {
        id: 'model-marii2121-stories',
        name: 'Mari Ivanova',
        username: 'marii2121',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200',
        bio: 'Modelo de pasarela y lifestyle. Amante de la alta moda y la fotografía editorial.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 162000,
        totalLikes: 29800,
        referidosCount: 45,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Elite Model Management',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('salamakss')) {
      return {
        id: 'model-salamakss-stories',
        name: 'Salama K.',
        username: 'salamakss',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200',
        bio: 'Executive Fashion Director y Modelo Profesional de Alta Costura. Pasarelas internacionales y producciones comerciales.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 198000,
        totalLikes: 41200,
        referidosCount: 68,
        verified: true,
        gender: 'male' as const,
        fashionAgency: 'IMG Models Men',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('lovelehee')) {
      return {
        id: 'model-lovelehee-stories',
        name: 'Love Lehee',
        username: 'lovelehee',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&q=80&w=1200',
        bio: 'Creadora y Modelo Beauty & Fashion. Pasarelas de Tokio, París y Milán.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 215000,
        totalLikes: 48000,
        referidosCount: 74,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Women Management',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('plievazz')) {
      return {
        id: 'model-plievazz-stories',
        name: 'Plieva Z.',
        username: 'plievazz',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200',
        bio: 'Top Model de vanguardia, estética minimalista y proyectos editoriales.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 135000,
        totalLikes: 24000,
        referidosCount: 38,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'DNA Model Management',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('laviniader')) {
      return {
        id: 'model-laviniader-stories',
        name: 'Lavinia Der',
        username: 'laviniader',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200',
        bio: 'Modelo internacional de pasarela y editorial en Europa.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 178000,
        totalLikes: 36000,
        referidosCount: 49,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Select Model Agency',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('milano')) {
      return {
        id: 'model-milano-stories',
        name: 'Milano Fashion Week',
        username: 'milano.fw',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200',
        bio: 'Cobertura oficial y modelos de pasarela de la semana de la moda en Milán.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 310000,
        totalLikes: 95000,
        referidosCount: 120,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Milano Fashion Week',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('editorial')) {
      return {
        id: 'model-editorial-stories',
        name: 'Editorial Haute Couture',
        username: 'editorial',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1200',
        bio: 'Colectiva de creadores y modelos editoriales de alta costura.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 220000,
        totalLikes: 58000,
        referidosCount: 88,
        verified: true,
        gender: 'male' as const,
        fashionAgency: 'Haute Couture Editorial',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('paris.haute')) {
      return {
        id: 'model-parishaute-stories',
        name: 'Paris Haute Couture',
        username: 'paris.haute',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200',
        bio: 'Pasarela parisina, vestidos de gala y momentos exclusivos en Place Vendôme.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 284000,
        totalLikes: 64500,
        referidosCount: 92,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Chambre Syndicale Paris',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('valeria.m')) {
      return {
        id: 'model-valeriam-stories',
        name: 'Valeria Mendoza',
        username: 'valeria.m',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&q=80&w=1200',
        bio: 'Modelo internacional y embajadora de colecciones cápsula de lujo.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 148000,
        totalLikes: 31200,
        referidosCount: 41,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'The Lions Management',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('voguestyle')) {
      return {
        id: 'model-voguestyle-stories',
        name: 'Vogue Style Studio',
        username: 'voguestyle',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1200',
        bio: 'Tendencias de temporada, street style en pasarela y editoriales internacionales.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 390000,
        totalLikes: 112000,
        referidosCount: 140,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Condé Nast Talent',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('atelier.lux')) {
      return {
        id: 'model-atelierlux-stories',
        name: 'Atelier Lux',
        username: 'atelier.lux',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200',
        bio: 'Casa creativa de alta costura, sastrería artesanal y pruebas de vestuario.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 172000,
        totalLikes: 38900,
        referidosCount: 53,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Maison Atelier',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('camille_off')) {
      return {
        id: 'model-camilleoff-stories',
        name: 'Camille Laurent',
        username: 'camille_off',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200',
        bio: 'Backstage en París y campañas de belleza natural.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 164000,
        totalLikes: 33400,
        referidosCount: 44,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Viva Model Management',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('runway.nyc')) {
      return {
        id: 'model-runwaynyc-stories',
        name: 'Runway NYC',
        username: 'runway.nyc',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200',
        bio: 'Cobertura en vivo de desfiles y castings en Nueva York.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 256000,
        totalLikes: 71000,
        referidosCount: 95,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'IMG Models NY',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('bianca.couture')) {
      return {
        id: 'model-biancacouture-stories',
        name: 'Bianca Rossi Couture',
        username: 'bianca.couture',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&q=80&w=1200',
        bio: 'Diseñadora y modelo de pasarela de alta costura italiana.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 193000,
        totalLikes: 42100,
        referidosCount: 61,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Next Management Milano',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('marco_shoot')) {
      return {
        id: 'model-marcoshoot-stories',
        name: 'Marco Bellini',
        username: 'marco_shoot',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200',
        bio: 'Modelo editorial masculino y campañas de sastrería de lujo en Milán.',
        role: 'model' as const,
        rating: 4.9,
        followersCount: 158000,
        totalLikes: 34800,
        referidosCount: 47,
        verified: true,
        gender: 'male' as const,
        fashionAgency: 'Success Models',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('sofiastyling')) {
      return {
        id: 'model-sofiastyling-stories',
        name: 'Sofia Styling',
        username: 'sofiastyling',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1200',
        bio: 'Estilista creativa, curación de looks VIP y moda sostenible.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 185000,
        totalLikes: 39700,
        referidosCount: 58,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Creative Artists Studio',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    if (lower.includes('london.catwalk')) {
      return {
        id: 'model-londoncatwalk-stories',
        name: 'London Catwalk',
        username: 'london.catwalk',
        avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400',
        banner: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200',
        bio: 'Pasarelas vanguardistas, talento emergente y editoriales desde Londres.',
        role: 'model' as const,
        rating: 5.0,
        followersCount: 242000,
        totalLikes: 61500,
        referidosCount: 84,
        verified: true,
        gender: 'female' as const,
        fashionAgency: 'Storm Management London',
        photos: [
          storyItem.image || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=650'
        ]
      };
    }

    // 4. Default / any other story:
    const cleanUsername = targetUsername.toLowerCase().replace(/[^a-z0-9_.]/g, '');
    const cleanName = storyItem.name || (targetUsername ? targetUsername.charAt(0).toUpperCase() + targetUsername.slice(1) : 'Modelo');
    return {
      id: targetUserId || `model-${cleanUsername || 'creator'}`,
      name: cleanName,
      username: cleanUsername || 'modelo',
      avatar: storyItem.avatar || storyItem.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
      banner: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80&w=1200',
      bio: `Top Modelo y Creador en la plataforma. Participando en castings y pasarelas exclusivas.`,
      role: 'model' as const,
      rating: 5.0,
      followersCount: 128000,
      totalLikes: 21500,
      referidosCount: 30,
      verified: true,
      gender: 'female' as const,
      fashionAgency: 'Elite Model Management',
      photos: [
        storyItem.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650'
      ]
    };
  };

  const handleStoryUserRedirectWithStory = (storyItem: any) => {
    if (!storyItem) return;
    const resolved = resolveStoryUserProfile(storyItem);
    if (!resolved) return;

    // Close preview modal first so the profile page becomes visible immediately
    setSelectedStoryForPreview(null);

    // If it's the logged-in user themselves:
    if (resolved.isSelf || resolved.id === userProfile.id || resolved.username === userProfile.username) {
      if (onNavigateToTab) {
        onNavigateToTab('profile');
      } else if (onGoToModelProfile) {
        onGoToModelProfile(userProfile.id, userProfile);
      }
      return;
    }

    if (onGoToModelProfile) {
      onGoToModelProfile(resolved.id, resolved);
    }
  };

  const handleStoryUserRedirect = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    handleStoryUserRedirectWithStory(currentActiveSubStory);
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-white text-slate-900 select-none animate-fade-in font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes flyUpAnimationProfile {
          0% {
            transform: translateY(0) scale(0.4) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
            transform: translateY(-20px) scale(1.2) rotate(-8deg);
          }
          40% {
            transform: translateY(-160px) scale(1.1) rotate(15deg);
          }
          100% {
            transform: translateY(-440px) scale(0.6) rotate(-20deg);
            opacity: 0;
          }
        }
        .animate-profile-progress {
          animation: profileProgBar 6s linear forwards;
        }
        @keyframes profileProgBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      ` }} />

      {/* Dynamic blurred background to match active story visual palette */}
      <div 
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-15 pointer-events-none" 
        style={{ backgroundImage: `url(${currentActiveSubStory?.image})` }}
      />
      <div className="absolute inset-0 bg-white/95 pointer-events-none" />

      {/* 1. DESKTOP VIEW LAYOUT (hidden md:flex) - Centered & Fitted */}
      <div className="hidden md:flex items-center justify-center w-full h-full relative z-10 p-4 sm:p-6 overflow-hidden">
        
        {/* Large clean close button at top right */}
        <button 
          onClick={() => setSelectedStoryForPreview(null)}
          className="absolute top-5 right-6 text-slate-600 hover:text-slate-950 transition duration-150 text-2xl font-light cursor-pointer z-50 p-2 hover:bg-slate-100 rounded-full w-10 h-10 flex items-center justify-center shadow-xs"
          title="Cerrar historias"
        >
          ✕
        </button>

        <div className="flex items-center justify-center gap-3 sm:gap-5 md:gap-6 lg:gap-7 w-full max-w-6xl mx-auto my-auto">
          
          {/* Preceding Story Previews (Left column) */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 select-none">
            {/* Outermost Preceding card (Idx - 2) */}
            {currentIdx - 2 >= 0 ? (
              <div 
                onClick={() => {
                  setSelectedStoryForPreview(combinedList[currentIdx - 2]);
                  setProfileStorySubIndex(0);
                }}
                className="w-[105px] lg:w-[125px] h-[min(220px,32vh)] rounded-2xl overflow-hidden relative opacity-25 hover:opacity-50 transition-all duration-300 cursor-pointer shadow-xl border border-slate-200 shrink-0"
              >
                <img src={combinedList[currentIdx - 2].image} alt="" className="absolute inset-0 w-full h-full object-cover blur-[2px]" />
                <div className="absolute inset-0 bg-black/60" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-2.5 text-center">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx - 2]);
                    }}
                    className="w-[44px] h-[44px] lg:w-[50px] lg:h-[50px] rounded-full p-[2px] bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                    title={`Ver perfil de ${combinedList[currentIdx - 2].username}`}
                  >
                    <img src={combinedList[currentIdx - 2].avatar} alt="" className="w-full h-full rounded-full object-cover border-2 border-[#121214]" />
                  </div>
                  <span 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx - 2]);
                    }}
                    className="text-white text-[10.5px] font-bold truncate w-full mt-2 drop-shadow leading-tight hover:underline hover:text-sky-300 cursor-pointer"
                    title={`Ver perfil de ${combinedList[currentIdx - 2].username}`}
                  >
                    {combinedList[currentIdx - 2].username}
                  </span>
                  <span className="text-white/60 text-[8.5px] mt-0.5 font-mono">{combinedList[currentIdx - 2].time}</span>
                </div>
              </div>
            ) : (
              <div className="w-[105px] lg:w-[125px]" />
            )}

            {/* Closer Preceding card (Idx - 1) */}
            {currentIdx - 1 >= 0 ? (
              <div 
                onClick={() => {
                  setSelectedStoryForPreview(combinedList[currentIdx - 1]);
                  setProfileStorySubIndex(0);
                }}
                className="w-[125px] lg:w-[145px] h-[min(255px,38vh)] rounded-2xl overflow-hidden relative opacity-45 hover:opacity-80 transition-all duration-300 cursor-pointer shadow-2xl border border-slate-200 shrink-0"
              >
                <img src={combinedList[currentIdx - 1].image} alt="" className="absolute inset-0 w-full h-full object-cover blur-[1px]" />
                <div className="absolute inset-0 bg-black/50" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx - 1]);
                    }}
                    className="w-[50px] h-[50px] lg:w-[58px] lg:h-[58px] rounded-full p-[2px] bg-white shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                    title={`Ver perfil de ${combinedList[currentIdx - 1].username}`}
                  >
                    <img src={combinedList[currentIdx - 1].avatar} alt="" className="w-full h-full rounded-full object-cover border-2 border-[#121214]" />
                  </div>
                  <span 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx - 1]);
                    }}
                    className="text-white text-[11px] font-extrabold truncate w-full mt-2.5 drop-shadow leading-tight hover:underline hover:text-sky-300 cursor-pointer"
                    title={`Ver perfil de ${combinedList[currentIdx - 1].username}`}
                  >
                    {combinedList[currentIdx - 1].username}
                  </span>
                  <span className="text-white/70 text-[9px] mt-0.5 font-mono">{combinedList[currentIdx - 1].time}</span>
                </div>
              </div>
            ) : (
              <div className="w-[125px] lg:w-[145px]" />
            )}
          </div>

          {/* Left Arrow button */}
          {(isArchivedViewing ? profileStorySubIndex > 0 : currentIdx > 0) ? (
            <button 
              onClick={handlePrevItem}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all duration-150 shadow-md flex items-center justify-center shrink-0 cursor-pointer border border-slate-200 active:scale-90"
              title="Anterior"
            >
              <ChevronLeft className="w-5 h-5 stroke-[3px]" />
            </button>
          ) : (
            <div className="w-10 h-10" />
          )}

          {/* ACTIVE CENTER CARD */}
          <div className="relative w-[340px] sm:w-[360px] md:w-[370px] lg:w-[380px] h-[min(650px,84vh)] max-h-[85vh] bg-white rounded-[24px] overflow-hidden shadow-2xl flex flex-col border border-slate-200 shrink-0 select-none my-auto">
            
            {/* Top progress indicator bar inside card */}
            <div className="absolute top-3 inset-x-3.5 z-30 flex gap-1 select-none">
              {pubStories.map((subSrc: any, idx: number) => {
                let fillStyle: React.CSSProperties = { width: '0%', backgroundColor: '#ffffff' };
                if (idx < safeSubIndex) {
                  fillStyle = { width: '100%', backgroundColor: '#ffffff' };
                }
                return (
                  <div key={subSrc.id || idx} className="h-[2px] flex-1 bg-white/30 rounded-full overflow-hidden relative">
                    {idx === safeSubIndex ? (
                      <div 
                        key={`animate-desktop-sub-${subSrc.id}-${safeSubIndex}`}
                        className="absolute inset-y-0 left-0 bg-white animate-profile-progress" 
                      />
                    ) : (
                      <div 
                        className="absolute inset-y-0 left-0 h-full" 
                        style={fillStyle}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Profile User header row inside card */}
            <div className="absolute top-5 inset-x-3 z-30 flex items-center justify-between select-none px-2 py-1.5">
              <div 
                className="flex items-center gap-2.5 text-white cursor-pointer hover:opacity-90 group transition-all"
                onClick={handleStoryUserRedirect}
                title={`Ver perfil de ${currentActiveSubStory.username || currentActiveSubStory.name || currentActiveSubStory.title || ''}`}
              >
                <img 
                  src={currentActiveSubStory.avatar || currentActiveSubStory.image || (isOwnActiveViewing || isArchivedViewing ? userProfile.avatar : 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150')} 
                  alt="" 
                  referrerPolicy="no-referrer"
                  className="w-8.5 h-8.5 rounded-full object-cover border border-white/30 shadow-md bg-slate-900 group-hover:border-white/60 transition-all cursor-pointer active:scale-95"
                  onClick={handleStoryUserRedirect}
                />
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1.5 leading-none">
                    <span 
                      className="font-extrabold text-white text-[12px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] truncate max-w-[130px] hover:underline hover:text-sky-300 transition-colors cursor-pointer"
                      onClick={handleStoryUserRedirect}
                    >
                      {currentActiveSubStory.username || currentActiveSubStory.name || currentActiveSubStory.title || (isOwnActiveViewing || isArchivedViewing ? userProfile.username : 'historia')}
                    </span>
                    <span className="text-white/80 text-[10px] font-sans font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      {currentActiveSubStory.time || '10 h'}
                    </span>
                  </div>
                  {/* Online status indicator */}
                  <div className="flex items-center gap-1 mt-0.5 text-white/90 text-[8.5px] font-bold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    {isOnlineUser(currentActiveSubStory.username || currentActiveSubStory.name || currentActiveSubStory.title || '') ? (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xs bg-pink-600/90 text-white font-extrabold text-[7.5px] tracking-wider uppercase leading-none scale-90">
                        🟢 ONLINE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xs bg-zinc-700/90 text-white font-extrabold text-[7.5px] tracking-wider uppercase leading-none scale-90">
                        📸 HISTORIA
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {/* Sound control */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setProfileStoryMuted(!profileStoryMuted);
                  }}
                  className="text-white/90 hover:text-white p-1 hover:bg-white/10 rounded transition cursor-pointer"
                  title="Mute"
                >
                  {profileStoryMuted ? <VolumeX className="w-4 h-4 text-white/80" /> : <Volume2 className="w-4 h-4 text-white" />}
                </button>
                
                {/* More options menu */}
                <MoreHorizontal className="w-4.5 h-4.5 text-white/90 cursor-pointer hover:text-white" />
              </div>
            </div>

            {/* Inner frame containing portrait photo */}
            <div 
              className="flex-1 relative bg-neutral-950 flex items-center justify-center cursor-pointer border-0"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                if (clickX < rect.width * 0.35) {
                  if (safeSubIndex > 0) {
                    setProfileStorySubIndex(safeSubIndex - 1);
                  } else {
                    handlePrevItem();
                  }
                } else {
                  if (safeSubIndex < pubStories.length - 1) {
                    setProfileStorySubIndex(safeSubIndex + 1);
                  } else {
                    handleNextItem();
                  }
                }
              }}
            >
              {currentActiveSubStory.isVideo ? (
                <video 
                  src={currentActiveSubStory.image} 
                  className="w-full h-full object-cover"
                  autoPlay
                  muted={profileStoryMuted}
                  loop
                  playsInline
                />
              ) : (
                <img 
                  src={currentActiveSubStory.image} 
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-all duration-300"
                />
              )}
              


              {/* Heart rain particles layer */}
              <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-2xl">
                {floatingParticles.map((pt) => (
                  <div
                    key={pt.id}
                    className="absolute font-sans select-none"
                    style={{
                      left: `${pt.left}%`,
                      bottom: `${pt.bottom}%`,
                      fontSize: `${pt.size}px`,
                      animation: `flyUpAnimationProfile ${pt.duration}s ${pt.delay}s ease-out forwards`,
                    }}
                  >
                    {pt.emoji}
                  </div>
                ))}
              </div>

              {/* Sent comments + Quick Reactions Overlay (shown only when reply input is focused) */}
              {!showGiftsPopup && (isReplyFocused || Boolean(sentFeedbackToast) || activeStoryComments.length > 0) && (
                <div
                  className="absolute inset-x-0 bottom-0 z-30 pt-10 pb-3 px-4 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex flex-col items-center pointer-events-none"
                  onClick={(e) => e.stopPropagation()}
                >
                  {sentFeedbackToast && (
                    <div className="mb-2 px-3 py-1 rounded-full bg-emerald-500/95 text-white text-[11px] font-bold shadow-lg animate-fade-in">
                      {sentFeedbackToast}
                    </div>
                  )}

                  {activeStoryComments.length > 0 && (
                    <div className="w-full max-h-24 overflow-y-auto space-y-1.5 mb-2.5 pointer-events-auto scrollbar-none">
                      {activeStoryComments.slice(-3).map((cmt) => (
                        <div
                          key={cmt.id}
                          className="flex items-start gap-2 bg-black/55 backdrop-blur-sm border border-white/15 rounded-2xl px-2.5 py-1.5 text-left shadow-sm"
                        >
                          <img
                            src={cmt.avatar}
                            alt={cmt.user}
                            className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/40 mt-0.5"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 leading-none">
                              <span className="text-[10px] font-extrabold text-pink-300 truncate">@{cmt.user}</span>
                              <span className="text-[9px] text-white/60">{cmt.time}</span>
                            </div>
                            <p className="text-[11px] text-white font-medium leading-snug break-words mt-0.5">{cmt.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {isReplyFocused && (
                    <div
                      className="flex flex-col items-center pointer-events-auto animate-fade-in"
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      <span className="text-white text-[15px] font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] mb-2.5 select-none">
                        Reacciones rápidas
                      </span>
                      <div className="grid grid-cols-4 gap-x-5 gap-y-2">
                        {QUICK_STORY_REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => handleQuickReactionClick(emoji, e)}
                            className="custom-bg text-[26px] leading-none p-1 bg-transparent border-0 cursor-pointer hover:scale-125 active:scale-95 transition-transform duration-150 select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                            title={`Reaccionar con ${emoji}`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Extra Gifts Popover matching zx.png exactly, centered on the image */}
              {showGiftsPopup && (
                <div 
                  className="absolute inset-0 z-50 flex items-center justify-center bg-[#0f172a]/20 backdrop-blur-[2px] p-4 cursor-default animate-fade-in"
                  onClick={(e) => e.stopPropagation()}
                  onMouseEnter={handleGiftsMouseEnter}
                  onMouseLeave={handleGiftsMouseLeave}
                >
                  <div 
                    className="w-[90%] max-w-[320px] bg-[#151821] border border-zinc-800 rounded-[24px] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col justify-between text-left select-none relative"
                    style={{
                      maxHeight: '85%'
                    }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800/80 shrink-0">
                      <span className="text-yellow-400 font-extrabold text-[10.5px] tracking-wider uppercase flex items-center gap-1.5 select-none font-sans">
                        🎁 REGALOS EXTRA DEL CANAL
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded font-mono ${
                        backofficeBalance > 0 ? 'bg-zinc-800 text-yellow-350' : 'bg-rose-950 text-rose-300 border border-rose-700/60'
                      }`}>
                        🪙 {backofficeBalance.toFixed(2)}€
                      </span>
                    </div>

                    {giftBalanceError && (
                      <div className="mb-2 px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[9px] font-bold leading-snug shrink-0">
                        ⚠️ {giftBalanceError}
                      </div>
                    )}

                    {/* Grid of items (Top 9 as shown in zx.png) */}
                    <div className="grid grid-cols-3 gap-2 overflow-y-auto scrollbar-none no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden grow h-0">
                      {EXTRA_GIFTS_STORY.map((gift, gIdx) => {
                        const canAfford = backofficeBalance >= gift.cost;
                        return (
                          <button
                            key={gIdx}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleStoryGiftClick(gift);
                            }}
                            className={`group/gift relative flex flex-col items-center justify-center border p-2 rounded-xl transition duration-150 text-center select-none shadow-[0_1px_2px_rgba(254,205,211,0.25)] ${
                              canAfford
                                ? 'bg-[#fff5f7] hover:bg-[#ffe4e8] border-rose-250/60 hover:border-pink-400 cursor-pointer'
                                : 'bg-slate-100/80 border-slate-300 opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <span className={`text-2xl filter drop-shadow ${canAfford ? 'hover:scale-115' : 'grayscale-[40%]'} transition transform duration-150`}>
                              {gift.icon}
                            </span>
                            <span className="text-[8.5px] font-bold text-slate-800 mt-1 truncate w-full px-0.5 leading-tight select-none uppercase">
                              {gift.name}
                            </span>
                            <div className="flex items-center gap-0.5 mt-1 select-none shrink-0 leading-none">
                              <span className={`text-[8px] font-extrabold font-mono ${canAfford ? 'text-amber-700' : 'text-rose-600'}`}>
                                🪙 {gift.cost}€
                              </span>
                            </div>
                            {!canAfford && (
                              <span className="text-[6.5px] font-black uppercase text-rose-600 leading-none mt-0.5">
                                Sin saldo
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    
                    {/* Footer */}
                    <div className="text-[8.5px] text-zinc-400 text-center mt-3 italic leading-tight select-none shrink-0 pt-2 border-t border-zinc-800/60">
                      Presiona para enviar instantáneamente · Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom reply & reaction bar inside card */}
            <form
              onSubmit={(e) => handleSendStoryComment(e, 'desktop')}
              onClick={(e) => e.stopPropagation()}
              className="p-3.5 pt-2.5 pb-4 flex items-center justify-between gap-3 shrink-0 bg-white border-t border-slate-200/80"
            >
              <div className="flex-1 bg-slate-100 border border-slate-200 focus-within:border-[#ff2d85] focus-within:bg-white rounded-full py-1.5 px-3.5 flex items-center transition-colors">
                <input 
                  ref={desktopReplyInputRef}
                  type="text" 
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onFocus={() => setIsReplyFocused(true)}
                  onBlur={() => setIsReplyFocused(false)}
                  placeholder={`Responder a ${replyRecipientUsername}...`}
                  className="bg-transparent text-slate-800 placeholder-slate-400 text-[11.5px] focus:outline-none flex-1 border-none font-medium h-4 leading-none" 
                />
              </div>

              <div className="flex items-center gap-2 select-none shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                      detail: { icon: '❤️' }
                    }));
                    spawnEmojiParticles('❤️');
                    showStoryFeedback(`❤️ Enviado a @${replyRecipientUsername}`);
                  }}
                  className="custom-bg text-rose-500 hover:text-rose-600 active:scale-90 transition p-1.5 cursor-pointer bg-slate-100 rounded-full hover:bg-rose-50 border border-slate-200/70"
                  title="Me gusta"
                >
                  <Heart className="w-4.5 h-4.5 fill-current text-rose-500" />
                </button>

                <button
                  type="submit"
                  className={`custom-bg active:scale-90 transition p-1.5 cursor-pointer rounded-full border ${
                    replyText.trim()
                      ? 'bg-[#ff2d85] text-white border-[#ff2d85] hover:bg-rose-600 shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border-slate-200/70'
                  }`}
                  title={replyText.trim() ? 'Enviar comentario' : 'Escribe un comentario para enviar'}
                >
                  <Send className="w-4 h-4 transform rotate-45 -translate-y-0.5" />
                </button>
              </div>
            </form>

          </div>

          {/* Right Arrow button */}
          {(isArchivedViewing ? profileStorySubIndex < (archivedStories?.length || 0) - 1 : currentIdx < combinedList.length - 1) ? (
            <button 
              onClick={handleNextItem}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all duration-150 shadow-md flex items-center justify-center shrink-0 cursor-pointer border border-slate-200 active:scale-90"
              title="Siguiente"
            >
              <ChevronRight className="w-5 h-5 stroke-[3px]" />
            </button>
          ) : (
            <div className="w-10 h-10" />
          )}

          {/* Succeeding Story Previews (Right column) */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 select-none">
            {/* Closer Succeeding card (Idx + 1) */}
            {currentIdx + 1 < combinedList.length ? (
              <div 
                onClick={() => {
                  setSelectedStoryForPreview(combinedList[currentIdx + 1]);
                  setProfileStorySubIndex(0);
                }}
                className="w-[125px] lg:w-[145px] h-[min(255px,38vh)] rounded-2xl overflow-hidden relative opacity-45 hover:opacity-80 transition-all duration-300 cursor-pointer shadow-2xl border border-slate-200 shrink-0"
              >
                <img src={combinedList[currentIdx + 1].image} alt="" className="absolute inset-0 w-full h-full object-cover blur-[1px]" />
                <div className="absolute inset-0 bg-black/50" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx + 1]);
                    }}
                    className="w-[50px] h-[50px] lg:w-[58px] lg:h-[58px] rounded-full p-[2.5px] bg-gradient-to-tr from-[#ff2d85] via-purple-500 to-amber-500 shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                    title={`Ver perfil de ${combinedList[currentIdx + 1].username}`}
                  >
                    <img src={combinedList[currentIdx + 1].avatar} alt="" className="w-full h-full rounded-full object-cover border-2 border-[#121214]" />
                  </div>
                  <span 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx + 1]);
                    }}
                    className="text-white text-[11px] font-extrabold truncate w-full mt-2.5 drop-shadow leading-tight hover:underline hover:text-sky-300 cursor-pointer"
                    title={`Ver perfil de ${combinedList[currentIdx + 1].username}`}
                  >
                    {combinedList[currentIdx + 1].username}
                  </span>
                  <span className="text-white/70 text-[9px] mt-0.5 font-mono">{combinedList[currentIdx + 1].time}</span>
                </div>
              </div>
            ) : (
              <div className="w-[125px] lg:w-[145px]" />
            )}

            {/* Outermost Succeeding card (Idx + 2) */}
            {currentIdx + 2 < combinedList.length ? (
              <div 
                onClick={() => {
                  setSelectedStoryForPreview(combinedList[currentIdx + 2]);
                  setProfileStorySubIndex(0);
                }}
                className="w-[105px] lg:w-[125px] h-[min(220px,32vh)] rounded-2xl overflow-hidden relative opacity-25 hover:opacity-50 transition-all duration-300 cursor-pointer shadow-xl border border-slate-200 shrink-0"
              >
                <img src={combinedList[currentIdx + 2].image} alt="" className="absolute inset-0 w-full h-full object-cover blur-[2px]" />
                <div className="absolute inset-0 bg-black/60" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-2.5 text-center">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx + 2]);
                    }}
                    className="w-[44px] h-[44px] lg:w-[50px] lg:h-[50px] rounded-full p-[2px] bg-gradient-to-tr from-[#ff2d85] via-purple-500 to-amber-500 shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                    title={`Ver perfil de ${combinedList[currentIdx + 2].username}`}
                  >
                    <img src={combinedList[currentIdx + 2].avatar} alt="" className="w-full h-full rounded-full object-cover border-2 border-[#121214]" />
                  </div>
                  <span 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStoryUserRedirectWithStory(combinedList[currentIdx + 2]);
                    }}
                    className="text-white text-[10.5px] font-bold truncate w-full mt-2 drop-shadow leading-tight hover:underline hover:text-sky-300 cursor-pointer"
                    title={`Ver perfil de ${combinedList[currentIdx + 2].username}`}
                  >
                    {combinedList[currentIdx + 2].username}
                  </span>
                  <span className="text-white/60 text-[8.5px] mt-0.5 font-mono">{combinedList[currentIdx + 2].time}</span>
                </div>
              </div>
            ) : (
              <div className="w-[105px] lg:w-[125px]" />
            )}
          </div>

        </div>

      </div>

      {/* 2. MOBILE VIEW LAYOUT (flex md:hidden) - Matching iOS WhatsApp full screen style with elegant light mode */}
      <div className="flex md:hidden flex-col justify-between w-full h-full relative z-10 bg-white text-slate-900">
        
        {/* iOS status bar mockup */}
        <div className="h-9 px-4.5 pt-2 flex items-center justify-between text-slate-700 text-[11px] font-semibold select-none z-50">
          {/* Left iOS green call indicator pill */}
          <div className="bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-[10px] font-black flex items-center justify-center tracking-tight leading-none shadow-sm font-mono">
            10:41
          </div>
          
          {/* Right state: signal, cellular type, and battery percent */}
          <div className="flex items-center gap-1.5 font-sans text-[10px] text-slate-700">
            {/* Cellular signal lines */}
            <div className="flex items-end gap-[1.5px] h-2.5">
              <span className="w-[1.5px] h-[3px] bg-slate-600 rounded-2xs" />
              <span className="w-[1.5px] h-[4.5px] bg-slate-600 rounded-2xs" />
              <span className="w-[1.5px] h-[6px] bg-slate-600 rounded-2xs" />
              <span className="w-[1.5px] h-[7.5px] bg-slate-600 rounded-2xs" />
              <span className="w-[1.5px] h-[9px] bg-slate-600 rounded-2xs" />
            </div>
            <span className="font-extrabold leading-none text-[9.5px]">5G</span>
            {/* Battery state indicator */}
            <div className="flex items-center gap-1 leading-none font-bold">
              <span>80%</span>
              <div className="w-5 h-2.5 border border-slate-400 rounded-2xs p-[1.2px] flex items-center">
                <div className="w-[80%] h-full bg-emerald-500 rounded-3xs" />
              </div>
            </div>
          </div>
        </div>

        {/* Stories progress segments */}
        <div className="px-3.5 mt-1 z-40 flex gap-1 select-none">
          {pubStories.map((subSrc: any, idx: number) => {
            let fillStyle: React.CSSProperties = { width: '0%', backgroundColor: '#0f172a' };
            if (idx < safeSubIndex) {
              fillStyle = { width: '100%', backgroundColor: '#0f172a' };
            }
            return (
              <div key={subSrc.id || idx} className="h-[2px] flex-1 bg-slate-200 rounded-full overflow-hidden relative">
                {idx === safeSubIndex ? (
                  <div 
                    key={`animate-mobile-sub-${subSrc.id}-${safeSubIndex}`}
                    className="absolute inset-y-0 left-0 bg-slate-900 animate-profile-progress" 
                  />
                ) : (
                  <div 
                    className="absolute inset-y-0 left-0 h-full" 
                    style={fillStyle}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile Header line under segments */}
        <div className="px-4 mt-2.5 z-40 flex items-center justify-between select-none">
          <div 
            className="flex items-center gap-2.5 text-slate-850 cursor-pointer hover:opacity-80 active:opacity-70 transition-all group"
            onClick={handleStoryUserRedirect}
            title={`Ver perfil de ${currentActiveSubStory.username || currentActiveSubStory.name || currentActiveSubStory.title || ''}`}
          >
            <img 
              src={currentActiveSubStory.avatar || currentActiveSubStory.image || (isOwnActiveViewing || isArchivedViewing ? userProfile.avatar : 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150')} 
              alt="" 
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-slate-200 bg-slate-100 group-hover:border-slate-400 transition-all cursor-pointer active:scale-95"
              onClick={handleStoryUserRedirect}
            />
            <div className="flex items-center gap-1.5 leading-none">
              <span 
                className="font-black text-slate-900 text-[12px] tracking-tight hover:underline hover:text-sky-600 transition-colors cursor-pointer"
                onClick={handleStoryUserRedirect}
              >
                {currentActiveSubStory.username || currentActiveSubStory.name || currentActiveSubStory.title || (isOwnActiveViewing || isArchivedViewing ? userProfile.username : 'usuario')}
              </span>
              {/* Verified Blue Star badge checkmark icon */}
              <span className="inline-flex items-center justify-center bg-sky-500 text-white rounded-full w-3.5 h-3.5 p-0.5 text-[8.5px] font-black leading-none shadow-xs">
                ✓
              </span>
              <span className="text-[10px] text-slate-500 font-mono font-medium">
                • {currentActiveSubStory.time || '10 h'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-slate-700">
            {/* Play/emoji trigger icon for gifts on mobile */}
            {/* Options list ... */}
            <button className="text-slate-600 hover:text-slate-900 p-1">
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {/* Large close icon */}
            <button 
              onClick={() => setSelectedStoryForPreview(null)}
              className="text-slate-600 hover:text-slate-900 p-1.5 font-bold text-sm cursor-pointer"
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Full screen main media frame */}
        <div 
          className="flex-1 w-full relative flex items-center justify-center cursor-pointer mt-2 bg-slate-50"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            if (clickX < rect.width * 0.35) {
              if (safeSubIndex > 0) {
                setProfileStorySubIndex(safeSubIndex - 1);
              } else {
                handlePrevItem();
              }
            } else {
              if (safeSubIndex < pubStories.length - 1) {
                setProfileStorySubIndex(safeSubIndex + 1);
              } else {
                handleNextItem();
              }
            }
          }}
        >
          {currentActiveSubStory.isVideo ? (
            <video 
              src={currentActiveSubStory.image} 
              className="w-full h-full object-cover"
              autoPlay
              muted={profileStoryMuted}
              loop
              playsInline
            />
          ) : (
            <img 
              src={currentActiveSubStory.image} 
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}

          {/* Floating particle rain layer on mobile */}
          <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
            {floatingParticles.map((pt) => (
              <div
                key={pt.id}
                className="absolute font-sans select-none"
                style={{
                  left: `${pt.left}%`,
                  bottom: `${pt.bottom}%`,
                  fontSize: `${pt.size}px`,
                  animation: `flyUpAnimationProfile ${pt.duration}s ${pt.delay}s ease-out forwards`,
                }}
              >
                {pt.emoji}
              </div>
            ))}
          </div>

          {/* Centered Extra Gifts Popover on mobile */}
          {showGiftsPopup && (
            <div 
              className="absolute inset-0 z-50 flex items-center justify-center bg-[#0f172a]/20 backdrop-blur-[2px] p-4 cursor-default animate-fade-in"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={handleGiftsMouseEnter}
              onMouseLeave={handleGiftsMouseLeave}
            >
              <div 
                className="w-[90%] max-w-[320px] bg-[#151821] border border-zinc-800 rounded-[24px] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col justify-between text-left select-none relative text-white"
                style={{
                  maxHeight: '85%'
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800/80 shrink-0">
                  <span className="text-yellow-400 font-extrabold text-[10.5px] tracking-wider uppercase flex items-center gap-1.5 select-none font-sans">
                    🎁 REGALOS EXTRA DEL CANAL
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded font-mono ${
                    backofficeBalance > 0 ? 'bg-zinc-800 text-yellow-350' : 'bg-rose-950 text-rose-300 border border-rose-700/60'
                  }`}>
                    🪙 {backofficeBalance.toFixed(2)}€
                  </span>
                </div>

                {giftBalanceError && (
                  <div className="mb-2 px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[9px] font-bold leading-snug shrink-0">
                    ⚠️ {giftBalanceError}
                  </div>
                )}

                {/* Grid of items (Top 9 as shown in zx.png) */}
                <div className="grid grid-cols-3 gap-2 overflow-y-auto scrollbar-none no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden grow h-0">
                  {EXTRA_GIFTS_STORY.map((gift, gIdx) => {
                    const canAfford = backofficeBalance >= gift.cost;
                    return (
                      <button
                        key={gIdx}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleStoryGiftClick(gift);
                        }}
                        className={`group/gift relative flex flex-col items-center justify-center border p-2 rounded-xl transition duration-150 text-center select-none shadow-[0_1px_2px_rgba(254,205,211,0.25)] ${
                          canAfford
                            ? 'bg-[#fff5f7] hover:bg-[#ffe4e8] border-rose-250/60 hover:border-pink-400 cursor-pointer'
                            : 'bg-slate-100/80 border-slate-300 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <span className={`text-2xl filter drop-shadow ${canAfford ? 'hover:scale-115' : 'grayscale-[40%]'} transition transform duration-150`}>
                          {gift.icon}
                        </span>
                        <span className="text-[8.5px] font-bold text-slate-800 mt-1 truncate w-full px-0.5 leading-tight select-none uppercase">
                          {gift.name}
                        </span>
                        <div className="flex items-center gap-0.5 mt-1 select-none shrink-0 leading-none">
                          <span className={`text-[8px] font-extrabold font-mono ${canAfford ? 'text-amber-700' : 'text-rose-600'}`}>
                            🪙 {gift.cost}€
                          </span>
                        </div>
                        {!canAfford && (
                          <span className="text-[6.5px] font-black uppercase text-rose-600 leading-none mt-0.5">
                            Sin saldo
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                
                {/* Footer */}
                <div className="text-[8.5px] text-zinc-400 text-center mt-3 italic leading-tight select-none shrink-0 pt-2 border-t border-zinc-800/60">
                  Presiona para enviar instantáneamente · Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
                </div>
              </div>
            </div>
          )}
          {/* Sent comments + Quick Reactions Overlay on mobile (shown only when reply input is focused) */}
          {!showGiftsPopup && (isReplyFocused || Boolean(sentFeedbackToast) || activeStoryComments.length > 0) && (
            <div
              className="absolute inset-x-0 bottom-0 z-30 pt-10 pb-3 px-4 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex flex-col items-center pointer-events-none"
              onClick={(e) => e.stopPropagation()}
            >
              {sentFeedbackToast && (
                <div className="mb-2 px-3 py-1 rounded-full bg-emerald-500/95 text-white text-[11px] font-bold shadow-lg animate-fade-in">
                  {sentFeedbackToast}
                </div>
              )}

              {activeStoryComments.length > 0 && (
                <div className="w-full max-h-24 overflow-y-auto space-y-1.5 mb-2.5 pointer-events-auto scrollbar-none">
                  {activeStoryComments.slice(-3).map((cmt) => (
                    <div
                      key={cmt.id}
                      className="flex items-start gap-2 bg-black/55 backdrop-blur-sm border border-white/15 rounded-2xl px-2.5 py-1.5 text-left shadow-sm"
                    >
                      <img
                        src={cmt.avatar}
                        alt={cmt.user}
                        className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/40 mt-0.5"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 leading-none">
                          <span className="text-[10px] font-extrabold text-pink-300 truncate">@{cmt.user}</span>
                          <span className="text-[9px] text-white/60">{cmt.time}</span>
                        </div>
                        <p className="text-[11px] text-white font-medium leading-snug break-words mt-0.5">{cmt.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isReplyFocused && (
                <div
                  className="flex flex-col items-center pointer-events-auto animate-fade-in"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <span className="text-white text-[15px] font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] mb-2.5 select-none">
                    Reacciones rápidas
                  </span>
                  <div className="grid grid-cols-4 gap-x-6 gap-y-2">
                    {QUICK_STORY_REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => handleQuickReactionClick(emoji, e)}
                        className="custom-bg text-[26px] leading-none p-1 bg-transparent border-0 cursor-pointer hover:scale-125 active:scale-95 transition-transform duration-150 select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                        title={`Reaccionar con ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile footer with heart/comment icons and home bar mockup */}
        <div className="px-4 pb-5 pt-2 flex flex-col gap-2.5 z-40 bg-white border-t border-slate-100">
          <form
            onSubmit={(e) => handleSendStoryComment(e, 'mobile')}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-4"
          >
            
            {/* Input responder box */}
            <div className="flex-1 bg-slate-100 border border-slate-200 focus-within:border-[#ff2d85] focus-within:bg-white rounded-full py-2 px-4 flex items-center transition-colors">
              <input 
                ref={mobileReplyInputRef}
                type="text" 
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onFocus={() => setIsReplyFocused(true)}
                onBlur={() => setIsReplyFocused(false)}
                placeholder={`Responder a ${replyRecipientUsername}...`}
                className="bg-transparent text-slate-800 placeholder-slate-400 text-[11.5px] focus:outline-none flex-1 border-none font-medium h-4 leading-none" 
              />
            </div>

            {/* Reaction icons: Heart and send/chat message */}
            <div className="flex items-center gap-3.5 shrink-0 select-none">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                    detail: { icon: '❤️' }
                  }));
                  spawnEmojiParticles('❤️');
                  showStoryFeedback(`❤️ Enviado a @${replyRecipientUsername}`);
                }}
                className="custom-bg text-rose-500 hover:text-rose-600 active:scale-90 transition p-1.5 cursor-pointer bg-slate-100 rounded-full hover:bg-rose-50"
                title="Me gusta"
              >
                <Heart className="w-5.5 h-5.5 fill-current text-rose-500" />
              </button>

              <button
                type="submit"
                className={`custom-bg active:scale-90 transition p-1.5 cursor-pointer rounded-full ${
                  replyText.trim()
                    ? 'bg-[#ff2d85] text-white hover:bg-rose-600 shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50'
                }`}
                title={replyText.trim() ? 'Enviar comentario' : 'Escribe un comentario para enviar'}
              >
                <Send className="w-5.5 h-5.5 transform rotate-45 -translate-y-0.5" />
              </button>
            </div>

          </form>

          {/* iOS home gesture line indicator pill */}
          <div className="w-28 h-[3.5px] bg-slate-300 mx-auto rounded-full mt-2" />
        </div>

      </div>

    </div>
  );
}
