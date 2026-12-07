/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { ModelProfile, UserSessionProfile, InvestmentSession, ProjectData, ChatMessage, FinancialMovement, HistoryWonRecord } from './types';
import { seedInitialData, generateTop100Ranking, RankingModel } from './utils/seedData';
import { clearAllContestParticipationStorage, isCurrentUserParticipant } from './utils/roundsDatabase';
import { compressAndResizeImage } from './utils/imageCompressor';
import {
  getOrAssignReferenceNumber,
  generateNextReferenceNumber,
  buildFashionFinancesReferralUrl,
  findReferenceOwnerMatch,
} from './utils/referenceNumbers';
import { syncAllAppUsersToServer } from './utils/registeredUsersSync';
import {
  checkClientLoginThrottle,
  containsSuspiciousInjection,
  recordClientLoginFailure,
  recordUserIpOnServer,
  resetClientLoginThrottle,
  secureFetch,
} from './utils/securityProtection';
const ModelGrid = lazy(() => import('./components/ModelGrid'));
const DashboardStats = lazy(() => import('./components/DashboardStats'));
const SessionSimulator = lazy(() => import('./components/SessionSimulator'));
const ProjectForm = lazy(() => import('./components/ProjectForm'));
const DirectMessageChat = lazy(() => import('./components/DirectMessageChat'));
import ContactForm from './components/ContactForm';
const ContactPage = lazy(() => import('./components/ContactPage'));
import ModelFacebookProfile, { ProfileIntroAndSponsors } from './components/ModelFacebookProfile';
import HeartRainOverlay from './components/HeartRainOverlay';
import type { Patrocinado } from './components/PatrocinadosView';
const PatrocinadosView = lazy(() => import('./components/PatrocinadosView'));
const TransferBalancePage = lazy(() => import('./components/TransferBalancePage'));
import {
  computePatrocinadosTotalCommissions,
  addMonthlyExtraIncome,
  PATROCINADOS_UPDATED_EVENT,
  readStoredPatrocinados,
} from './utils/patrocinadosSync';
import { notifyUserGiftsVaultUpdated } from './utils/userGiftsVaultSync';
const SavedProjectsManager = lazy(() => import('./components/SavedProjectsManager'));
const CastingLiveSection = lazy(() => import('./components/CastingLiveSection'));
const HashtagDetailPage = lazy(() => import('./components/HashtagDetailPage'));
import LandingPage from './components/LandingPage';
const VictoriaSecretRanking = lazy(() => import('./components/VictoriaSecretRanking'));
import FashionsFinanceLogo from './components/FashionsFinanceLogo';
import FashionRankingSlider from './components/FashionRankingSlider';
import GlobalMobileImageLightbox from './components/GlobalMobileImageLightbox';
import MobileNavigationMenu from './components/MobileNavigationMenu';
import { ModelFullscreenExpandedView } from './components/ModelFullscreenExpandedView';
const AdminPortal = lazy(() => import('./components/AdminPortal'));
import NotificationCenterModal, {
  pushAppNotification,
  isSelfSenderNotification,
  isNotificationForDifferentRecipient,
  isDisallowedBrandCommissionNotification
} from './components/NotificationCenterModal';
import RegisterModal from './components/RegisterModal';
const TheFirst100Page = lazy(() => import('./components/TheFirst100Page'));
const AmbassadorProgramPage = lazy(() => import('./components/AmbassadorProgramPage'));
import { FounderPosition } from './types/founders';
import LanguageTranslatorDropdown from './components/LanguageTranslatorDropdown';
import {
  SupportedLanguage,
  LANGUAGE_CHANGE_EVENT,
  getStoredLanguage,
  setStoredLanguage,
  applyPageTranslation,
  startPageTranslationObserver,
} from './utils/pageTranslator';
import {
  syncAppChatToServer,
  getActiveChatRestrictionForUser
} from './utils/adminContentSync';
import {
  BALANCE_SYNC_EVENT,
  BALANCE_SYNC_STORAGE_KEY,
  BalanceSyncBroadcastPayload,
  fetchAuthoritativeUserBalance,
  isSameUserAccount,
  pushWalletBalanceToServer,
  updateLocalRegisteredUsersBalance
} from './utils/balanceSync';
import { 
  Sparkles, 
  Home, 
  Wallet, 
  Award, 
  MessageCircle, 
  PlusCircle, 
  User, 
  UserRound,
  Users, 
  Plus, 
  Flame, 
  Info, 
  Lock, 
  ArrowRight, 
  ArrowLeft,
  UserPlus2, 
  Heart, 
  Landmark, 
  ShieldCheck, 
  Shield, 
  CheckCircle, 
  Clock, 
  HelpCircle,
  LogOut,
  Camera,
  Layers,
  Video,
  ChevronLeft,
  ChevronRight,
  X,
  UserCheck,
  Instagram,
  Crown,
  Bell,
  Send,
  Check,
  Mail,
  Menu,
  ArrowLeftRight,
  Trash2,
  Search,
  Hourglass
} from 'lucide-react';
import { ChristmasGoldTreeBackground, ChristmasSantaHatOverlay } from './components/ChristmasFriendsAccents';
import { getFollowedUsersFromStorage, DEFAULT_FOLLOWED_USERS } from './utils/followingService';
import {
  getFriendsFromStorage,
  saveFriendsToStorage,
  removeFriendFromStorage,
  isUserInFriendsList,
  DEFAULT_FRIENDS,
  ensureErnestoSimulatedFriends,
  isErnestoUser,
  isPendingFriendRequestForUser,
  isSameSocialIdentity
} from './utils/friendsService';
import {
  getAllPlatformUsers,
  searchPlatformUsers,
  matchesPlatformUserQuery,
  normalizeUsernameHandle,
  buildUserFullName
} from './utils/platformUserSearch';
import SocialLoginSection from './components/SocialLoginSection';
import { SocialAuthResult, syncSocialUserToFirestore, signOutFirebase } from './firebase';

const generateNextUserId = (): string => {
  const currentSeqStr = localStorage.getItem('ff_user_id_seq') || '1';
  let currentSeqVal = parseInt(currentSeqStr, 10);
  if (isNaN(currentSeqVal) || currentSeqVal < 1) {
    currentSeqVal = 1;
  }
  const formattedId = String(currentSeqVal).padStart(11, '0');
  localStorage.setItem('ff_user_id_seq', String(currentSeqVal + 1));
  return formattedId;
};

const DEFAULT_TOP_10_PHOTOS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=600',
];

function ExpandedModelPhotoSlider({ model, fullscreen }: { model: ModelProfile; fullscreen?: boolean }) {
  const [galleryImages, setGalleryImages] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = 
          localStorage.getItem(`custom_presentation_gallery_${model.id}`) ||
          localStorage.getItem(`custom_presentation_gallery_${model.username?.toLowerCase()}`) ||
          (model.id === 'topf-1' || model.username?.toLowerCase().includes('adriana') 
            ? localStorage.getItem('custom_presentation_gallery_adrianalima_w1') || localStorage.getItem('custom_presentation_gallery_adrianalima') 
            : null) ||
          localStorage.getItem('custom_presentation_gallery_default');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.slice(0, 10);
          }
        }
      } catch (e) {
        console.error('Error loading gallery in ExpandedModelPhotoSlider:', e);
      }
    }
    return [];
  });

  useEffect(() => {
    const handleUpdate = () => {
      try {
        const saved = 
          localStorage.getItem(`custom_presentation_gallery_${model.id}`) ||
          localStorage.getItem(`custom_presentation_gallery_${model.username?.toLowerCase()}`) ||
          (model.id === 'topf-1' || model.username?.toLowerCase().includes('adriana') 
            ? localStorage.getItem('custom_presentation_gallery_adrianalima_w1') || localStorage.getItem('custom_presentation_gallery_adrianalima') 
            : null) ||
          localStorage.getItem('custom_presentation_gallery_default');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setGalleryImages(parsed.slice(0, 10));
          }
        }
      } catch (e) {}
    };

    window.addEventListener('custom_gallery_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('custom_gallery_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [model.id, model.username]);

  const photosList = useMemo(() => {
    if (galleryImages && galleryImages.length > 0) {
      return galleryImages.slice(0, 10);
    }
    const list: string[] = [];
    if (model.avatar) list.push(model.avatar);
    if (model.photos && Array.isArray(model.photos)) {
      model.photos.forEach(p => {
        if (p && !list.includes(p)) list.push(p);
      });
    }
    DEFAULT_TOP_10_PHOTOS.forEach(p => {
      if (list.length < 10 && !list.includes(p)) {
        list.push(p);
      }
    });
    return list.slice(0, 10);
  }, [galleryImages, model]);

  const [currentIndex, setCurrentIndex] = useState(0);

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev === 0 ? photosList.length - 1 : prev - 1));
  };

  const nextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev === photosList.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className={`w-full flex-1 rounded-2xl sm:rounded-3xl flex items-center justify-center p-3 sm:p-6 relative overflow-hidden group transition-colors ${
      fullscreen 
        ? 'min-h-[380px] sm:min-h-[460px] md:min-h-[520px] lg:min-h-[580px] h-full bg-white border border-slate-200/90 shadow-sm' 
        : 'min-h-[220px] sm:min-h-[260px] md:min-h-[300px] bg-slate-950 border border-white/10 shadow-2xl'
    }`}>
      {/* Wrapper contenedor de la foto para ubicar la etiqueta exactamente encima de la foto */}
      <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
        {/* Photo counter badge - Situado encima de la foto de la modelo */}
        <div className={`absolute top-3 left-3 sm:top-4 sm:left-4 z-20 backdrop-blur-md px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-mono font-bold flex items-center gap-2 border select-none shadow-lg pointer-events-none ${
          fullscreen 
            ? 'bg-slate-900/80 text-white border-white/20' 
            : 'bg-slate-900/85 text-white border-white/15'
        }`}>
          <Camera className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>{currentIndex + 1} / {photosList.length} FOTOS</span>
        </div>

        {/* Main image */}
        <img
          key={currentIndex}
          src={photosList[currentIndex]}
          alt={`${model.name} photo ${currentIndex + 1}`}
          referrerPolicy="no-referrer"
          onClick={nextPhoto}
          className={`max-w-full object-contain rounded-xl sm:rounded-2xl shadow-xl transition-all duration-300 animate-fade-in cursor-pointer select-none block ${
            fullscreen 
              ? 'max-h-[58vh] sm:max-h-[66vh] md:max-h-[72vh] lg:max-h-[76vh] border border-slate-200/80 bg-slate-50' 
              : 'max-h-[26vh] sm:max-h-[30vh] md:max-h-[34vh] lg:max-h-[38vh] border border-slate-900/60'
          }`}
          title="Haz clic para siguiente foto"
        />
      </div>

      {/* Left chevron button */}
      {photosList.length > 1 && (
        <button
          type="button"
          onClick={prevPhoto}
          className={`absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-200 border cursor-pointer hover:scale-110 active:scale-95 ${
            fullscreen
              ? 'bg-white/95 hover:bg-white text-slate-800 border-slate-200 shadow-md'
              : 'bg-slate-900/80 hover:bg-slate-900 text-white border-white/20 shadow-xl'
          }`}
          title="Foto anterior"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Right chevron button */}
      {photosList.length > 1 && (
        <button
          type="button"
          onClick={nextPhoto}
          className={`absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-200 border cursor-pointer hover:scale-110 active:scale-95 ${
            fullscreen
              ? 'bg-white/95 hover:bg-white text-slate-800 border-slate-200 shadow-md'
              : 'bg-slate-900/80 hover:bg-slate-900 text-white border-white/20 shadow-xl'
          }`}
          title="Siguiente foto"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Bottom pagination dots */}
      {photosList.length > 1 && (
        <div className={`absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md px-3 sm:px-4 py-1.5 rounded-full border shadow-md ${
          fullscreen
            ? 'bg-white/95 border-slate-200'
            : 'bg-slate-900/80 border-white/20'
        }`}>
          {photosList.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(idx);
              }}
              className={`h-1.5 sm:h-2 rounded-full transition-all duration-200 cursor-pointer ${
                idx === currentIndex
                  ? 'w-5 sm:w-6 bg-rose-500 shadow-xs'
                  : fullscreen
                    ? 'w-1.5 sm:w-2 bg-slate-300 hover:bg-slate-400'
                    : 'w-1.5 sm:w-2 bg-white/40 hover:bg-white/80'
              }`}
              title={`Ver foto ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  // --- Persistent State Hooks ---
  const [models, setModels] = useState<ModelProfile[]>(() => {
    try {
      const raw = localStorage.getItem('coll_models');
      const version = localStorage.getItem('db_version_v12');
      if (raw && version === 'true') {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 100) {
          return parsed.map((m: ModelProfile) => ({
            ...m,
            referenceNumber: getOrAssignReferenceNumber(m.id, m.username, m.referenceNumber),
          }));
        }
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_models', JSON.stringify(seed.models));
    localStorage.setItem('db_version_v12', 'true');
    return seed.models;
  });

  const [userProfile, setUserProfile] = useState<UserSessionProfile | null>(() => {
    try {
      const raw = localStorage.getItem('coll_userProfile');
      const version = localStorage.getItem('db_version_v9');
      if (raw && version === 'true') {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id && parsed.role) {
          const isLegacySeedInvestor = parsed.id === 'user-investor';
          const avatarUrl = (isLegacySeedInvestor && (!parsed.avatar || parsed.avatar.includes('photo-1507003211169-0a1dd7228f2d')))
            ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650'
            : (parsed.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650');
          const resolvedRef =
            parsed.role === 'visitor'
              ? undefined
              : getOrAssignReferenceNumber(parsed.id, parsed.username, parsed.referenceNumber);
          return {
            ...parsed,
            name: (isLegacySeedInvestor && (parsed.name === 'Ernesto vs' || parsed.name === 'Ernesto VS')) ? 'Adriana Lima' : parsed.name,
            avatar: avatarUrl,
            referenceNumber: resolvedRef,
            balance: typeof parsed.balance === 'number' && !isNaN(parsed.balance) ? parsed.balance : (parsed.isNewlyRegistered ? 0.00 : (parsed.role === 'investor' ? 100.00 : 0.00)),
            totalEarnings: typeof parsed.totalEarnings === 'number' && !isNaN(parsed.totalEarnings) ? parsed.totalEarnings : 0.00,
            totalInvested: typeof parsed.totalInvested === 'number' && !isNaN(parsed.totalInvested) ? parsed.totalInvested : 0.00,
            totalCommissions: typeof parsed.totalCommissions === 'number' && !isNaN(parsed.totalCommissions) ? parsed.totalCommissions : 0.00,
            patrocinadorId: parsed.patrocinadorId || 'model-1'
          };
        }
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_userProfile', JSON.stringify(seed.userProfile));
    localStorage.setItem('db_version_v9', 'true');
    return seed.userProfile;
  });

  const [isLoaded, setIsLoaded] = useState(true);

  const [projects, setProjects] = useState<ProjectData[]>(() => {
    try {
      const raw = localStorage.getItem('coll_projects');
      const version = localStorage.getItem('db_version_v8');
      if (raw && version === 'true') {
        const parsed: ProjectData[] = JSON.parse(raw) || [];
        return parsed.map(p => ({
          ...p,
          team: (p.team || []).map(m => {
            const lower = (m.name || '').toLowerCase();
            if (lower.includes('ernesto')) {
              return {
                ...m,
                name: 'Ernesto V. S.',
                avatar: m.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400'
              };
            }
            if (lower.includes('adriana')) {
              return {
                ...m,
                name: 'Adriana Lima',
                avatar: m.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
              };
            }
            return m;
          })
        }));
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_projects', JSON.stringify(seed.projects));
    return seed.projects;
  });

  const [sessions, setSessions] = useState<InvestmentSession[]>(() => {
    try {
      const raw = localStorage.getItem('coll_sessions');
      const version = localStorage.getItem('db_version_v8');
      if (raw && version === 'true') {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const updated = parsed.map((s: InvestmentSession) => {
            const fee = Number(s.entryFee || 0);
            const id = (s.id || '').toLowerCase();
            const t = (s.title || '').toLowerCase();
            if (id.includes('workers') || id.includes('trabajad') || fee === 10 || t.includes('trabajad') || t.includes('streetwear')) {
              return { ...s, title: 'Round STREETWEAR & URBAN', reference: 'REF: 1', roundNumber: 1 };
            }
            if (id.includes('entrepreneurs') || id.includes('emprend') || fee === 100 || t.includes('bronce') || t.includes('emprend') || t.includes('casual') || t.includes('lifestyle')) {
              return { ...s, title: 'Round CASUAL & LIFESTYLE', reference: 'REF: 1', roundNumber: 1 };
            }
            if (id.includes('businessmen') || id.includes('empresar') || fee === 1000 || t.includes('acero') || t.includes('empresar') || t.includes('glamour')) {
              return { ...s, title: 'Round Glamour ✨', reference: 'REF: 1', roundNumber: 1 };
            }
            if (id.includes('topmodels') || fee === 10000 || t.includes('model') || t.includes('oro') || t.includes('classic') || t.includes('elegant')) {
              return { ...s, title: 'Round Elegant & Classic 🤍', reference: 'REF: 1', roundNumber: 1 };
            }
            if (id.includes('investors') || id.includes('invers') || fee === 100000 || t.includes('invers') || t.includes('rosa') || t.includes('fashion')) {
              return { ...s, title: 'Round High Fashion 👠', reference: 'REF: 1', roundNumber: 1 };
            }
            if (id.includes('millionaires') || id.includes('millon') || fee === 1000000 || t.includes('millonar') || t.includes('platino')) {
              return { ...s, title: 'Round of Millionaires 💎', reference: 'REF: 1', roundNumber: 1 };
            }
            return s;
          });
          localStorage.setItem('coll_sessions', JSON.stringify(updated));
          return updated;
        }
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_sessions', JSON.stringify(seed.sessions));
    return seed.sessions;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem('coll_messages');
      const version = localStorage.getItem('db_version_v8');
      if (raw && version === 'true') {
        return JSON.parse(raw) || [];
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_messages', JSON.stringify(seed.messages));
    return seed.messages;
  });

  const [movements, setMovements] = useState<FinancialMovement[]>(() => {
    try {
      const raw = localStorage.getItem('coll_movements');
      const version = localStorage.getItem('db_version_v8');
      if (raw && version === 'true') {
        return JSON.parse(raw) || [];
      }
    } catch (e) {}
    const seed = seedInitialData();
    localStorage.setItem('coll_movements', JSON.stringify(seed.movements));
    return seed.movements;
  });

  const [historyWonLog, setHistoryWonLog] = useState<HistoryWonRecord[]>(() => {
    try {
      const raw = localStorage.getItem('coll_historyLog');
      const version = localStorage.getItem('db_version_v8');
      if (raw && version === 'true') {
        return JSON.parse(raw) || [];
      }
    } catch (e) {}
    const initialLog: HistoryWonRecord[] = [
      {
        id: 'sess-old-1',
        title: 'Sesión Emprendedores - Genesis R1',
        prize: 80.00,
        date: '2026-05-30T16:00:00Z',
        projectId: 'proj-1',
        projectName: 'Eco-Fashion Runway',
        votesReceived: 7,
        coWinnersCount: 0,
        coWinnersNames: [],
        totalWinnersCount: 1
      }
    ];
    localStorage.setItem('coll_historyLog', JSON.stringify(initialLog));
    return initialLog;
  });

  // Synchronous state mirrors to avoid stale closure overwrites when mutators run back-to-back
  const modelsRef = useRef(models);
  modelsRef.current = models;
  const userProfileRef = useRef(userProfile);
  userProfileRef.current = userProfile;
  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const movementsRef = useRef(movements);
  movementsRef.current = movements;
  const historyWonLogRef = useRef(historyWonLog);
  historyWonLogRef.current = historyWonLog;

  const [showVictoriaSecretRanking, setShowVictoriaSecretRanking] = useState(false);
  const [rankingInitialTab, setRankingInitialTab] = useState<'ranking' | 'premios' | 'hall_of_fame' | 'regalos'>('ranking');

  useEffect(() => {
    const handleOpenRankingEvent = (e: any) => {
      const targetTab = e?.detail?.tab || 'ranking';
      setRankingInitialTab(targetTab);
      setShowVictoriaSecretRanking(true);
    };
    window.addEventListener('open-ranking-tab', handleOpenRankingEvent);
    return () => window.removeEventListener('open-ranking-tab', handleOpenRankingEvent);
  }, []);

  const [top100Rankings, setTop100Rankings] = useState<{ females: RankingModel[], males: RankingModel[] }>(() => {
    const cache = localStorage.getItem('coll_top_100_ranking');
    const currentDbVersion = localStorage.getItem('db_version_v12');
    if (cache && currentDbVersion === 'true') {
      try {
        const parsed = JSON.parse(cache);
        if (parsed && Array.isArray(parsed.females) && Array.isArray(parsed.males) && (parsed.females.length + parsed.males.length >= 100)) {
          const femaleVideo = localStorage.getItem('coll_custom_ranking_video');
          const adrianaVideo = localStorage.getItem('custom_model_video_adrianalima');
          parsed.males = parsed.males.map((m: any) => {
            if (m.videoUrl && (
              (femaleVideo && m.videoUrl === femaleVideo) ||
              (adrianaVideo && m.videoUrl === adrianaVideo) ||
              m.videoUrl.toLowerCase().includes('adrianalima')
            )) {
              return { ...m, videoUrl: undefined };
            }
            return m;
          });
          return parsed;
        }
      } catch (e) {
        // Fallback to auto-generator
      }
    }
    const generated = generateTop100Ranking();
    localStorage.setItem('coll_top_100_ranking', JSON.stringify(generated));
    return generated;
  });

  const womenSliderRef = useRef<HTMLDivElement>(null);
  const menSliderRef = useRef<HTMLDivElement>(null);
  const appRootScrollRef = useRef<HTMLDivElement>(null);

  // --- UI/Navigation State Hooks ---
  const [activeTab, setActiveTabTab] = useState<'home' | 'finance' | 'sessions' | 'create_project' | 'chat' | 'profile' | 'patrocinados' | 'transfer_balance' | 'saved_projects' | 'casting_live' | 'menu' | 'admin' | 'hashtag' | 'first_100' | 'ambassador' | 'contact'>('profile');
  const [hasMountedCastingLive, setHasMountedCastingLive] = useState(false);
  const [foundersPositions, setFoundersPositions] = useState<FounderPosition[]>([]);

  useEffect(() => {
    if (activeTab === 'casting_live' && !hasMountedCastingLive) {
      setHasMountedCastingLive(true);
    }
  }, [activeTab, hasMountedCastingLive]);

  // Load Founders ("The First 100") live positions & verify Stripe return sessions
  useEffect(() => {
    let mounted = true;
    const syncFounders = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const sessionId = searchParams.get('first100_session_id');
        const cancelledId = searchParams.get('first100_cancelled');

        if (sessionId) {
          await fetch('/api/founders/verify-stripe-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
          }).catch(() => {});
          window.history.replaceState({}, '', window.location.pathname);
          if (mounted) {
            setShowVictoriaSecretRanking(false);
            setActiveTabTab('first_100');
          }
        } else if (cancelledId) {
          window.history.replaceState({}, '', window.location.pathname);
          if (mounted) {
            setShowVictoriaSecretRanking(false);
            setActiveTabTab('first_100');
          }
        }

        const res = await fetch(`/api/founders/state${userProfile?.id ? `?userId=${encodeURIComponent(userProfile.id)}` : ''}`);
        if (res.ok) {
          const data = await res.json();
          if (mounted && Array.isArray(data.positions)) {
            setFoundersPositions(data.positions);
          }
        }
      } catch {}
    };
    syncFounders();
    return () => {
      mounted = false;
    };
  }, [userProfile?.id]);
  const [selectedHashtag, setSelectedHashtag] = useState<string>('Runway');
  const [initialSelectedStoreId, setInitialSelectedStoreId] = useState<string | null>(null);
  const [selectedLiveModelId, setSelectedLiveModelId] = useState<string | undefined>(undefined);
  const [selectedModelForView, setSelectedModelForView] = useState<ModelProfile | null>(null);
  const [profileScrollNonce, setProfileScrollNonce] = useState<number>(0);
  const [modelViewSourceTab, setModelViewSourceTab] = useState<string | null>(null);
  const [selectedModelForExpandedView, setSelectedModelForExpandedView] = useState<ModelProfile | null>(null);
  const [rankingVideoPlayUrl, setRankingVideoPlayUrl] = useState<string | null>(null);
  const [rankingVideoModelName, setRankingVideoModelName] = useState<string | null>(null);

  const scrollAppToTop = useCallback(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    } catch {
      try {
        window.scrollTo(0, 0);
      } catch {}
    }
    try {
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.scrollTop = 0;
      if (appRootScrollRef.current) appRootScrollRef.current.scrollTop = 0;
    } catch {}
  }, []);

  useEffect(() => {
    if (!selectedModelForView) return;
    scrollAppToTop();
    let rafId = 0;
    let rafId2 = 0;
    rafId = requestAnimationFrame(() => {
      scrollAppToTop();
      rafId2 = requestAnimationFrame(() => {
        scrollAppToTop();
      });
    });
    const timer = window.setTimeout(() => {
      scrollAppToTop();
    }, 60);
    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(rafId2);
      clearTimeout(timer);
    };
  }, [selectedModelForView?.id, profileScrollNonce, scrollAppToTop]);
  const [patrocinadosList, setPatrocinadosList] = useState<Patrocinado[]>(() => {
    try {
      const raw = localStorage.getItem('coll_patrocinados');
      if (raw) {
        let parsed: Patrocinado[] = JSON.parse(raw);
        // Ensure Marcus Sterling is present as seen in image.png
        if (!parsed.some(p => p.name?.toLowerCase().includes('marcus sterling') || p.username?.toLowerCase().includes('marcussterling'))) {
          parsed.unshift({
            id: 'pat-marcus',
            name: 'Marcus Sterling',
            username: 'marcussterling_m2',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
            role: 'model',
            registeredAt: '8 oct 2026',
            earningsGenerated: 5.00,
            status: 'active'
          });
        }
        return parsed.map(p => {
          const withRef = {
            ...p,
            referenceNumber: getOrAssignReferenceNumber(p.id, p.username, p.referenceNumber),
          };
          if (withRef.avatar && withRef.avatar.includes('1524504388940-b1c1722553e1')) {
            return { ...withRef, avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' };
          }
          return withRef;
        });
      }
    } catch (e) {}
    const defaultPatrocinados: Patrocinado[] = [
      {
        id: 'pat-marcus',
        name: 'Marcus Sterling',
        username: 'marcussterling_m2',
        referenceNumber: getOrAssignReferenceNumber('pat-marcus', 'marcussterling_m2'),
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        registeredAt: '8 oct 2026',
        earningsGenerated: 5.00,
        status: 'active'
      },
      {
        id: 'pat-0',
        name: 'juan',
        username: 'pedro',
        referenceNumber: getOrAssignReferenceNumber('pat-0', 'pedro'),
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        registeredAt: '1 jun 2026',
        earningsGenerated: 47.00,
        status: 'active'
      },
      {
        id: 'pat-1',
        name: 'Sofía Martínez',
        username: 'sofia_mtz',
        referenceNumber: getOrAssignReferenceNumber('pat-1', 'sofia_mtz'),
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150',
        role: 'investor',
        registeredAt: '15 de ene. 2026',
        earningsGenerated: 125.50,
        status: 'active'
      },
      {
        id: 'pat-2',
        name: 'Carlos Mendoza',
        username: 'carlos_mendu',
        referenceNumber: getOrAssignReferenceNumber('pat-2', 'carlos_mendu'),
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150',
        role: 'investor',
        registeredAt: '2 de feb. 2026',
        earningsGenerated: 42.00,
        status: 'active'
      },
      {
        id: 'pat-3',
        name: 'Lucía Olivera',
        username: 'lu_olivera',
        referenceNumber: getOrAssignReferenceNumber('pat-3', 'lu_olivera'),
        avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        registeredAt: '18 de mar. 2026',
        earningsGenerated: 310.20,
        status: 'active'
      },
      {
        id: 'pat-4',
        name: 'Alejandro Ortiz',
        username: 'ale_ortiz',
        referenceNumber: getOrAssignReferenceNumber('pat-4', 'ale_ortiz'),
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
        role: 'investor',
        registeredAt: '30 de abr. 2026',
        earningsGenerated: 18.00,
        status: 'inactive'
      },
      {
        id: 'pat-5',
        name: 'Valeria Russo',
        username: 'val_russo',
        referenceNumber: getOrAssignReferenceNumber('pat-5', 'val_russo'),
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        registeredAt: '5 de jun. 2026',
        earningsGenerated: 0.00,
        status: 'active'
      }
    ];
    localStorage.setItem('coll_patrocinados', JSON.stringify(defaultPatrocinados));
    return defaultPatrocinados;
  });

  const syncedPatrocinadosCommissions = useMemo(
    () => computePatrocinadosTotalCommissions(patrocinadosList),
    [patrocinadosList]
  );

  // Listen to external patrocinados updates (e.g., Casting Live / SessionSimulator 10% sponsor commissions)
  useEffect(() => {
    const syncFromStorage = (ev?: Event) => {
      const customList = (ev as CustomEvent<{ patrocinados?: Patrocinado[] }>)?.detail?.patrocinados;
      const latest = Array.isArray(customList) ? customList : readStoredPatrocinados();
      if (!Array.isArray(latest) || latest.length === 0) return;
      setPatrocinadosList((prev) => {
        const prevSerialized = JSON.stringify(prev);
        const nextSerialized = JSON.stringify(latest);
        return prevSerialized === nextSerialized ? prev : latest;
      });
    };
    window.addEventListener(PATROCINADOS_UPDATED_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(PATROCINADOS_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  // Keep userProfile.totalCommissions synchronized with Tu red de patrocinados (Comisiones Acumuladas)
  useEffect(() => {
    if (!userProfile || userProfile.role === 'visitor') return;
    if (Math.abs((Number(userProfile.totalCommissions) || 0) - syncedPatrocinadosCommissions) <= 0.001) {
      return;
    }
    const nextProfile: UserSessionProfile = {
      ...userProfile,
      totalCommissions: syncedPatrocinadosCommissions,
    };
    userProfileRef.current = nextProfile;
    setUserProfile(nextProfile);
    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(nextProfile));
      localStorage.setItem('coll_current_user', JSON.stringify(nextProfile));
    } catch {}
  }, [syncedPatrocinadosCommissions, userProfile?.id, userProfile?.role, userProfile?.totalCommissions]);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('coll_notifications');
      const rawUser = localStorage.getItem('coll_userProfile');
      const storedUser = rawUser ? JSON.parse(rawUser) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (n: any) =>
              !n.read &&
              !isSelfSenderNotification(n, storedUser) &&
              !isNotificationForDifferentRecipient(n, storedUser) &&
              !isDisallowedBrandCommissionNotification(n)
          ).length;
        }
      }
    } catch (e) {}
    return 4;
  });
  const [showAddFundsModal, setShowAddFundsModal] = useState(false);
  const [addFundsAmount, setAddFundsAmount] = useState('50');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showLandingView, setShowLandingView] = useState(false);
  const prevLandingUserIdRef = useRef<string | null>(userProfile?.id || null);

  useEffect(() => {
    const nextId = userProfile?.id || null;
    if (nextId !== prevLandingUserIdRef.current) {
      prevLandingUserIdRef.current = nextId;
      if (nextId) {
        setShowLandingView(false);
      }
    }
  }, [userProfile?.id]);

  const [appLanguage, setAppLanguage] = useState<SupportedLanguage>(() => getStoredLanguage());
  const appLanguageRef = useRef<SupportedLanguage>(appLanguage);
  appLanguageRef.current = appLanguage;

  useEffect(() => {
    const onLanguageEvent = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: SupportedLanguage }>).detail?.lang;
      if (next && (next === 'es' || next === 'en' || next === 'fr' || next === 'de')) {
        setAppLanguage(next);
      } else {
        setAppLanguage(getStoredLanguage());
      }
    };
    window.addEventListener(LANGUAGE_CHANGE_EVENT, onLanguageEvent);
    const stopObserver = startPageTranslationObserver(() => appLanguageRef.current);
    return () => {
      window.removeEventListener(LANGUAGE_CHANGE_EVENT, onLanguageEvent);
      stopObserver();
    };
  }, []);

  useEffect(() => {
    setStoredLanguage(appLanguage);
    applyPageTranslation(appLanguage);
    const rafId = requestAnimationFrame(() => applyPageTranslation(appLanguage));
    return () => cancelAnimationFrame(rafId);
  }, [
    appLanguage,
    activeTab,
    userProfile?.id,
    userProfile?.role,
    showVictoriaSecretRanking,
    showNotificationsModal,
    showAddFundsModal,
    showRegisterModal,
    showLoginModal,
  ]);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSecurityError, setLoginSecurityError] = useState<string | null>(null);
  
  // Registration form inputs
  const [regName, setRegName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regInstagram, setRegInstagram] = useState('');
  const [regTikTok, setRegTikTok] = useState('');
  const [regRole, setRegRole] = useState<'investor' | 'model'>('investor');
  const [regGender, setRegGender] = useState<'female' | 'male'>('female');
  const [regSponsorId, setRegSponsorId] = useState('');
  const [sponsorSearchQuery, setSponsorSearchQuery] = useState('');
  const [regDireccion, setRegDireccion] = useState('');
  const [regCiudad, setRegCiudad] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCodigoPostal, setRegCodigoPostal] = useState('');
  const [regPais, setRegPais] = useState('');
  const [regTelefono, setRegTelefono] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [isReferralInvite, setIsReferralInvite] = useState<boolean>(false);

  // Welcome Email simulation and Password recovery states
  const [showWelcomeEmailModal, setShowWelcomeEmailModal] = useState(false);
  const [pendingWelcomeProfile, setPendingWelcomeProfile] = useState<UserSessionProfile | null>(null);
  const [pendingWelcomeModels, setPendingWelcomeModels] = useState<ModelProfile[] | null>(null);
  const [pendingWelcomeProjects, setPendingWelcomeProjects] = useState<ProjectData[] | null>(null);
  const [pendingWelcomeRankings, setPendingWelcomeRankings] = useState<{ females: RankingModel[], males: RankingModel[] } | null>(null);

  const [showForgotPasswordView, setShowForgotPasswordView] = useState(false);
  const [recoveryEmailInput, setRecoveryEmailInput] = useState('');
  const [showRecoveryEmailModal, setShowRecoveryEmailModal] = useState(false);
  const [recoveredUsername, setRecoveredUsername] = useState('');
  const [recoveredEmail, setRecoveredEmail] = useState('');

  // Image Upload form inputs for Models
  const [newModelPhotoURL, setNewModelPhotoURL] = useState('');
  const [activeChatTargetId, setActiveChatTargetId] = useState<string>('');
  const [sharedDraftImage, setSharedDraftImage] = useState<string | null>(null);
  const [profileSocialModalState, setProfileSocialModalState] = useState<'followers' | 'following' | 'friends' | null>(null);
  const [lastProfileTab, setLastProfileTab] = useState<'home' | 'profile'>('profile');
  const [previousTab, setPreviousTab] = useState<string>('profile');

  // Edit Profile form inputs
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editAvatar, setEditAvatar] = useState('');
  const [editBanner, setEditBanner] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editInstagram, setEditInstagram] = useState('');
  const [editTikTok, setEditTikTok] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editDireccion, setEditDireccion] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editShareDireccion, setEditShareDireccion] = useState(true);
  const [editShareTelefono, setEditShareTelefono] = useState(true);
  const [editShareEmail, setEditShareEmail] = useState(true);
  
  useEffect(() => {
    if (userProfile?.role === 'model') {
      setLastProfileTab('home');
    } else {
      setLastProfileTab('profile');
    }
  }, [userProfile?.role]);

  const handleOpenHashtag = (tag: string) => {
    if (!tag) return;
    const cleanTag = tag.replace(/^#/, '').trim();
    setSelectedHashtag(cleanTag);
    setPreviousTab(activeTab);
    setActiveTabTab('hashtag');
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  };

  useEffect(() => {
    const handleCustomHashtag = (e: any) => {
      if (e && e.detail && e.detail.tag) {
        handleOpenHashtag(e.detail.tag);
      }
    };
    window.addEventListener('open_hashtag', handleCustomHashtag);
    return () => {
      window.removeEventListener('open_hashtag', handleCustomHashtag);
    };
  }, [activeTab]);
  
  // Friends list persistent state (synchronized with friendsService)
  const [friendsList, setFriendsList] = useState<any[]>(() => {
    return getFriendsFromStorage();
  });

  useEffect(() => {
    if (isErnestoUser(userProfile)) {
      const seeded = ensureErnestoSimulatedFriends(userProfile);
      if (seeded) {
        setFriendsList(seeded);
      }
    }
  }, [userProfile?.id, userProfile?.username]);

  const [followersList, setFollowersList] = useState<any[]>(() => {
    try {
      const raw = localStorage.getItem('coll_followers');
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    const defaultFollowers = [
      {
        id: 'fol-1',
        name: 'Adriana Lima',
        username: 'adrianalima_w1',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Modelo internacional y apasionado/a del fitness.',
        online: true,
        followedBack: true
      },
      {
        id: 'fol-2',
        name: 'Alexander Vance',
        username: 'alexandervance1',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Creador/a de trends y embajador/a de marcas de alta.',
        online: true,
        followedBack: false
      },
      {
        id: 'fol-3',
        name: 'Isabella Dubois',
        username: 'isabelladubois2',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Enfocado/a en el empoderamiento y nuevos negocios creativos.',
        online: true,
        followedBack: false
      },
      {
        id: 'fol-4',
        name: 'Elena Rostova',
        username: 'elenarostova',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Estilo de vida, moda urbana e innovación sostenible.',
        online: false,
        followedBack: true
      },
      {
        id: 'fol-5',
        name: 'Sophia Loren',
        username: 'sophialoren_w3',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        bio: 'Promotora oficial de marcas sustentables y nuevos talentos colectivos',
        online: true,
        followedBack: true
      },
      {
        id: 'fol-6',
        name: 'Carmen de la Cruz',
        username: 'carmen_moda',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
        role: 'model',
        bio: 'Amante de la costura prêt-à-porter y la financiación ética',
        online: true,
        followedBack: false
      },
      {
        id: 'fol-7',
        name: 'Mia Kincaid',
        username: 'miakincaid',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Influencer de estilo de vida, mentor de creadores emergentes.',
        online: true,
        followedBack: true
      },
      {
        id: 'fol-8',
        name: 'Alessandra Ambrosio',
        username: 'alessandraambrosio_w2',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
        role: 'model',
        bio: 'Top Model de pasarela y embajadora de la moda sostenible.',
        online: true,
        followedBack: true
      }
    ];
    localStorage.setItem('coll_followers', JSON.stringify(defaultFollowers));
    return defaultFollowers;
  });

  const [followingList, setFollowingList] = useState<any[]>(() => {
    return getFollowedUsersFromStorage();
  });
  const [friendsActiveTab, setFriendsActiveTab] = useState<'friends' | 'followers' | 'following'>('friends');
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [activeSocialModalInvestor, setActiveSocialModalInvestor] = useState<'followers' | 'following' | 'friends' | null>(null);
  const [investorFriendsSubTab, setInvestorFriendsSubTab] = useState<'friends' | 'pending' | 'sent'>('friends');
  const [investorSearchQuery, setInvestorSearchQuery] = useState<string>('');

  const [investorPendingRequests, setInvestorPendingRequests] = useState<any[]>(() => {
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

  const [investorSentRequests, setInvestorSentRequests] = useState<any[]>(() => {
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

  const handleInvestorAcceptFriend = (reqItem: any) => {
    if (isSameSocialIdentity({ id: reqItem?.senderId || reqItem?.id, name: reqItem?.name, username: reqItem?.username }, userProfile)) {
      return;
    }
    const updated = investorPendingRequests.filter(r => r.id !== reqItem.id);
    setInvestorPendingRequests(updated);
    try {
      localStorage.setItem('ff_pending_received_requests', JSON.stringify(updated));
    } catch (_) {}
    const newFriend = {
      id: reqItem.id,
      name: reqItem.name,
      username: reqItem.username,
      avatar: reqItem.avatar,
      bio: reqItem.bio,
      role: 'model',
      isNew: true
    };
    const nextFriends = [
      newFriend,
      ...friendsList.filter(
        f =>
          f.id !== newFriend.id &&
          (f.username || '').toLowerCase() !== (newFriend.username || '').toLowerCase()
      )
    ];
    setFriendsList(nextFriends);
    saveFriendsToStorage(nextFriends);
  };

  const handleInvestorRejectFriend = (reqId: string) => {
    const updated = investorPendingRequests.filter(r => r.id !== reqId);
    setInvestorPendingRequests(updated);
    try {
      localStorage.setItem('ff_pending_received_requests', JSON.stringify(updated));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  const handleInvestorCancelSent = (reqId: string) => {
    const updated = investorSentRequests.filter(r => r.id !== reqId);
    setInvestorSentRequests(updated);
    try {
      localStorage.setItem('ff_sent_friend_requests', JSON.stringify(updated));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  };

  const [confirmDeleteInvestorFriendKey, setConfirmDeleteInvestorFriendKey] = useState<string | null>(null);

  const handleInvestorRemoveFriend = (friendItem: any) => {
    const nextFriends = removeFriendFromStorage(
      {
        id: friendItem?.id,
        username: friendItem?.username,
        name: friendItem?.fullName || friendItem?.name
      },
      userProfile || undefined
    );
    setFriendsList(nextFriends);
    setConfirmDeleteInvestorFriendKey(null);
  };

  const visibleInvestorPendingRequests = useMemo(() => {
    return investorPendingRequests.filter(req => isPendingFriendRequestForUser(req, userProfile));
  }, [investorPendingRequests, userProfile]);

  const visibleInvestorSentRequests = useMemo(() => {
    return investorSentRequests.filter(
      req => !isSameSocialIdentity({ id: req?.id, name: req?.name, username: req?.username }, userProfile)
    );
  }, [investorSentRequests, userProfile]);

  // Filter & deduplicate social lists identically to ModelFacebookProfile (never include the logged-in user)
  const displayedFriends = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    for (const item of friendsList) {
      if (!item) continue;
      const isSelf =
        (userProfile?.id && item.id && userProfile.id.toLowerCase() === item.id.toLowerCase()) ||
        (userProfile?.name && item.name && userProfile.name.toLowerCase() === item.name.toLowerCase()) ||
        (userProfile?.username && item.username && userProfile.username.toLowerCase() === item.username.toLowerCase()) ||
        ((userProfile?.name?.toLowerCase().includes('adriana') || userProfile?.username?.toLowerCase().includes('adrianalima')) &&
          (item.name?.toLowerCase().includes('adriana') || item.username?.toLowerCase().includes('adrianalima') || item.id === 'friend-1'));
      if (isSelf) continue;
      const key = (item.username || item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list;
  }, [friendsList, userProfile?.id, userProfile?.name, userProfile?.username]);

  const displayedFollowers = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    for (const item of followersList) {
      if (!item) continue;
      const isSelf =
        (userProfile?.id && item.id && userProfile.id.toLowerCase() === item.id.toLowerCase()) ||
        (userProfile?.name && item.name && userProfile.name.toLowerCase() === item.name.toLowerCase()) ||
        (userProfile?.username && item.username && userProfile.username.toLowerCase() === item.username.toLowerCase()) ||
        ((userProfile?.name?.toLowerCase().includes('adriana') || userProfile?.username?.toLowerCase().includes('adrianalima')) &&
          (item.name?.toLowerCase().includes('adriana') || item.username?.toLowerCase().includes('adrianalima') || item.id === 'fol-1'));
      if (isSelf) continue;
      const key = (item.username || item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list;
  }, [followersList, userProfile?.id, userProfile?.name, userProfile?.username]);

  const displayedFollowing = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    for (const item of followingList) {
      if (!item) continue;
      const isSelf =
        (userProfile?.id && item.id && userProfile.id.toLowerCase() === item.id.toLowerCase()) ||
        (userProfile?.name && item.name && userProfile.name.toLowerCase() === item.name.toLowerCase()) ||
        (userProfile?.username && item.username && userProfile.username.toLowerCase() === item.username.toLowerCase()) ||
        ((userProfile?.name?.toLowerCase().includes('adriana') || userProfile?.username?.toLowerCase().includes('adrianalima')) &&
          (item.name?.toLowerCase().includes('adriana') || item.username?.toLowerCase().includes('adrianalima') || item.id === 'fol-1'));
      if (isSelf) continue;
      const key = (item.username || item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list;
  }, [followingList, userProfile?.id, userProfile?.name, userProfile?.username]);

  // 👥 Sincronización en tiempo real de seguidos (z.png) entre componentes
  useEffect(() => {
    const handleSync = (e: any) => {
      const list = e?.detail;
      if (Array.isArray(list)) {
        setFollowingList(list);
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'coll_following' && e.newValue) {
        try {
          const list = JSON.parse(e.newValue);
          if (Array.isArray(list)) {
            setFollowingList(list);
          }
        } catch (_) {}
      }
    };
    window.addEventListener('sync-following-list', handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('sync-following-list', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // 🤝 Sincronización en tiempo real de amigos entre Mi Perfil (z.png) y Mis Finanzas (image.png)
  useEffect(() => {
    const handleFriendsSync = (e: any) => {
      const list = e?.detail;
      if (Array.isArray(list)) {
        setFriendsList(list);
      } else {
        setFriendsList(getFriendsFromStorage());
      }
    };
    const handleOpenTab = (e: Event) => {
      const ce = e as CustomEvent<{ subTab?: 'friends' | 'pending' | 'sent' }>;
      setActiveSocialModalInvestor('friends');
      if (ce.detail?.subTab) {
        setInvestorFriendsSubTab(ce.detail.subTab);
      }
    };
    const handleFriendRequestsSync = () => {
      try {
        const savedPending = localStorage.getItem('ff_pending_received_requests');
        if (savedPending) {
          const parsedPending = JSON.parse(savedPending);
          if (Array.isArray(parsedPending)) setInvestorPendingRequests(parsedPending);
        }
        const savedSent = localStorage.getItem('ff_sent_friend_requests');
        if (savedSent) {
          const parsedSent = JSON.parse(savedSent);
          if (Array.isArray(parsedSent)) setInvestorSentRequests(parsedSent);
        }
      } catch (_) {}
    };
    const handleFollowersSync = (e: any) => {
      const list = e?.detail;
      if (Array.isArray(list)) {
        setFollowersList(list);
      } else {
        try {
          const raw = localStorage.getItem('coll_followers');
          if (raw !== null) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setFollowersList(parsed);
          }
        } catch (_) {}
      }
    };
    const handleOpenFollowersTab = () => {
      setActiveSocialModalInvestor('followers');
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'coll_friends' || e.key === 'ff_accepted_extra_friends') {
        setFriendsList(getFriendsFromStorage());
      }
      if (e.key === 'coll_followers') {
        handleFollowersSync(undefined);
      }
      if (e.key === 'ff_pending_received_requests' || e.key === 'ff_sent_friend_requests') {
        handleFriendRequestsSync();
      }
    };
    window.addEventListener('sync-friends-list', handleFriendsSync);
    window.addEventListener('sync-followers-list', handleFollowersSync);
    window.addEventListener('sync-friend-requests', handleFriendRequestsSync);
    window.addEventListener('open-friends-modal-tab', handleOpenTab);
    window.addEventListener('open-followers-modal-tab', handleOpenFollowersTab);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('sync-friends-list', handleFriendsSync);
      window.removeEventListener('sync-followers-list', handleFollowersSync);
      window.removeEventListener('sync-friend-requests', handleFriendRequestsSync);
      window.removeEventListener('open-friends-modal-tab', handleOpenTab);
      window.removeEventListener('open-followers-modal-tab', handleOpenFollowersTab);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Load / Setup state on mounted
  // Al abrirse o reiniciarse la App NUNCA estar inscrito ni participando por defecto en ninguna ronda
  useEffect(() => {
    setIsLoaded(true);
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('user_paid_session_') || key.startsWith('finanzas_active_session_start_')) {
          localStorage.removeItem(key);
        }
      });
      localStorage.removeItem('finanzas_user_participating');
      localStorage.removeItem('finanzas_user_slot_index');
      localStorage.removeItem('user_paid_finanzas_session');
      localStorage.removeItem('finanzas_target_session_id');
      localStorage.removeItem('user_paid_session_sess-trabajadores-1');
      localStorage.removeItem('user_paid_session_sess-streetwear-ref-2');
      localStorage.removeItem('ronda_db_sess-streetwear-ref-2');
      localStorage.removeItem('open_finanzas_sessions_list_v43');
      localStorage.removeItem('open_finanzas_sessions_list_v44');
      localStorage.removeItem('finanzas_active_session_index');
    } catch (e) {}

    try {
      const params = new URLSearchParams(window.location.search);
      const rawSponsor = params.get('sponsor') || params.get('Sponsor') || params.get('ref');
      const wantsRegister =
        params.get('register') === '1' ||
        params.get('register') === 'true' ||
        window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/ref';

      if (rawSponsor && rawSponsor.trim() && rawSponsor.trim().toLowerCase() !== 'user') {
        const cleanSponsor = rawSponsor.trim().replace(/^#/, '');
        setRegSponsorId(cleanSponsor);
        setIsReferralInvite(true);
        setRegError(null);
        setShowRegisterModal(true);
        try {
          sessionStorage.setItem('ff_pending_referral_sponsor', cleanSponsor);
        } catch {}
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('register');
          if (cleanUrl.pathname.replace(/\/+$/, '').toLowerCase() === '/ref') {
            cleanUrl.pathname = '/';
          }
          window.history.replaceState({}, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
        } catch {}
      } else if (wantsRegister) {
        setRegError(null);
        setShowRegisterModal(true);
      }
    } catch (e) {}
  }, []);

  // Al pulsar "Cerrar Concurso": limpiar inmediatamente cualquier participación del usuario en todas las rondas
  useEffect(() => {
    const handleGlobalContestClosed = () => {
      const activeProfile = userProfileRef.current;
      clearAllContestParticipationStorage(activeProfile);
      const currentSessions = sessionsRef.current;
      if (!Array.isArray(currentSessions) || currentSessions.length === 0) return;
      const seedSessions = seedInitialData().sessions;
      let changed = false;
      const nextSessions = currentSessions.map(sess => {
        const hasUser = Array.isArray(sess.participants) && sess.participants.some(p => isCurrentUserParticipant(p, activeProfile));
        if (!hasUser) return sess;
        changed = true;
        const freshSeed = seedSessions.find(fs => fs.id === sess.id);
        if (freshSeed) return freshSeed;
        return {
          ...sess,
          participants: sess.participants.filter(p => !isCurrentUserParticipant(p, activeProfile))
        };
      });
      if (changed) {
        sessionsRef.current = nextSessions;
        setSessions(nextSessions);
        if (activeProfile) {
          saveStateToLocalStorage(
            modelsRef.current,
            activeProfile,
            projectsRef.current,
            nextSessions,
            messages,
            movementsRef.current,
            historyWonLogRef.current
          );
        }
      }
    };
    window.addEventListener('finanzas-contest-closed', handleGlobalContestClosed);
    return () => {
      window.removeEventListener('finanzas-contest-closed', handleGlobalContestClosed);
    };
  }, []);

  // ⏸️ Detener y pausar toda la reproducción de vídeo y audio al cambiar de página
  useEffect(() => {
    if (activeTab !== 'casting_live') {
      window.dispatchEvent(new CustomEvent('pause-all-media-playback', { detail: { activeTab } }));
      window.dispatchEvent(new CustomEvent('pause-channel-video'));

      try {
        const videos = document.querySelectorAll('video');
        videos.forEach(v => {
          try {
            v.pause();
          } catch {}
        });
        const audios = document.querySelectorAll('audio');
        audios.forEach(a => {
          try {
            a.pause();
          } catch {}
        });
      } catch {}

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    }
  }, [activeTab]);

  // Sync rankings when custom videos are uploaded or published in CastingLiveSection
  useEffect(() => {
    const handleSyncRankings = () => {
      const cache = localStorage.getItem('coll_top_100_ranking');
      if (cache) {
        try {
          const parsed = JSON.parse(cache);
          if (parsed && Array.isArray(parsed.females) && Array.isArray(parsed.males)) {
            const femaleVideo = localStorage.getItem('coll_custom_ranking_video');
            const adrianaVideo = localStorage.getItem('custom_model_video_adrianalima');
            parsed.males = parsed.males.map((m: any) => {
              if (m.videoUrl && (
                (femaleVideo && m.videoUrl === femaleVideo) ||
                (adrianaVideo && m.videoUrl === adrianaVideo) ||
                m.videoUrl.toLowerCase().includes('adrianalima')
              )) {
                return { ...m, videoUrl: undefined };
              }
              return m;
            });
            setTop100Rankings(parsed);
          }
        } catch (e) {
          console.error(e);
        }
      }
      const rawModels = localStorage.getItem('coll_models');
      if (rawModels) {
        try {
          const parsedModels = JSON.parse(rawModels);
          if (Array.isArray(parsedModels)) {
            setModels(parsedModels);
          }
        } catch (e) {
          console.error(e);
        }
      }
    };
    window.addEventListener('ranking_videos_updated', handleSyncRankings);
    return () => {
      window.removeEventListener('ranking_videos_updated', handleSyncRankings);
    };
  }, []);

  // Sync user profile, movements and wallet balance from external events (e.g. gifts and donations sent from ranking/cards/live)
  useEffect(() => {
    const handleProfileSync = () => {
      try {
        const rawUser = localStorage.getItem('coll_userProfile');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          if (parsed && parsed.id) {
            setUserProfile(prev => {
              const merged = {
                ...(prev || parsed),
                ...parsed,
                balance: typeof parsed.balance === 'number' && !isNaN(parsed.balance)
                  ? parsed.balance
                  : (Number(prev?.balance) || 0)
              };
              userProfileRef.current = merged;
              return merged;
            });
          }
        }
        const rawMovements = localStorage.getItem('coll_movements');
        if (rawMovements) {
          const parsedMov = JSON.parse(rawMovements);
          if (Array.isArray(parsedMov)) {
            setMovements(parsedMov);
          }
        }
      } catch (e) {
        console.error("Error syncing profile & movements in App:", e);
      }
    };

    window.addEventListener('user-profile-updated', handleProfileSync);
    window.addEventListener('wallet-updated', handleProfileSync);
    window.addEventListener('movements-updated', handleProfileSync);
    window.addEventListener('storage', handleProfileSync);

    const handleOpenSharedTabGlobal = () => {
      setSelectedModelForView(null);
      setActiveTabTab('profile');
    };
    const handleNavigateTabGlobal = (e: any) => {
      const target = e.detail?.tab || e.detail;
      if (target === 'profile' || target === 'menu') {
        setSelectedModelForView(null);
      }
      if (target) {
        setPreviousTab(activeTab);
        setActiveTabTab(target);
      }
    };
    const handleOpenCastingUploadGlobal = () => {
      setSelectedModelForView(null);
      setActiveTabTab('casting_live');
    };
    window.addEventListener('open-profile-shared-tab', handleOpenSharedTabGlobal);
    window.addEventListener('navigate-to-tab', handleNavigateTabGlobal);
    window.addEventListener('open-casting-upload-modal', handleOpenCastingUploadGlobal);

    return () => {
      window.removeEventListener('user-profile-updated', handleProfileSync);
      window.removeEventListener('wallet-updated', handleProfileSync);
      window.removeEventListener('movements-updated', handleProfileSync);
      window.removeEventListener('storage', handleProfileSync);
      window.removeEventListener('open-profile-shared-tab', handleOpenSharedTabGlobal);
      window.removeEventListener('navigate-to-tab', handleNavigateTabGlobal);
      window.removeEventListener('open-casting-upload-modal', handleOpenCastingUploadGlobal);
    };
  }, []);

  // Claim any pending donations/gifts credited to the active user while another user sent them
  useEffect(() => {
    if (!userProfile?.id && !userProfile?.name && !userProfile?.username) return;

    const norm = (v?: string) =>
      (v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^@+/, '').trim();
    const normBase = (v?: string) => norm(v).replace(/_[wm]\d+$/i, '');

    const claimCredits = () => {
      try {
        const rawPending = localStorage.getItem('coll_pending_recipient_credits');
        if (!rawPending) return;
        const pending = JSON.parse(rawPending);
        if (!Array.isArray(pending) || pending.length === 0) return;

        const curName = norm(userProfile.name);
        const curUsername = norm(userProfile.username);
        const curBase = normBase(userProfile.username);

        const matchesMe = (c: any) => {
          if (!c) return false;
          if (c.recipientId && userProfile.id && c.recipientId === userProfile.id) return true;
          if (c.recipientName && curName && norm(c.recipientName) === curName) return true;
          if (c.recipientUsername && curUsername) {
            const recUser = norm(c.recipientUsername);
            if (recUser === curUsername) return true;
            const recBase = normBase(recUser);
            if (recBase.length >= 5 && curBase.length >= 5 && recBase === curBase) return true;
          }
          return false;
        };

        const mine = pending.filter(matchesMe);
        if (mine.length === 0) return;

        const remaining = pending.filter((c: any) => !matchesMe(c));
        localStorage.setItem('coll_pending_recipient_credits', JSON.stringify(remaining));

        const totalDelta = mine.reduce((sum: number, c: any) => sum + (Number(c.amount) || 0), 0);
        if (totalDelta <= 0) return;

        const rawMov = localStorage.getItem('coll_movements');
        const curMovs = rawMov ? JSON.parse(rawMov) : [];
        const newMovs = mine.map((c: any) => ({
          id: c.id || `mov-credit-${Date.now()}`,
          userId: userProfile.id,
          type: 'commission',
          amount: Number(c.amount) || 0,
          date: new Date(c.timestamp || Date.now()).toISOString(),
          description: c.description || `Donación recibida de ${c.senderName || 'Usuario'}`
        }));
        const nextMovs = [...newMovs, ...(Array.isArray(curMovs) ? curMovs : [])];
        localStorage.setItem('coll_movements', JSON.stringify(nextMovs));
        setMovements(nextMovs);
        notifyUserGiftsVaultUpdated();

        setUserProfile(prev => {
          if (!prev) return prev;
          const nextProfile: UserSessionProfile = {
            ...prev,
            balance: Number(((prev.balance || 0) + totalDelta).toFixed(2)),
            totalEarnings: Number(((prev.totalEarnings || 0) + totalDelta).toFixed(2))
          };
          localStorage.setItem('coll_userProfile', JSON.stringify(nextProfile));
          return nextProfile;
        });
      } catch (_) {}
    };

    claimCredits();
    window.addEventListener('storage', claimCredits);
    window.addEventListener('ff-received-gifts-updated', claimCredits);
    return () => {
      window.removeEventListener('storage', claimCredits);
      window.removeEventListener('ff-received-gifts-updated', claimCredits);
    };
  }, [userProfile?.id, userProfile?.name, userProfile?.username]);

  // Bidirectional Real-Time Balance Sync between User Backoffice and Admin Portal ("Añadir Saldo Manual")
  useEffect(() => {
    if (!userProfile || userProfile.role === 'visitor') return;
    let isCancelled = false;

    const applyServerBalanceToActiveUser = (
      nextBalance: number,
      recentAdjustments?: Array<{
        id: string;
        delta: number;
        reason: string;
        timestamp: string;
      }>
    ) => {
      const current = userProfileRef.current;
      if (!current || isCancelled) return;
      const safeBalance = Number(Math.max(0, Number(nextBalance) || 0).toFixed(2));
      const curBalance = Number((Number(current.balance) || 0).toFixed(2));

      if (safeBalance !== curBalance) {
        const updatedProfile: UserSessionProfile = {
          ...current,
          balance: safeBalance
        };
        userProfileRef.current = updatedProfile;
        setUserProfile(updatedProfile);
        updateLocalRegisteredUsersBalance(
          { id: updatedProfile.id, username: updatedProfile.username, email: updatedProfile.email },
          safeBalance
        );
        try {
          window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: { balance: safeBalance } }));
          window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { balance: safeBalance } }));
        } catch {}
      }

      if (Array.isArray(recentAdjustments) && recentAdjustments.length > 0) {
        const existingIds = new Set(movementsRef.current.map((m) => m.id));
        const missingMovements: FinancialMovement[] = [];
        for (const adj of recentAdjustments) {
          const movId = `mov-admin-adj-${adj.id}`;
          if (!existingIds.has(movId) && Number(adj.delta) !== 0) {
            missingMovements.push({
              id: movId,
              userId: current.id,
              type: adj.delta >= 0 ? 'deposit' : 'withdrawal',
              amount: Number(Math.abs(adj.delta).toFixed(2)),
              date: adj.timestamp || new Date().toISOString(),
              description: `Ajuste manual de saldo (Admin): ${adj.reason}`
            });
          }
        }
        if (missingMovements.length > 0) {
          const merged = [...missingMovements, ...movementsRef.current];
          movementsRef.current = merged;
          setMovements(merged);
          try {
            localStorage.setItem('coll_movements', JSON.stringify(merged));
          } catch {}
        }
      }
    };

    const syncFromServer = async () => {
      const active = userProfileRef.current;
      if (!active || active.role === 'visitor') return;
      const res = await fetchAuthoritativeUserBalance({
        id: active.id,
        username: active.username,
        email: active.email
      });
      if (isCancelled || !res?.found || !res.user) return;
      applyServerBalanceToActiveUser(res.user.balance, res.recentAdjustments);
    };

    void syncFromServer();

    const handleLiveSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<BalanceSyncBroadcastPayload>).detail;
      const active = userProfileRef.current;
      if (!detail || !active || typeof detail.newBalance !== 'number') return;
      if (isSameUserAccount(active, { id: detail.userId, username: detail.username, email: detail.email })) {
        applyServerBalanceToActiveUser(detail.newBalance);
      }
    };

    const handleStorageBalanceSync = (ev: StorageEvent) => {
      if (ev.key !== BALANCE_SYNC_STORAGE_KEY || !ev.newValue) return;
      try {
        const detail = JSON.parse(ev.newValue) as BalanceSyncBroadcastPayload;
        const active = userProfileRef.current;
        if (!detail || !active || typeof detail.newBalance !== 'number') return;
        if (isSameUserAccount(active, { id: detail.userId, username: detail.username, email: detail.email })) {
          applyServerBalanceToActiveUser(detail.newBalance);
        }
      } catch {}
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncFromServer();
      }
    };

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncFromServer();
      }
    }, 8000);

    window.addEventListener(BALANCE_SYNC_EVENT, handleLiveSyncEvent);
    window.addEventListener('storage', handleStorageBalanceSync);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isCancelled = true;
      window.clearInterval(pollInterval);
      window.removeEventListener(BALANCE_SYNC_EVENT, handleLiveSyncEvent);
      window.removeEventListener('storage', handleStorageBalanceSync);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [userProfile?.id, userProfile?.username, userProfile?.email, activeTab]);

  // Global handler for clicking any username or profile across the app to navigate to their profile
  useEffect(() => {
    const handleOpenUserProfileGlobal = (e: any) => {
      const detail = e.detail;
      if (!detail) return;
      let targetProfile = detail.model || detail.userProfile;
      if (!targetProfile && detail.username) {
        const cleanUser = String(detail.username).trim().replace(/^@/, '').toLowerCase();
        targetProfile = models.find(m => 
          (m.username && m.username.toLowerCase() === cleanUser) ||
          (m.name && m.name.toLowerCase() === cleanUser) ||
          (m.id && m.id.toLowerCase() === cleanUser)
        );
        if (!targetProfile) {
          const pat = patrocinadosList.find(p => 
            p.username.toLowerCase() === cleanUser || 
            p.name.toLowerCase() === cleanUser ||
            p.id.toLowerCase() === cleanUser
          );
          if (pat) {
            targetProfile = {
              id: pat.id,
              name: pat.name,
              username: pat.username,
              avatar: pat.avatar || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=600',
              role: pat.role,
              bio: `Perfil de ${pat.role === 'model' ? 'Modelo Profesional' : 'Inversor Asociado'}: ${pat.name}. Colaborador destacado en Fashion Finances Inc.`,
              totalLikes: Math.round((parseFloat(pat.id.replace(/\D/g, '') || '5') * 15) % 150) + 40,
              followersCount: Math.round((parseFloat(pat.id.replace(/\D/g, '') || '8') * 132) % 1800) + 400,
              photos: [
                pat.avatar || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=600'
              ],
              isOnline: pat.status === 'active'
            };
          } else {
            let matchedReg: any = null;
            try {
              const rawReg = localStorage.getItem('coll_registered_users');
              if (rawReg) {
                const parsedReg = JSON.parse(rawReg);
                if (Array.isArray(parsedReg)) {
                  matchedReg = parsedReg.find((u: any) =>
                    normalizeUsernameHandle(u?.username) === cleanUser ||
                    (u?.id && String(u.id).toLowerCase() === cleanUser)
                  );
                }
              }
            } catch {}

            if (matchedReg) {
              const fullName = buildUserFullName(matchedReg.name, matchedReg.lastName) || matchedReg.username;
              targetProfile = {
                id: matchedReg.id || `user-${cleanUser}`,
                name: fullName,
                username: matchedReg.username || cleanUser,
                avatar: matchedReg.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=600',
                role: matchedReg.role || 'investor',
                bio: matchedReg.bio || `Perfil oficial de ${fullName} en Fashion Finances.`,
                totalLikes: 0,
                followersCount: 0,
                photos: matchedReg.avatar ? [matchedReg.avatar] : [],
                isOnline: true
              };
            } else {
              targetProfile = {
                id: `user-${cleanUser}`,
                name: detail.name || `@${cleanUser}`,
                username: cleanUser,
                avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
                role: 'user',
                bio: `Perfil de usuario @${cleanUser} en Fashion Finances.`,
                totalLikes: 85,
                followersCount: 520,
                isOnline: true
              };
            }
          }
        }
      }
      if (targetProfile) {
        setSelectedModelForView(targetProfile);
        setModelViewSourceTab(activeTab);
        setActiveTabTab('home');
        setShowVictoriaSecretRanking(false);
        setProfileScrollNonce(n => n + 1);
        scrollAppToTop();
      }
    };

    window.addEventListener('open-user-profile', handleOpenUserProfileGlobal);
    return () => {
      window.removeEventListener('open-user-profile', handleOpenUserProfileGlobal);
    };
  }, [models, patrocinadosList, activeTab, scrollAppToTop]);

  // Determinar si actualmente se está visualizando el perfil de Adriana Lima (@adrianalima_w1)
  const isViewingAdrianaLimaProfile = useMemo(() => {
    // Si ya se está dentro del panel de administración, mantener el acceso
    if (activeTab === 'admin') {
      return true;
    }
    // Solo debe ser visible si la pantalla actual muestra un perfil de usuario ('home' o 'profile')
    if (activeTab !== 'home' && activeTab !== 'profile') {
      return false;
    }

    // Perfil que se está mostrando actualmente en la pantalla:
    // Si estamos en 'home' y se ha abierto el perfil de una modelo concreta (selectedModelForView), ese es el perfil en pantalla.
    // En caso contrario (o en 'profile'), el perfil mostrado es el del usuario conectado (userProfile).
    const displayedProfile = (activeTab === 'home' && selectedModelForView)
      ? selectedModelForView
      : userProfile;

    if (!displayedProfile) {
      return false;
    }

    const name = (displayedProfile.name || '').toLowerCase().trim();
    const username = (displayedProfile.username || '').toLowerCase().trim().replace(/^@/, '');
    const id = (displayedProfile.id || '').toLowerCase().trim();

    // Solo debe salir en el perfil de Adriana Lima (@adrianalima_w1)
    return (
      name === 'adriana lima' ||
      name.includes('adriana') ||
      username === 'adrianalima_w1' ||
      username === 'adrianalima' ||
      id === 'topf-1' ||
      id === 'friend-1' ||
      id === 'model-1'
    );
  }, [activeTab, selectedModelForView, userProfile]);

  // Determinar si la cuenta conectada pertenece exclusivamente a Adriana Lima (administradora)
  const isAdrianaLimaAccount = useMemo(() => {
    if (!userProfile || userProfile.role === 'visitor' || userProfile.isNewlyRegistered) {
      return false;
    }
    const name = (userProfile.name || '').toLowerCase().trim();
    const username = (userProfile.username || '').toLowerCase().trim().replace(/^@+/, '');
    const id = (userProfile.id || '').toLowerCase().trim();
    const email = (userProfile.email || '').toLowerCase().trim();
    const isOfficialAdrianaHandle =
      username === 'adrianalima' || username === 'adrianalima_w1';
    const isOfficialAdrianaSeedId =
      (id === 'topf-1' || id === 'friend-1' || id === 'model-1' || id === 'user-investor') &&
      (name === 'adriana lima' || name === 'adriana lim' || isOfficialAdrianaHandle);
    const isOfficialAdrianaEmail =
      email === 'adriana.lima@investcollect.com' &&
      (name === 'adriana lima' || name === 'adriana lim' || isOfficialAdrianaHandle);
    return isOfficialAdrianaHandle || isOfficialAdrianaSeedId || isOfficialAdrianaEmail;
  }, [userProfile]);

  // Save changes to localStorage helper
  const saveStateToLocalStorage = (
    nextModels: ModelProfile[],
    nextProfile: UserSessionProfile,
    nextProjects: ProjectData[],
    nextSessions: InvestmentSession[],
    nextMessages: ChatMessage[],
    nextMovements: FinancialMovement[],
    nextHistory = historyWonLog,
    nextFriends = friendsList,
    nextPatrocinados = patrocinadosList,
    nextFollowers = followersList,
    nextFollowing = followingList
  ) => {
    const safeSetItem = (key: string, value: unknown) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.error(`Failed to save ${key} to localStorage due to size limit or browser configuration:`, e);
      }
    };
    // Save lightweight critical state (user balance, movements) first so large arrays never block persistence
    safeSetItem('coll_userProfile', nextProfile);
    safeSetItem('coll_current_user', nextProfile);
    updateLocalRegisteredUsersBalance(
      { id: nextProfile.id, username: nextProfile.username, email: nextProfile.email },
      Number(nextProfile.balance) || 0
    );
    safeSetItem('coll_movements', nextMovements);
    safeSetItem('coll_sessions', nextSessions);
    safeSetItem('coll_messages', nextMessages);
    safeSetItem('coll_historyLog', nextHistory);
    safeSetItem('coll_friends', nextFriends);
    safeSetItem('coll_patrocinados', nextPatrocinados);
    safeSetItem('coll_followers', nextFollowers);
    safeSetItem('coll_following', nextFollowing);
    safeSetItem('coll_projects', nextProjects);
    safeSetItem('coll_models', nextModels);
  };

  const handleLogout = () => {
    void signOutFirebase();
    setUserProfile(null);
    localStorage.removeItem('coll_userProfile');
    setSelectedModelForExpandedView(null);
    setSelectedModelForView(null);
    setShowLandingView(false);
    setActiveTabTab('home');
    alert('🔒 Has cerrado sesión y has sido redirigido a la página de inicio.');
  };

  const resetSocialAndActivityCountersForNewUser = () => {
    setFriendsList([]);
    setFollowersList([]);
    setFollowingList([]);
    setPatrocinadosList([]);
    setInvestorPendingRequests([]);
    setInvestorSentRequests([]);
    setMovements([]);
    movementsRef.current = [];
    setUnreadNotificationsCount(0);

    try {
      localStorage.setItem('coll_friends', '[]');
      localStorage.setItem('ff_accepted_extra_friends', '[]');
      localStorage.setItem('ff_pending_received_requests', '[]');
      localStorage.setItem('ff_sent_friend_requests', '[]');
      localStorage.setItem('coll_followers', '[]');
      localStorage.setItem('coll_following', '[]');
      localStorage.setItem('coll_patrocinados', '[]');
      localStorage.setItem('coll_movements', '[]');
      localStorage.setItem('coll_notifications', '[]');
    } catch (_) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sync-friends-list', { detail: [] }));
      window.dispatchEvent(new CustomEvent('sync-friend-requests'));
      window.dispatchEvent(new CustomEvent('sync-followers-list', { detail: [] }));
      window.dispatchEvent(new CustomEvent('sync-following-list', { detail: [] }));
      window.dispatchEvent(new CustomEvent('reset-app-notifications', { detail: { notifications: [] } }));
      window.dispatchEvent(new Event('movements-updated'));
    }
  };

  const sendWelcomeNotificationForNewUser = (profile: UserSessionProfile) => {
    const fullName = [profile.name, profile.lastName].filter(Boolean).join(' ').trim() || profile.username;
    const roleLabel = profile.role === 'model' ? 'Modelo' : 'Inversor Estratégico';
    const refText = profile.referenceNumber ? ` (Ref. #${profile.referenceNumber})` : '';

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('user-profile-updated', {
          detail: { id: profile.id, name: profile.name, username: profile.username },
        })
      );
    }

    pushAppNotification({
      id: `notif-welcome-${profile.id || profile.username}-${Date.now()}`,
      category: 'administradores',
      title: `✨ ¡Bienvenido/a a Fashion Finances, ${fullName}!`,
      message: `Tu cuenta @${profile.username}${refText} ya está activa como ${roleLabel}. Explora el Ranking, conecta con amigos y descubre todas las rondas y oportunidades de la plataforma.`,
      timestamp: Date.now(),
      read: false,
      icon: '✨',
      senderId: 'fashion-finances-system',
      senderName: 'Fashion Finances',
      senderUsername: 'fashionfinances',
      recipientId: profile.id,
      recipientName: profile.name,
      recipientUsername: profile.username,
      actionLabel: 'Ir a mi Perfil',
      targetTab: profile.role === 'model' ? 'home' : 'profile',
      data: {
        senderId: 'fashion-finances-system',
        senderName: 'Fashion Finances',
        senderUsername: 'fashionfinances',
        recipientId: profile.id,
        recipientName: profile.name,
        recipientUsername: profile.username,
        type: 'welcome_registration',
      },
    });
    setUnreadNotificationsCount((prev) => Math.max(1, prev + 1));
  };

  const handleActivateAccountFromWelcomeEmail = () => {
    if (!pendingWelcomeProfile) return;
    const profile: UserSessionProfile = {
      ...pendingWelcomeProfile,
      balance: 0,
      totalEarnings: 0,
      totalInvested: 0,
      totalCommissions: 0,
      isNewlyRegistered: true
    };
    
    resetSocialAndActivityCountersForNewUser();

    userProfileRef.current = profile;
    setUserProfile(profile);
    setShowLandingView(false);
    setEditAvatar(profile.avatar || '');
    setEditBio(profile.bio || '');
    setEditDireccion(profile.direccion || '');
    setEditTelefono(profile.telefono || '');
    setEditEmail(profile.email || '');
    setEditLastName(profile.lastName || '');
    setEditInstagram(profile.instagram || '');
    setEditTikTok(profile.tiktok || '');
    setEditShareDireccion(profile.shareDireccion !== false);
    setEditShareTelefono(profile.shareTelefono !== false);
    setEditShareEmail(profile.shareEmail !== false);
    
    if (pendingWelcomeModels) {
      setModels(pendingWelcomeModels);
    }
    if (pendingWelcomeProjects) {
      setProjects(pendingWelcomeProjects);
    }
    if (pendingWelcomeRankings) {
      setTop100Rankings(pendingWelcomeRankings);
      localStorage.setItem('coll_top_100_ranking', JSON.stringify(pendingWelcomeRankings));
    }
    
    saveStateToLocalStorage(
      pendingWelcomeModels || models,
      profile,
      pendingWelcomeProjects || [],
      sessions,
      messages,
      [],
      historyWonLog,
      [],
      [],
      [],
      []
    );

    sendWelcomeNotificationForNewUser(profile);

    setShowWelcomeEmailModal(false);
    setPendingWelcomeProfile(null);
    setPendingWelcomeModels(null);
    setPendingWelcomeProjects(null);
    
    setActiveTabTab('profile');
  };

  const handleRequestPasswordByEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmailInput) {
      alert("Por favor, introduce tu correo electrónico.");
      return;
    }
    const cleanEmail = recoveryEmailInput.trim().toLowerCase();
    
    // Check if we can find a matching model or local cached user account
    let foundProfile = models.find(m => m.email && m.email.toLowerCase() === cleanEmail);
    let targetUsername = foundProfile ? foundProfile.username : '';
    
    if (!targetUsername) {
      const localCached = localStorage.getItem('coll_userProfile');
      if (localCached) {
        try {
          const parsed = JSON.parse(localCached);
          if (parsed && parsed.email && parsed.email.toLowerCase() === cleanEmail) {
            targetUsername = parsed.username;
          }
        } catch (err) {}
      }
    }
    
    if (!targetUsername) {
      // Pick a random username from models to simulate recovery
      const randomModel = models[Math.floor(Math.random() * models.length)];
      targetUsername = randomModel ? randomModel.username : 'sophialoren';
    }
    
    setRecoveredUsername(targetUsername);
    setRecoveredEmail(cleanEmail);
    setShowRecoveryEmailModal(true);
    setShowForgotPasswordView(false);
    setShowLoginModal(false);
    setRecoveryEmailInput('');
  };

  const handleLoginAsRecoveredUser = () => {
    if (!recoveredUsername) return;
    resetFinanzasExpositionsOnLogin();
    
    const cleanUsername = recoveredUsername.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

    if (cleanUsername === 'ernesto' || cleanUsername === 'ernestovs') {
      switchDefaultPersona('investor');
      setLoginUsername('');
      setLoginPassword('');
      setShowRecoveryEmailModal(false);
      alert(`🔑 Sesión iniciada con éxito como @ernesto tras la recuperación de contraseña.`);
      return;
    }

    const foundModel = models.find(m => m.username.toLowerCase() === cleanUsername);
    if (foundModel) {
      const modelUser: UserSessionProfile = {
        id: foundModel.id,
        name: foundModel.name.split(' ')[0] || foundModel.name,
        lastName: foundModel.name.split(' ').slice(1).join(' ') || '',
        username: foundModel.username,
        referenceNumber: getOrAssignReferenceNumber(foundModel.id, foundModel.username, foundModel.referenceNumber),
        role: 'model',
        patrocinadorId: 'model-1',
        balance: foundModel.referidosCount * 15.00,
        totalEarnings: foundModel.referidosCount * 15.00,
        totalInvested: 0,
        totalCommissions: foundModel.referidosCount * 15.00,
        avatar: foundModel.avatar,
        shareDireccion: true,
        shareTelefono: true,
        shareEmail: true,
        direccion: 'Calle de la Moda 123, Madrid',
        telefono: '+34 600 123 456',
        email: foundModel.email || `${foundModel.username}@fashionfinances.com`,
        instagram: foundModel.socials?.instagram || '',
        tiktok: foundModel.socials?.tiktok || '',
        bankInfoProvided: false,
        registeredAt: new Date().toISOString(),
        bio: foundModel.bio,
        verified: true
      };
      
      setUserProfile(modelUser);
      setEditAvatar(modelUser.avatar || '');
      setEditBio(modelUser.bio || '');
      setEditDireccion(modelUser.direccion || '');
      setEditTelefono(modelUser.telefono || '');
      setEditEmail(modelUser.email || '');
      setEditLastName(modelUser.lastName || '');
      setEditInstagram(modelUser.instagram || '');
      setEditTikTok(modelUser.tiktok || '');
      
      saveStateToLocalStorage(models, modelUser, projects, sessions, messages, movements);
      setActiveTabTab('profile');
      setShowRecoveryEmailModal(false);
      alert(`🔑 Sesión iniciada con éxito como @${foundModel.username} tras la recuperación de datos.`);
    } else {
      const fallbackId = generateNextUserId();
      const fallbackProfile: UserSessionProfile = {
        id: fallbackId,
        name: cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1),
        lastName: '',
        username: cleanUsername,
        referenceNumber: getOrAssignReferenceNumber(fallbackId, cleanUsername),
        role: 'investor',
        patrocinadorId: models[0]?.id || 'model-1',
        balance: 100.00,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 0,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
        shareDireccion: true,
        shareTelefono: true,
        shareEmail: true,
        direccion: 'Simulación Online',
        telefono: '+34 600 000 000',
        email: `${cleanUsername}@example.com`,
        instagram: `@${cleanUsername}_ig`,
        tiktok: `@${cleanUsername}_tok`,
        bankInfoProvided: false,
        registeredAt: new Date().toISOString(),
        bio: `Inversor registrado en la red Fashion Finances con usuario de simulación @${cleanUsername}.`,
        verified: true
      };

      setUserProfile(fallbackProfile);
      setEditAvatar(fallbackProfile.avatar || '');
      setEditBio(fallbackProfile.bio || '');
      setEditDireccion(fallbackProfile.direccion || '');
      setEditTelefono(fallbackProfile.telefono || '');
      setEditEmail(fallbackProfile.email || '');
      setEditLastName(fallbackProfile.lastName || '');
      setEditInstagram(fallbackProfile.instagram || '');
      setEditTikTok(fallbackProfile.tiktok || '');

      saveStateToLocalStorage(models, fallbackProfile, projects, sessions, messages, movements);
      setActiveTabTab('profile');
      setShowRecoveryEmailModal(false);
      alert(`🔑 Sesión iniciada con éxito como @${cleanUsername} tras la recuperación de datos.`);
    }
  };

  // --- Core State Mutators ---

  const handleUpdateSessions = (nextSessions: InvestmentSession[]) => {
    const activeProfile = userProfileRef.current;
    if (!activeProfile) return;
    sessionsRef.current = nextSessions;
    setSessions(nextSessions);
    saveStateToLocalStorage(
      modelsRef.current,
      activeProfile,
      projectsRef.current,
      nextSessions,
      messages,
      movementsRef.current,
      historyWonLogRef.current
    );
  };

  const handleUpdateProfile = (nextProfile: UserSessionProfile) => {
    const prevBalance = Number((Number(userProfileRef.current?.balance) || 0).toFixed(2));
    const nextBalance = Number((Number(nextProfile.balance) || 0).toFixed(2));
    userProfileRef.current = nextProfile;
    setUserProfile(nextProfile);

    if (nextProfile.role !== 'visitor' && nextBalance !== prevBalance) {
      void pushWalletBalanceToServer({
        id: nextProfile.id,
        username: nextProfile.username,
        email: nextProfile.email,
        name: nextProfile.name,
        balance: nextBalance,
        delta: Number((nextBalance - prevBalance).toFixed(2)),
        reason: 'Actualización de saldo desde perfil / rondas'
      });
    }
    
    // If our profile username matches an existing Model, also synchronize model's profile info!
    let nextModels = modelsRef.current;
    if (nextProfile.role === 'model') {
      nextModels = nextModels.map(m => {
        if (m.id === nextProfile.id) {
          return {
            ...m,
            name: nextProfile.name,
            username: nextProfile.username,
            avatar: nextProfile.avatar,
            banner: nextProfile.banner || m.banner,
            bio: nextProfile.bio || m.bio,
            socials: {
              ...(m.socials || {}),
              instagram: nextProfile.instagram,
              tiktok: nextProfile.tiktok,
              twitter: nextProfile.twitter
            }
          };
        }
        return m;
      });
      modelsRef.current = nextModels;
      setModels(nextModels);
    }

    saveStateToLocalStorage(
      nextModels,
      nextProfile,
      projectsRef.current,
      sessionsRef.current,
      messages,
      movementsRef.current,
      historyWonLogRef.current
    );

    window.dispatchEvent(
      new CustomEvent('participated-projects-sync', {
        detail: { totalInvested: Number(nextProfile.totalInvested) || 0 }
      })
    );
  };

  const handleGiftTransaction = (giftCostInCoins: number, recipientName: string, recipientIdOrUsername: string): boolean => {
    const activeProfile = userProfileRef.current || userProfile;
    if (!activeProfile) return false;

    // 1 Coin = 1.00€ deducted directly from Backoffice balance
    const euroCost = Number((giftCostInCoins * 1.0).toFixed(2));
    const currentBalance = Number((Number(activeProfile.balance) || 0).toFixed(2));

    // Strictly block gift transaction if Backoffice balance is insufficient
    if (currentBalance < euroCost) {
      return false;
    }

    const nextBalance = Number(Math.max(0, currentBalance - euroCost).toFixed(2));
    const actualUserProfile: UserSessionProfile = {
      ...activeProfile,
      balance: nextBalance,
      totalInvested: Number(((Number(activeProfile.totalInvested) || 0) + euroCost).toFixed(2))
    };
    userProfileRef.current = actualUserProfile;
    setUserProfile(actualUserProfile);

    // Record financial movement in Backoffice / Mis Finanzas
    const giftMovement: FinancialMovement = {
      id: `mov-gift-${Date.now()}`,
      userId: actualUserProfile.id,
      type: 'investment',
      amount: -euroCost,
      date: new Date().toISOString(),
      description: `Regalo enviado a ${recipientName || recipientIdOrUsername || 'usuario'} (${euroCost.toFixed(2)}€)`
    };
    const nextMovements = [giftMovement, ...movementsRef.current];
    movementsRef.current = nextMovements;
    setMovements(nextMovements);
    try {
      localStorage.setItem('coll_movements', JSON.stringify(nextMovements));
    } catch {}
    void pushWalletBalanceToServer({
      id: actualUserProfile.id,
      username: actualUserProfile.username,
      email: actualUserProfile.email,
      name: actualUserProfile.name,
      balance: nextBalance,
      delta: -euroCost,
      reason: `Regalo enviado a ${recipientName || recipientIdOrUsername || 'usuario'}`
    });
    notifyUserGiftsVaultUpdated();

    // 2. Increment the recipient's portfolio/earnings in patrocinadosList
    let nextPatrocinados = patrocinadosList.map(pat => {
      const isMatch = pat.id === recipientIdOrUsername || 
                      pat.username?.toLowerCase() === recipientIdOrUsername.toLowerCase() ||
                      pat.name?.toLowerCase() === recipientName.toLowerCase();
      if (isMatch) {
         return {
           ...pat,
           earningsGenerated: Number((pat.earningsGenerated + euroCost).toFixed(2))
         };
      }
      return pat;
    });

    const foundInPatrocinados = patrocinadosList.some(pat => 
      pat.id === recipientIdOrUsername || 
      pat.username?.toLowerCase() === recipientIdOrUsername.toLowerCase() ||
      pat.name?.toLowerCase() === recipientName.toLowerCase()
    );

    if (!foundInPatrocinados) {
      const matchedModel = models.find(m => 
        m.id === recipientIdOrUsername || 
        m.username?.toLowerCase() === recipientIdOrUsername.toLowerCase() ||
        m.name?.toLowerCase() === recipientName.toLowerCase()
      );
      if (matchedModel) {
        const newPat: Patrocinado = {
          id: `pat-${Date.now()}`,
          name: matchedModel.name,
          username: matchedModel.username,
          avatar: matchedModel.avatar,
          role: 'model',
          registeredAt: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }),
          earningsGenerated: euroCost,
          status: 'active'
        };
        nextPatrocinados = [newPat, ...nextPatrocinados];
      }
    }

    setPatrocinadosList(nextPatrocinados);

    // 3. Specifically if recipient matches Isabella Dubois
    if (
      recipientName.toLowerCase().includes('isabella') || 
      recipientIdOrUsername.toLowerCase().includes('isabella') || 
      recipientIdOrUsername.toLowerCase().includes('dubois')
    ) {
      const savedIsabella = localStorage.getItem('isabella_dubois_portfolio_finanzas');
      const currentVal = savedIsabella ? parseFloat(savedIsabella) : 58900.00;
      const nextVal = Number((currentVal + euroCost).toFixed(2));
      localStorage.setItem('isabella_dubois_portfolio_finanzas', nextVal.toString());
    }

    // 4. Save changes to localStorage immediately to persist state
    try {
      localStorage.setItem('casting_live_coins_qty', Math.floor(nextBalance).toString());
      localStorage.setItem('coll_current_user', JSON.stringify(actualUserProfile));
    } catch {}
    saveStateToLocalStorage(
      models, 
      actualUserProfile, 
      projects, 
      sessions, 
      messages, 
      nextMovements, 
      historyWonLog, 
      friendsList, 
      nextPatrocinados
    );

    // Dispatch sync events for all listening components
    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: actualUserProfile }));
    window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { newBalance: nextBalance } }));
    window.dispatchEvent(new CustomEvent('movements-updated', { detail: nextMovements }));
    window.dispatchEvent(new Event('storage'));
    return true;
  };

  const handleSaveProfileChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    if (!editLastName || !editInstagram || !editTikTok || !editDireccion || !editTelefono || !editEmail) {
      alert("Por favor, rellene todos los campos. Todos son obligatorios.");
      return;
    }
    
    const updatedProfile: UserSessionProfile = {
      ...userProfile,
      avatar: editAvatar || userProfile.avatar,
      banner: editBanner || userProfile.banner,
      lastName: editLastName,
      instagram: editInstagram,
      tiktok: editTikTok,
      bio: editBio,
      direccion: editDireccion,
      telefono: editTelefono,
      email: editEmail,
      shareDireccion: editShareDireccion,
      shareTelefono: editShareTelefono,
      shareEmail: editShareEmail
    };
    
    setUserProfile(updatedProfile);
    setIsEditingProfile(false);
    
    let nextModels = models;
    if (userProfile.role === 'model') {
      nextModels = models.map(m => {
        if (m.id === userProfile.id) {
          return {
            ...m,
            name: `${userProfile.name} ${editLastName}`.trim(),
            avatar: editAvatar || m.avatar,
            banner: editBanner || m.banner,
            bio: editBio || m.bio,
            socials: {
              ...m.socials,
              instagram: editInstagram,
              tiktok: editTikTok
            }
          };
        }
        return m;
      });
      setModels(nextModels);
    }
    
    saveStateToLocalStorage(nextModels, updatedProfile, projects, sessions, messages, movements);
    alert('✨ ¡Perfil actualizado con éxito!');
  };

  const handleGiftFriend = (friendId: string, name: string) => {
    if (!userProfile) return;
    if (userProfile.balance < 10) {
      alert('❌ Saldo insuficiente para enviar un regalo de €10.');
      return;
    }
    
    const updatedProfile: UserSessionProfile = {
      ...userProfile,
      balance: Number((userProfile.balance - 10).toFixed(2)),
      totalInvested: userProfile.totalInvested + 10
    };
    userProfileRef.current = updatedProfile;
    setUserProfile(updatedProfile);
    void pushWalletBalanceToServer({
      id: updatedProfile.id,
      username: updatedProfile.username,
      email: updatedProfile.email,
      name: updatedProfile.name,
      balance: updatedProfile.balance,
      delta: -10,
      reason: `Regalo enviado a amigo: ${name}`
    });
    
    const newMov: FinancialMovement = {
      id: `mov-gift-${Date.now()}`,
      userId: userProfile.id,
      type: 'withdrawal',
      amount: 10,
      date: new Date().toISOString(),
      description: `Regalo enviado a amigo: ${name}`
    };
    const nextMovements = [newMov, ...movements];
    setMovements(nextMovements);
    
    alert(`🎁 ¡Regalo de €10.00 enviado con éxito a ${name}! Se ha descontado de tu balance.`);
    
    saveStateToLocalStorage(models, updatedProfile, projects, sessions, messages, nextMovements);
  };

  const handleDeleteFriend = (friendId: string, _name: string) => {
    const nextFriends = friendsList.filter(f => f.id !== friendId && f.username !== friendId);
    setFriendsList(nextFriends);
    saveFriendsToStorage(nextFriends);
    saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, nextFriends);
  };

  const handleCreateFriend = (model: ModelProfile) => {
    if (friendsList.some(f => f.username === model.username)) {
      return;
    }
    const newFriend = {
      id: `friend-${Date.now()}`,
      name: model.name,
      username: model.username,
      avatar: model.avatar,
      role: 'model',
      bio: model.bio || 'Modelo en Fashion Finances',
      online: Math.random() > 0.4,
      addedMe: false
    };
    const nextFriends = [...friendsList, newFriend];
    setFriendsList(nextFriends);
    saveFriendsToStorage(nextFriends);
    saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, nextFriends);
  };

  const handleToggleFollow = (model: ModelProfile) => {
    const isFollowing = followingList.some(f => f.username === model.username);
    if (isFollowing) {
      const nextFollowing = followingList.filter(f => f.username !== model.username);
      setFollowingList(nextFollowing);
      saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, patrocinadosList, followersList, nextFollowing);
      window.dispatchEvent(new CustomEvent('sync-following-list', { detail: nextFollowing }));
    } else {
      const newFollowing = {
        id: model.id,
        name: model.name,
        username: model.username,
        avatar: model.avatar,
        role: 'model',
        bio: model.bio || '',
        online: model.isOnline !== false
      };
      const nextFollowing = [...followingList, newFollowing];
      setFollowingList(nextFollowing);
      saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, patrocinadosList, followersList, nextFollowing);
      window.dispatchEvent(new CustomEvent('sync-following-list', { detail: nextFollowing }));
    }
  };

  const handleFollowFromFollowers = (follower: any) => {
    if (followingList.some(f => f.username === follower.username)) {
      return;
    }
    const newFollowing = {
      id: follower.id,
      name: follower.name,
      username: follower.username,
      avatar: follower.avatar,
      role: follower.role || 'model',
      bio: follower.bio || '',
      online: follower.online !== false
    };
    const nextFollowing = [...followingList, newFollowing];
    setFollowingList(nextFollowing);
    saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, patrocinadosList, followersList, nextFollowing);
    window.dispatchEvent(new CustomEvent('sync-following-list', { detail: nextFollowing }));
  };

  const handleUnfollow = (followedId: string, _name: string) => {
    const nextFollowing = followingList.filter(f => f.id !== followedId && f.username !== followedId);
    setFollowingList(nextFollowing);
    saveStateToLocalStorage(models, userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, patrocinadosList, followersList, nextFollowing);
    window.dispatchEvent(new CustomEvent('sync-following-list', { detail: nextFollowing }));
  };

  const handleMessageFriend = (friendUsername: string) => {
    setPreviousTab(activeTab);
    localStorage.setItem('previous_tab_before_chat', activeTab);
    const foundModel = models.find(m => m.username === friendUsername);
    if (foundModel) {
      setActiveChatTargetId(foundModel.id);
      setActiveTabTab('chat');
      setShowFriendsModal(false);
    } else {
      alert(`💬 Abriendo chat con @${friendUsername}... (puedes enviar mensajes desde la sección de Chat)`);
      setActiveTabTab('chat');
      setShowFriendsModal(false);
    }
  };

  const handleUpdateModelsGlobal = (nextModels: ModelProfile[]) => {
    const activeProfile = userProfileRef.current;
    if (!activeProfile) return;
    modelsRef.current = nextModels;
    setModels(nextModels);
    saveStateToLocalStorage(
      nextModels,
      activeProfile,
      projectsRef.current,
      sessionsRef.current,
      messages,
      movementsRef.current,
      historyWonLogRef.current
    );
  };

  const handleAddMovement = (newMov: FinancialMovement) => {
    const activeProfile = userProfileRef.current;
    if (!activeProfile) return;
    const rawMov = newMov as any;
    const normalizedMov: FinancialMovement = {
      ...newMov,
      userId: newMov.userId || activeProfile.id,
      date: newMov.date || rawMov.timestamp || new Date().toISOString()
    };
    const nextMovs = [normalizedMov, ...movementsRef.current];
    movementsRef.current = nextMovs;
    setMovements(nextMovs);
    saveStateToLocalStorage(
      modelsRef.current,
      activeProfile,
      projectsRef.current,
      sessionsRef.current,
      messages,
      nextMovs,
      historyWonLogRef.current
    );
  };

  const handleAddSystemHistory = (completedSess: InvestmentSession, won: boolean, totalPrize: number) => {
    const activeProfile = userProfileRef.current;
    if (!activeProfile) return;
    const currentProjects = projectsRef.current;
    let nextHistory = historyWonLogRef.current;
    if (won) {
      const cleanMyName = (activeProfile.name || '').replace(' (Tú)', '').trim().toLowerCase();
      const userPart = completedSess.participants?.find(p => {
        const cleanPartName = (p.name || '').replace(' (Tú)', '').trim().toLowerCase();
        return (
          p.userId === activeProfile.id ||
          (p as any).isSelf === true ||
          (cleanMyName && cleanPartName === cleanMyName)
        );
      });
      const storedProjId = typeof window !== 'undefined' ? localStorage.getItem('finanzas_user_project_id') : null;
      const storedProjTitle = typeof window !== 'undefined' ? localStorage.getItem('finanzas_user_project_title') : null;
      const partProjTitle = (userPart as any)?.projectTitle || storedProjTitle;

      const matchedProj =
        (userPart?.projectId ? currentProjects.find(pr => pr.id === userPart.projectId) : undefined) ||
        (storedProjId ? currentProjects.find(pr => pr.id === storedProjId) : undefined) ||
        (partProjTitle ? currentProjects.find(pr => pr.title.trim().toLowerCase() === partProjTitle.trim().toLowerCase()) : undefined) ||
        currentProjects[0];

      const participantsList = completedSess.participants || [];
      const maxVotes = Math.max(...participantsList.map(p => p.votesReceived || 0), 0);
      const winnerParts = participantsList.filter(p => (p.votesReceived || 0) === maxVotes && maxVotes > 0);
      const coWinners = winnerParts.filter(w => {
        const cleanWName = (w.name || '').replace(' (Tú)', '').trim().toLowerCase();
        return w.userId !== userPart?.userId && cleanWName !== cleanMyName;
      });

      const entryId = completedSess.id && !nextHistory.some(h => h.id === completedSess.id)
        ? completedSess.id
        : `${completedSess.id || 'round'}-${Date.now()}`;

      const newRecord: HistoryWonRecord = {
        id: entryId,
        title: completedSess.title,
        prize: Number(totalPrize.toFixed(2)),
        date: new Date().toISOString(),
        projectId: matchedProj?.id || userPart?.projectId || 'proj-1',
        projectName: matchedProj?.title || partProjTitle || 'Eco-Fashion Runway',
        votesReceived: userPart?.votesReceived ?? maxVotes,
        coWinnersCount: coWinners.length,
        coWinnersNames: coWinners.map(c => (c.name || '').replace(' (Tú)', '').trim()),
        totalWinnersCount: Math.max(1, winnerParts.length)
      };

      nextHistory = [newRecord, ...nextHistory];
      historyWonLogRef.current = nextHistory;
      setHistoryWonLog(nextHistory);
    }
    saveStateToLocalStorage(
      modelsRef.current,
      activeProfile,
      currentProjects,
      sessionsRef.current,
      messages,
      movementsRef.current,
      nextHistory
    );

    // Sync completed round to backend archive for Admin round history view
    try {
      const allParts = completedSess.participants || [];
      const topVotes = Math.max(...allParts.map(p => p.votesReceived || 0), 0);
      const topWinners = allParts.filter(p => (p.votesReceived || 0) === topVotes && topVotes > 0);
      const primaryWinner = topWinners[0] || allParts[0];
      const fee = Number(completedSess.entryFee) || 10;
      const pCount = allParts.length || 10;
      const totalVotesCast = allParts.reduce((acc, p) => acc + (p.votesReceived || 0), 0) || pCount;
      fetch('/api/rounds/completed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roundTitle: completedSess.title,
          entryFee: fee,
          participantsCount: pCount,
          maxParticipants: 10,
          totalPool: fee * pCount,
          winnerPrize: totalPrize > 0 ? Number(totalPrize.toFixed(2)) : Number((fee * pCount * 0.8).toFixed(2)),
          winnerName: (primaryWinner?.name || activeProfile.name || 'Ganador').replace(' (Tú)', '').trim(),
          winnerUsername: (primaryWinner?.name || activeProfile.username || 'ganador').replace(' (Tú)', '').trim().toLowerCase().replace(/[^a-z0-9_]/g, ''),
          winnerAvatar: primaryWinner?.avatar || activeProfile.avatar,
          winningProject: (primaryWinner as any)?.projectTitle || currentProjects[0]?.title || 'Proyecto Ganador',
          votesReceived: topVotes,
          totalVotesCast,
          sponsorName: activeProfile.patrocinador || 'Adriana Lima',
          isTie: topWinners.length > 1,
          coWinners: topWinners.slice(1).map(w => (w.name || '').replace(' (Tú)', '').trim()),
          participants: allParts.map(p => ({
            name: (p.name || 'Participante').replace(' (Tú)', '').trim(),
            username: (p.name || 'user').replace(' (Tú)', '').trim().toLowerCase().replace(/[^a-z0-9_]/g, ''),
            projectTitle: (p as any).projectTitle || 'Proyecto de Moda',
            votes: p.votesReceived || 0,
            isWinner: (p.votesReceived || 0) === topVotes && topVotes > 0
          }))
        })
      }).catch(() => {});
    } catch (_) {}
  };

  // 1-1 Chat Sender Engine
  const handleSendMessage = (newMsg: ChatMessage) => {
    if (!userProfile) return;
    if (userProfile.role === 'visitor') {
      return;
    }
    if (newMsg.senderId === userProfile.id) {
      const activeRestriction = getActiveChatRestrictionForUser({
        id: userProfile.id,
        username: userProfile.username
      });
      if (activeRestriction) {
        return;
      }
    }
    setMessages((prevMsgs) => {
      const nextMsgs = [...prevMsgs, newMsg];
      saveStateToLocalStorage(models, userProfile, projects, sessions, nextMsgs, movements);
      syncAppChatToServer({ messages: nextMsgs, models, currentUser: userProfile }).catch(() => {});
      return nextMsgs;
    });
  };

  // Like a Model photo - Increments overall totalLikes and shifts leaderboard
  const handleLikePhoto = (modelId: string, e?: React.MouseEvent) => {
    if (!userProfile) return;
    const nextModels = models.map((m) => {
      if (m.id === modelId) {
        return {
          ...m,
          totalLikes: m.totalLikes + 1,
          followersCount: m.followersCount + 1
        };
      }
      return m;
    });

    // Re-sort models by totalLikes descending to maintain live leaderboard correctness
    const sortedModels = nextModels.sort((a, b) => b.totalLikes - a.totalLikes);
    setModels(sortedModels);
    saveStateToLocalStorage(sortedModels, userProfile, projects, sessions, messages, movements);

    // Trigger visual heart rain effect!
    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: { x: e?.clientX, y: e?.clientY }
    }));
  };

  // Choose / Change Sponsor written overlay
  const handleSelectSponsorDirect = (modelId: string) => {
    if (!userProfile) return;
    if (userProfile.role === 'visitor') {
      alert('⚠️ No puedes cambiar de patrocinador como visitante no registrado. Por favor, regístrate o inicia sesión.');
      return;
    }
    if (userProfile.id === modelId) {
      alert('No puedes auto-patrocinarte si eres el mismo modelo.');
      return;
    }

    // Decrement from old
    const prevSponsorId = userProfile.patrocinadorId;

    const nextModels = models.map((m) => {
      if (m.id === modelId) {
        return { ...m, referidosCount: m.referidosCount + 1 };
      }
      if (m.id === prevSponsorId) {
        return { ...m, referidosCount: Math.max(0, m.referidosCount - 1) };
      }
      return m;
    });

    const nextProfile = {
      ...userProfile,
      patrocinadorId: modelId
    };

    setUserProfile(nextProfile);
    setModels(nextModels);
    saveStateToLocalStorage(nextModels, nextProfile, projects, sessions, messages, movements);
    alert('🎉 ¡Patrocinador cambiado correctamente! Tu nuevo sponsor recibirá las ventajas por tu actividad comercial.');
  };

  // Sponsor modification request form callback
  const handleSponsorChangeRequested = (reason: string, targetSponsorId: string) => {
    handleSelectSponsorDirect(targetSponsorId);
  };

  const handlePatrocinateClickFromChat = (modelId: string) => {
    const matched = models.find(m => m.id === modelId);
    if (!matched) return;

    if (userProfile && userProfile.id && userProfile.role !== 'visitor') {
      if (userProfile.role === 'model') {
        alert('Eres una modelo. No puedes cambiar tu patrocinio.');
        return;
      }
      const confirmChange = window.confirm(`¿Quieres cambiar tu patrocinador oficial a ${matched.name}?`);
      if (confirmChange) {
        handleSelectSponsorDirect(modelId);
      }
    } else {
      setRegSponsorId(modelId);
      setSponsorSearchQuery(matched.name);
      setShowRegisterModal(true);
      alert(`Redirigiéndote al formulario de registro patrocinado por ${matched.name}. ¡Sponsor vinculado correctamente!`);
    }
  };

  // Add Project
  const handleAddProject = (newProject: ProjectData) => {
    const activeProfile = userProfileRef.current;
    if (!activeProfile) return;
    if (activeProfile.role === 'visitor') {
      alert('⚠️ No puedes registrar propuestas de proyecto como visitante no registrado. Por favor, crea una cuenta o inicia sesión.');
      return;
    }
    const nextProj = [newProject, ...projectsRef.current];
    projectsRef.current = nextProj;
    setProjects(nextProj);
    saveStateToLocalStorage(
      modelsRef.current,
      activeProfile,
      nextProj,
      sessionsRef.current,
      messages,
      movementsRef.current,
      historyWonLogRef.current
    );
  };

  const handleUpdateProjects = (nextProjects: ProjectData[]) => {
    const activeProfile = userProfileRef.current;
    projectsRef.current = nextProjects;
    setProjects(nextProjects);
    if (activeProfile) {
      saveStateToLocalStorage(
        modelsRef.current,
        activeProfile,
        nextProjects,
        sessionsRef.current,
        messages,
        movementsRef.current,
        historyWonLogRef.current
      );
    }
  };

  // Verify User identity toggler on profile/project section
  const handleVerifyUserToggle = () => {
    if (!userProfile) return;
    const nextProfile = {
      ...userProfile,
      verified: !userProfile.verified
    };
    setUserProfile(nextProfile);
    saveStateToLocalStorage(models, nextProfile, projects, sessions, messages, movements);
  };

  // Manage patrocinados helpers
  const handleAddPatrocinado = (newPat: Omit<Patrocinado, 'id'>) => {
    const newPatId = 'pat-' + Date.now();
    const freshPat: Patrocinado = {
      ...newPat,
      id: newPatId,
      referenceNumber: newPat.referenceNumber || generateNextReferenceNumber(newPatId, newPat.username),
    };
    const nextPatrocinados = [freshPat, ...patrocinadosList];
    const nextTotalCommissions = computePatrocinadosTotalCommissions(nextPatrocinados);
    const nextProfile: UserSessionProfile | null = userProfile
      ? { ...userProfile, totalCommissions: nextTotalCommissions }
      : null;
    setPatrocinadosList(nextPatrocinados);
    if (nextProfile) {
      userProfileRef.current = nextProfile;
      setUserProfile(nextProfile);
    }
    saveStateToLocalStorage(models, nextProfile || userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, nextPatrocinados);
    window.dispatchEvent(new CustomEvent(PATROCINADOS_UPDATED_EVENT, { detail: { patrocinados: nextPatrocinados } }));
  };

  const handleDeletePatrocinado = (id: string) => {
    const nextPatrocinados = patrocinadosList.filter(p => p.id !== id);
    const nextTotalCommissions = computePatrocinadosTotalCommissions(nextPatrocinados);
    const nextProfile: UserSessionProfile | null = userProfile
      ? { ...userProfile, totalCommissions: nextTotalCommissions }
      : null;
    setPatrocinadosList(nextPatrocinados);
    if (nextProfile) {
      userProfileRef.current = nextProfile;
      setUserProfile(nextProfile);
    }
    saveStateToLocalStorage(models, nextProfile || userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, nextPatrocinados);
    window.dispatchEvent(new CustomEvent(PATROCINADOS_UPDATED_EVENT, { detail: { patrocinados: nextPatrocinados } }));
  };

  const handleRecordPatrocinadoCommission = (patrocinadoId: string, amount: number, patrocinadoName: string) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const roundedAmount = Number(amount.toFixed(2));
    const nextPatrocinados = patrocinadosList.map(p =>
      p.id === patrocinadoId
        ? { ...p, earningsGenerated: Number(((Number(p.earningsGenerated) || 0) + roundedAmount).toFixed(2)) }
        : p
    );
    const nextTotalCommissions = computePatrocinadosTotalCommissions(nextPatrocinados);
    const activeProfile = userProfileRef.current || userProfile;
    const nextProfile: UserSessionProfile | null = activeProfile
      ? {
          ...activeProfile,
          balance: Number(((Number(activeProfile.balance) || 0) + roundedAmount).toFixed(2)),
          totalCommissions: nextTotalCommissions,
        }
      : null;
    setPatrocinadosList(nextPatrocinados);
    if (nextProfile) {
      userProfileRef.current = nextProfile;
      setUserProfile(nextProfile);
    }
    addMonthlyExtraIncome(roundedAmount);
    if (activeProfile) {
      handleAddMovement({
        id: `mov-pat-comm-${Date.now()}`,
        userId: activeProfile.id,
        type: 'commission',
        amount: roundedAmount,
        date: new Date().toISOString(),
        description: `🔗 Comisión de Patrocinador (10%) - ${patrocinadoName}`,
      });
    }
    saveStateToLocalStorage(models, nextProfile || userProfile!, projects, sessions, messages, movements, historyWonLog, friendsList, nextPatrocinados);
    window.dispatchEvent(new CustomEvent(PATROCINADOS_UPDATED_EVENT, { detail: { patrocinados: nextPatrocinados } }));
  };

  // Helper deposit funds simulator
  const handleAddFundsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeProfile = userProfileRef.current || userProfile;
    if (!activeProfile) return;
    const normalizedAmount = String(addFundsAmount).trim().replace(',', '.');
    const parsed = parseFloat(normalizedAmount);
    if (isNaN(parsed) || parsed <= 0) return;

    const currentBalance = Number(activeProfile.balance) || 0;
    const nextBalance = Number((currentBalance + parsed).toFixed(2));
    const nextProfile: UserSessionProfile = {
      ...activeProfile,
      balance: nextBalance
    };

    userProfileRef.current = nextProfile;
    setUserProfile(nextProfile);

    try {
      localStorage.setItem('coll_userProfile', JSON.stringify(nextProfile));
      localStorage.setItem('coll_current_user', JSON.stringify(nextProfile));
    } catch (err) {
      console.error('Failed to persist updated Backoffice balance:', err);
    }

    handleAddMovement({
      id: `mov-dep-${Date.now()}`,
      userId: activeProfile.id,
      type: 'deposit',
      amount: parsed,
      date: new Date().toISOString(),
      description: `📥 Fondos agregados mediante Backoffice simulado`
    });

    void pushWalletBalanceToServer({
      id: nextProfile.id,
      username: nextProfile.username,
      email: nextProfile.email,
      name: nextProfile.name,
      balance: nextBalance,
      delta: parsed,
      reason: 'Fondos agregados mediante Backoffice'
    });

    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: { balance: nextBalance } }));
    window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { balance: nextBalance } }));
    window.dispatchEvent(new Event('movements-updated'));

    setShowAddFundsModal(false);
    setAddFundsAmount('50');
  };

  // Reset finanzas active session start times on login/switch so presentations start fresh with participant 1 (Lucas)
  const resetFinanzasExpositionsOnLogin = () => {
    try {
      localStorage.removeItem('finanzas_active_session_start_sess-trabajadores-1');
      localStorage.removeItem('finanzas_active_session_start_sess-emprendedores-1');
      localStorage.removeItem('finanzas_active_session_start_sess-empresarios-1');
      localStorage.removeItem('finanzas_presentation_queue_v11');
      localStorage.removeItem('finanzas_presentation_queue_v10');
      localStorage.removeItem('finanzas_presentation_queue_v9');
    } catch (e) {}
  };

  // Switching profiles to allow testing Investor, Model, or Visitor dashboards!
  const switchDefaultPersona = (role: 'investor' | 'model' | 'visitor') => {
    resetFinanzasExpositionsOnLogin();
    setSelectedModelForExpandedView(null);
    setSelectedModelForView(null);
    setShowLandingView(false);
    if (role === 'investor') {
      const ernestoProfile: UserSessionProfile = {
        id: 'user-ernesto',
        name: 'Ernesto vs',
        username: 'ernestovs',
        referenceNumber: getOrAssignReferenceNumber('user-ernesto', 'ernestovs'),
        role: 'investor',
        patrocinadorId: models[0]?.id || 'topf-1',
        balance: 1500.00,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 0,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
        direccion: 'Paseo de la Castellana 120, Madrid',
        telefono: '+34 600 123 456',
        email: 'ernestovs@investcollect.com',
        shareDireccion: true,
        shareTelefono: true,
        shareEmail: true,
        verified: true,
        bankInfoProvided: false,
        registeredAt: '2026-05-31',
        bio: 'Inversor estratégico en proyectos y talentos de alta costura.'
      };

      setUserProfile(ernestoProfile);
      setEditAvatar(ernestoProfile.avatar || '');
      setEditBio(ernestoProfile.bio || '');
      setEditDireccion(ernestoProfile.direccion || '');
      setEditTelefono(ernestoProfile.telefono || '');
      setEditEmail(ernestoProfile.email || '');
      setEditShareDireccion(ernestoProfile.shareDireccion !== false);
      setEditShareTelefono(ernestoProfile.shareTelefono !== false);
      setEditShareEmail(ernestoProfile.shareEmail !== false);

      const ernestoFriends = ensureErnestoSimulatedFriends(ernestoProfile) || friendsList;
      setFriendsList(ernestoFriends);
      saveStateToLocalStorage(models, ernestoProfile, projects, sessions, messages, movements, historyWonLog, ernestoFriends);
      setActiveTabTab('profile');
      alert('Iniciada la cuenta de Ernesto vs (Inversor). Tienes 1500.00€ de saldo para unirte a mesas de inversión, apoyar al ranking y subir proyectos.');
    } else if (role === 'visitor') {
      // Create a guest / unregistered visitor profile that can browse everything without a registered account
      const visitorUser: UserSessionProfile = {
        id: 'user-visitor',
        name: 'Cliente Invitado (No Registrado)',
        username: 'anonymous_visitor',
        role: 'visitor',
        patrocinadorId: '', // No official sponsor yet
        balance: 0.00,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 0,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        shareDireccion: false,
        shareTelefono: false,
        shareEmail: false,
        verified: false,
        bankInfoProvided: false,
        registeredAt: '2026-06-02'
      };

      setUserProfile(visitorUser);
      setEditAvatar(visitorUser.avatar);
      setEditBio('Navegando de forma anónima');
      setEditDireccion('');
      setEditTelefono('');
      setEditEmail('');
      setEditShareDireccion(false);
      setEditShareTelefono(false);
      setEditShareEmail(false);

      saveStateToLocalStorage(models, visitorUser, projects, sessions, messages, movements);
      setActiveTabTab('home');
      alert('⚠️ Navegando como Visitante No Registrado. Puedes ver el ranking de modelos, las campañas de financiación y los vídeos en Casting Live, pero necesitarás registrarte para chatear, patrocinar o invertir.');
    } else {
      // Login as Model #1 (Adriana Lima)
      const targetModel = models.find(m => m.id === 'topf-1' || m.id === 'model-1') || models[0];
      const modelUser: UserSessionProfile = {
        id: targetModel.id,
        name: targetModel.name,
        username: targetModel.username,
        referenceNumber: getOrAssignReferenceNumber(targetModel.id, targetModel.username, targetModel.referenceNumber),
        role: 'model',
        patrocinadorId: 'topm-1', // Top male model sponsors her!
        balance: 1500.00,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 120.00,
        avatar: targetModel.avatar,
        shareDireccion: true,
        shareTelefono: true,
        shareEmail: true,
        verified: true,
        bankInfoProvided: true,
        registeredAt: '2026-05-20',
        gender: (targetModel as any).gender || 'female'
      };
      
      setUserProfile(modelUser);
      setEditAvatar(modelUser.avatar || '');
      setEditBio(modelUser.bio || '');
      setEditDireccion(modelUser.direccion || '');
      setEditTelefono(modelUser.telefono || '');
      setEditEmail(modelUser.email || '');
      setEditShareDireccion(modelUser.shareDireccion !== false);
      setEditShareTelefono(modelUser.shareTelefono !== false);
      setEditShareEmail(modelUser.shareEmail !== false);

      saveStateToLocalStorage(models, modelUser, projects, sessions, messages, movements);
      setActiveTabTab('profile');
      alert(`Sesión iniciada como ${targetModel.name} (Modelo #1). Accede a tu Perfil para subir fotos al feed o al Chat para comunicarte con tus patrocinados.`);
    }
  };

  // Switch context directly to the clicked model profile
  const handleSwitchToModelProfile = (model: ModelProfile) => {
    const matched = models.find(m => m.id === model.id) || 
                    models.find(m => m.username === model.username) || 
                    model;
    
    setSelectedModelForView(matched);
    setActiveTabTab('home');
  };

  // Handle click on model cards on BOTH ranking pages
  const handleRankingModelClick = (model: any) => {
    // Find the actual model in the models array
    const matched = models.find(m => m.id === model.id) || 
                    models.find(m => m.name === model.name) || 
                    models.find(m => m.username === model.username) || 
                    model;

    // Redirect to their user profile by setting selectedModelForView and switching tab to 'home'
    setSelectedModelForView(matched);
    setActiveTabTab('home');
  };

  // Submition register account trigger
  const handleRegisterNewAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regName || !regLastName || !regUsername || !regInstagram || !regTikTok || !regDireccion || !regCiudad || !regPassword || !regCodigoPostal || !regPais || !regTelefono || !regEmail) {
      setRegError("Por favor, rellene todos los campos obligatorios (incluyendo Ciudad, Contraseña, Código Postal y País).");
      return;
    }

    // Gmail Security Check: Ensure only valid Gmail architecture and ending with @gmail.com or @gmail is permitted
    const emailClean = regEmail.trim().toLowerCase();
    
    // Check if domain is gmail.com or gmail
    const endsWithGmail = emailClean.endsWith('@gmail.com') || emailClean.endsWith('@gmail');
    
    // Check characters: Gmail usernames only allow lowercase/uppercase alphanumeric chars (a-z, 0-9), periods (.), and can have '+'
    // Let's validate the username part of the Gmail address
    const emailParts = emailClean.split('@');
    const emailUser = emailParts[0];
    const isGmailUserValid = /^[a-z0-9.+]+$/.test(emailUser);

    if (!endsWithGmail) {
      setRegError("Solamente se permiten correos electrónicos con extensión @gmail (ej. usuario@gmail.com).");
      return;
    }

    if (!isGmailUserValid) {
      setRegError("El nombre del correo electrónico contiene caracteres no válidos para Gmail. Solo se permiten letras (a-z), números (0-9), puntos (.) y signos más (+).");
      return;
    }

    const matchedSponsor = findReferenceOwnerMatch(regSponsorId, models);
    const cleanedRegSponsor = regSponsorId.trim().replace(/^#/, '');
    const chosenSponsorId = matchedSponsor?.id || cleanedRegSponsor || models[0]?.id || 'model-1';

    const newId = generateNextUserId();
    const cleanRegUsername = regUsername.toLowerCase().replace(/[^a-z0-9_]/g, '') || regUsername.toLowerCase().replace(/[^a-z]/g, '');
    const newReferenceNumber = generateNextReferenceNumber(newId, cleanRegUsername);

    const newProfile: UserSessionProfile = {
      id: newId,
      name: regName,
      lastName: regLastName,
      username: cleanRegUsername,
      referenceNumber: newReferenceNumber,
      role: regRole,
      patrocinadorId: chosenSponsorId,
      balance: 0.00,
      totalEarnings: 0,
      totalInvested: 0,
      totalCommissions: 0,
      avatar: regRole === 'model' 
        ? (regGender === 'male' ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200' : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200')
        : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
      direccion: regDireccion,
      ciudad: regCiudad,
      contrasena: regPassword,
      codigoPostal: regCodigoPostal,
      pais: regPais,
      telefono: regTelefono,
      email: regEmail,
      instagram: regInstagram,
      tiktok: regTikTok,
      shareDireccion: true,
      shareTelefono: true,
      shareEmail: true,
      verified: true,
      bankInfoProvided: false,
      registeredAt: new Date().toISOString(),
      gender: regRole === 'model' ? regGender : undefined,
      isNewlyRegistered: true
    };

    try {
      const existingRegRaw = localStorage.getItem('coll_registered_users');
      const existingReg = existingRegRaw ? JSON.parse(existingRegRaw) : [];
      const updatedReg = Array.isArray(existingReg) ? [newProfile, ...existingReg.filter((u: any) => u.username !== newProfile.username)] : [newProfile];
      localStorage.setItem('coll_registered_users', JSON.stringify(updatedReg));
    } catch {}

    // Sync newly registered account immediately to Admin backend & record registration IP
    syncAllAppUsersToServer({ models, currentUser: newProfile }).catch(() => {});
    recordUserIpOnServer({
      userId: newProfile.id,
      username: newProfile.username,
      email: newProfile.email,
      name: newProfile.name,
      role: newProfile.role,
      eventType: 'register',
    }).catch(() => {});

    // If new model is created, append them to models array to let them compete!
    let nextModels = models;
    let nextRankings = { ...top100Rankings };

    if (regRole === 'model') {
      const freshModel: ModelProfile = {
        id: newId,
        name: `${regName} ${regLastName}`,
        username: cleanRegUsername,
        role: 'model',
        referenceNumber: newReferenceNumber,
        avatar: regGender === 'male' 
          ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=600'
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
        bio: 'Nuevo/a modelo en Fashion Finances. ¡Sponsor de afiliación estratégico disponible!',
        totalLikes: 0,
        followersCount: 0,
        photos: [
          regGender === 'male' 
            ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=600'
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=600'
        ],
        referidosCount: 0,
        socials: { 
          instagram: regInstagram.startsWith('@') ? regInstagram : `@${regInstagram}`,
          tiktok: regTikTok.startsWith('@') ? regTikTok : `@${regTikTok}`,
          instagramFollowers: 0,
          tiktokFollowers: 0
        },
        gender: regGender
      };
      nextModels = [...models, freshModel].sort((a,b) => b.totalLikes - a.totalLikes);

      // Create a RankingModel variant
      const freshRankingModel: RankingModel = {
        ...freshModel,
        gender: regGender,
        statusText: 'Activo'
      };

      if (regGender === 'male') {
        nextRankings.males = [freshRankingModel, ...nextRankings.males].sort((a,b) => b.totalLikes - a.totalLikes);
      } else {
        nextRankings.females = [freshRankingModel, ...nextRankings.females].sort((a,b) => b.totalLikes - a.totalLikes);
      }
    }

    // Update sponsor's referidosCount state
    nextModels = nextModels.map(m => {
      const mRef = getOrAssignReferenceNumber(m.id, m.username, m.referenceNumber);
      if (m.id === chosenSponsorId || (matchedSponsor && mRef === matchedSponsor.referenceNumber)) {
        return { ...m, referidosCount: m.referidosCount + 1 };
      }
      return m;
    });

    // Record the referred signup into sponsor's patrocinados & persistent referral log
    const newPatrocinadoEntry: Patrocinado = {
      id: newId,
      name: `${regName.trim()} ${regLastName.trim()}`.trim(),
      username: cleanRegUsername,
      referenceNumber: newReferenceNumber,
      avatar: newProfile.avatar,
      role: regRole,
      registeredAt: new Date().toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      earningsGenerated: 0,
      status: 'active',
      address: regDireccion,
      phone: regTelefono,
      email: regEmail,
      sponsorId: chosenSponsorId,
    };

    try {
      const logRaw = localStorage.getItem('ff_referred_signups_v1');
      const logParsed = logRaw ? JSON.parse(logRaw) : [];
      const nextLog = Array.isArray(logParsed)
        ? [
            {
              ...newPatrocinadoEntry,
              sponsorRef: matchedSponsor?.referenceNumber || cleanedRegSponsor,
              createdAt: Date.now(),
            },
            ...logParsed.filter((item: any) => item?.username !== cleanRegUsername),
          ]
        : [
            {
              ...newPatrocinadoEntry,
              sponsorRef: matchedSponsor?.referenceNumber || cleanedRegSponsor,
              createdAt: Date.now(),
            },
          ];
      localStorage.setItem('ff_referred_signups_v1', JSON.stringify(nextLog));
    } catch {}

    // If current session matches the sponsor (or adding to local patrocinados list), sync immediately
    try {
      const activeProf = userProfileRef.current;
      const activeRef = activeProf
        ? getOrAssignReferenceNumber(activeProf.id, activeProf.username, activeProf.referenceNumber)
        : null;
      const isCurrentUserSponsor =
        !activeProf ||
        activeProf.id === chosenSponsorId ||
        (activeProf.username && matchedSponsor?.username && activeProf.username.toLowerCase() === matchedSponsor.username.toLowerCase()) ||
        (activeRef && (activeRef === matchedSponsor?.referenceNumber || activeRef === cleanedRegSponsor));

      if (isCurrentUserSponsor) {
        const storedPat = readStoredPatrocinados();
        const nextPatList = [
          newPatrocinadoEntry,
          ...storedPat.filter((p) => p.id !== newId && p.username !== cleanRegUsername),
        ];
        localStorage.setItem('coll_patrocinados', JSON.stringify(nextPatList));
        setPatrocinadosList(nextPatList);
        window.dispatchEvent(new CustomEvent(PATROCINADOS_UPDATED_EVENT, { detail: { patrocinados: nextPatList } }));
      }
    } catch {}

    // Notify sponsor about their newly registered referral
    if (matchedSponsor || cleanedRegSponsor) {
      pushAppNotification({
        id: `notif-ref-signup-${Date.now()}`,
        category: 'comisiones',
        title: '🎉 ¡Nuevo referido registrado con tu enlace!',
        message: `${newPatrocinadoEntry.name} (@${cleanRegUsername}, Ref #${newReferenceNumber}) se ha registrado usando tu invitación de patrocinador.`,
        avatar: newProfile.avatar,
        timestamp: Date.now(),
        read: false,
        icon: '🤝',
        actionLabel: 'Ver Patrocinados',
        targetTab: 'patrocinados',
        recipientId: chosenSponsorId,
        recipientUsername: matchedSponsor?.username,
      });
    }

    const nextProjects: ProjectData[] = [];

    // Store into pending states to show the welcome email with magic access button
    setPendingWelcomeProfile(newProfile);
    setPendingWelcomeModels(nextModels);
    setPendingWelcomeProjects(nextProjects);
    setPendingWelcomeRankings(nextRankings);

    setRegName('');
    setRegLastName('');
    setRegUsername('');
    setRegInstagram('');
    setRegTikTok('');
    setRegSponsorId('');
    setRegGender('female');
    setRegDireccion('');
    setRegCiudad('');
    setRegPassword('');
    setRegCodigoPostal('');
    setRegPais('');
    setRegTelefono('');
    setRegEmail('');
    setRegError(null);
    setIsReferralInvite(false);
    try {
      sessionStorage.removeItem('ff_pending_referral_sponsor');
    } catch {}

    setShowRegisterModal(false);
    setShowWelcomeEmailModal(true);
  };

  // Login handler submitting username search or simulation login profile builder
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginSecurityError(null);

    const throttle = checkClientLoginThrottle();
    if (throttle.blocked) {
      setLoginSecurityError(
        `Acceso bloqueado temporalmente por demasiados intentos fallidos. Inténtalo de nuevo en ${throttle.retryAfterSec} segundos.`
      );
      return;
    }

    if (containsSuspiciousInjection(loginUsername) || containsSuspiciousInjection(loginPassword)) {
      const bf = recordClientLoginFailure();
      setLoginSecurityError(
        bf.locked
          ? `Entrada bloqueada por seguridad. Acceso suspendido temporalmente durante ${bf.retryAfterSec} segundos.`
          : 'Caracteres o patrones no permitidos detectados en las credenciales.'
      );
      return;
    }

    resetFinanzasExpositionsOnLogin();
    if (!loginUsername.trim()) {
      recordClientLoginFailure();
      setLoginSecurityError('Introduce un nombre de usuario válido.');
      return;
    }
    const cleanUsername = loginUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!cleanUsername) {
      recordClientLoginFailure();
      setLoginSecurityError('El nombre de usuario solo puede contener letras, números y guiones bajos.');
      return;
    }

    // Check previously registered users in localStorage first
    try {
      const existingRegRaw = localStorage.getItem('coll_registered_users');
      if (existingRegRaw) {
        const existingReg = JSON.parse(existingRegRaw);
        if (Array.isArray(existingReg)) {
          const matchedRegUser = existingReg.find(
            (u: UserSessionProfile) => u.username?.toLowerCase() === cleanUsername
          );
          if (matchedRegUser) {
            resetClientLoginThrottle();
            const serverBalRes = await fetchAuthoritativeUserBalance({
              id: matchedRegUser.id,
              username: matchedRegUser.username,
              email: matchedRegUser.email
            });
            const hydratedUser: UserSessionProfile = {
              ...matchedRegUser,
              balance:
                serverBalRes?.found && serverBalRes.user
                  ? Number(serverBalRes.user.balance)
                  : matchedRegUser.balance,
              referenceNumber: getOrAssignReferenceNumber(
                matchedRegUser.id,
                matchedRegUser.username,
                matchedRegUser.referenceNumber
              ),
            };
            userProfileRef.current = hydratedUser;
            setUserProfile(hydratedUser);
            setEditAvatar(hydratedUser.avatar || '');
            setEditBio(hydratedUser.bio || '');
            setEditDireccion(hydratedUser.direccion || '');
            setEditTelefono(hydratedUser.telefono || '');
            setEditEmail(hydratedUser.email || '');
            setEditShareDireccion(hydratedUser.shareDireccion !== false);
            setEditShareTelefono(hydratedUser.shareTelefono !== false);
            setEditShareEmail(hydratedUser.shareEmail !== false);
            saveStateToLocalStorage(models, hydratedUser, projects, sessions, messages, movements);
            recordUserIpOnServer({
              userId: hydratedUser.id,
              username: hydratedUser.username,
              email: hydratedUser.email,
              name: hydratedUser.name,
              role: hydratedUser.role,
              eventType: 'login',
            }).catch(() => {});
            setActiveTabTab('profile');
            setShowLoginModal(false);
            setLoginUsername('');
            setLoginPassword('');
            alert(`🔑 Sesión iniciada con éxito como @${hydratedUser.username} (Ref: #${hydratedUser.referenceNumber})`);
            return;
          }
        }
      }
    } catch {}

    // Check admin credentials against server-side brute-force & CSRF protected endpoint
    if (cleanUsername === 'admin' || cleanUsername === 'administrador') {
      try {
        const authRes = await secureFetch('/api/admin/auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: 'admin',
            password: loginPassword,
          }),
        });
        const authData = await authRes.json().catch(() => null);
        if (!authRes.ok || !authData?.success) {
          const bf = recordClientLoginFailure();
          setLoginSecurityError(
            authData?.error ||
              (bf.locked
                ? `Demasiados intentos fallidos. Espera ${bf.retryAfterSec} segundos.`
                : 'Credenciales de administrador inválidas.')
          );
          return;
        }
      } catch {
        setLoginSecurityError('No se pudo verificar el acceso administrativo con el servidor.');
        return;
      }

      resetClientLoginThrottle();
      const adminUser: UserSessionProfile = {
        id: 'usr-admin-001',
        name: 'Super Admin',
        username: 'admin',
        referenceNumber: getOrAssignReferenceNumber('usr-admin-001', 'admin'),
        role: 'admin',
        patrocinadorId: 'model-1',
        balance: 50000.00,
        totalEarnings: 15200.00,
        totalInvested: 10000.00,
        totalCommissions: 4500.00,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        verified: true,
        bankInfoProvided: true,
        registeredAt: '2025-01-10',
        bio: 'Superadministrador con privilegios de gestión de plataforma, auditoría y control de fondos.'
      };
      setUserProfile(adminUser);
      saveStateToLocalStorage(models, adminUser, projects, sessions, messages, movements);
      recordUserIpOnServer({
        userId: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        name: adminUser.name,
        role: adminUser.role,
        eventType: 'login',
      }).catch(() => {});
      setShowLoginModal(false);
      setLoginUsername('');
      setLoginPassword('');
      setActiveTabTab('admin');
      alert('🔑 Sesión iniciada con éxito como Administrador. Accediendo al Panel de Control...');
      return;
    }

    resetClientLoginThrottle();

    // Check default Ernesto investor
    if (cleanUsername === 'ernesto' || cleanUsername === 'ernestovs') {
      switchDefaultPersona('investor');
      setShowLoginModal(false);
      setLoginUsername('');
      setLoginPassword('');
      return;
    }

    // Check models list (also matching base handles such as adrianalima -> adrianalima_w1)
    const cleanBase = cleanUsername.replace(/_[wm]\d+$/i, '');
    const foundModel = models.find(m => {
      const mUser = (m.username || '').toLowerCase();
      const mBase = mUser.replace(/_[wm]\d+$/i, '');
      return mUser === cleanUsername || (cleanBase.length >= 5 && mBase === cleanBase);
    });
    if (foundModel) {
      const modelUser: UserSessionProfile = {
        id: foundModel.id,
        name: foundModel.name,
        username: foundModel.username,
        referenceNumber: getOrAssignReferenceNumber(foundModel.id, foundModel.username, foundModel.referenceNumber),
        role: 'model',
        patrocinadorId: 'model-2',
        balance: 1500.00,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 120.00,
        avatar: foundModel.avatar,
        shareDireccion: true,
        shareTelefono: true,
        shareEmail: true,
        verified: true,
        bankInfoProvided: true,
        registeredAt: '2026-05-20',
        bio: foundModel.bio || '',
        gender: (foundModel as any).gender || 'female'
      };
      
      setUserProfile(modelUser);
      setEditAvatar(modelUser.avatar || '');
      setEditBio(modelUser.bio || '');
      setEditDireccion(modelUser.direccion || '');
      setEditTelefono(modelUser.telefono || '');
      setEditEmail(modelUser.email || '');
      setEditShareDireccion(modelUser.shareDireccion !== false);
      setEditShareTelefono(modelUser.shareTelefono !== false);
      setEditShareEmail(modelUser.shareEmail !== false);
      saveStateToLocalStorage(models, modelUser, projects, sessions, messages, movements);
      recordUserIpOnServer({
        userId: modelUser.id,
        username: modelUser.username,
        email: modelUser.email,
        name: modelUser.name,
        role: modelUser.role,
        eventType: 'login',
      }).catch(() => {});
      setActiveTabTab('profile');
      setShowLoginModal(false);
      setLoginUsername('');
      setLoginPassword('');
      alert(`🔑 Sesión iniciada con éxito como @${foundModel.username} (${foundModel.name})`);
      return;
    }

    // Otherwise create/simulate a customized Investor profile with this custom username
    // Sync authoritative balance from server DB if this username (or canonical alias like @marcos <-> @marcos_inv) already exists
    const serverAccount = await fetchAuthoritativeUserBalance({ username: cleanUsername });
    const syncedServerBalance =
      serverAccount?.found && serverAccount.user
        ? Number(serverAccount.user.balance)
        : 0.00;
    const fallbackLoginId = generateNextUserId();
    const fallbackProfile: UserSessionProfile = {
      id: fallbackLoginId,
      name: cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1),
      username: cleanUsername,
      referenceNumber: getOrAssignReferenceNumber(fallbackLoginId, cleanUsername),
      role: 'investor',
      patrocinadorId: models[0]?.id || 'model-1',
      balance: syncedServerBalance,
      totalEarnings: 0,
      totalInvested: 0,
      totalCommissions: 0,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
      shareDireccion: true,
      shareTelefono: true,
      shareEmail: true,
      verified: true,
      bankInfoProvided: false,
      registeredAt: new Date().toISOString(),
      bio: `Inversor registrado en la red Fashion Finances con usuario de simulación @${cleanUsername}.`,
      isNewlyRegistered: true
    };

    try {
      const existingRegRaw = localStorage.getItem('coll_registered_users');
      const existingReg = existingRegRaw ? JSON.parse(existingRegRaw) : [];
      const regList = Array.isArray(existingReg) ? existingReg : [];
      if (!regList.some((u: any) => u && String(u.username || '').toLowerCase() === cleanUsername)) {
        localStorage.setItem('coll_registered_users', JSON.stringify([fallbackProfile, ...regList]));
      }
    } catch {}

    resetSocialAndActivityCountersForNewUser();
    userProfileRef.current = fallbackProfile;
    setUserProfile(fallbackProfile);
    setEditAvatar(fallbackProfile.avatar || '');
    setEditBio(fallbackProfile.bio || '');
    setEditDireccion(fallbackProfile.direccion || '');
    setEditTelefono(fallbackProfile.telefono || '');
    setEditEmail(fallbackProfile.email || '');
    setEditShareDireccion(fallbackProfile.shareDireccion !== false);
    setEditShareTelefono(fallbackProfile.shareTelefono !== false);
    setEditShareEmail(fallbackProfile.shareEmail !== false);
    saveStateToLocalStorage(models, fallbackProfile, [], sessions, messages, [], historyWonLog, [], [], [], []);
    syncAllAppUsersToServer({ models, currentUser: fallbackProfile }).catch(() => {});
    recordUserIpOnServer({
      userId: fallbackProfile.id,
      username: fallbackProfile.username,
      email: fallbackProfile.email,
      name: fallbackProfile.name,
      role: fallbackProfile.role,
      eventType: serverAccount?.found ? 'login' : 'register',
    }).catch(() => {});
    sendWelcomeNotificationForNewUser(fallbackProfile);
    setActiveTabTab('profile');
    setShowLoginModal(false);
    setLoginUsername('');
    setLoginPassword('');
    alert(`🔑 Sesión iniciada con éxito como Inversor nuevo bajo el usuario @${cleanUsername} (Ref: #${fallbackProfile.referenceNumber})`);
  };

  const handleSocialAuthSuccess = async ({ user, providerId }: SocialAuthResult) => {
    resetFinanzasExpositionsOnLogin();
    const providerLabel = providerId === 'google.com' ? 'Google' : 'Apple';
    const rawEmail = (user.email || '').trim().toLowerCase();
    const emailLocalPart = rawEmail ? rawEmail.split('@')[0] : '';
    const baseUsername = (emailLocalPart || user.displayName || `user_${user.uid.slice(0, 6)}`)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 32) || `user_${user.uid.slice(0, 6)}`;

    let matchedProfile: UserSessionProfile | null = null;
    try {
      const existingRegRaw = localStorage.getItem('coll_registered_users');
      if (existingRegRaw) {
        const existingReg = JSON.parse(existingRegRaw);
        if (Array.isArray(existingReg)) {
          matchedProfile =
            existingReg.find(
              (u: UserSessionProfile) =>
                u.id === user.uid ||
                (rawEmail && u.email?.toLowerCase() === rawEmail) ||
                u.username?.toLowerCase() === baseUsername
            ) || null;
        }
      }
    } catch (_) {}

    const resolvedProfile: UserSessionProfile = matchedProfile
      ? {
          ...matchedProfile,
          name: matchedProfile.name || user.displayName || baseUsername,
          email: matchedProfile.email || user.email || undefined,
          avatar: matchedProfile.avatar || user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
          referenceNumber: getOrAssignReferenceNumber(
            matchedProfile.id,
            matchedProfile.username,
            matchedProfile.referenceNumber
          ),
        }
      : {
          id: user.uid,
          name: user.displayName || baseUsername.charAt(0).toUpperCase() + baseUsername.slice(1),
          username: baseUsername,
          email: user.email || undefined,
          referenceNumber: getOrAssignReferenceNumber(user.uid, baseUsername),
          role: 'investor',
          patrocinadorId: models[0]?.id || 'model-1',
          balance: 0.0,
          totalEarnings: 0,
          totalInvested: 0,
          totalCommissions: 0,
          avatar:
            user.photoURL ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
          shareDireccion: true,
          shareTelefono: true,
          shareEmail: true,
          verified: true,
          bankInfoProvided: false,
          registeredAt: new Date().toISOString(),
          bio: `Cuenta verificada en Fashion Finances mediante inicio de sesión con ${providerLabel}.`,
          isNewlyRegistered: true,
        };

    // Persist social account locally in coll_registered_users for instant re-hydration
    try {
      const existingRegRaw = localStorage.getItem('coll_registered_users');
      const existingReg: UserSessionProfile[] = existingRegRaw ? JSON.parse(existingRegRaw) : [];
      const nextReg = Array.isArray(existingReg)
        ? [
            resolvedProfile,
            ...existingReg.filter(
              (u) =>
                u.id !== resolvedProfile.id &&
                u.username?.toLowerCase() !== resolvedProfile.username.toLowerCase()
            ),
          ]
        : [resolvedProfile];
      localStorage.setItem('coll_registered_users', JSON.stringify(nextReg));
    } catch (_) {}

    // Sync social login user immediately to Admin backend & record IP
    syncAllAppUsersToServer({ models, currentUser: resolvedProfile }).catch(() => {});
    recordUserIpOnServer({
      userId: resolvedProfile.id,
      username: resolvedProfile.username,
      email: resolvedProfile.email,
      name: resolvedProfile.name,
      role: resolvedProfile.role,
      eventType: matchedProfile ? 'login' : 'register',
    }).catch(() => {});

    // Sync public + isolated private profile to Firestore in the background
    syncSocialUserToFirestore(user, providerId, {
      username: resolvedProfile.username,
      displayName: resolvedProfile.name,
      avatar: resolvedProfile.avatar,
      referenceNumber: resolvedProfile.referenceNumber || '100001',
    }).catch((err) => {
      console.error('Error syncing authenticated user profile to Firestore:', err);
    });

    if (!matchedProfile) {
      resetSocialAndActivityCountersForNewUser();
    }

    userProfileRef.current = resolvedProfile;
    setUserProfile(resolvedProfile);
    setEditAvatar(resolvedProfile.avatar || '');
    setEditBio(resolvedProfile.bio || '');
    setEditDireccion(resolvedProfile.direccion || '');
    setEditTelefono(resolvedProfile.telefono || '');
    setEditEmail(resolvedProfile.email || '');
    setEditShareDireccion(resolvedProfile.shareDireccion !== false);
    setEditShareTelefono(resolvedProfile.shareTelefono !== false);
    setEditShareEmail(resolvedProfile.shareEmail !== false);
    if (!matchedProfile) {
      saveStateToLocalStorage(models, resolvedProfile, [], sessions, messages, [], historyWonLog, [], [], [], []);
      sendWelcomeNotificationForNewUser(resolvedProfile);
    } else {
      saveStateToLocalStorage(models, resolvedProfile, projects, sessions, messages, movements);
    }
    setActiveTabTab('profile');
    setShowLoginModal(false);
    setLoginUsername('');
    setLoginPassword('');
  };

  const handleUploadPhotoModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || userProfile.role !== 'model' || !newModelPhotoURL) return;

    const nextModels = models.map((m) => {
      if (m.id === userProfile.id) {
        return {
          ...m,
          photos: [newModelPhotoURL, ...m.photos],
          totalLikes: m.totalLikes + 10 // Give bonus likes for uploading new content!
        };
      }
      return m;
    });

    setModels(nextModels);
    saveStateToLocalStorage(nextModels, userProfile, projects, sessions, messages, movements);
    setNewModelPhotoURL('');
    alert('📸 ¡Fotografía publicada en el muro nacional! Tu exposición ha aumentado y ganaste 10 likes adicionales en el ranking.');
  };

  const handleLaunchChatWithModel = (modelId: string, draftImg?: string) => {
    setPreviousTab(activeTab);
    setLastProfileTab(activeTab === 'home' || activeTab === 'profile' ? activeTab as 'home' | 'profile' : (userProfile?.role === 'model' ? 'home' : 'profile'));
    setActiveChatTargetId(modelId);
    setActiveTabTab('chat');
    if (draftImg) {
      setSharedDraftImage(draftImg);
    }
  };

  const handleLikeRankingModel = (id: string, gender: 'female' | 'male') => {
    setTop100Rankings(prev => {
      const updated = { ...prev };
      if (gender === 'female') {
        updated.females = updated.females.map(m => {
          if (m.id === id) {
            return { ...m, totalLikes: m.totalLikes + 1 };
          }
          return m;
        });
      } else {
        updated.males = updated.males.map(m => {
          if (m.id === id) {
            return { ...m, totalLikes: m.totalLikes + 1 };
          }
          return m;
        });
      }
      localStorage.setItem('coll_top_100_ranking', JSON.stringify(updated));
      return updated;
    });
  };

  // Check if initialization has finished
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="text-center space-y-2">
          <Clock className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
          <p className="text-sm font-mono tracking-widest text-slate-400">CARGANDO COLECTIVOS...</p>
        </div>
      </div>
    );
  }

  // If fully loaded and session is empty/cleared OR user explicitly navigated to Inicio (LandingPage)
  if (!userProfile || showLandingView) {
    const combinedRankedModels = [
      ...top100Rankings.females,
      ...top100Rankings.males
    ]
    .sort((a, b) => b.totalLikes - a.totalLikes)
    .slice(0, 100);

    const landingPageFemales = combinedRankedModels.filter(m => m.gender === 'female');
    const landingPageMales = combinedRankedModels.filter(m => m.gender === 'male');

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between w-full max-w-full overflow-x-hidden overflow-y-auto">
        <LandingPage
          models={models}
          topFemales={landingPageFemales}
          topMales={landingPageMales}
          onSwitchPersona={switchDefaultPersona}
          onLoginClick={() => setShowLoginModal(true)}
          onRegisterClick={() => setShowRegisterModal(true)}
          onModelClick={(model) => setSelectedModelForExpandedView(model)}
          isLoggedIn={Boolean(userProfile)}
          onReturnToProfile={() => {
            setShowLandingView(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Render register modal if requested inside landing page */}
        <RegisterModal
          show={showRegisterModal}
          onClose={() => {
            setShowRegisterModal(false);
            setRegError(null);
            setIsReferralInvite(false);
          }}
          onOpenLogin={() => setShowLoginModal(true)}
          onSubmit={handleRegisterNewAccount}
          models={models}
          regName={regName}
          setRegName={setRegName}
          regLastName={regLastName}
          setRegLastName={setRegLastName}
          regUsername={regUsername}
          setRegUsername={setRegUsername}
          regInstagram={regInstagram}
          setRegInstagram={setRegInstagram}
          regTikTok={regTikTok}
          setRegTikTok={setRegTikTok}
          regDireccion={regDireccion}
          setRegDireccion={setRegDireccion}
          regCiudad={regCiudad}
          setRegCiudad={setRegCiudad}
          regCodigoPostal={regCodigoPostal}
          setRegCodigoPostal={setRegCodigoPostal}
          regPais={regPais}
          setRegPais={setRegPais}
          regTelefono={regTelefono}
          setRegTelefono={setRegTelefono}
          regEmail={regEmail}
          setRegEmail={setRegEmail}
          regPassword={regPassword}
          setRegPassword={setRegPassword}
          regRole={regRole}
          setRegRole={setRegRole}
          regGender={regGender}
          setRegGender={setRegGender}
          regSponsorId={regSponsorId}
          setRegSponsorId={setRegSponsorId}
          sponsorSearchQuery={sponsorSearchQuery}
          setSponsorSearchQuery={setSponsorSearchQuery}
          regError={regError}
          isReferralInvite={isReferralInvite}
        />

        {/* 🔑 Choose / Search Simulation Username Login Modal for Guest Users */}
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 animate-fade-in overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 sm:p-8 text-slate-900 space-y-5 shadow-2xl transition-all duration-300 my-auto max-h-[92vh] overflow-y-auto">
              {showForgotPasswordView ? (
                <>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1 text-left">
                      <h3 className="text-base font-bold font-display text-slate-950 flex items-center gap-2">
                        <span className="p-1 px-2 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-sm">🔑</span>
                        <span>Recuperar Contraseña</span>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Te enviaremos tus datos de acceso al instante por correo electrónico de simulación.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPasswordView(false);
                        setShowLoginModal(false);
                      }}
                      className="custom-bg text-[#9d174d] hover:text-[#831843] bg-gradient-to-br from-[#fce7f3] to-white hover:from-[#fbcfe8] hover:to-white border border-[#f9a8d4] p-1.5 rounded-lg transition text-xs font-bold font-sans cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleRequestPasswordByEmail} className="space-y-4 text-left text-xs">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                        Correo Electrónico (Email) *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="Introduce tu correo electrónico registrado"
                        value={recoveryEmailInput}
                        onChange={(e) => setRecoveryEmailInput(e.target.value)}
                        className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        className="custom-bg flex-1 bg-gradient-to-r from-[#fbcfe8] via-[#fdf2f8] to-white hover:from-[#f9a8d4] hover:via-[#fce7f3] hover:to-white text-[#831843] border border-[#f472b6] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                      >
                        Enviar Credenciales
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowForgotPasswordView(false)}
                        className="custom-bg flex-1 bg-gradient-to-r from-white via-[#fdf2f8] to-[#fbcfe8] hover:from-white hover:via-[#fce7f3] hover:to-[#f9a8d4] text-[#831843] border border-[#f9a8d4] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                      >
                        Volver al Login
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1 text-left">
                      <h3 className="text-base font-bold font-display text-slate-950 flex items-center gap-2">
                        <span className="p-1 px-2 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-sm">🔑</span>
                        <span>Iniciar Sesión en Fashion Finances</span>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Ingresa tu nombre de usuario y tu contraseña segura para acceder a tu panel.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLoginModal(false);
                        setLoginPassword('');
                      }}
                      className="custom-bg text-[#9d174d] hover:text-[#831843] bg-gradient-to-br from-[#fce7f3] to-white hover:from-[#fbcfe8] hover:to-white border border-[#f9a8d4] p-1.5 rounded-lg transition cursor-pointer font-bold text-xs"
                    >
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
                    {loginSecurityError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        {loginSecurityError}
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                        Nombre de Usuario (Username)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-[#be185d]/70 font-mono text-xs select-none">@</span>
                        <input
                          type="text"
                          required
                          placeholder="ej. sophialoren, ernesto, o tu usuario"
                          value={loginUsername}
                          onChange={(e) => setLoginUsername(e.target.value)}
                          className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                        Contraseña (Password)
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                      />
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 text-[10px] text-slate-500 space-y-1.5 text-left leading-relaxed">
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        💡 Perfiles de simulación disponibles:
                      </span>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>
                          <strong className="text-indigo-600">ernesto</strong> (Inversor Temprano, password: <code className="bg-slate-200 px-1 rounded text-red-655">1234</code>)
                        </li>
                        <li>
                          <strong className="text-pink-600">sophialoren</strong> / <strong className="text-pink-600">valentina</strong> (password: <code className="bg-slate-200 px-1 rounded text-red-655">1234</code>)
                        </li>
                      </ul>
                      <p className="border-t border-slate-200/80 pt-1 text-[9.5px]">
                        O introduce <strong className="text-slate-800 underline">cualquier otro</strong> usuario y contraseña para auto-crear un inversor simulado con 100€ de saldo de inmediato.
                      </p>
                    </div>

                    <div className="flex gap-2 pt-1 font-sans">
                      <button
                        type="submit"
                        className="custom-bg flex-1 bg-gradient-to-r from-[#fbcfe8] via-[#fdf2f8] to-white hover:from-[#f9a8d4] hover:via-[#fce7f3] hover:to-white text-[#831843] border border-[#f472b6] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                      >
                        Entrar al Panel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowLoginModal(false);
                          setLoginPassword('');
                        }}
                        className="custom-bg flex-1 bg-gradient-to-r from-white via-[#fdf2f8] to-[#fbcfe8] hover:from-white hover:via-[#fce7f3] hover:to-[#f9a8d4] text-[#831843] border border-[#f9a8d4] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                      >
                        Cancelar
                      </button>
                    </div>

                    <div className="text-center pt-2 border-t border-slate-100 font-sans">
                      <button
                        type="button"
                        onClick={() => setShowForgotPasswordView(true)}
                        className="text-[11px] text-indigo-600 hover:underline cursor-pointer bg-transparent border-0 p-0 inline font-semibold"
                      >
                        ¿Olvidaste tu contraseña? Solicítala por email
                      </button>
                    </div>
                  </form>

                  <SocialLoginSection onAuthSuccess={handleSocialAuthSuccess} />
                </>
              )}
            </div>
          </div>
        )}

        {/* 🖼️ INTERACTIVE PHOTO LIGHTBOX MODEL FOR GUEST USERS (PANTALLA COMPLETA) */}
        {selectedModelForExpandedView && (
          <ModelFullscreenExpandedView
            model={selectedModelForExpandedView}
            onClose={() => setSelectedModelForExpandedView(null)}
            onSelectSponsor={(model) => {
              setRegSponsorId(model.id);
              setSelectedModelForExpandedView(null);
              setShowRegisterModal(true);
            }}
            sliderComponent={<ExpandedModelPhotoSlider model={selectedModelForExpandedView} fullscreen />}
          />
        )}
        {/* ✉️ Modal de Bienvenida con Nº de Referencia Único tras Registrarse */}
        {showWelcomeEmailModal && pendingWelcomeProfile && (
          <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in">
            <div className="bg-white border-2 border-pink-200 rounded-3xl w-full max-w-md p-6 sm:p-8 text-slate-900 space-y-5 shadow-2xl text-center">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-200 text-[#d9006c] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-serif font-black text-slate-950">¡Bienvenido/a a Fashion Finances!</h3>
                <p className="text-xs text-slate-600">
                  Tu cuenta <strong>@{pendingWelcomeProfile.username}</strong> ha sido creada correctamente.
                </p>
              </div>
              <div className="bg-rose-50/70 border border-pink-200 rounded-2xl p-4 space-y-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-500 block">
                  Tu Número de Referencia Personal
                </span>
                <p className="text-xl font-mono font-black text-rose-950">
                  #{pendingWelcomeProfile.referenceNumber}
                </p>
                <p className="text-[11px] font-mono font-semibold text-rose-700 break-all">
                  {buildFashionFinancesReferralUrl(pendingWelcomeProfile.referenceNumber)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleActivateAccountFromWelcomeEmail}
                className="w-full py-3 bg-gradient-to-r from-[#d9006c] to-[#ec4899] hover:brightness-105 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer border-0 transition"
              >
                Activar Cuenta e Iniciar Sesión
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Find user's active sponsor info for display
  const userSponsor = models.find(m => m.id === userProfile.patrocinadorId);

  const lazyViewFallback = (
    <div className="w-full min-h-[260px] flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
      <div className="w-9 h-9 rounded-xl border-2 border-pink-200 border-t-[#ff2d85] animate-spin" />
      <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Cargando...</span>
    </div>
  );

  // 🛡️ FULL-SUITE ADMINISTRATOR PAGE
  if (activeTab === 'admin') {
    return (
      <Suspense fallback={lazyViewFallback}>
        <AdminPortal
          currentUser={userProfile}
          onExitAdmin={() => setActiveTabTab(previousTab && previousTab !== 'admin' ? previousTab : 'home')}
          onNavigateToTab={(tab) => setActiveTabTab(tab)}
          sessions={sessions}
          models={models}
          projects={projects}
          messages={messages}
          onManualBalanceUpdated={({ userId, username, email, newBalance, delta, reason }) => {
            const safeBalance = Number(Math.max(0, newBalance).toFixed(2));
            updateLocalRegisteredUsersBalance({ id: userId, username, email }, safeBalance);

            if (!userProfile) return;
            const isCurrentUserMatch = isSameUserAccount(userProfile, {
              id: userId,
              username,
              email
            });

            if (!isCurrentUserMatch) return;

            const nextProfile = {
              ...userProfile,
              balance: safeBalance
            };
            userProfileRef.current = nextProfile;
            setUserProfile(nextProfile);

            if (delta !== 0) {
              handleAddMovement({
                id: `mov-admin-bal-${Date.now()}`,
                userId: userProfile.id,
                type: delta >= 0 ? 'deposit' : 'withdrawal',
                amount: Number(Math.abs(delta).toFixed(2)),
                date: new Date().toISOString(),
                description: `Ajuste manual de saldo (Admin): ${reason}`
              });
            } else {
              saveStateToLocalStorage(
                modelsRef.current,
                nextProfile,
                projectsRef.current,
                sessionsRef.current,
                messages,
                movementsRef.current,
                historyWonLogRef.current
              );
            }
          }}
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={lazyViewFallback}>
    <div ref={appRootScrollRef} className={`min-h-[100dvh] bg-slate-50 font-sans text-slate-900 flex flex-col justify-between max-w-full overflow-x-clip ${activeTab === 'casting_live' ? 'max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:overflow-hidden max-md:min-h-0' : ''} select-none no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`}>
      <HeartRainOverlay />
      
      {showVictoriaSecretRanking && (
        <VictoriaSecretRanking
          isOpen={showVictoriaSecretRanking}
          initialTab={rankingInitialTab}
          backofficeBalance={userProfile.balance}
          currentUserAvatar={userProfile.avatar}
          currentUserName={userProfile.name}
          currentUserUsername={userProfile.username}
          onSyncBackofficeBalance={(nextBalance, movementDescription, deltaAmount) => {
            if (!userProfile) return;
            const safeNextBalance = Number(Math.max(0, nextBalance).toFixed(2));
            const nextProfile = {
              ...userProfile,
              balance: safeNextBalance
            };
            userProfileRef.current = nextProfile;
            setUserProfile(nextProfile);
            void pushWalletBalanceToServer({
              id: nextProfile.id,
              username: nextProfile.username,
              email: nextProfile.email,
              name: nextProfile.name,
              balance: safeNextBalance,
              delta: deltaAmount,
              reason: movementDescription || 'Actualización Backoffice'
            });
            if (movementDescription && typeof deltaAmount === 'number') {
              handleAddMovement({
                id: `mov-dep-${Date.now()}`,
                userId: userProfile.id,
                type: deltaAmount >= 0 ? 'deposit' : 'withdrawal',
                amount: Math.abs(deltaAmount),
                date: new Date().toISOString(),
                description: movementDescription
              });
            } else {
              saveStateToLocalStorage(modelsRef.current, nextProfile, projectsRef.current, sessionsRef.current, messages, movementsRef.current, historyWonLogRef.current);
            }
          }}
          onClose={() => {
            setShowVictoriaSecretRanking(false);
            setRankingInitialTab('ranking');
          }}
          models={models}
          movements={movements}
          isVisitor={userProfile.role === 'visitor'}
          onSelectModel={(model) => {
            setSelectedModelForView(model);
            setModelViewSourceTab('ranking');
            setActiveTabTab('home');
            setShowVictoriaSecretRanking(false);
          }}
          onNavigateToStore={(storeId) => {
            setShowVictoriaSecretRanking(false);
            localStorage.setItem('came_from_profile_sponsor', 'true');
            localStorage.setItem('previous_tab_before_sponsor', activeTab);
            setInitialSelectedStoreId(storeId);
            setPreviousTab(activeTab);
            setActiveTabTab('casting_live');
          }}
          onNavigateToTab={(tab) => {
            setShowVictoriaSecretRanking(false);
            setActiveTabTab(tab as any);
          }}
          foundersPositions={foundersPositions}
          onOpenFirst100={() => {
            setPreviousTab(activeTab);
            setShowVictoriaSecretRanking(false);
            setActiveTabTab('first_100');
            scrollAppToTop();
          }}
          onOpenAmbassador={() => {
            setPreviousTab(activeTab);
            setShowVictoriaSecretRanking(false);
            setActiveTabTab('ambassador');
            scrollAppToTop();
          }}
        />
      )}

      {/* 🔔 CENTRO DE NOTIFICACIONES MODAL */}
      <NotificationCenterModal
        isOpen={showNotificationsModal}
        onClose={() => setShowNotificationsModal(false)}
        userProfile={userProfile}
        onNavigateToTab={(tab) => {
          setPreviousTab(activeTab);
          setActiveTabTab(tab as any);
          setShowNotificationsModal(false);
        }}
        onOpenRanking={() => {
          setShowVictoriaSecretRanking(true);
          setShowNotificationsModal(false);
        }}
        onOpenFriendsTab={(subTab) => {
          setShowNotificationsModal(false);
          if (userProfile?.role === 'model') {
            setActiveTabTab('home');
            setProfileSocialModalState('friends');
            window.dispatchEvent(new CustomEvent('open-friends-modal-tab', { detail: { subTab } }));
          } else {
            setActiveTabTab('profile');
            setActiveSocialModalInvestor('friends');
            setInvestorFriendsSubTab(subTab);
          }
        }}
        onUnreadCountChange={setUnreadNotificationsCount}
      />


      {activeTab === 'first_100' ? (
        <TheFirst100Page
          userProfile={userProfile}
          models={models}
          projects={projects}
          isAdmin={(() => {
            const uname = (userProfile?.username || '').toLowerCase().trim().replace(/^@/, '');
            const fullName = (userProfile?.name || '').toLowerCase().trim();
            const uid = (userProfile?.id || '').toLowerCase().trim();
            const isUserAdriana =
              uname === 'adrianalima_w1' ||
              uname === 'adrianalima' ||
              fullName === 'adriana lima' ||
              uid === 'topf-1' ||
              uid === 'model-1';
            if (!isUserAdriana) return false;
            if (previousTab === 'home' && selectedModelForView) {
              const viewUname = (selectedModelForView.username || '').toLowerCase().trim().replace(/^@/, '');
              const viewName = (selectedModelForView.name || '').toLowerCase().trim();
              const viewId = (selectedModelForView.id || '').toLowerCase().trim();
              return (
                viewUname === 'adrianalima_w1' ||
                viewUname === 'adrianalima' ||
                viewName === 'adriana lima' ||
                viewId === 'topf-1' ||
                viewId === 'model-1'
              );
            }
            return true;
          })()}
          onBack={() => {
            setActiveTabTab(previousTab && previousTab !== 'first_100' ? (previousTab as any) : 'profile');
            setRankingInitialTab('ranking');
            setShowVictoriaSecretRanking(true);
            scrollAppToTop();
          }}
          onOpenRegister={() => setShowRegisterModal(true)}
          onOpenLogin={() => setShowLoginModal(true)}
          onNavigateToTab={(tab) => {
            setPreviousTab('first_100');
            setActiveTabTab(tab as any);
            scrollAppToTop();
          }}
          onOpenRanking={() => {
            setRankingInitialTab('ranking');
            setShowVictoriaSecretRanking(true);
          }}
          onFoundersStateUpdated={(nextPositions) => {
            setFoundersPositions(nextPositions);
          }}
        />
      ) : activeTab === 'ambassador' ? (
        <AmbassadorProgramPage
          userProfile={userProfile}
          isAdmin={isAdrianaLimaAccount}
          onBack={() => {
            setActiveTabTab(previousTab && previousTab !== 'ambassador' ? (previousTab as any) : 'profile');
            setRankingInitialTab('ranking');
            setShowVictoriaSecretRanking(true);
            scrollAppToTop();
          }}
          onOpenRegister={() => setShowRegisterModal(true)}
          onOpenLogin={() => setShowLoginModal(true)}
        />
      ) : (
      <>
      {/* PRIMARY HEADER BRANDING (Hidden on mobile when in casting_live so the live round screen fits 100% without scrolling) */}
      <header className={`bg-white border-b border-slate-100 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:py-4 px-2.5 sm:px-6 sticky top-0 z-[100] shrink-0 shadow-sm ${activeTab === 'casting_live' ? 'max-md:hidden' : ''}`}>
        <div className="mx-auto flex justify-between items-center gap-1.5 sm:gap-3 transition-all max-w-[1720px] 2xl:max-w-[1920px] min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
            <FashionsFinanceLogo mode="light" className="w-11 h-11 sm:w-[52px] sm:h-[52px] shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display font-semibold text-sm sm:text-lg text-slate-950 leading-tight truncate">Fashion Finances</h1>
              <p className="text-[10px] text-slate-400 tracking-widest uppercase hidden sm:block">Casting Live & Fashion Models</p>
            </div>
          </div>

          {/* Wallet and user status trigger */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {/* Contenedor Traductor, Notificaciones, Backoffice & Panel Admin: alineados horizontalmente */}
            <div className="flex items-center gap-1 sm:gap-2.5">
              {/* 🌐 TRADUCTOR DE IDIOMAS (EN / ES / FR / DE) */}
              <LanguageTranslatorDropdown compact />

              {/* 🔔 BOTÓN DE NOTIFICACIONES JUSTO A LA IZQUIERDA DEL BOTÓN BACKOFFICE */}
              <button
                type="button"
                onClick={() => setShowNotificationsModal(true)}
                className="relative bg-white hover:bg-pink-50/50 border border-slate-200/90 hover:border-pink-300 text-slate-700 hover:text-pink-600 rounded-xl p-1.5 sm:p-2.5 transition-all cursor-pointer shadow-3xs flex items-center justify-center shrink-0 active:scale-95 group"
                title="Notificaciones (Rondas, Comisiones, Regalos, Admins, Redes, Mensajes)"
                id="btn-header-notifications"
                aria-label="Abrir centro de notificaciones"
              >
                <Bell className="w-4 h-4 transition-transform group-hover:rotate-12 text-slate-700 group-hover:text-pink-600" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#fe2c55] text-white font-mono font-black text-[9px] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-xs border-2 border-white animate-pulse">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {/* Botón Backoffice */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-1 sm:p-1.5 flex items-center justify-between gap-1 sm:gap-3 w-auto shrink-0">
                <div className="px-1 sm:px-2.5">
                  <span className="text-[7.5px] sm:text-[9px] text-slate-400 uppercase font-mono block leading-none">Backoffice</span>
                  <strong
                    data-no-translate="true"
                    className="font-mono text-[10px] sm:text-xs text-slate-900 font-bold"
                  >
                    {`${(Number(userProfile.balance) || 0).toFixed(2)}€`}
                  </strong>
                </div>
              </div>

              {/* 🛡️ Botón Panel de Administración (solo sale en el perfil de Adriana Lima) */}
              {isViewingAdrianaLimaProfile && (
                <button
                  onClick={() => {
                    setPreviousTab(activeTab);
                    setActiveTabTab('admin');
                  }}
                  className="w-auto justify-center px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black flex items-center gap-1 sm:gap-1.5 cursor-pointer transition shadow-2xs hover:shadow-xs active:scale-95 shrink-0"
                  id="btn-header-admin-portal"
                  title="Abrir Panel de Administración Integral"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#fe2c55] shrink-0" />
                  <span className="font-mono uppercase text-[10px] sm:text-[11px] tracking-wide hidden sm:inline">Panel Admin</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Visitor warning banner */}
      {userProfile.role === 'visitor' && (
        <div className="bg-amber-50 border-b border-amber-200/80 px-6 py-3 text-center animate-fade-in">
          <div className="max-w-[1720px] 2xl:max-w-[1920px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-amber-950 font-sans font-medium">
            <span className="flex items-center gap-2">
              <span className="text-sm">🕶️</span>
              <span><strong>Estás navegando como Visitante No Registrado.</strong> Puedes explorar libremente las modelos, ranking de rentabilidad y feeds recreativos de Casting Live, pero necesitarás registrarte para chatear, patrocinar o invertir.</span>
            </span>
            <div className="flex gap-2 shrink-0 select-none">
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wide transition cursor-pointer shadow-xs"
              >
                Registrar Cuenta
              </button>
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="bg-slate-900 hover:bg-slate-850 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wide transition cursor-pointer shadow-xs"
              >
                Iniciar Sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER TABS WRAPPER */}
      <main className={`w-full mx-auto flex-1 flex flex-col lg:flex-row min-h-0 transition-all max-w-[1720px] 2xl:max-w-[1920px] ${
        activeTab === 'casting_live'
          ? 'lg:flex-none lg:mb-auto p-2 sm:p-4 lg:p-6 gap-6 max-md:p-0 max-md:h-full max-md:gap-0 max-md:overflow-hidden'
          : 'p-2 sm:p-4 lg:p-6 gap-6 max-md:pb-24'
      }`}>
        {/* LEFT NAV PANEL - Styled with high contrast and desktop responsiveness */}
        <aside className={`lg:w-64 lg:ml-4 xl:ml-8 2xl:ml-12 shrink-0 flex flex-col gap-4 max-md:hidden ${activeTab === 'menu' || activeTab === 'hashtag' ? 'hidden' : ''}`}>
          {/* User profile segment */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={userProfile.avatar}
                alt={userProfile.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-xl object-cover border border-slate-100"
              />
              <div className="truncate">
                <span className="bg-slate-100 text-slate-600 font-bold font-mono px-1.5 py-0.2 rounded-md text-[9px] uppercase">
                  {userProfile.role}
                </span>
                <h4 className="font-semibold text-slate-800 text-xs truncate mt-0.5">{userProfile.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono truncate">@{userProfile.username}</p>
              </div>
            </div>
          </div>

           {/* Navigation Menu */}
          <nav className="bg-white rounded-2xl border border-slate-100 p-2 shadow-xs space-y-1" id="nav-menu">
            <button
              type="button"
              onClick={() => {
                setSelectedModelForView(null);
                setShowLandingView(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <Home className="w-4 h-4" />
              <span>Inicio</span>
            </button>

            {userProfile.role !== 'model' ? (
              <>
                <button
                  onClick={() => {
                    setSelectedModelForView(null);
                    setActiveTabTab('profile');
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                    activeTab === 'profile'
                      ? 'bg-slate-950 text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-white text-[#000000] shrink-0">
                    <UserRound className="w-4 h-4 text-[#000000]" strokeWidth={2.2} />
                  </span>
                  <span>Mi Perfil</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setSelectedModelForView(null);
                  setActiveTabTab('home');
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'home'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-white text-[#000000] shrink-0">
                  <UserRound className="w-4 h-4 text-[#000000]" strokeWidth={2.2} />
                </span>
                <span>Mi perfil</span>
              </button>
            )}

            <button
              onClick={() => setActiveTabTab('finance')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'finance'
                  ? 'bg-slate-950 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Mis Finanzas</span>
            </button>

            {userProfile.role !== 'visitor' && (
              <button
                onClick={() => setActiveTabTab('sessions')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'sessions'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Rondas</span>
              </button>
            )}

            {(userProfile.role === 'investor' || userProfile.role === 'model') && (
              <>
                <button
                  onClick={() => setActiveTabTab('create_project')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                    activeTab === 'create_project'
                      ? 'bg-slate-950 text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Registrar Proyecto</span>
                </button>

                <button
                  onClick={() => setActiveTabTab('saved_projects')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                    activeTab === 'saved_projects'
                      ? 'bg-slate-950 text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Proyectos Guardados</span>
                </button>
              </>
            )}

            {userProfile.role !== 'visitor' && (
              <button
                onClick={() => {
                  setPreviousTab(activeTab);
                  localStorage.setItem('previous_tab_before_chat', activeTab);
                  setActiveTabTab('chat');
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'chat'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>Mensajes</span>
              </button>
            )}

            {userProfile.role !== 'visitor' && (
              <button
                onClick={() => {
                  localStorage.removeItem('selectedLiveModelId');
                  setSelectedLiveModelId(undefined);
                  localStorage.setItem('casting_live_active_subtab', 'para-ti');
                  localStorage.setItem('casting_live_default_category_filter', 'Todos');
                  localStorage.setItem('finanzas_scenario', 'present');
                  try {
                    sessionStorage.removeItem('explicit_category_set_by_user');
                    localStorage.removeItem('finanzas_session_voting_phase_map');
                    localStorage.removeItem('finanzas_is_voting_phase_active');
                    localStorage.removeItem('finanzas_voting_phase_timer');
                    const resetNow = Date.now();
                    ['sess-trabajadores-1', 'sess-emprendedores-1', 'sess-empresarios-1', 'sess-topmodels-1', 'sess-inversores-1', 'sess-millonarios-1'].forEach(sId => {
                      localStorage.setItem(`finanzas_active_session_start_${sId}`, String(resetNow));
                    });
                  } catch (e) {}
                  setActiveTabTab('casting_live');
                  window.dispatchEvent(new CustomEvent('nav_to_casting_live'));
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'casting_live'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                id="btn-nav-casting_live"
              >
                <Video className="w-4 h-4 text-pink-600 animate-pulse" />
                <span>Casting Live</span>
                <span className="ml-auto bg-pink-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full animate-bounce">NUEVO</span>
              </button>
            )}

            {userProfile.role !== 'visitor' && (
              <button
                onClick={() => setActiveTabTab('patrocinados')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'patrocinados'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                id="btn-nav-patrocinados"
              >
                <Users className="w-4 h-4" />
                <span>Patrocinados</span>
              </button>
            )}

            {userProfile.role !== 'visitor' && (
              <button
                onClick={() => {
                  if (activeTab !== 'transfer_balance') {
                    setPreviousTab(activeTab);
                  }
                  setActiveTabTab('transfer_balance');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'transfer_balance'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                id="btn-nav-transfer_balance"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Transferir Saldo</span>
              </button>
            )}

            <button
              onClick={() => {
                if (activeTab !== 'contact') {
                  setPreviousTab(activeTab);
                }
                setActiveTabTab('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                activeTab === 'contact'
                  ? 'bg-slate-950 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
              id="btn-nav-contact"
            >
              <Mail className="w-4 h-4" />
              <span>Contacto</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all text-rose-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>Cerrar Sesión</span>
            </button>
          </nav>

          {/* Container of Information Intro and Companies I Sponsor - Desktop view directly below Cerrar Sesión button */}
          <div className="hidden lg:block">
            <ProfileIntroAndSponsors
              hideIntro={activeTab !== 'home'}
              hideRanking={true}
              isFriendSuggestions={true}
              hideFriendSuggestions={activeTab === 'casting_live'}
              hideDirectoAndRegalosBanners={activeTab === 'finance' || activeTab === 'create_project' || activeTab === 'chat' || activeTab === 'contact' || activeTab === 'patrocinados' || activeTab === 'transfer_balance'}
              hideSalonAndDirectoBanners={activeTab === 'sessions' || activeTab === 'chat' || activeTab === 'contact' || activeTab === 'transfer_balance'}
              hideSalonBanner={activeTab === 'patrocinados' || activeTab === 'casting_live' || activeTab === 'transfer_balance'}
              hideRegalosBanner={activeTab === 'casting_live'}
              invertDirectoAndRegalos={activeTab === 'patrocinados'}
              userProfile={selectedModelForView ? {
                id: selectedModelForView.id,
                name: selectedModelForView.name,
                username: selectedModelForView.username,
                role: 'model',
                bio: selectedModelForView.bio,
                avatar: selectedModelForView.avatar
              } : userProfile}
              onNavigateToTab={(tab, targetStoreId) => {
                if (targetStoreId) {
                  localStorage.setItem('came_from_profile_sponsor', 'true');
                  localStorage.setItem('previous_tab_before_sponsor', activeTab);
                  setInitialSelectedStoreId(targetStoreId);
                }
                setPreviousTab(activeTab);
                setActiveTabTab(tab);
              }}
              onOpenRanking={(tab) => {
                if (tab) setRankingInitialTab(tab);
                setShowVictoriaSecretRanking(true);
              }}
              models={models}
              onSelectModel={(mod) => {
                setSelectedModelForView(mod);
                setModelViewSourceTab('ranking');
                setActiveTabTab('home');
              }}
              friendsCount={displayedFriends.length}
            />
          </div>


        </aside>

        {/* RIGHT MASTER DETAIL CONTENT VIEWPORT */}
        <section className={`flex-1 flex flex-col min-w-0 max-w-full overflow-x-clip ${activeTab === 'casting_live' ? 'gap-0 max-md:h-full max-md:overflow-hidden' : 'gap-6'} no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`} id="master-viewport">
          {/* 📱 MOBILE NAVIGATION MENU - Shown when user opens the full Menu tab (bottom tab bar provides instant 1-tap navigation on iPhone) */}
          {activeTab === 'menu' && (
            <MobileNavigationMenu
              activeTab={activeTab}
              userRole={userProfile.role}
              onNavigateToTab={(tab) => {
                if (tab !== activeTab) {
                  setPreviousTab(activeTab);
                  localStorage.setItem('previous_tab_before_chat', activeTab);
                }
                if (tab === 'home') {
                  setSelectedModelForView(null);
                  setModelViewSourceTab(null);
                }
                setActiveTabTab(tab as any);
              }}
              onOpenHome={() => {
                setSelectedModelForView(null);
                setShowLandingView(true);
              }}
              onLogout={handleLogout}
              selectedModelForView={selectedModelForView}
              onResetSelectedModel={() => {
                setSelectedModelForView(null);
                setModelViewSourceTab(null);
              }}
            />
          )}

          {activeTab === 'home' && (
            selectedModelForView ? (
              <div className="flex-1 w-full flex flex-col space-y-4 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
                {/* Volver Navigation Bar (z.png) */}
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-3xs flex items-center justify-between">
                  <button
                    onClick={() => {
                      if (modelViewSourceTab === 'friends_modal') {
                        setSelectedModelForView(null);
                        setModelViewSourceTab(null);
                        setActiveTabTab('home');
                        setProfileSocialModalState('friends');
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('open-friends-modal-tab', { detail: { subTab: 'friends' } }));
                        }, 40);
                        return;
                      }
                      if (modelViewSourceTab === 'ranking') {
                        setShowVictoriaSecretRanking(true);
                      } else if (modelViewSourceTab === 'casting_live') {
                        setActiveTabTab('casting_live');
                      } else if (modelViewSourceTab === 'profile') {
                        setActiveTabTab('profile');
                      } else if (modelViewSourceTab === 'patrocinados' || selectedModelForView?.username === 'alexandervance_m1') {
                        setActiveTabTab('patrocinados');
                      } else if (modelViewSourceTab) {
                        setActiveTabTab(modelViewSourceTab as any);
                      }
                      setSelectedModelForView(null);
                      setModelViewSourceTab(null);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 text-xs font-black uppercase text-slate-800 hover:text-slate-950 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition cursor-pointer shadow-3xs"
                  >
                    <span>← VOLVER</span>
                  </button>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                      VIENDO PERFIL DE {selectedModelForView.role === 'investor' ? 'INVERSOR' : 'MODELO'}
                    </span>
                    <span className="text-base font-black text-slate-900 font-display">{selectedModelForView.name}</span>
                  </div>
                </div>

                <ModelFacebookProfile
                  key={selectedModelForView.id}
                  userProfile={{
                    id: selectedModelForView.id,
                    name: selectedModelForView.name,
                    username: selectedModelForView.username,
                    role: (selectedModelForView.role as any) || 'model',
                    patrocinadorId: selectedModelForView.id === 'topf-1' ? 'topm-1' : 'topf-1',
                    balance: 1500.00,
                    totalEarnings: (selectedModelForView.followersCount || 120000) * 0.12,
                    totalInvested: 0,
                    totalCommissions: (selectedModelForView.referidosCount || 20) * 25,
                    avatar: selectedModelForView.avatar,
                    banner: selectedModelForView.banner || "https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80&w=1200",
                    verified: true,
                    bankInfoProvided: true,
                    registeredAt: '2026-05-31',
                    bio: selectedModelForView.bio,
                    gender: selectedModelForView.gender || 'female'
                  }}
                  models={models}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateModels={handleUpdateModelsGlobal}
                  onSendMessage={handleSendMessage}
                  realLoggedInUser={userProfile || undefined}
                  onOpenRanking={(tab) => {
                    if (tab) setRankingInitialTab(tab);
                    setShowVictoriaSecretRanking(true);
                  }}
                  onNavigateToTab={(tab, targetStoreId) => {
                    if (targetStoreId) {
                      localStorage.setItem('came_from_profile_sponsor', 'true');
                      localStorage.setItem('previous_tab_before_sponsor', activeTab);
                      setInitialSelectedStoreId(targetStoreId);
                    }
                    setPreviousTab(activeTab);
                    localStorage.setItem('previous_tab_before_chat', activeTab);
                    setActiveTabTab(tab);
                  }}
                  onLaunchChat={handleLaunchChatWithModel}
                  onGoToModelProfile={(modelId, modelObj, source) => {
                    if (source === 'friends_modal') {
                      setModelViewSourceTab('friends_modal');
                    } else {
                      setModelViewSourceTab(activeTab);
                    }
                    if (modelObj) {
                      setSelectedModelForView(modelObj);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                      return;
                    }
                    const target = models.find(m => m.id === modelId || m.name.toLowerCase().includes(modelId.toLowerCase()));
                    if (target) {
                      setSelectedModelForView(target);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    } else if (modelId) {
                      const fallbackModel: ModelProfile = {
                        id: modelId,
                        name: modelId,
                        username: modelId.toLowerCase().replace(/\s+/g, '_'),
                        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
                        bio: 'Modelo participante en la sesión de financiación de alta costura.',
                        role: 'model',
                        rating: 5.0,
                        followersCount: 125000,
                        verified: true
                      };
                      setSelectedModelForView(fallbackModel);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    }
                  }}
                  initialSocialModal={profileSocialModalState}
                  onSocialModalChange={setProfileSocialModalState}
                  onLogout={handleLogout}
                  foundersPositions={foundersPositions}
                />
              </div>
            ) : userProfile && userProfile.role === 'model' ? (
              <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
                <ModelFacebookProfile
                  userProfile={userProfile}
                  models={models}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateModels={handleUpdateModelsGlobal}
                  onSendMessage={handleSendMessage}
                  realLoggedInUser={userProfile}
                  onOpenRanking={(tab) => {
                    if (tab) setRankingInitialTab(tab);
                    setShowVictoriaSecretRanking(true);
                  }}
                  onNavigateToTab={(tab, targetStoreId) => {
                    setPreviousTab(activeTab);
                    localStorage.setItem('previous_tab_before_chat', activeTab);
                    setActiveTabTab(tab);
                    if (targetStoreId) {
                      setInitialSelectedStoreId(targetStoreId);
                    }
                  }}
                  onLaunchChat={handleLaunchChatWithModel}
                  onGoToModelProfile={(modelId, modelObj, source) => {
                    if (source === 'friends_modal') {
                      setModelViewSourceTab('friends_modal');
                    } else {
                      setModelViewSourceTab(activeTab);
                    }
                    if (modelObj) {
                      setSelectedModelForView(modelObj);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                      return;
                    }
                    const target = models.find(m => m.id === modelId || m.name.toLowerCase().includes(modelId.toLowerCase()));
                    if (target) {
                      setSelectedModelForView(target);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    } else if (modelId) {
                      const fallbackModel: ModelProfile = {
                        id: modelId,
                        name: modelId,
                        username: modelId.toLowerCase().replace(/\s+/g, '_'),
                        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
                        bio: 'Modelo participante en la sesión de financiación de alta costura.',
                        role: 'model',
                        rating: 5.0,
                        followersCount: 125000,
                        verified: true
                      };
                      setSelectedModelForView(fallbackModel);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    }
                  }}
                  initialSocialModal={profileSocialModalState}
                  onSocialModalChange={setProfileSocialModalState}
                  onLogout={handleLogout}
                  foundersPositions={foundersPositions}
                />
              </div>
            ) : (
              <div className="space-y-6 animate-fade-in">
                <ModelFacebookProfile
                  userProfile={userProfile}
                  models={models}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateModels={handleUpdateModelsGlobal}
                  onSendMessage={handleSendMessage}
                  realLoggedInUser={userProfile}
                  onOpenRanking={(tab) => {
                    if (tab) setRankingInitialTab(tab);
                    setShowVictoriaSecretRanking(true);
                  }}
                  onNavigateToTab={(tab, targetStoreId) => {
                    setPreviousTab(activeTab);
                    localStorage.setItem('previous_tab_before_chat', activeTab);
                    setActiveTabTab(tab);
                    if (targetStoreId) {
                      setInitialSelectedStoreId(targetStoreId);
                    }
                  }}
                  onLaunchChat={handleLaunchChatWithModel}
                  onGoToModelProfile={(modelId, modelObj, source) => {
                    if (source === 'friends_modal') {
                      setModelViewSourceTab('friends_modal');
                    } else {
                      setModelViewSourceTab(activeTab);
                    }
                    if (modelObj) {
                      setSelectedModelForView(modelObj);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                      return;
                    }
                    let target = models.find(m => m.id === modelId);
                    if (!target && modelId) {
                      const lower = modelId.toLowerCase().trim();
                      target = models.find(m => m.id.toLowerCase() === lower || m.name.toLowerCase().trim() === lower || m.name.toLowerCase().includes(lower) || (m.username && m.username.toLowerCase().includes(lower)));
                    }
                    if (!target && modelId) {
                      const firstName = modelId.toLowerCase().split(' ')[0];
                      if (firstName.length >= 3) {
                        target = models.find(m => m.name.toLowerCase().includes(firstName));
                      }
                    }
                    if (target) {
                      setSelectedModelForView(target);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    } else if (modelId) {
                      const fallbackModel: ModelProfile = {
                        id: modelId,
                        name: modelId.charAt(0).toUpperCase() + modelId.slice(1),
                        username: modelId.toLowerCase().replace(/\s+/g, '_'),
                        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650',
                        bio: 'Modelo oficial y creador/a participante en sesiones de alta costura.',
                        role: 'model',
                        rating: 5.0,
                        followersCount: 125000,
                        verified: true
                      };
                      setSelectedModelForView(fallbackModel);
                      setActiveTabTab('home');
                      setProfileScrollNonce(n => n + 1);
                      scrollAppToTop();
                    }
                  }}
                  initialSocialModal={profileSocialModalState}
                  onSocialModalChange={setProfileSocialModalState}
                  onLogout={handleLogout}
                  foundersPositions={foundersPositions}
                />
              </div>
            )
          )}

          {activeTab === 'finance' && (
            <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <DashboardStats
                movements={movements}
                models={models}
                patrocinadorId={userProfile.patrocinadorId}
                currentUserUsername={userProfile.username}
                currentUserName={userProfile.name}
                balance={userProfile.balance}
                totalEarnings={userProfile.totalEarnings}
                totalInvested={userProfile.totalInvested}
                totalCommissions={userProfile.role === 'visitor' ? 0 : syncedPatrocinadosCommissions}
                patrocinados={userProfile.role === 'visitor' ? [] : patrocinadosList}
                friendsCount={displayedFriends.length}
                followersCount={displayedFollowers.length}
                followingCount={displayedFollowing.length}
                referralsOnlineCount={userProfile.role === 'visitor' ? 0 : patrocinadosList.length}
                onNavigateToTab={setActiveTabTab}
                onOpenRanking={(tab) => {
                  setRankingInitialTab(tab || 'ranking');
                  setShowVictoriaSecretRanking(true);
                }}
                onOpenFriendsModal={() => {
                  setActiveSocialModalInvestor('friends');
                }}
                onOpenFollowersModal={() => {
                  setActiveSocialModalInvestor('followers');
                }}
                onOpenFollowingModal={() => {
                  setActiveSocialModalInvestor('following');
                }}
                isVisitor={userProfile.role === 'visitor'}
                onSelectModel={(model) => {
                  handleSwitchToModelProfile(model);
                }}
              />
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              {/* Alert prompt if user hasn't uploaded a project yet in standard investment cycles */}
              {(userProfile.role === 'investor' || userProfile.role === 'model') && projects.length === 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex items-center gap-3">
                  <Info className="w-5 h-5 text-amber-500 shrink-0" />
                  <div className="text-xs text-amber-800">
                    <strong>¡Atención!</strong> De acuerdo a las reglas de Fashion Finances, primero debes registrar tu proyecto antes de poder pagar para entrar en las sesiones activas de inversión. ✍️
                    <button onClick={() => setActiveTabTab('create_project')} className="text-indigo-600 font-bold ml-1 hover:underline">
                      Registra tu proyecto aquí
                    </button>
                  </div>
                </div>
              )}

              <SessionSimulator
                key={userProfile.id}
                sessions={sessions}
                userProjects={projects}
                userProfile={userProfile}
                models={models}
                historyWonLog={historyWonLog}
                onUpdateSessions={handleUpdateSessions}
                onUpdateProfile={handleUpdateProfile}
                onAddMovement={handleAddMovement}
                onAddSystemHistory={handleAddSystemHistory}
                onNavigateToTab={setActiveTabTab}
                onSelectModel={(model) => {
                  setSelectedModelForView(model);
                  setActiveTabTab('home');
                }}
                onUpdateProjects={setProjects}
              />
            </div>
          )}

          {activeTab === 'create_project' && (
            <div className="flex-1 w-full flex flex-col animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <ProjectForm
                userProjects={projects}
                userId={userProfile.id}
                onAddProject={handleAddProject}
                userVerified={userProfile.verified}
                onVerifyUserToggle={handleVerifyUserToggle}
                onNavigateToTab={setActiveTabTab}
              />
            </div>
          )}

          {activeTab === 'saved_projects' && (
            <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <SavedProjectsManager
                userProjects={projects}
                historyWonLog={historyWonLog}
                sessions={sessions}
                userProfile={userProfile}
                onUpdateSessions={handleUpdateSessions}
                onUpdateProfile={handleUpdateProfile}
                onAddMovement={handleAddMovement}
                onNavigateToTab={setActiveTabTab}
                onUpdateProjects={handleUpdateProjects}
              />
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex-1 w-full flex flex-col animate-fade-in min-h-0">
              <DirectMessageChat
                models={models}
                patrocinados={patrocinadosList}
                initialMessages={messages}
                currentUserId={userProfile.id}
                currentUserRole={userProfile.role}
                currentUserName={userProfile.name}
                currentUserUsername={userProfile.username}
                currentUserBalance={userProfile.balance}
                onSendMessage={handleSendMessage}
                selectedContactId={activeChatTargetId}
                sharedDraftImage={sharedDraftImage}
                onClearSharedDraftImage={() => setSharedDraftImage(null)}
                onSelectModel={(model) => {
                  setSelectedModelForView(model);
                  setActiveTabTab('home');
                }}
                onPatrocinateClick={handlePatrocinateClickFromChat}
                onGiftTransaction={handleGiftTransaction}
                onBack={() => {
                  const storedPrev = localStorage.getItem('previous_tab_before_chat');
                  localStorage.removeItem('previous_tab_before_chat');
                  const targetTab = (storedPrev && storedPrev !== 'chat')
                    ? storedPrev
                    : (previousTab && previousTab !== 'chat')
                      ? previousTab
                      : 'profile';
                  setActiveTabTab(targetTab as any);
                  try {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } catch {}
                }}
              />
            </div>
          )}

          {activeTab === 'profile' && userProfile && (
            <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <ModelFacebookProfile
                userProfile={userProfile}
                models={models}
                onUpdateProfile={handleUpdateProfile}
                onUpdateModels={handleUpdateModelsGlobal}
                onSendMessage={handleSendMessage}
                realLoggedInUser={userProfile}
                onOpenRanking={(tab) => {
                  if (tab) setRankingInitialTab(tab);
                  setShowVictoriaSecretRanking(true);
                }}
                onNavigateToTab={(tab, targetStoreId) => {
                  if (targetStoreId) {
                    localStorage.setItem('came_from_profile_sponsor', 'true');
                    localStorage.setItem('previous_tab_before_sponsor', activeTab);
                    setInitialSelectedStoreId(targetStoreId);
                  }
                  setPreviousTab(activeTab);
                  localStorage.setItem('previous_tab_before_chat', activeTab);
                  setActiveTabTab(tab);
                }}
                onLaunchChat={handleLaunchChatWithModel}
                onGoToModelProfile={(modelId, modelObj) => {
                  setModelViewSourceTab(activeTab);
                  if (modelObj) {
                    setSelectedModelForView(modelObj);
                    setActiveTabTab('home');
                    setProfileScrollNonce(n => n + 1);
                    scrollAppToTop();
                    return;
                  }
                  let target = models.find(m => m.id === modelId);
                  if (!target && modelId) {
                    const lower = modelId.toLowerCase().trim();
                    target = models.find(m => m.id.toLowerCase() === lower || m.name.toLowerCase().trim() === lower || m.name.toLowerCase().includes(lower) || (m.username && m.username.toLowerCase().includes(lower)));
                  }
                  if (!target && modelId) {
                    const firstName = modelId.toLowerCase().split(' ')[0];
                    if (firstName.length >= 3) {
                      target = models.find(m => m.name.toLowerCase().includes(firstName));
                    }
                  }
                  if (target) {
                    setSelectedModelForView(target);
                    setActiveTabTab('home');
                    setProfileScrollNonce(n => n + 1);
                    scrollAppToTop();
                  } else if (modelId) {
                    const fallbackModel: ModelProfile = {
                      id: modelId,
                      name: modelId.charAt(0).toUpperCase() + modelId.slice(1),
                      username: modelId.toLowerCase().replace(/\s+/g, '_'),
                      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650',
                      bio: 'Modelo oficial y creador/a participante en sesiones de alta costura.',
                      role: 'model',
                      rating: 5.0,
                      followersCount: 125000,
                      verified: true
                    };
                    setSelectedModelForView(fallbackModel);
                    setActiveTabTab('home');
                    setProfileScrollNonce(n => n + 1);
                    scrollAppToTop();
                  }
                }}
                initialSocialModal={profileSocialModalState}
                onSocialModalChange={setProfileSocialModalState}
                onLogout={handleLogout}
                foundersPositions={foundersPositions}
              />
            </div>
          )}

          {false && activeTab === 'profile' && userProfile.role !== 'model' && (
            <div className="space-y-6 animate-fade-in">
              {/* User Profile Page with TOP 10 Models Ranking visible directly in page */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Profile Card & Model Dashboard features */}
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs flex flex-col">
                  {/* Background Banner */}
                  <div className="h-52 sm:h-64 md:h-72 lg:h-[300px] bg-slate-100 relative overflow-hidden shrink-0">
                    <img 
                      src={userProfile.banner || "https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80&w=1600"} 
                      alt="Profile Banner" 
                      className="w-full h-full object-cover opacity-100"
                    />
                    
                    {/* Change Banner Overlay Trigger */}
                    <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-20">
                      <input
                        type="file"
                        accept="image/*"
                        id="user-profile-banner-direct-upload"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const dataUrl = await compressAndResizeImage(file);
                              const updatedProfile = {
                                ...userProfile,
                                banner: dataUrl
                              };
                              setUserProfile(updatedProfile);
                              setEditBanner(dataUrl);
                              
                              // Propagate changes if model
                              let nextModels = models;
                              if (userProfile.role === 'model') {
                                nextModels = models.map(m => {
                                  if (m.id === userProfile.id) {
                                    return {
                                      ...m,
                                      banner: dataUrl
                                    };
                                  }
                                  return m;
                                });
                                setModels(nextModels);
                              }
                              
                              saveStateToLocalStorage(nextModels, updatedProfile, projects, sessions, messages, movements);
                              alert('✨ ¡Imagen de fondo de perfil actualizada con éxito!');
                            } catch (err) {
                              console.error('Error compressing banner:', err);
                              alert('⚠️ Error al procesar la imagen.');
                            }
                          }
                        }}
                      />
                      <label
                        htmlFor="user-profile-banner-direct-upload"
                        className="bg-black/60 hover:bg-black/85 text-white rounded-lg px-2.5 py-1.5 text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer backdrop-blur-xs select-none transition border border-white/20"
                      >
                        <Camera className="w-3" />
                        <span>Cambiar Imagen de Fondo</span>
                      </label>
                    </div>
                  </div>

                  {/* Overlapping Content Box */}
                  <div className="p-6 pt-0 space-y-6 relative z-10">
                    <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-end text-center sm:text-left select-none">
                      <div className="-mt-12 sm:-mt-16 relative z-20 shrink-0">
                        <img
                          src={userProfile.avatar}
                          alt={userProfile.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-4 border-white bg-slate-100 shadow-md"
                        />
                      </div>
                      <div className="space-y-1 pb-1 flex-1">
                        <span className="bg-slate-100 text-slate-800 font-bold font-mono px-2 py-0.5 rounded-md text-[10px] uppercase">
                          {userProfile.role}
                        </span>
                        <h3 className="text-xl font-bold font-display text-slate-800 leading-none flex items-center pr-2 flex-wrap">
                          <span>{userProfile.name} {userProfile.lastName || ''}</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pt-1">
                          <p className="text-indigo-500 font-mono">@{userProfile.username}</p>
                          {userProfile.instagram && (
                            <p className="text-pink-600 font-medium select-text">📷 {userProfile.instagram}</p>
                          )}
                          {userProfile.tiktok && (
                            <p className="text-slate-700 font-medium font-mono select-text flex items-center gap-1">
                              <svg className="w-3.5 h-3.5 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" aria-label="TikTok">
                                <path d="M18.821 5.062a5.122 5.122 0 0 1-3.585-2.525A5.132 5.132 0 0 1 14.728.5h-2.238v14.475a2.637 2.637 0 1 1-2.637-2.637c.307 0 .604.053.88.15V9.98a6.113 6.113 0 0 0-.88-.063 6.114 6.114 0 1 0 6.114 6.114V7.025a8.318 8.318 0 0 0 4.854 1.556V5.062z" fill="#25F4EE" />
                                <path d="M19.821 6.062a5.122 5.122 0 0 1-3.585-2.525A5.132 5.132 0 0 1 15.728 1.5h-2.238v14.475a2.637 2.637 0 1 1-2.637-2.637c.307 0 .604.053.88.15V8.98a6.113 6.113 0 0 0-.88-.063 6.114 6.114 0 1 0 6.114 6.114V8.025a8.318 8.318 0 0 0 4.854 1.556V6.062z" fill="#FE2C55" />
                                <path d="M19.321 5.562a5.122 5.122 0 0 1-3.585-2.525A5.132 5.132 0 0 1 15.228 1h-3.238v14.475a2.637 2.637 0 1 1-2.637-2.637c.307 0 .604.053.88.15V9.48a6.113 6.113 0 0 0-.88-.063 6.114 6.114 0 1 0 6.114 6.114V7.525a8.318 8.318 0 0 0 4.854 1.556V5.562z" fill="#000000" />
                              </svg>
                              <span>{userProfile.tiktok}</span>
                            </p>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-semibold leading-normal pt-1">
                          Miembro oficial registrado desde {userProfile.registeredAt ? userProfile.registeredAt.split('T')[0] : '2026-05-31'}.
                        </p>
                      </div>
                    </div>

                    {/* Bio/Description Display & Edit Box */}
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Sobre mí</span>
                        <button 
                          onClick={() => {
                            setEditAvatar(userProfile.avatar || '');
                            setEditBanner(userProfile.banner || '');
                            setEditLastName(userProfile.lastName || '');
                            setEditInstagram(userProfile.instagram || '');
                            setEditTikTok(userProfile.tiktok || '');
                            setEditBio(userProfile.bio || '');
                            setEditDireccion(userProfile.direccion || '');
                            setEditTelefono(userProfile.telefono || '');
                            setEditEmail(userProfile.email || '');
                            setEditShareDireccion(userProfile.shareDireccion !== false);
                            setEditShareTelefono(userProfile.shareTelefono !== false);
                            setEditShareEmail(userProfile.shareEmail !== false);
                            setIsEditingProfile(!isEditingProfile);
                          }} 
                          className="text-indigo-600 hover:text-indigo-800 font-semibold text-xs cursor-pointer flex items-center gap-1"
                        >
                          ✏️ {isEditingProfile ? 'Cancelar' : 'Editar Perfil'}
                        </button>
                      </div>
                      {isEditingProfile ? (
                        <form onSubmit={handleSaveProfileChanges} className="space-y-3 pt-1">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                                Cargar Foto de Perfil
                              </label>
                              <div className="flex items-center gap-3">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      try {
                                        const compressed = await compressAndResizeImage(file);
                                        setEditAvatar(compressed);
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }
                                  }}
                                  className="hidden"
                                  id="profile-avatar-upload-desktop"
                                />
                                <label
                                  htmlFor="profile-avatar-upload-desktop"
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] px-3 py-1.5 rounded-lg shrink-0 transition cursor-pointer flex items-center gap-1.5"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>Elegir Foto</span>
                                </label>
                                {editAvatar ? (
                                  <img src={editAvatar || undefined} alt="Profile preview" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                                ) : (
                                  <span className="text-slate-400 text-xs">Sin foto</span>
                                )}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                                Cargar Imagen de Fondo (Banner)
                              </label>
                              <div className="flex items-center gap-3">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      try {
                                        const compressed = await compressAndResizeImage(file);
                                        setEditBanner(compressed);
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }
                                  }}
                                  className="hidden"
                                  id="profile-banner-upload-desktop"
                                />
                                <label
                                  htmlFor="profile-banner-upload-desktop"
                                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-[11px] px-3 py-1.5 rounded-lg shrink-0 transition cursor-pointer flex items-center gap-1.5"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>Elegir Imagen</span>
                                </label>
                                {editBanner ? (
                                  <img src={editBanner || undefined} alt="Banner preview" className="w-12 h-8 rounded object-cover border border-slate-200" />
                                ) : (
                                  <span className="text-slate-400 text-xs">Sin imagen</span>
                                )}
                              </div>
                            </div>
                          </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                              Apellidos
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. Alvarez"
                              value={editLastName}
                              onChange={(e) => setEditLastName(e.target.value)}
                              className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                              Instagram
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. @carmen"
                              value={editInstagram}
                              onChange={(e) => setEditInstagram(e.target.value)}
                              className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                              Tik Tok
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. @carmen_tiktok"
                              value={editTikTok}
                              onChange={(e) => setEditTikTok(e.target.value)}
                              className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                            Descripción de Mí (Bio)
                          </label>
                          <textarea
                            maxLength={300}
                            rows={3}
                            placeholder="Escribe algo sobre ti para que los patrocinadores y amigos te conozcan..."
                            value={editBio}
                            onChange={(e) => setEditBio(e.target.value)}
                            className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550 resize-none"
                          />
                          <span className="text-[9px] text-slate-400 block text-right mt-0.5 font-mono">
                            {editBio.length}/300 caracteres
                          </span>
                        </div>

                        {userProfile.role !== 'model' && (
                          <>
                         <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                            Dirección
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. Calle Gran Vía 45, Madrid"
                            value={editDireccion}
                            onChange={(e) => setEditDireccion(e.target.value)}
                            className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                          />
                          <div className="mt-1.5 flex items-center gap-2 bg-slate-100/50 p-2 rounded-md border border-slate-200/50">
                            <input
                              type="checkbox"
                              id="share-direccion-checkbox"
                              checked={editShareDireccion}
                              onChange={(e) => setEditShareDireccion(e.target.checked)}
                              className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                            />
                            <label htmlFor="share-direccion-checkbox" className="text-[10px] text-slate-600 font-medium cursor-pointer select-none flex items-center gap-1">
                              <span>Compartir dirección de contacto</span>
                              <span className="text-[9px] text-slate-400">({editShareDireccion ? 'Público 🌐' : 'Privado 🔒'})</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                            Teléfono
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. +34 612 345 678"
                            value={editTelefono}
                            onChange={(e) => setEditTelefono(e.target.value)}
                            className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                          />
                          <div className="mt-1.5 flex items-center gap-2 bg-slate-100/50 p-2 rounded-md border border-slate-200/50">
                            <input
                              type="checkbox"
                              id="share-telefono-checkbox"
                              checked={editShareTelefono}
                              onChange={(e) => setEditShareTelefono(e.target.checked)}
                              className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                            />
                            <label htmlFor="share-telefono-checkbox" className="text-[10px] text-slate-600 font-medium cursor-pointer select-none flex items-center gap-1">
                              <span>Compartir teléfono de contacto</span>
                              <span className="text-[9px] text-slate-400">({editShareTelefono ? 'Público 🌐' : 'Privado 🔒'})</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                            Correo Electrónico (Email)
                          </label>
                          <input
                            type="email"
                            placeholder="Ej. carmen@example.com"
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            className="bg-white border border-slate-200 rounded-lg w-full px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-550"
                          />
                          <div className="mt-1.5 flex items-center gap-2 bg-slate-100/50 p-2 rounded-md border border-slate-200/50">
                            <input
                              type="checkbox"
                              id="share-email-checkbox"
                              checked={editShareEmail}
                              onChange={(e) => setEditShareEmail(e.target.checked)}
                              className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                            />
                            <label htmlFor="share-email-checkbox" className="text-[10px] text-slate-600 font-medium cursor-pointer select-none flex items-center gap-1">
                              <span>Compartir correo electrónico</span>
                              <span className="text-[9px] text-slate-400">({editShareEmail ? 'Público 🌐' : 'Privado 🔒'})</span>
                            </label>
                          </div>
                        </div>
                          </>
                        )}


                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg transition"
                          >
                            Guardar Cambios
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingProfile(false)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold py-1.5 px-3 rounded-lg transition"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="text-xs text-slate-655 leading-relaxed italic">
                        {userProfile.bio || 'Sin descripción redactada de momento. Haz clic en "Editar Perfil" para añadir tu biografía.'}
                      </p>
                    )}
                  </div>

                  {/* Contact Info Card showing Address, Phone, Email */}
                  {userProfile.role !== 'model' && (
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block pb-1 border-b border-slate-200/50">
                        Información de Contacto
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Dirección</span>
                            {userProfile.shareDireccion === false ? (
                              <span className="text-[8px] bg-pink-50 text-pink-600 border border-pink-200/50 px-1 rounded font-bold uppercase tracking-wider">Privado 🔒</span>
                            ) : (
                              <span className="text-[8px] bg-emerald-50 text-emerald-600 border border-emerald-200/50 px-1 rounded font-bold uppercase tracking-wider">Público 🌐</span>
                            )}
                          </div>
                          <p className={`font-semibold break-words ${userProfile.shareDireccion === false ? 'text-slate-400 italic text-[11px]' : 'text-slate-850'}`}>
                            {userProfile.shareDireccion === false 
                              ? 'Oculto por privacidad' 
                              : (userProfile.direccion || 'No especificada')}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Teléfono</span>
                            {userProfile.shareTelefono === false ? (
                              <span className="text-[8px] bg-pink-50 text-pink-600 border border-pink-200/50 px-1 rounded font-bold uppercase tracking-wider">Privado 🔒</span>
                            ) : (
                              <span className="text-[8px] bg-emerald-50 text-emerald-600 border border-emerald-200/50 px-1 rounded font-bold uppercase tracking-wider">Público 🌐</span>
                            )}
                          </div>
                          <p className={`font-semibold ${userProfile.shareTelefono === false ? 'text-slate-400 italic text-[11px]' : 'text-slate-850'}`}>
                            {userProfile.shareTelefono === false 
                              ? 'Oculto por privacidad' 
                              : (userProfile.telefono || 'No especificado')}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Correo Electrónico (Email)</span>
                            {userProfile.shareEmail === false ? (
                              <span className="text-[8px] bg-pink-50 text-pink-600 border border-pink-200/50 px-1 rounded font-bold uppercase tracking-wider">Privado 🔒</span>
                            ) : (
                              <span className="text-[8px] bg-emerald-50 text-emerald-600 border border-emerald-200/50 px-1 rounded font-bold uppercase tracking-wider">Público 🌐</span>
                            )}
                          </div>
                          <p className={`font-semibold ${userProfile.shareEmail === false ? 'text-slate-400 italic text-[11px]' : 'text-indigo-600 break-all'}`}>
                            {userProfile.shareEmail === false 
                              ? 'Oculto por privacidad' 
                              : (userProfile.email || 'No especificado')}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* General settings stats inside Profile page */}
                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                    <div className="bg-slate-50/50 rounded-xl p-3 text-center border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase">Estado de Cuenta</span>
                      <strong className="text-slate-800 text-sm font-semibold">{userProfile.verified ? 'Verificado ✓' : 'Pendiente'}</strong>
                    </div>

                    <div className="bg-slate-50/50 rounded-xl p-3 text-center border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase">Rondas Ganadas</span>
                      <strong className="text-slate-800 text-sm font-semibold">{historyWonLog.length} Completadas</strong>
                    </div>
                  </div>

                  {/* AMIGOS, SEGUIDORES & SEGUIDOS BUTTONS FOR INVESTOR (HORIZONTAL & COMPACT) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setActiveSocialModalInvestor('friends')}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-pink-200 bg-gradient-to-r from-white to-pink-50/40 hover:from-pink-50 hover:to-pink-100/40 transition duration-150 cursor-pointer text-left select-none text-slate-800"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <UserPlus2 className="w-4 h-4 text-pink-550 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[8.5px] uppercase font-bold text-pink-500 tracking-wider font-mono block truncate">Amigos</span>
                          <span className="text-xs font-black text-slate-800 font-mono">{displayedFriends.length}</span>
                        </div>
                      </div>
                      <span className="text-[9.5px] font-bold text-pink-600 flex items-center gap-0.5 shrink-0">Ver todos <span className="text-[7.5px]">→</span></span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSocialModalInvestor('followers')}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-pink-200 bg-gradient-to-r from-white to-pink-50/40 hover:from-pink-50 hover:to-pink-100/40 transition duration-150 cursor-pointer text-left select-none text-slate-800"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-4 h-4 text-pink-550 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[8.5px] uppercase font-bold text-pink-500 tracking-wider font-mono block truncate">Seguidores</span>
                          <span className="text-xs font-black text-slate-800 font-mono">{displayedFollowers.length}</span>
                        </div>
                      </div>
                      <span className="text-[9.5px] font-bold text-pink-600 flex items-center gap-0.5 shrink-0">Ver todos <span className="text-[7.5px]">→</span></span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSocialModalInvestor('following')}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border border-slate-200/90 bg-white hover:bg-pink-50/40 hover:border-pink-300 transition duration-150 cursor-pointer text-left select-none text-slate-800 shadow-xs"
                      title="Ver todos los usuarios que sigo"
                      id="card-social-seguidos-z"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserCheck className="w-5 h-5 text-slate-900 shrink-0 stroke-[2.2]" />
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-black text-[#e11d48] tracking-wider font-mono block leading-tight whitespace-nowrap">
                            Siguiendo
                          </span>
                          <span className="text-xl font-black text-slate-900 font-mono leading-none block mt-0.5">
                            {displayedFollowing.length}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-[#e11d48] flex items-center gap-1 shrink-0 uppercase tracking-wide font-sans hover:underline whitespace-nowrap">
                        VER TODOS →
                      </span>
                    </button>
                  </div>

                  {/* Historic Won Sessions list */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Historial de Ganancias del Usuario (Guardadas tras Cierre)
                    </h4>
                    {historyWonLog.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No tienes rondas guardadas en tu backoffice todavía.</p>
                    ) : (
                      <div className="space-y-2">
                        {historyWonLog.map((log) => (
                          <div key={log.id} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center text-xs">
                            <div>
                              <strong className="text-slate-800">{log.title}</strong>
                              <p className="text-[10px] text-slate-400">{new Date(log.date).toLocaleDateString()}</p>
                            </div>
                            <span className="text-emerald-600 font-bold font-mono">+{log.prize.toFixed(2)}€</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

                {/* Right side: Top 10 models rank inside user profiles as direct inducement */}
                <div className="lg:col-span-4 bg-slate-950 text-white rounded-2xl p-5 space-y-4 shadow-sm border border-slate-900">
                  <div>
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-400" />
                      <span>Ranking Top 10 Modelos</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      La competencia incentiva a los modelos a conseguir más mecenas en Fashion Finances.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {models.slice(0, 10).map((m, idx) => {
                      let podiumColor = 'text-slate-400';
                      if (idx === 0) podiumColor = 'text-amber-400';
                      else if (idx === 1) podiumColor = 'text-slate-300';
                      else if (idx === 2) podiumColor = 'text-amber-600';

                      return (
                        <div
                          key={m.id}
                          onClick={() => {
                            setSelectedModelForView(m);
                            setActiveTabTab('home');
                          }}
                          className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800 text-xs hover:bg-slate-800 hover:border-slate-700 cursor-pointer transition-all group"
                        >
                          <div className="flex items-center gap-2 max-w-[70%] text-left">
                            <span className={`font-bold font-mono text-xs w-4 text-center ${podiumColor}`}>
                              #{idx + 1}
                            </span>
                            <img src={m.avatar} alt={m.name} referrerPolicy="no-referrer" className="w-6 h-6 rounded-md object-cover transition-transform group-hover:scale-105" />
                            <span className="font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors truncate">{m.name}</span>
                          </div>
                          <div className="flex items-center gap-1 font-semibold text-rose-400">
                            <Heart className="w-3 h-3 fill-current" />
                            <span>{m.totalLikes}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'patrocinados' && (
            <div className="flex-1 w-full flex flex-col space-y-6 animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <PatrocinadosView
                patrocinados={patrocinadosList}
                models={models}
                patrocinadorId={userProfile.patrocinadorId}
                currentUser={userProfile}
                onAddPatrocinado={handleAddPatrocinado}
                onDeletePatrocinado={handleDeletePatrocinado}
                onRecordCommission={handleRecordPatrocinadoCommission}
                onOpenRegisterForm={() => {
                  const myRef = getOrAssignReferenceNumber(
                    userProfile.id,
                    userProfile.username,
                    userProfile.referenceNumber
                  );
                  setRegSponsorId(myRef);
                  setRegError(null);
                  setIsReferralInvite(true);
                  setShowRegisterModal(true);
                }}
                onSelectModel={(model) => {
                  setSelectedModelForView(model);
                  setModelViewSourceTab('patrocinados');
                  setActiveTabTab('home');
                }}
              />
            </div>
          )}

          {activeTab === 'transfer_balance' && userProfile.role !== 'visitor' && (
            <div className="flex-1 w-full flex flex-col animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <Suspense fallback={lazyViewFallback}>
                <TransferBalancePage
                  userProfile={userProfile}
                  models={models}
                  friendsList={displayedFriends}
                  onExecuteTransfer={async ({ recipient, amount, concept, referenceCode }) => {
                    const activeProf = userProfileRef.current || userProfile;
                    if (!activeProf) {
                      throw new Error('Debes iniciar sesión para realizar una transferencia.');
                    }
                    const currentBalance = Number(activeProf.balance || 0);
                    const safeAmount = Number(amount.toFixed(2));
                    if (!Number.isFinite(safeAmount) || safeAmount <= 0) {
                      throw new Error('El importe de la transferencia no es válido.');
                    }
                    if (safeAmount > currentBalance + 0.0001) {
                      throw new Error('Saldo insuficiente en tu Backoffice.');
                    }

                    const nextBalance = Number(Math.max(0, currentBalance - safeAmount).toFixed(2));
                    const nextProfile: UserSessionProfile = {
                      ...activeProf,
                      balance: nextBalance
                    };
                    userProfileRef.current = nextProfile;
                    setUserProfile(nextProfile);

                    const recipientHandle = (recipient.username || '').replace(/^@/, '');
                    const movementDesc = `Transferencia de saldo a ${recipient.name}${recipientHandle ? ` (@${recipientHandle})` : ''}${concept ? ` · ${concept}` : ''} (${referenceCode})`;

                    updateLocalRegisteredUsersBalance(
                      {
                        id: nextProfile.id,
                        username: nextProfile.username,
                        email: nextProfile.email
                      },
                      nextBalance
                    );

                    void pushWalletBalanceToServer({
                      id: nextProfile.id,
                      username: nextProfile.username,
                      email: nextProfile.email,
                      name: nextProfile.name,
                      balance: nextBalance,
                      delta: -safeAmount,
                      reason: movementDesc
                    });

                    handleAddMovement({
                      id: `mov-trf-${Date.now()}`,
                      userId: nextProfile.id,
                      type: 'withdrawal',
                      amount: safeAmount,
                      date: new Date().toISOString(),
                      description: movementDesc
                    });
                  }}
                  onOpenFriendsModal={() => {
                    if (userProfile.role === 'model') {
                      setActiveTabTab('home');
                      setProfileSocialModalState('friends');
                      window.dispatchEvent(new CustomEvent('open-friends-modal-tab', { detail: { subTab: 'friends' } }));
                    } else {
                      setActiveTabTab('profile');
                      setActiveSocialModalInvestor('friends');
                      setInvestorFriendsSubTab('friends');
                    }
                  }}
                  canRecharge={isAdrianaLimaAccount}
                  onOpenAddFunds={() => {
                    if (isAdrianaLimaAccount) setShowAddFundsModal(true);
                  }}
                />
              </Suspense>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="flex-1 w-full flex flex-col animate-fade-in min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px]">
              <ContactPage
                userProfile={userProfile}
                onBack={() => {
                  const fallbackTab =
                    previousTab && previousTab !== 'contact'
                      ? (previousTab as any)
                      : userProfile.role === 'model'
                        ? 'home'
                        : 'profile';
                  setActiveTabTab(fallbackTab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}

          {(hasMountedCastingLive || activeTab === 'casting_live') && (
          <div className={activeTab === 'casting_live' ? 'space-y-4 max-md:space-y-0 animate-fade-in pt-0 w-full max-w-full overflow-x-hidden min-w-0 max-md:h-full max-md:overflow-hidden flex-1 flex flex-col min-h-[max(calc(100vh-140px),680px)] lg:min-h-0 max-md:min-h-0' : 'hidden'}>
            <Suspense fallback={lazyViewFallback}>
            <CastingLiveSection
              isActiveTab={activeTab === 'casting_live'}
              models={models}
              userProfile={userProfile}
              userProjects={projects}
              historyWonLog={historyWonLog}
              sessions={sessions}
              selectedLiveModelId={selectedLiveModelId}
              initialSelectedStoreId={initialSelectedStoreId}
              onClearSelectedStoreId={() => setInitialSelectedStoreId(null)}
              onUpdateSessions={handleUpdateSessions}
              onAddSystemHistory={handleAddSystemHistory}
              onOpenChatWithModel={(modelId) => {
                const target = models.find(m => m.id === modelId || m.username.toLowerCase() === modelId.toLowerCase()) ||
                               patrocinadosList.find(p => p.id === modelId || p.username.toLowerCase() === modelId.toLowerCase());
                const targetId = target ? target.id : modelId;
                setPreviousTab('casting_live');
                setActiveChatTargetId(targetId);
                setActiveTabTab('chat');
              }}
              onGoToModelProfile={(modelId, modelObj) => {
                setModelViewSourceTab('casting_live');
                if (modelObj) {
                  setSelectedModelForView(modelObj);
                  setActiveTabTab('home');
                  setProfileScrollNonce(n => n + 1);
                  scrollAppToTop();
                  return;
                }
                let target = models.find(m => m.id === modelId);
                if (!target && modelId) {
                  const lower = modelId.toLowerCase().trim();
                  target = models.find(m => m.id.toLowerCase() === lower || m.name.toLowerCase().trim() === lower || m.name.toLowerCase().includes(lower) || (m.username && m.username.toLowerCase().includes(lower)));
                }
                if (!target && modelId) {
                  const firstName = modelId.toLowerCase().split(' ')[0];
                  if (firstName.length >= 3) {
                    target = models.find(m => m.name.toLowerCase().includes(firstName));
                  }
                }
                if (target) {
                  setSelectedModelForView(target);
                  setActiveTabTab('home');
                  setProfileScrollNonce(n => n + 1);
                  scrollAppToTop();
                } else if (modelId) {
                  const isAdriana = modelId.toLowerCase().includes('adriana');
                  const isAlessandra = modelId.toLowerCase().includes('alessandra');
                  const isSophia = modelId.toLowerCase().includes('sophia');
                  const isAlexander = modelId.toLowerCase().includes('alexander');

                  const fallbackName = isAdriana ? 'Adriana Lima' : isAlessandra ? 'Alessandra Ambrosio' : isSophia ? 'Sophia Loren' : isAlexander ? 'Alexander Vance' : (modelId.startsWith('f-') ? (modelId === 'f-1' ? 'Adriana Lima' : modelId === 'f-2' ? 'Gisele Bündchen' : modelId === 'f-3' ? 'Marcus Vance' : modelId === 'f-4' ? 'Sienna Cole' : modelId === 'f-5' ? 'Liam Cooper' : modelId === 'f-6' ? 'Elena Rostova' : 'Modelo') : modelId);

                  const fallbackUsername = isAdriana ? 'adrianalima_w1' : isAlessandra ? 'alessandraambrosio_w2' : isSophia ? 'sophialoren_w3' : isAlexander ? 'alexandervance_m1' : modelId.toLowerCase().replace(/\s+/g, '_');

                  const fallbackAvatar = isAdriana ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650' : isAlessandra ? 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650' : isSophia ? 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650' : isAlexander ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650' : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650';

                  const fallbackModel: ModelProfile = {
                    id: modelId,
                    name: fallbackName,
                    username: fallbackUsername,
                    avatar: fallbackAvatar,
                    bio: 'Top 1 Modelo Femenina Global. Creadora oficial registrada, enfocada en conectar inversores con proyectos potentes.',
                    role: 'model',
                    rating: 5.0,
                    followersCount: 210400,
                    totalLikes: 14960,
                    verified: true
                  };
                  setSelectedModelForView(fallbackModel);
                  setActiveTabTab('home');
                  setProfileScrollNonce(n => n + 1);
                  scrollAppToTop();
                }
              }}
              onNavigateToTab={(tab, targetStoreId) => {
                setPreviousTab(activeTab);
                if (targetStoreId) {
                  localStorage.setItem('came_from_profile_sponsor', 'true');
                  localStorage.setItem('previous_tab_before_sponsor', activeTab);
                  setInitialSelectedStoreId(targetStoreId);
                }
                setActiveTabTab(tab);
              }}
              onUpdateUserProfile={handleUpdateProfile}
              onAddMovement={handleAddMovement}
              onGiftTransaction={handleGiftTransaction}
              onOpenHashtag={handleOpenHashtag}
              onOpenRanking={(tab?: 'ranking' | 'premios' | 'hall_of_fame' | 'regalos') => {
                setRankingInitialTab(tab || 'ranking');
                setShowVictoriaSecretRanking(true);
              }}
            />
            </Suspense>
          </div>
          )}

          {activeTab === 'hashtag' && (
            <div className="w-full animate-fade-in pb-12">
              <HashtagDetailPage
                hashtag={selectedHashtag}
                onBack={() => {
                  const fallbackTab = (previousTab && previousTab !== 'hashtag') ? (previousTab as any) : 'casting_live';
                  setActiveTabTab(fallbackTab);
                }}
                onSelectHashtag={(t) => {
                  setSelectedHashtag(t);
                  try {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } catch {}
                }}
                onGoToModelProfile={(modelId) => {
                  const target = models.find(m => m.id === modelId || m.username.toLowerCase() === modelId.toLowerCase());
                  if (target) {
                    setSelectedModelForView(target);
                    setModelViewSourceTab('hashtag');
                    setActiveTabTab('home');
                  }
                }}
                onGoToProject={() => {
                  setActiveTabTab('sessions');
                }}
                allVideos={(() => {
                  try {
                    const raw = localStorage.getItem('coll_casting_live_videos');
                    if (raw) {
                      const parsed = JSON.parse(raw);
                      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
                    }
                  } catch {}
                  return [];
                })()}
                models={models}
                projects={projects}
                currentUser={userProfile || undefined}
              />
            </div>
          )}
        </section>
      </main>
      </>
      )}

      {/* --- MODAL DIALOGS --- */}

      {/* 1. Add simulated Funds modal */}
      {showAddFundsModal && isAdrianaLimaAccount && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[1px] p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddFundsModal(false);
          }}
        >
          <div className="bg-[#0c1322]/95 border border-slate-700/80 rounded-2xl w-full max-w-sm p-6 text-white text-xs space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-md">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-indigo-400" />
              <span>Añadir Fondos Simulación (Backoffice)</span>
            </h3>
            <p className="text-slate-300">
              Carga saldo líquido para probar la inversión de entrada en mesas y registrar proyectos.
            </p>

            <form onSubmit={handleAddFundsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Monto en Euros (EUR)</label>
                <input
                  type="number"
                  required
                  min={0.01}
                  step="any"
                  inputMode="decimal"
                  value={addFundsAmount}
                  onChange={(e) => setAddFundsAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddFundsModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-semibold transition cursor-pointer"
                >
                  Confirmar Depósito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🎬 1.5. Interactivo Ranking Video Player Modal (As requested: clicking landing page images launches the video on image.png page) */}
      {rankingVideoPlayUrl && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative bg-slate-900 border border-slate-700/50 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[92vh] text-white">
            
            {/* Header overlay */}
            <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center pointer-events-none">
              <span className="bg-[#fe2c55] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-lg">
                🔴 EN CASTING
              </span>
              <button
                type="button"
                onClick={() => {
                  setRankingVideoPlayUrl(null);
                  setRankingVideoModelName(null);
                }}
                className="pointer-events-auto bg-black/40 hover:bg-black/70 text-white rounded-full w-8 h-8 flex items-center justify-center transition border border-white/20 cursor-pointer"
                title="Cerrar pasarela de vídeo"
              >
                ✕
              </button>
            </div>

            {/* Premium Video Container */}
            <div className="relative aspect-[9/16] bg-black flex items-center justify-center overflow-hidden flex-1 select-none">
              <video
                key={rankingVideoPlayUrl}
                src={rankingVideoPlayUrl || undefined}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
                controls
              />
              
              {/* Bottom linear color block gradient overlay */}
              <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent pointer-events-none" />
              
              {/* Floating Heart Button / Likes Decoration */}
              <button
                type="button"
                onClick={() => {
                  alert("💖 ¡Te gusta este vídeo! Se ha añadido un voto al ranking de este artista.");
                }}
                className="absolute right-4 bottom-20 bg-black/55 hover:bg-[#fe2c55]/80 text-white p-3 rounded-full transition border border-white/10 flex flex-col items-center justify-center gap-1 cursor-pointer scale-100 hover:scale-110 active:scale-95"
              >
                <Heart className="w-5 h-5 fill-current text-rose-500" />
                <span className="text-[9px] font-mono font-bold">VOTAR</span>
              </button>
            </div>

            {/* Model Profile Info & Interactive Actions */}
            <div className="p-5 bg-slate-950 border-t border-slate-800 space-y-3">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-tr from-pink-500 to-amber-400 p-0.5 rounded-full shadow-inner">
                  <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-950 flex items-center justify-center font-extrabold text-xs uppercase overflow-hidden">
                    {rankingVideoModelName?.charAt(0) || '⭐'}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-black tracking-tight">{rankingVideoModelName}</h4>
                  <p className="text-[10px] text-slate-400 font-mono">ID de la Estrella de Moda</p>
                </div>
                <span className="ml-auto bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold uppercase border border-emerald-500/20 px-2 py-0.5 rounded-md flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>ONLINE</span>
                </span>
              </div>

              <p className="text-[11px] text-slate-350 leading-relaxed">
                Este vídeo fue cargado mediante el concurso de selección de patrocinio oficial en Fashion Finances. Si eres sponsor, puedes obtener comisiones de su red de afiliados.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const matched = models.find(m => m.name === rankingVideoModelName);
                    if (matched) {
                      setSelectedModelForView(matched);
                      setActiveTabTab('home');
                    } else {
                      alert("Has seleccionado patrocinar a esta estrella virtual del ranking.");
                    }
                    setRankingVideoPlayUrl(null);
                    setRankingVideoModelName(null);
                  }}
                  className="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl uppercase tracking-wider transition active:scale-97 text-center border-0 cursor-pointer"
                >
                  Patrocinar Estrella
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRankingVideoPlayUrl(null);
                    setRankingVideoModelName(null);
                  }}
                  className="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-extrabold text-xs rounded-xl uppercase tracking-wider transition border-0 cursor-pointer"
                >
                  Regresar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 2. Registration account Modal */}
      <RegisterModal
        show={showRegisterModal}
        onClose={() => {
          setShowRegisterModal(false);
          setRegError(null);
          setIsReferralInvite(false);
        }}
        onOpenLogin={() => setShowLoginModal(true)}
        onSubmit={handleRegisterNewAccount}
        models={models}
        regName={regName}
        setRegName={setRegName}
        regLastName={regLastName}
        setRegLastName={setRegLastName}
        regUsername={regUsername}
        setRegUsername={setRegUsername}
        regInstagram={regInstagram}
        setRegInstagram={setRegInstagram}
        regTikTok={regTikTok}
        setRegTikTok={setRegTikTok}
        regDireccion={regDireccion}
        setRegDireccion={setRegDireccion}
        regCiudad={regCiudad}
        setRegCiudad={setRegCiudad}
        regCodigoPostal={regCodigoPostal}
        setRegCodigoPostal={setRegCodigoPostal}
        regPais={regPais}
        setRegPais={setRegPais}
        regTelefono={regTelefono}
        setRegTelefono={setRegTelefono}
        regEmail={regEmail}
        setRegEmail={setRegEmail}
        regPassword={regPassword}
        setRegPassword={setRegPassword}
        regRole={regRole}
        setRegRole={setRegRole}
        regGender={regGender}
        setRegGender={setRegGender}
        regSponsorId={regSponsorId}
        setRegSponsorId={setRegSponsorId}
        sponsorSearchQuery={sponsorSearchQuery}
        setSponsorSearchQuery={setSponsorSearchQuery}
        regError={regError}
        isReferralInvite={isReferralInvite}
      />

      {/* ✉️ Modal de Bienvenida con Nº de Referencia Único tras Registrarse */}
      {showWelcomeEmailModal && pendingWelcomeProfile && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white border-2 border-pink-200 rounded-3xl w-full max-w-md p-6 sm:p-8 text-slate-900 space-y-5 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-200 text-[#d9006c] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-serif font-black text-slate-950">¡Bienvenido/a a Fashion Finances!</h3>
              <p className="text-xs text-slate-600">
                Tu cuenta <strong>@{pendingWelcomeProfile.username}</strong> ha sido creada correctamente.
              </p>
            </div>
            <div className="bg-rose-50/70 border border-pink-200 rounded-2xl p-4 space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-500 block">
                Tu Número de Referencia Personal
              </span>
              <p className="text-xl font-mono font-black text-rose-950">
                #{pendingWelcomeProfile.referenceNumber}
              </p>
              <p className="text-[11px] font-mono font-semibold text-rose-700 break-all">
                {buildFashionFinancesReferralUrl(pendingWelcomeProfile.referenceNumber)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleActivateAccountFromWelcomeEmail}
              className="w-full py-3 bg-gradient-to-r from-[#d9006c] to-[#ec4899] hover:brightness-105 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer border-0 transition"
            >
              Activar Cuenta e Iniciar Sesión
            </button>
          </div>
        </div>
      )}

      {/* 3. Friends Circle Modal */}
      {showFriendsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl p-6 sm:p-8 text-white space-y-6 my-8 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-100 flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <Users className="w-5 h-5" />
                  </span>
                  <span>Mi Círculo Social ({friendsList.length + followersList.length + followingList.length})</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Gestiona tus vínculos de amistad, seguidores y modelos que sigues en Fashion Finances.
                </p>
              </div>
              <button
                onClick={() => setShowFriendsModal(false)}
                className="text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 p-2 rounded-xl transition cursor-pointer font-bold text-xs"
              >
                ✕ Cerrar
              </button>
            </div>

            {/* Tabs Selector inside Modal */}
            <div className="flex border-b border-slate-800 p-0.5 bg-slate-950/45 rounded-xl shrink-0">
              <button
                onClick={() => setFriendsActiveTab('friends')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  friendsActiveTab === 'friends'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🤝 Amigos ({friendsList.length})
              </button>
              <button
                onClick={() => setFriendsActiveTab('followers')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  friendsActiveTab === 'followers'
                    ? 'bg-amber-600/90 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📣 Seguidores ({followersList.length})
              </button>
              <button
                onClick={() => setFriendsActiveTab('following')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  friendsActiveTab === 'following'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                👀 Seguidos ({followingList.length})
              </button>
            </div>

            {/* Scrollable Container */}
            <div className="space-y-6 overflow-y-auto pr-1 flex-1">
              
              {/* Part 1: Friends list */}
              {friendsActiveTab === 'friends' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-widest mt-1">
                    Amigos conectados recíprocamente
                  </h4>

                  {friendsList.length === 0 ? (
                    <div className="p-6 text-center bg-slate-950/50 rounded-2xl border border-slate-800 text-xs text-slate-500 italic space-y-1">
                      <p>No tienes amigos en tu círculo todavía.</p>
                      <p className="text-[10px]">Agrega algunos de tus modelos preferidos del catálogo.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {friendsList.map((friend) => (
                        <div
                          key={friend.id}
                          className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between gap-4 transition hover:border-slate-705 shadow-md"
                        >
                          <div 
                            onClick={() => {
                              const modelData = models.find(m => m.username === friend.username || m.id === friend.id);
                              if (modelData) {
                                handleSwitchToModelProfile(modelData);
                                setShowFriendsModal(false);
                              }
                            }}
                            className="flex gap-3 cursor-pointer hover:bg-slate-900/45 p-1 rounded-xl transition duration-150"
                            title="Ver y simular perfil de este usuario"
                          >
                            <div className="relative shrink-0 font-sans">
                              <img
                                src={friend.avatar}
                                alt={friend.name}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-xl object-cover border border-slate-850"
                              />
                              <span 
                                className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
                                  friend.online ? 'bg-emerald-500' : 'bg-slate-600'
                                }`} 
                                title={friend.online ? 'En línea' : 'Desconectado'}
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-xs text-slate-100 truncate block hover:text-indigo-400">
                                  {friend.name}
                                </span>
                                <span className="bg-slate-800/85 text-[9px] font-semibold text-indigo-300 font-mono px-1.5 py-0.2 rounded uppercase">
                                  {friend.role}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowFriendsModal(false);
                                  window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: friend.username, name: friend.name } }));
                                }}
                                className="text-[10px] text-slate-450 hover:text-indigo-400 hover:underline font-mono cursor-pointer inline-flex items-center gap-0.5 text-left"
                                title={`Ver perfil de @${friend.username}`}
                              >
                                <span>@{friend.username}</span>
                                <span className="text-[8px]">↗</span>
                              </button>
                              <p className="text-[10px] text-slate-350 leading-relaxed font-sans line-clamp-2 italic">
                                "{friend.bio}"
                              </p>
                            </div>
                          </div>

                          {/* Interactive Buttons */}
                          <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800/50 text-[10px]">
                            <button
                              onClick={() => handleMessageFriend(friend.username)}
                              className="bg-slate-800 hover:bg-indigo-600 hover:text-white transition py-1.5 rounded-lg font-semibold cursor-pointer text-center text-slate-200"
                            >
                              💬 Mensaje
                            </button>
                            
                            <button
                              onClick={() => handleGiftFriend(friend.id, friend.name)}
                              className="bg-emerald-600/20 hover:bg-emerald-600 hover:text-white text-emerald-400 transition py-1.5 rounded-lg font-semibold cursor-pointer text-center"
                              title="Enviar regalo de €10.00 ficticios"
                            >
                              🎁 Regalar €10
                            </button>

                            <button
                              onClick={() => handleDeleteFriend(friend.id, friend.name)}
                              className="bg-slate-900 hover:bg-rose-600/35 hover:text-rose-400 text-slate-400 transition py-1.5 rounded-lg font-semibold cursor-pointer text-center"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Part 2: Followers list */}
              {friendsActiveTab === 'followers' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest mt-1">
                    Personas que te siguen
                  </h4>

                  {followersList.length === 0 ? (
                    <div className="p-6 text-center bg-slate-950/50 rounded-2xl border border-slate-800 text-xs text-slate-500 italic">
                      No tienes seguidores todavía.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {followersList.map((follower) => {
                        const isFollowingBack = followingList.some(f => f.username === follower.username);
                        return (
                          <div
                            key={follower.id}
                            className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between gap-4 transition hover:border-slate-705 shadow-md"
                          >
                            <div 
                              onClick={() => {
                                const modelData = models.find(m => m.username === follower.username || m.id === follower.id);
                                if (modelData) {
                                  handleSwitchToModelProfile(modelData);
                                  setShowFriendsModal(false);
                                }
                              }}
                              className="flex gap-3 cursor-pointer hover:bg-slate-900/45 p-1 rounded-xl transition duration-155"
                              title="Ver y simular perfil de este usuario"
                            >
                              <div className="relative shrink-0">
                                <img
                                  src={follower.avatar}
                                  alt={follower.name}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-xl object-cover border border-slate-800"
                                />
                                <span 
                                  className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
                                    follower.online ? 'bg-emerald-500' : 'bg-slate-600'
                                  }`} 
                                  title={follower.online ? 'En línea' : 'Desconectado'}
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-xs text-slate-100 truncate block hover:text-indigo-400">
                                    {follower.name}
                                  </span>
                                  <span className="bg-slate-800 text-[9px] font-semibold text-indigo-300 font-mono px-1.5 py-0.2 rounded uppercase">
                                    {follower.role}
                                  </span>
                                </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowFriendsModal(false);
                                  window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: follower.username, name: follower.name } }));
                                }}
                                className="text-[10px] text-slate-400 hover:text-indigo-400 hover:underline font-mono cursor-pointer inline-flex items-center gap-0.5 text-left"
                                title={`Ver perfil de @${follower.username}`}
                              >
                                <span>@{follower.username}</span>
                                <span className="text-[8px]">↗</span>
                              </button>
                                <p className="text-[10px] text-slate-400 leading-relaxed font-sans line-clamp-2 italic">
                                  "{follower.bio}"
                                </p>
                              </div>
                            </div>

                            {/* Interactive Buttons */}
                            <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800/50 text-[10px]">
                              <button
                                onClick={() => handleMessageFriend(follower.username)}
                                className="bg-slate-800 hover:bg-indigo-600 hover:text-white transition py-1.5 rounded-lg font-semibold cursor-pointer text-center text-slate-200"
                              >
                                💬 Mensaje
                              </button>
                              
                              <button
                                onClick={() => handleFollowFromFollowers(follower)}
                                className={`transition py-1.5 rounded-lg font-semibold cursor-pointer text-center ${
                                  isFollowingBack 
                                    ? 'bg-slate-900 text-slate-400 hover:text-rose-400' 
                                    : 'bg-amber-600/20 hover:bg-amber-600 hover:text-white text-amber-400'
                                }`}
                              >
                                {isFollowingBack ? '✓ Sigues' : '✨ Seguir'}
                              </button>

                              <button
                                onClick={() => handleGiftFriend(follower.id, follower.name)}
                                className="bg-emerald-600/20 hover:bg-emerald-600 hover:text-white text-emerald-400 transition py-1.5 rounded-lg font-semibold cursor-pointer text-center"
                              >
                                🎁 Regalar €10
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Part 3: Following list */}
              {friendsActiveTab === 'following' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-mono font-bold text-rose-450 uppercase tracking-widest mt-1">
                    Modelos e influencers que tú sigues
                  </h4>

                  {followingList.length === 0 ? (
                    <div className="p-6 text-center bg-slate-950/50 rounded-2xl border border-slate-800 text-xs text-slate-500 italic">
                      No sigues a nadie todavía. ¡Explora el ranking de abajo y haz clic en Seguir!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {followingList.map((followed) => (
                        <div
                          key={followed.id}
                          className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between gap-4 transition hover:border-slate-705 shadow-md"
                        >
                          <div 
                            onClick={() => {
                              const modelData = models.find(m => m.username === followed.username || m.id === followed.id);
                              if (modelData) {
                                handleSwitchToModelProfile(modelData);
                                setShowFriendsModal(false);
                              }
                            }}
                            className="flex gap-3 cursor-pointer hover:bg-slate-900/45 p-1 rounded-xl transition duration-155"
                            title="Ver y simular perfil de este usuario"
                          >
                            <div className="relative shrink-0">
                              <img
                                src={followed.avatar}
                                alt={followed.name}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-xl object-cover border border-slate-800"
                              />
                              <span 
                                className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
                                  followed.online ? 'bg-emerald-500' : 'bg-slate-600'
                                }`} 
                                title={followed.online ? 'En línea' : 'Desconectado'}
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-xs text-slate-100 truncate block">
                                  {followed.name}
                                </span>
                                <span className="bg-slate-800 text-[9px] font-semibold text-indigo-300 font-mono px-1.5 py-0.2 rounded uppercase">
                                  {followed.role || 'model'}
                                </span>
                              </div>
                              {(followed.username || '').toLowerCase().replace(/^@/, '') === 'alessandraambrosio_w2' ? (
                                <span
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-[10px] text-slate-450 font-mono inline-flex items-center text-left"
                                >
                                  @{followed.username}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowFriendsModal(false);
                                    window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: followed.username, name: followed.name } }));
                                  }}
                                  className="text-[10px] text-slate-450 hover:text-indigo-400 hover:underline font-mono cursor-pointer inline-flex items-center gap-0.5 text-left"
                                  title={`Ver perfil de @${followed.username}`}
                                >
                                  <span>@{followed.username}</span>
                                  <span className="text-[8px]">↗</span>
                                </button>
                              )}
                              <p className="text-[10px] text-slate-350 leading-relaxed font-sans line-clamp-2 italic">
                                "{followed.bio}"
                              </p>
                            </div>
                          </div>

                          {/* Interactive Buttons */}
                          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-800/50 text-[10px]">
                            <button
                              onClick={() => handleMessageFriend(followed.username)}
                              className="bg-slate-800 hover:bg-slate-700 transition py-1.5 rounded-lg font-semibold cursor-pointer text-center text-slate-200"
                            >
                              💬 Enviar Mensaje
                            </button>
                            
                            <button
                              onClick={() => handleUnfollow(followed.id, followed.name)}
                              className="bg-slate-900 hover:bg-rose-600 hover:text-white text-rose-400 transition py-1.5 rounded-lg font-semibold cursor-pointer text-center"
                            >
                              ❌ Dejar de seguir
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Suggestions to add/simulate adding */}
              <div className="space-y-3 pt-3 border-t border-slate-850">
                <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest font-semibold flex items-center gap-1.5">
                  <span className="animate-pulse text-amber-400">✨</span>
                  <span>Sugerencias: Encuentra más creadores en Fashion Finances</span>
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {models
                    .filter(m => !friendsList.some(f => f.username === m.username))
                    .slice(0, 4)
                    .map((suggested) => {
                      const isSugFollowing = followingList.some(f => f.username === suggested.username);
                      return (
                        <div
                          key={suggested.id}
                          className="bg-slate-950/30 border border-slate-850 p-3.5 rounded-2xl flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={suggested.avatar}
                              alt={suggested.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-xl object-cover border border-slate-800"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-xs text-slate-200 truncate block">
                                {suggested.name}
                              </span>
                              <span className="text-[9px] text-indigo-400 font-mono">@{suggested.username}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleCreateFriend(suggested)}
                              className="px-2.5 py-1.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600 hover:text-white text-indigo-300 font-semibold text-[10px] transition cursor-pointer shrink-0"
                              title="Agregar como Amigo"
                            >
                              🤝 Amigo
                            </button>
                            <button
                              onClick={() => handleToggleFollow(suggested)}
                              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer shrink-0 ${
                                isSugFollowing 
                                  ? 'bg-rose-600 text-white' 
                                  : 'bg-rose-600/20 text-rose-350 hover:bg-rose-600 hover:text-white'
                              }`}
                              title={isSugFollowing ? 'Dejar de seguir' : 'Seguir modelo'}
                            >
                              {isSugFollowing ? '✓ Sigues' : '👀 Seguir'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 text-center flex items-center justify-between">
              <span>Tu Balance actual: <strong className="text-white font-mono">{userProfile ? userProfile.balance.toFixed(2) : '0.00'}€</strong></span>
              <span>La red de relaciones se mantiene guardada localmente.</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. Choose / Search Simulation Username Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 sm:p-8 text-slate-900 space-y-5 shadow-2xl transition-all duration-300 my-auto max-h-[92vh] overflow-y-auto">
            {showForgotPasswordView ? (
              <>
                <div className="flex justify-between items-start">
                  <div className="space-y-1 text-left">
                    <h3 className="text-base font-bold font-display text-slate-950 flex items-center gap-2">
                      <span className="p-1 px-2 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-sm">🔑</span>
                      <span>Recuperar Contraseña</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Te enviaremos tus datos de acceso al instante por correo electrónico de simulación.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPasswordView(false);
                      setShowLoginModal(false);
                    }}
                    className="custom-bg text-[#9d174d] hover:text-[#831843] bg-gradient-to-br from-[#fce7f3] to-white hover:from-[#fbcfe8] hover:to-white border border-[#f9a8d4] p-1.5 rounded-lg transition text-xs font-bold font-sans cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleRequestPasswordByEmail} className="space-y-4 text-left text-xs">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                      Correo Electrónico (Email) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="Introduce tu correo electrónico registrado"
                      value={recoveryEmailInput}
                      onChange={(e) => setRecoveryEmailInput(e.target.value)}
                      className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="custom-bg flex-1 bg-gradient-to-r from-[#fbcfe8] via-[#fdf2f8] to-white hover:from-[#f9a8d4] hover:via-[#fce7f3] hover:to-white text-[#831843] border border-[#f472b6] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                    >
                      Enviar Credenciales
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordView(false)}
                      className="custom-bg flex-1 bg-gradient-to-r from-white via-[#fdf2f8] to-[#fbcfe8] hover:from-white hover:via-[#fce7f3] hover:to-[#f9a8d4] text-[#831843] border border-[#f9a8d4] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                    >
                      Volver
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold font-display text-slate-950 flex items-center gap-2">
                      <span className="p-1 px-2 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-sm">🔑</span>
                      <span>Iniciar Sesión en Fashion Finances</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Ingresa tu nombre de usuario y tu contraseña segura para acceder a tu panel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setLoginPassword('');
                    }}
                    className="custom-bg text-[#9d174d] hover:text-[#831843] bg-gradient-to-br from-[#fce7f3] to-white hover:from-[#fbcfe8] hover:to-white border border-[#f9a8d4] p-1.5 rounded-lg transition cursor-pointer font-bold text-xs"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {loginSecurityError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      {loginSecurityError}
                    </div>
                  )}
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                      Nombre de Usuario (Username)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-[#be185d]/70 font-mono text-xs select-none">@</span>
                      <input
                        type="text"
                        required
                        placeholder="ej. sophialoren, ernesto, o tu usuario"
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
                      Contraseña (Password)
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="bg-gradient-to-r from-[#fce7f3] via-[#fdf2f8] to-white border border-[#f9a8d4] rounded-xl w-full px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:from-[#fbcfe8]/70 focus:via-[#fdf2f8] focus:to-white focus:ring-2 focus:ring-[#fbcfe8] focus:border-[#f472b6] transition"
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-[10px] text-slate-600 leading-relaxed font-sans space-y-1.5">
                    <span className="font-semibold text-slate-700 block">💡 Perfiles de simulación disponibles:</span>
                    <div className="space-y-1 font-mono text-[9.5px]">
                      <p>• <strong className="text-indigo-600 font-sans text-xs">ernesto</strong> (Inversor Temprano, password: <strong className="text-slate-700">1234</strong>)</p>
                      <p>• <strong className="text-pink-600 font-sans text-xs">sophialoren</strong> / <strong className="text-pink-600 font-sans text-xs">valentina</strong> (password: <strong className="text-slate-700">1234</strong>)</p>
                      <p>• O introduce <span className="underline">cualquier otro</span> usuario y contraseña para auto-crear un inversor simulado con 100€ de saldo de inmediato.</p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="custom-bg flex-1 bg-gradient-to-r from-[#fbcfe8] via-[#fdf2f8] to-white hover:from-[#f9a8d4] hover:via-[#fce7f3] hover:to-white text-[#831843] border border-[#f472b6] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                    >
                      Entrar al Panel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLoginModal(false);
                        setLoginPassword('');
                      }}
                      className="custom-bg flex-1 bg-gradient-to-r from-white via-[#fdf2f8] to-[#fbcfe8] hover:from-white hover:via-[#fce7f3] hover:to-[#f9a8d4] text-[#831843] border border-[#f9a8d4] font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition cursor-pointer text-center"
                    >
                      Cancelar
                    </button>
                  </div>

                  <div className="text-center pt-2 border-t border-slate-100 font-sans">
                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordView(true)}
                      className="text-[11px] text-indigo-600 hover:underline cursor-pointer bg-transparent border-0 p-0 inline font-semibold"
                    >
                      ¿Olvidaste tu contraseña? Solicítala por email
                    </button>
                  </div>
                </form>

                <SocialLoginSection onAuthSuccess={handleSocialAuthSuccess} />
              </>
            )}
          </div>
        </div>
      )}      {/* 👥 PÁGINA COMPLETA DE SEGUIDORES / SEGUIDOS / AMIGOS PARA INVERSORES (PANEL SOCIAL NAVIDEÑO) */}
      {activeSocialModalInvestor && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-[#FCFDFE] z-[99999] flex flex-col text-slate-900 animate-fade-in overflow-hidden">
          {/* Header Bar */}
          <div className="bg-white border-b-2 border-[#ff2d85]/80 px-4 py-3.5 sm:px-8 flex items-center justify-between shrink-0 relative z-20">
            <button
              type="button"
              onClick={() => setActiveSocialModalInvestor(null)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wide text-slate-900 hover:bg-pink-50 border border-pink-300 rounded-full transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#ff2d85] stroke-[2.5]" />
              <span>VOLVER AL PERFIL</span>
            </button>
            
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-[0.12em] block">PÁGINA SOCIAL DE CUENTA</span>
              <h3 className="text-base sm:text-xl font-black text-slate-950 font-display flex items-center gap-1.5 justify-center leading-tight mt-0.5">
                {activeSocialModalInvestor === 'friends' ? 'Mis amigos' :
                 activeSocialModalInvestor === 'followers' ? `Mis Seguidores (${displayedFollowers.length})` : 
                 `Usuarios que sigo (${displayedFollowing.length})`}
              </h3>
              <div className="w-12 h-[2.5px] bg-[#ff2d85] rounded-full mx-auto mt-1" />
            </div>

            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <div className="text-right">
                <span className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider block leading-tight">USUARIO</span>
                <span className="text-xs font-black text-slate-900 truncate block max-w-[130px] leading-tight">{userProfile?.name || 'Inversor'}</span>
              </div>
              <div className="w-9 h-9 rounded-full border-[1.5px] border-[#ff2d85] bg-pink-50/40 text-[#ff2d85] flex items-center justify-center shrink-0">
                <User className="w-4.5 h-4.5 stroke-[2]" />
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto bg-[#FCFDFE] relative">
            <ChristmasGoldTreeBackground />

            <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-9 space-y-5 relative z-10">
              {/* Cover Info Box with Festive Santa Hat Accent */}
              <div className="bg-white px-6 py-5 sm:px-7 sm:py-6 rounded-[24px] border border-slate-100 shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left justify-between relative overflow-visible">
                <ChristmasSantaHatOverlay />
                <div className="flex flex-col sm:flex-row items-center gap-4 animate-fade-in w-full">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${
                    activeSocialModalInvestor === 'friends' ? 'bg-pink-50 text-[#ff2d85]' :
                    activeSocialModalInvestor === 'followers' ? 'bg-indigo-50 text-indigo-600' : 
                    'bg-emerald-50 text-emerald-600'
                  }`}>
                    {activeSocialModalInvestor === 'friends' ? (
                      investorFriendsSubTab === 'pending' ? <Hourglass className="w-6 h-6 text-[#ff2d85]" /> :
                      investorFriendsSubTab === 'sent' ? <Send className="w-6 h-6 text-[#ff2d85]" /> :
                      <Users className="w-6 h-6 text-[#ff2d85]" />
                    ) :
                     activeSocialModalInvestor === 'followers' ? <Users className="w-6 h-6" /> : 
                     <UserCheck className="w-6 h-6" />}
                  </div>
                  <div className="flex-1 sm:pr-14">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                      {activeSocialModalInvestor === 'friends' ? (
                        investorFriendsSubTab === 'pending' ? `Solicitudes de Amistad · Pendientes de Aceptar (${visibleInvestorPendingRequests.length})` :
                        investorFriendsSubTab === 'sent' ? `Solicitudes de Amistad · Enviadas (${visibleInvestorSentRequests.length})` :
                        'Mis Amigos'
                      ) :
                       activeSocialModalInvestor === 'followers' ? `Seguidores en mi Colectivo (${displayedFollowers.length})` : 
                       `Portafolio de creadores que sigo (${displayedFollowing.length})`}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-slate-500 mt-1">
                      {activeSocialModalInvestor === 'friends' ? (
                        investorFriendsSubTab === 'pending' ? 'Perfiles que te han enviado solicitud de amistad. Acéptalas para conectar e interactuar.' :
                        investorFriendsSubTab === 'sent' ? 'Solicitudes de amistad que has enviado y aún están a la espera de aceptación.' :
                        'Gestiona tu círculo social, inicia conversaciones premium o apoya a tus colegas de Fashion Finances de forma directa.'
                      ) : (
                        'Gestiona tu círculo social, inicia conversaciones premium o apoya a tus colegas de Fashion Finances de forma directa.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* 🏷️ SUBPESTAÑAS DE MIS AMIGOS PARA INVERSORES: 3 Tarjetas Flotantes */}
              {activeSocialModalInvestor === 'friends' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setInvestorFriendsSubTab('friends');
                      setInvestorSearchQuery('');
                    }}
                    className={`py-4 px-5 rounded-[20px] font-black text-xs sm:text-sm flex items-center justify-center gap-2.5 transition cursor-pointer border ${
                      investorFriendsSubTab === 'friends'
                        ? 'bg-white text-slate-900 border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.07)]'
                        : 'bg-white/90 hover:bg-white text-slate-700 border-slate-100 shadow-[0_4px_16px_rgba(15,23,42,0.04)]'
                    }`}
                  >
                    <Users className="w-4.5 h-4.5 shrink-0 text-slate-800" />
                    <span className="tracking-wide uppercase">AMIGOS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInvestorFriendsSubTab('pending');
                      setInvestorSearchQuery('');
                    }}
                    className={`py-3.5 px-5 rounded-[20px] font-black text-xs sm:text-[13px] flex items-center justify-center gap-2.5 transition cursor-pointer border ${
                      investorFriendsSubTab === 'pending'
                        ? 'bg-white text-slate-900 border-pink-200 shadow-[0_6px_22px_rgba(255,45,133,0.1)]'
                        : 'bg-white/90 hover:bg-white text-slate-800 border-slate-100 shadow-[0_4px_16px_rgba(15,23,42,0.04)]'
                    }`}
                  >
                    <Hourglass className="w-4.5 h-4.5 shrink-0 text-[#ff2d85]" />
                    <span className="tracking-wide uppercase leading-tight text-center">PENDIENTES DE ACEPTAR</span>
                    <span className="text-[11px] font-mono font-black w-6 h-6 rounded-full bg-[#ff2d85] text-white flex items-center justify-center shrink-0 tabular-nums">
                      {visibleInvestorPendingRequests.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInvestorFriendsSubTab('sent');
                      setInvestorSearchQuery('');
                    }}
                    className={`py-3.5 px-5 rounded-[20px] font-black text-xs sm:text-[13px] flex items-center justify-center gap-2.5 transition cursor-pointer border ${
                      investorFriendsSubTab === 'sent'
                        ? 'bg-white text-slate-900 border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.07)]'
                        : 'bg-white/90 hover:bg-white text-slate-800 border-slate-100 shadow-[0_4px_16px_rgba(15,23,42,0.04)]'
                    }`}
                  >
                    <Send className="w-4 h-4 shrink-0 text-slate-700" />
                    <span className="tracking-wide uppercase leading-tight text-center">SOLICITUDES ENVIADAS</span>
                    <span className="text-[11px] font-mono font-black w-6 h-6 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 tabular-nums">
                      {visibleInvestorSentRequests.length}
                    </span>
                  </button>
                </div>
              )}

              {/* 📬 Banner de aviso rápido si hay solicitudes pendientes */}
              {activeSocialModalInvestor === 'friends' && investorFriendsSubTab === 'friends' && visibleInvestorPendingRequests.length > 0 && (
                <div className="bg-gradient-to-r from-pink-50 via-rose-50/70 to-pink-50/40 border border-pink-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-3xs animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#ff2d85] text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
                      <Hourglass className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs sm:text-sm font-black text-slate-900 m-0">
                        Tienes {visibleInvestorPendingRequests.length} solicitudes de amistad pendientes de aceptar
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium m-0">
                        Otros miembros quieren conectar contigo en Fashion Finances.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInvestorFriendsSubTab('pending');
                      setInvestorSearchQuery('');
                    }}
                    className="px-4 py-2 bg-[#ff2d85] hover:bg-rose-600 text-white rounded-full text-xs font-black transition cursor-pointer shadow-sm shrink-0 active:scale-95"
                  >
                    Ver Solicitudes ({visibleInvestorPendingRequests.length}) →
                  </button>
                </div>
              )}

              {/* Search input inside full page */}
              <div className="relative">
                <Search className="w-4.5 h-4.5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={investorSearchQuery}
                  placeholder={
                    activeSocialModalInvestor === 'friends'
                      ? (investorFriendsSubTab === 'pending'
                          ? 'Buscar entre solicitudes pendientes por nombre, apellidos o @usuario...'
                          : investorFriendsSubTab === 'sent'
                          ? 'Buscar entre solicitudes enviadas por nombre, apellidos o @usuario...'
                          : 'Buscar en toda la plataforma por nombre, apellidos o @usuario...')
                      : 'Buscar en toda la plataforma por nombre, apellidos o @usuario...'
                  }
                  className="w-full bg-white border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] rounded-2xl pl-11 pr-11 py-3.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-[#ff2d85] text-slate-800 placeholder-slate-400 font-medium transition"
                  onChange={(e) => {
                    setInvestorSearchQuery(e.target.value);
                  }}
                />
                {investorSearchQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setInvestorSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Friends/Followers Rows Container */}
              <div className="bg-white rounded-[24px] border border-slate-100 shadow-[0_8px_30px_rgba(15,23,42,0.05)] divide-y divide-slate-100 overflow-hidden">
                {(() => {
                  // VISTA 1: SOLICITUDES PENDIENTES DE ACEPTAR
                  if (activeSocialModalInvestor === 'friends' && investorFriendsSubTab === 'pending') {
                    const q = investorSearchQuery.trim();
                    const list = visibleInvestorPendingRequests.filter(item => {
                      if (!q) return true;
                      return matchesPlatformUserQuery(item, q);
                    });

                    if (list.length === 0) {
                      return (
                        <div className="p-12 text-center space-y-2">
                          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#fe2c55] flex items-center justify-center mx-auto text-xl font-bold">
                            ✓
                          </div>
                          <p className="text-sm font-black text-slate-800 m-0">No tienes solicitudes pendientes de aceptar</p>
                          <p className="text-xs text-slate-400 font-medium m-0">
                            Cuando otros usuarios te envíen una solicitud de amistad, aparecerán aquí.
                          </p>
                        </div>
                      );
                    }

                    return list.map(item => (
                      <div key={item.id} className="social-investor-item-row flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 hover:bg-slate-50/50 transition text-left">
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={item.avatar}
                            alt={item.name}
                            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-150 shrink-0 bg-slate-50"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm sm:text-base font-black text-slate-900 truncate leading-tight">{item.name}</h4>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-rose-50 text-[#fe2c55] border border-rose-150 tracking-wide shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#fe2c55] animate-ping" />
                                Solicitud Recibida
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-semibold">
                              <span className="font-mono text-pink-600">@{item.username}</span>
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
                            onClick={() => handleInvestorAcceptFriend(item)}
                            className="px-4 py-2 bg-gradient-to-r from-pink-500 to-[#fe2c55] hover:from-pink-600 hover:to-rose-600 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Aceptar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleInvestorRejectFriend(item.id)}
                            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                        </div>
                      </div>
                    ));
                  }

                  // VISTA 2: SOLICITUDES ENVIADAS PENDIENTES
                  if (activeSocialModalInvestor === 'friends' && investorFriendsSubTab === 'sent') {
                    const q = investorSearchQuery.trim();
                    const list = visibleInvestorSentRequests.filter(item => {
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
                            Cuando envíes una solicitud de amistad a otro miembro, aparecerá aquí hasta que sea respondida.
                          </p>
                        </div>
                      );
                    }

                    return list.map(item => (
                      <div key={item.id} className="social-investor-item-row flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 hover:bg-slate-50/50 transition text-left">
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={item.avatar}
                            alt={item.name}
                            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-150 shrink-0 bg-slate-50"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm sm:text-base font-black text-slate-900 truncate leading-tight">{item.name}</h4>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-50 text-amber-700 border border-amber-200 tracking-wide shrink-0">
                                <Clock className="w-2.5 h-2.5" />
                                Enviada · En Espera
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-semibold">
                              <span className="font-mono text-indigo-600">@{item.username}</span>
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
                            onClick={() => handleInvestorCancelSent(item.id)}
                            className="px-3.5 py-2 border border-rose-200 hover:border-rose-300 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-extrabold transition cursor-pointer active:scale-95 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Cancelar Solicitud</span>
                          </button>
                        </div>
                      </div>
                    ));
                  }

                  // VISTA 3: MIS AMIGOS / SEGUIDORES / SEGUIDOS (O BÚSQUEDA GLOBAL EN TODA LA PLATAFORMA)
                  const rawList = 
                    activeSocialModalInvestor === 'friends' ? displayedFriends :
                    activeSocialModalInvestor === 'followers' ? displayedFollowers : 
                    displayedFollowing;

                  const q = investorSearchQuery.trim();
                  const isGlobalSearch = q.length > 0;
                  const globalPool = isGlobalSearch
                    ? getAllPlatformUsers({
                        models,
                        extraLists: [displayedFriends, displayedFollowers, displayedFollowing]
                      })
                    : rawList;

                  const currentList: any[] = isGlobalSearch
                    ? searchPlatformUsers(globalPool, q)
                    : rawList;

                  if (currentList.length === 0) {
                    return (
                      <div className="p-12 text-center text-slate-400 font-medium">
                        {investorSearchQuery ? 'No se encontraron usuarios en la plataforma para tu búsqueda.' : 'No hay perfiles en esta lista todavía.'}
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
                    const isAlreadyFollowed = followingList.some(
                      f =>
                        (f.id && item.id && f.id === item.id) ||
                        (f.username && item.username && normalizeUsernameHandle(f.username) === normalizeUsernameHandle(item.username))
                    );
                    return (
                    <div key={`${item.id || ''}-${item.username}`} className="social-investor-item-row flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4.5 sm:px-6 sm:py-5 gap-4 hover:bg-slate-50/60 transition text-left">
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={item.avatar}
                          alt={item.fullName || item.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full object-cover ring-2 ring-slate-100 shrink-0 bg-slate-50"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm sm:text-[15px] font-black text-slate-900 truncate leading-tight">{item.fullName || item.name}</h4>
                            {item.isNew && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-[#ffeef2] text-[#ff2d85] border border-pink-200 tracking-wide shrink-0">
                                NUEVO AMIGO
                              </span>
                            )}
                            {item.isCastingLive || item.username?.includes('w3') ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-[#ff2d85] text-white tracking-wide shrink-0">
                                <Video className="w-3 h-3 shrink-0" />
                                <span>CASTING LIVE</span>
                              </span>
                            ) : item.isOnline || item.online || item.username?.includes('w1') ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-emerald-50/50 text-emerald-600 border border-emerald-500/70 tracking-wide shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>ONLINE</span>
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSocialModalInvestor(null);
                              window.dispatchEvent(new CustomEvent('open-user-profile', { detail: { username: item.username, name: item.fullName || item.name, model: item.rawModel } }));
                            }}
                            className="text-xs text-slate-500 hover:text-[#ff2d85] hover:underline font-medium cursor-pointer inline-flex items-center gap-0.5"
                          >
                            <span>@{item.username}</span>
                            <span className="text-[9px]">↗</span>
                          </button>
                          <p className="text-xs text-slate-500 font-normal mt-0.5 leading-snug line-clamp-2 pr-4">{item.bio || 'Mecanismo de afiliación activo.'}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
                        {activeSocialModalInvestor === 'following' && (
                          <button
                            type="button"
                            onClick={() => {
                              const originalModel = item.rawModel || models.find(m => m.username === item.username);
                              if (originalModel) {
                                handleToggleFollow(originalModel);
                              } else {
                                const fallbackModel: ModelProfile = {
                                  id: item.id || '',
                                  name: item.fullName || item.name,
                                  username: item.username,
                                  avatar: item.avatar,
                                  bio: item.bio || '',
                                  totalLikes: 0,
                                  followersCount: 0,
                                  referidosCount: 0,
                                  photos: [],
                                  socials: {},
                                  isOnline: true
                                };
                                handleToggleFollow(fallbackModel);
                              }
                            }}
                            className={
                              isAlreadyFollowed
                                ? 'px-4 py-2 rounded-full text-xs font-bold border border-pink-300 text-[#ff2d85] bg-white hover:bg-pink-50 cursor-pointer transition duration-150 whitespace-nowrap'
                                : 'px-4 py-2 rounded-full text-xs font-bold border border-[#ff2d85] text-white bg-[#ff2d85] hover:bg-rose-600 cursor-pointer transition duration-150 whitespace-nowrap'
                            }
                          >
                            {isAlreadyFollowed ? 'Dejar de seguir' : 'Seguir'}
                          </button>
                        )}
                        
                        {activeSocialModalInvestor === 'followers' && item.role === 'model' && (
                          <button
                            type="button"
                            onClick={() => {
                              const originalModel = models.find(m => m.username === item.username);
                              const actModel: ModelProfile = originalModel || {
                                id: item.id || '',
                                name: item.name,
                                username: item.username,
                                avatar: item.avatar,
                                bio: item.bio || '',
                                totalLikes: 0,
                                followersCount: 0,
                                referidosCount: 0,
                                photos: [],
                                socials: {},
                                isOnline: true
                              };
                              handleToggleFollow(actModel);
                            }}
                            className={`px-4 py-2 rounded-full text-xs font-bold border transition duration-150 cursor-pointer whitespace-nowrap ${
                              followingList.some(f => f.username === item.username)
                                ? 'bg-slate-100 border-slate-200 text-slate-500'
                                : 'bg-[#ff2d85] border-[#ff2d85] text-white hover:bg-rose-600'
                            }`}
                          >
                            {followingList.some(f => f.username === item.username) ? 'Siguiendo ✓' : 'Seguir de vuelta'}
                          </button>
                        )}

                        {activeSocialModalInvestor === 'friends' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSocialModalInvestor(null);
                                handleLaunchChatWithModel(item.id || item.username);
                              }}
                              className="px-4 py-2 border border-pink-300 text-[#ff2d85] bg-white hover:bg-pink-50 rounded-full text-xs font-bold transition cursor-pointer text-center inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Mensaje</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSocialModalInvestor(null);
                                const target = models.find(m => 
                                  (m.id && item.id && m.id.toLowerCase() === item.id.toLowerCase()) ||
                                  (m.username && item.username && m.username.toLowerCase().replace('@', '') === item.username.toLowerCase().replace('@', '')) ||
                                  (m.name && item.name && m.name.toLowerCase().trim() === item.name.toLowerCase().trim())
                                );
                                const actModel: ModelProfile = target || {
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
                                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650'
                                  ]
                                };
                                setModelViewSourceTab('friends_modal');
                                setSelectedModelForView(actModel);
                                setActiveTabTab('home');
                              }}
                              className="px-4 py-2 border border-slate-300/90 text-slate-900 bg-white hover:bg-slate-50 rounded-full text-xs font-black uppercase tracking-wider transition cursor-pointer text-center whitespace-nowrap"
                            >
                              VER PERFIL
                            </button>
                            {(!isGlobalSearch || isUserInFriendsList(item, displayedFriends)) && (() => {
                              const rowFriendKey = `${item.id || ''}-${item.username || item.name || ''}`;
                              const isConfirmingDelete = confirmDeleteInvestorFriendKey === rowFriendKey;
                              return isConfirmingDelete ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleInvestorRemoveFriend(item)}
                                    className="px-3.5 py-2 bg-[#ff2d85] hover:bg-rose-600 text-white rounded-full text-xs font-extrabold transition cursor-pointer active:scale-95 whitespace-nowrap"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteInvestorFriendKey(null)}
                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-xs font-bold transition cursor-pointer whitespace-nowrap"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteInvestorFriendKey(rowFriendKey)}
                                  className="px-4 py-2 border border-pink-300 text-[#ff2d85] bg-white hover:bg-rose-50 hover:border-rose-400 rounded-full text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                                  title={`Eliminar a ${item.fullName || item.name} de tus amigos`}
                                >
                                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Eliminar</span>
                                </button>
                              );
                            })()}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSocialModalInvestor(null);
                              window.dispatchEvent(
                                new CustomEvent('open-user-profile', {
                                  detail: {
                                    username: item.username,
                                    name: item.fullName || item.name,
                                    model: item.rawModel
                                  }
                                })
                              );
                            }}
                            className="px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider border border-slate-300/90 hover:bg-slate-50 text-slate-900 bg-white transition cursor-pointer whitespace-nowrap"
                          >
                            VER PERFIL
                          </button>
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

      {/* FOOTER */}
      <footer className="w-full bg-white border-t border-slate-200 py-8 px-6 text-slate-500 mt-12 max-md:hidden shrink-0 shadow-xs">
        <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
          <div className="flex items-center gap-3 shrink-0">
            <div className="p-1 flex items-center justify-center transition-transform hover:scale-105">
              <FashionsFinanceLogo mode="light" className="w-12 h-12" />
            </div>
            <span className="font-extrabold text-xs tracking-wider uppercase text-black font-display">Fashion Finances Inc.</span>
          </div>
          <p className="text-slate-450 font-medium sm:ml-auto sm:text-right">© 2026 Fashion Finances Platform. Licencia Pública de Distribución Tecnológica.</p>
        </div>
      </footer>

      {/* 🖼️ MODAL PANTALLA COMPLETA DE MODELO EXPANDIDO */}
      {selectedModelForExpandedView && (
        <ModelFullscreenExpandedView
          model={selectedModelForExpandedView}
          onClose={() => setSelectedModelForExpandedView(null)}
          onSelectSponsor={(model) => {
            setSelectedModelForExpandedView(null);
            setSelectedModelForView(model);
            setActiveTabTab('home');
          }}
          sliderComponent={<ExpandedModelPhotoSlider model={selectedModelForExpandedView} fullscreen />}
        />
      )}

      {/* 📱 iPHONE & MOBILE BOTTOM NAVIGATION BAR */}
      {activeTab !== 'casting_live' && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden fixed bottom-0 inset-x-0 z-[120] bg-white/95 backdrop-blur-md border-t border-pink-100 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => {
                setSelectedModelForView(null);
                setModelViewSourceTab(null);
                setActiveTabTab(userProfile.role === 'model' ? 'home' : 'profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`custom-bg flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition ${
                (activeTab === 'home' && !selectedModelForView) || activeTab === 'profile'
                  ? 'text-[#ff2d85] bg-pink-50/90'
                  : 'text-slate-600 bg-transparent'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Perfil</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabTab('finance');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`custom-bg flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'finance' ? 'text-[#ff2d85] bg-pink-50/90' : 'text-slate-600 bg-transparent'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Finanzas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (userProfile.role === 'visitor') {
                  setActiveTabTab('contact');
                } else {
                  setActiveTabTab('sessions');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`custom-bg flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'sessions' ? 'text-[#ff2d85] bg-pink-50/90' : 'text-slate-600 bg-transparent'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Rondas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (userProfile.role === 'visitor') {
                  setShowRegisterModal(true);
                  return;
                }
                localStorage.removeItem('selectedLiveModelId');
                setSelectedLiveModelId(undefined);
                localStorage.setItem('casting_live_active_subtab', 'para-ti');
                localStorage.setItem('casting_live_default_category_filter', 'Todos');
                setActiveTabTab('casting_live');
                window.dispatchEvent(new CustomEvent('nav_to_casting_live'));
              }}
              className="custom-bg flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold text-[#ff2d85] bg-transparent transition"
            >
              <Video className="w-4 h-4" />
              <span>Casting</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabTab('menu');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`custom-bg flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'menu' ? 'text-[#ff2d85] bg-pink-50/90' : 'text-slate-600 bg-transparent'
              }`}
            >
              <Menu className="w-4 h-4" />
              <span>Menú</span>
            </button>
          </div>
        </nav>
      )}

      {/* 📱 VENTANA AMPLIADA GLOBAL PARA IMÁGENES EN VISTA MÓVIL */}
      <GlobalMobileImageLightbox />
    </div>
    </Suspense>
  );
}
