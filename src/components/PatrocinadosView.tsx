import React, { useState, useEffect } from 'react';
import { 
  Search, 
  UserPlus, 
  Calendar, 
  DollarSign, 
  Award, 
  Users, 
  AlertCircle, 
  Trash2, 
  Heart, 
  ShieldCheck, 
  Sparkles, 
  Copy, 
  Share2, 
  QrCode, 
  Check, 
  TrendingUp, 
  Wallet, 
  RefreshCw,
  Send,
  UserCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  X,
  Instagram,
  ExternalLink,
  Gift,
  Trophy,
  ArrowRight,
  Play,
  Download,
  Lightbulb,
  Star
} from 'lucide-react';
import { ModelProfile, UserSessionProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import {
  getOrAssignReferenceNumber,
  generateNextReferenceNumber,
  buildFashionFinancesReferralUrl,
  findReferenceOwnerMatch,
} from '../utils/referenceNumbers';
import { pushAppNotification } from './NotificationCenterModal';
import {
  BASE_MONTHLY_SPONSOR_INCOME,
  PATROCINADOS_UPDATED_EVENT,
  readMonthlyExtraIncome,
} from '../utils/patrocinadosSync';
import { useSyncedAccumulatedLikes } from '../utils/likesCounter';
import sponsorGlamourBg from '../assets/images/patrocinio_sponsor_glamour_bg_1795861025853.jpg';
import goldCrownImg from '../assets/images/patrocinio_gold_crown_1795861027633.jpg';
import giftSilkCornerImg from '../assets/images/patrocinio_gift_silk_corner_1795861029784.jpg';
import instagramPreviewImg from '../assets/images/patrocinio_instagram_preview_1795861029966.jpg';

export interface Patrocinado {
  id: string;
  name: string;
  username: string;
  referenceNumber?: string;
  avatar: string;
  role: 'model' | 'investor';
  registeredAt: string; // "Fecha desde que es referido"
  earningsGenerated: number;
  status: 'active' | 'pending' | 'inactive';
  address?: string;
  phone?: string;
  email?: string;
  sponsorId?: string;
}

interface PatrocinadosViewProps {
  patrocinados: Patrocinado[];
  models?: ModelProfile[];
  patrocinadorId?: string;
  currentUser?: UserSessionProfile | null;
  onAddPatrocinado: (newPat: Omit<Patrocinado, 'id'>) => void;
  onDeletePatrocinado: (id: string) => void;
  onRecordCommission?: (patrocinadoId: string, amount: number, patrocinadoName: string) => void;
  onSelectModel?: (model: ModelProfile) => void;
  onOpenRegisterForm?: () => void;
}

export default function PatrocinadosView({
  patrocinados,
  models = [],
  patrocinadorId,
  currentUser,
  onAddPatrocinado,
  onDeletePatrocinado,
  onRecordCommission,
  onSelectModel,
  onOpenRegisterForm,
}: PatrocinadosViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [visibleCount, setVisibleCount] = useState(5);
  const [activeTab, setActiveTab] = useState<'all' | 'investor' | 'model' | 'pending'>('all');
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrCopied, setQrCopied] = useState(false);
  const [qrDownloaded, setQrDownloaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInstagramKit, setShowInstagramKit] = useState(true);
  const [copiedInstagramMsg, setCopiedInstagramMsg] = useState(false);
  const [showPlatformInfo, setShowPlatformInfo] = useState(false);
  const [showVideoPreviewModal, setShowVideoPreviewModal] = useState(false);

  const getValidAvatar = (p: Patrocinado) => {
    if (!p?.avatar || p.avatar.includes('1524504388940-b1c1722553e1') || p.name?.toLowerCase().includes('valeria russo')) {
      return 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150';
    }
    return p.avatar;
  };

  const sponsorModel = models.find(m => m.id === patrocinadorId) || models.find(m => m.id === 'topf-1' || m.id === 'model-1') || models[0];

  // Resolve the logged-in user's own profile (image, name, username) for the SPONSOR AFILIACIÓN hero card
  const activeAffiliateProfile = React.useMemo(() => {
    const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
    if (currentUser && currentUser.role !== 'visitor') {
      const normalizedHandle = (currentUser.username || '').toLowerCase().replace(/^@/, '').trim();
      const matchedModel = models.find(
        (m) =>
          (currentUser.id && m.id === currentUser.id) ||
          (normalizedHandle && m.username.toLowerCase().replace(/^@/, '') === normalizedHandle) ||
          (normalizedHandle === 'adrianalima' && (m.id === 'topf-1' || m.username.toLowerCase().replace(/^@/, '') === 'adrianalima_w1'))
      );

      const rawName = (currentUser.name || matchedModel?.name || '').trim();
      const rawLast = (currentUser.lastName || '').trim();
      const displayName =
        rawLast && !rawName.toLowerCase().includes(rawLast.toLowerCase())
          ? `${rawName} ${rawLast}`.trim()
          : rawName || 'Usuario';
      const displayUsername = (currentUser.username || matchedModel?.username || 'usuario').replace(/^@/, '');
      const displayAvatar = currentUser.avatar || matchedModel?.avatar || defaultAvatar;

      const profileObj: ModelProfile = matchedModel
        ? {
            ...matchedModel,
            name: displayName,
            username: displayUsername,
            avatar: displayAvatar,
          }
        : {
            id: currentUser.id,
            name: displayName,
            username: displayUsername,
            referenceNumber: getOrAssignReferenceNumber(currentUser.id, displayUsername, currentUser.referenceNumber),
            avatar: displayAvatar,
            bio: currentUser.bio || '',
            role: currentUser.role === 'investor' ? 'investor' : 'model',
            verified: currentUser.verified,
            rating: 5.0,
            followersCount: 12000,
          };

      return {
        name: displayName,
        username: displayUsername,
        avatar: displayAvatar,
        profileObj,
      };
    }

    if (sponsorModel) {
      return {
        name: sponsorModel.name,
        username: sponsorModel.username.replace(/^@/, ''),
        avatar: sponsorModel.avatar || defaultAvatar,
        profileObj: sponsorModel,
      };
    }

    return null;
  }, [currentUser, models, sponsorModel]);

  // Resolve the exact person who invited the logged-in user to this app (model or registered investor/user)
  const myInviterSponsor = React.useMemo(() => {
    const rawSponsorKey = (patrocinadorId || currentUser?.patrocinadorId || '').trim();
    const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';

    const buildProfileFromRegistered = (u: any): ModelProfile => ({
      id: String(u.id || u.username || 'sponsor-user'),
      name: u.lastName ? `${u.name} ${u.lastName}`.trim() : (u.name || 'Patrocinador Oficial'),
      username: String(u.username || u.id || 'patrocinador').replace(/^@/, ''),
      referenceNumber: getOrAssignReferenceNumber(u.id, u.username, u.referenceNumber),
      avatar: u.avatar || defaultAvatar,
      bio: u.bio || (u.role === 'investor' ? 'Inversor oficial y patrocinador activo en Fashion Finances.' : 'Miembro oficial y patrocinador en Fashion Finances.'),
      role: u.role === 'investor' ? 'investor' : 'model',
      verified: true,
      rating: 5.0,
      followersCount: 12000,
    });

    if (rawSponsorKey) {
      const normalizedKey = rawSponsorKey.toLowerCase().replace(/^#/, '').replace(/^@/, '');

      // 1. Direct match in models list
      const directModel = models.find(
        (m) =>
          m.id.toLowerCase() === normalizedKey ||
          (m.username && m.username.toLowerCase().replace(/^@/, '') === normalizedKey) ||
          (m.referenceNumber && m.referenceNumber.toLowerCase() === normalizedKey) ||
          getOrAssignReferenceNumber(m.id, m.username, m.referenceNumber).toLowerCase() === normalizedKey
      );
      if (directModel) {
        return {
          id: directModel.id,
          name: directModel.name,
          username: directModel.username,
          avatar: directModel.avatar || defaultAvatar,
          bio: directModel.bio || 'Patrocinador oficial en Fashion Finances.',
          role: (directModel.role === 'investor' ? 'investor' : 'model') as 'model' | 'investor',
          referenceNumber: getOrAssignReferenceNumber(directModel.id, directModel.username, directModel.referenceNumber),
          profileObj: directModel,
        };
      }

      // 2. Match in locally registered users (supports both investors and models who invited this user)
      try {
        const rawUsers = localStorage.getItem('coll_registered_users');
        if (rawUsers) {
          const parsedUsers = JSON.parse(rawUsers);
          if (Array.isArray(parsedUsers)) {
            const matchedUser = parsedUsers.find((u: any) => {
              if (!u || typeof u !== 'object') return false;
              const uRef = getOrAssignReferenceNumber(u.id, u.username, u.referenceNumber).toLowerCase();
              return (
                (u.id && String(u.id).toLowerCase() === normalizedKey) ||
                (u.username && String(u.username).toLowerCase().replace(/^@/, '') === normalizedKey) ||
                (u.referenceNumber && String(u.referenceNumber).toLowerCase() === normalizedKey) ||
                uRef === normalizedKey
              );
            });
            if (matchedUser) {
              const profileObj = buildProfileFromRegistered(matchedUser);
              return {
                id: profileObj.id,
                name: profileObj.name,
                username: profileObj.username,
                avatar: profileObj.avatar,
                bio: profileObj.bio,
                role: (profileObj.role === 'investor' ? 'investor' : 'model') as 'model' | 'investor',
                referenceNumber: profileObj.referenceNumber || getOrAssignReferenceNumber(profileObj.id, profileObj.username),
                profileObj,
              };
            }
          }
        }
      } catch {}

      // 3. Fallback via shared reference owner lookup
      const refOwner = findReferenceOwnerMatch(rawSponsorKey, models);
      if (refOwner) {
        const linkedModel = models.find((m) => m.id === refOwner.id);
        const profileObj: ModelProfile = linkedModel || {
          id: refOwner.id,
          name: refOwner.name,
          username: refOwner.username,
          referenceNumber: refOwner.referenceNumber,
          avatar: refOwner.avatar || defaultAvatar,
          bio: 'Patrocinador oficial que te invitó a formar parte de Fashion Finances.',
          role: refOwner.id === 'ernesto' ? 'investor' : 'model',
          verified: true,
          rating: 5.0,
          followersCount: 15000,
        };
        return {
          id: profileObj.id,
          name: profileObj.name,
          username: profileObj.username,
          avatar: profileObj.avatar || defaultAvatar,
          bio: profileObj.bio,
          role: (profileObj.role === 'investor' ? 'investor' : 'model') as 'model' | 'investor',
          referenceNumber: refOwner.referenceNumber,
          profileObj,
        };
      }
    }

    // 4. Default to assigned sponsorModel
    if (sponsorModel) {
      return {
        id: sponsorModel.id,
        name: sponsorModel.name,
        username: sponsorModel.username,
        avatar: sponsorModel.avatar || defaultAvatar,
        bio: sponsorModel.bio || 'Patrocinador oficial en Fashion Finances.',
        role: (sponsorModel.role === 'investor' ? 'investor' : 'model') as 'model' | 'investor',
        referenceNumber: getOrAssignReferenceNumber(sponsorModel.id, sponsorModel.username, sponsorModel.referenceNumber),
        profileObj: sponsorModel,
      };
    }

    return null;
  }, [patrocinadorId, currentUser?.patrocinadorId, models, sponsorModel]);

  const joinedViaSponsorDate = React.useMemo(() => {
    if (!currentUser?.registeredAt) return null;
    const parsed = new Date(currentUser.registeredAt);
    if (isNaN(parsed.getTime())) return currentUser.registeredAt;
    return parsed.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  }, [currentUser?.registeredAt]);
  const syncedUserLikes = useSyncedAccumulatedLikes(
    {
      username: currentUser?.username,
      name: currentUser?.name
    },
    currentUser?.role === 'visitor'
  );
  const userReferenceNumber =
    currentUser && currentUser.role !== 'visitor'
      ? getOrAssignReferenceNumber(currentUser.id, currentUser.username, currentUser.referenceNumber)
      : getOrAssignReferenceNumber('user-investor', 'adrianalima');
  const referralLink = buildFashionFinancesReferralUrl(userReferenceNumber);

  // Generate real scannable high-error-correction QR code encoding the live referral link
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(referralLink, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#4c0519',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('Error generating QR code:', err);
      });
    return () => {
      active = false;
    };
  }, [referralLink]);

  const copyTextReliable = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch (_) {
      return false;
    }
  };

  // Simulated / synced transaction states for top animations
  const [simulatedEarnings, setSimulatedEarnings] = useState(0);
  const [simulatedBonuses, setSimulatedBonuses] = useState<Record<string, number>>({});
  const [monthlyExtraIncome, setMonthlyExtraIncome] = useState<number>(() => readMonthlyExtraIncome());
  const [recentCommissions, setRecentCommissions] = useState<{ id: number; amount: number; name: string; avatar: string }[]>([]);
  const [notification, setNotification] = useState({ show: false, text: '' });

  useEffect(() => {
    const syncMonthly = () => setMonthlyExtraIncome(readMonthlyExtraIncome());
    window.addEventListener(PATROCINADOS_UPDATED_EVENT, syncMonthly);
    window.addEventListener('storage', syncMonthly);
    return () => {
      window.removeEventListener(PATROCINADOS_UPDATED_EVENT, syncMonthly);
      window.removeEventListener('storage', syncMonthly);
    };
  }, []);

  // Form states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'model' | 'investor'>('investor');
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [status, setStatus] = useState<'active' | 'pending' | 'inactive'>('active');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedSponsor, setSelectedSponsor] = useState('');
  const [sponsorSelectQuery, setSponsorSelectQuery] = useState('');

  // Sample high quality Unsplash avatars for profile creation
  const avatarPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=150',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
    'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=150',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;

    // Build the date string for "fecha desde que es referido"
    const today = new Date();
    const formattedDate = today.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');
    onAddPatrocinado({
      name: name.trim(),
      username: cleanUsername,
      referenceNumber: generateNextReferenceNumber(cleanUsername),
      avatar: avatarPresets[avatarIndex],
      role,
      registeredAt: formattedDate,
      earningsGenerated: status === 'active' ? 15.00 : 0.00, // starting balance if active
      status,
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      sponsorId: selectedSponsor
    });

    // Reset form
    setName('');
    setUsername('');
    setRole('investor');
    setAddress('');
    setPhone('');
    setEmail('');
    setSelectedSponsor('');
    setSponsorSelectQuery('');
    setStatus('active');
    setShowAddForm(false);
    
    setNotification({
      show: true,
      text: `🎉 ¡Nuevo referido registrado con éxito en estado ${status === 'active' ? 'Activo' : status === 'pending' ? 'Pendiente' : 'Inactivo'}!`
    });
    setTimeout(() => setNotification({ show: false, text: '' }), 4000);
  };

  const handleSimulateCommission = () => {
    // Pick an active or pending patrocinado to generate the earnings
    const activeList = patrocinados.filter(p => p.status === 'active');
    if (activeList.length === 0) {
      alert('⚠️ Necesitas al menos un patrocinado Activo para simular ganancias de pasarela.');
      return;
    }
    
    const randomPat = activeList[Math.floor(Math.random() * activeList.length)];
    const randomAmount = Math.round((Math.random() * 35 + 15) * 10) / 10; // e.g. 15.00 to 50.00
    
    if (onRecordCommission) {
      onRecordCommission(randomPat.id, randomAmount, randomPat.name);
      setMonthlyExtraIncome(readMonthlyExtraIncome());
    } else {
      // Fallback local-only state if parent callback not provided
      setSimulatedBonuses(prev => ({
        ...prev,
        [randomPat.id]: (prev[randomPat.id] || 0) + randomAmount
      }));
      setSimulatedEarnings(prev => prev + randomAmount);
    }
    
    // Add to floating particles
    const newId = Date.now();
    setRecentCommissions(prev => [...prev, {
      id: newId,
      amount: randomAmount,
      name: randomPat.name,
      avatar: randomPat.avatar
    }]);
    
    // Show a small success toast
    setNotification({
      show: true,
      text: `✨ ¡Comisión cobrada! @${randomPat.username} generó un premio de pasarela, acumulando +${randomAmount.toFixed(2)}€ (10% de comisión) en tu cuenta.`
    });

    pushAppNotification({
      id: `notif-pat-comm-${newId}`,
      category: 'comisiones',
      title: `💶 ¡Comisión de Patrocinio: +${randomAmount.toFixed(2)}€!`,
      message: `Has recibido el 10% por éxito del patrocinio (+${randomAmount.toFixed(2)}€) porque tu patrocinado/a ${randomPat.name} (@${randomPat.username}) quedó entre los ganadores.`,
      avatar: getValidAvatar(randomPat),
      timestamp: newId,
      read: false,
      icon: '💶',
      amount: randomAmount,
      actionLabel: 'Ver Patrocinados',
      targetTab: 'patrocinados'
    });

    // Speak "new commission" spoken voice alert and build-in synth audio chime
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5 play chime
        
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      }
    } catch (e) {
      console.warn("Chime error:", e);
    }

    // Speech synthesis removed per user request
    
    // Auto-dim notification after 4s
    setTimeout(() => {
      setNotification(prev => prev.text.includes(randomPat.username) ? { show: false, text: '' } : prev);
    }, 4500);
  };

  // Filter lists based on tab + query
  const filteredList = patrocinados.filter(item => {
    // Search Query Filter
    const query = searchQuery.trim().toLowerCase();
    const patRef = getOrAssignReferenceNumber(item.id, item.username, item.referenceNumber).toLowerCase();
    const queryMatches = !query || 
      item.name.toLowerCase().includes(query) ||
      item.username.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      patRef.includes(query.replace(/^#/, ''));
      
    if (!queryMatches) return false;
    
    // Tab Filter
    if (activeTab === 'investor') return item.role === 'investor';
    if (activeTab === 'model') return item.role === 'model';
    if (activeTab === 'pending') return item.status === 'pending';
    
    return true;
  });

  const totalEarnings = patrocinados.reduce((sum, curr) => {
    const bonus = simulatedBonuses[curr.id] || 0;
    return sum + curr.earningsGenerated + bonus;
  }, 0);

  const totalMembersCount = patrocinados.length;
  const activeMembersCount = patrocinados.filter(p => p.status === 'active').length;
  const pendingMembersCount = patrocinados.filter(p => p.status === 'pending').length;

  const instagramInvitationText = `✨ ¡Te invito a unirte a Fashion Finances! La primera plataforma que une la elegancia de la Alta Costura con inversiones inteligentes de patrocinio. 💎 Regístrate gratis con mi enlace preferente, descubre el portafolio de modelos top y gana comisiones reales: ${referralLink} #FashionFinances #ModayFinanzas #HauteCouture`;

  const handleCopyInstagramInvitation = () => {
    void copyTextReliable(instagramInvitationText);
    setCopiedInstagramMsg(true);
    setTimeout(() => setCopiedInstagramMsg(false), 2500);
  };

  const scrollToNetworkTable = (filterTab?: 'all' | 'investor' | 'model' | 'pending') => {
    if (filterTab) {
      setActiveTab(filterTab);
      setVisibleCount(5);
    }
    const el = document.getElementById('patrocinados-table-top') || document.getElementById('patrocinados-filter-bar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="w-full flex-1 flex flex-col min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px] rounded-[30px] border border-pink-200/80 shadow-sm p-4 sm:p-6 lg:p-7 space-y-6 relative overflow-hidden bg-gradient-to-br from-[#fff5f9] via-[#ffeef5] to-[#ffe4ef]"
      id="patrocinados-section"
    >
      {/* Floating Sparkles Commissions Animation list overlay */}
      <AnimatePresence>
        {recentCommissions.map(comm => (
          <motion.div
            key={comm.id}
            initial={{ opacity: 0, y: 30, scale: 0.8 }}
            animate={{ opacity: [0, 1, 1, 0], y: -80, scale: [0.8, 1.2, 1.2, 1] }}
            transition={{ duration: 2.2, ease: "easeOut" }}
            onAnimationComplete={() => {
              setRecentCommissions(prev => prev.filter(c => c.id !== comm.id));
            }}
            className="fixed top-1/4 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-white font-extrabold px-5 py-2.5 rounded-full shadow-lg border border-emerald-400 text-xs flex items-center gap-2 pointer-events-none"
          >
            <img src={comm.avatar} alt="" className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/40" />
            <span>✨</span>
            <span>+{comm.amount.toFixed(2)}€ de {comm.name}</span>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Floating System Notification Alert Banner */}
      {notification.show && (
        <div className="p-4 rounded-2xl bg-slate-900 text-left text-white border border-pink-300 flex items-start justify-between gap-3 animate-bounce shadow-lg relative z-30" id="toast-commission-success">
          <div className="flex items-start gap-2.5">
            <span className="text-lg bg-pink-950 p-1 rounded-lg border border-pink-900 shrink-0">💎</span>
            <div>
              <strong className="font-extrabold text-xs block text-pink-400 uppercase tracking-wider">MÓDULO DE PATROCINIOS</strong>
              <p className="text-[11px] text-slate-200 mt-0.5 font-semibold leading-relaxed">
                {notification.text}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotification({ show: false, text: '' })}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer border-0 bg-transparent"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* UPPER ROW: SPONSOR AFILIACIÓN (7 cols) & TU RED DE PATROCINADOS (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">

        {/* CARD 1: SPONSOR AFILIACIÓN — Fashion Glamour Hero Card */}
        <div className="lg:col-span-7 relative rounded-[24px] overflow-hidden border border-pink-200/90 shadow-[0_14px_34px_-10px_rgba(190,24,93,0.18)] bg-white min-h-[275px] sm:min-h-[300px] flex flex-col justify-between text-left">
          {/* Bespoke Couture Glamour Backdrop (model + pink ribbon + fuchsia diamond) */}
          <img
            src={sponsorGlamourBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
          />
          {/* Subtle pearl-white left readability gradient so dark serif text pops effortlessly */}
          <div
            className="absolute inset-y-0 left-0 w-[72%] sm:w-[64%] pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, rgba(255,252,254,0.96) 0%, rgba(255,248,252,0.88) 64%, rgba(255,248,252,0) 100%)'
            }}
          />

          <div className="relative z-10 p-5 sm:p-6 flex flex-col justify-between h-full gap-4 max-w-[82%] sm:max-w-[66%]">
            {/* Top Kicker Header with Faceted Pink Diamond & Gold Hairline */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/sponsor_diamond_white.webp"
                  alt="Diamante Sponsor Afiliación"
                  referrerPolicy="no-referrer"
                  className="w-8 h-6 sm:w-9 sm:h-7 object-contain bg-white rounded-md shrink-0 select-none"
                />
                <h3 className="text-sm sm:text-base font-serif font-extrabold text-[#b80c57] uppercase tracking-wider whitespace-nowrap">
                  SPONSOR AFILIACIÓN
                </h3>
                <div className="hidden sm:block h-[1.5px] flex-1 bg-gradient-to-r from-[#d4af37] via-[#ebd07c] to-transparent" />
              </div>
              <div className="h-[1px] w-44 bg-gradient-to-r from-[#d4af37]/80 via-[#ebd07c]/60 to-transparent" />
            </div>

            {activeAffiliateProfile ? (
              <>
                <div
                  onClick={() => onSelectModel?.(activeAffiliateProfile.profileObj)}
                  className="flex items-center gap-4 cursor-pointer group"
                >
                  {/* Circular Gold-Ringed User Avatar */}
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-gradient-to-br from-[#f8e49c] via-[#d4af37] to-[#9b721c] shadow-[0_8px_20px_-4px_rgba(180,126,30,0.45)] shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <img
                      src={activeAffiliateProfile.avatar}
                      alt={activeAffiliateProfile.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover border-2 border-white bg-pink-50"
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <h4 className="font-serif font-extrabold text-slate-950 text-2xl sm:text-[26px] leading-tight tracking-tight group-hover:text-[#b80c57] transition-colors truncate">
                      {activeAffiliateProfile.name}
                    </h4>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectModel) onSelectModel(activeAffiliateProfile.profileObj);
                      }}
                      className="text-sm sm:text-[15px] text-[#e11d74] hover:text-[#9b0844] font-bold inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0 transition-colors"
                      title={`Ver perfil de @${activeAffiliateProfile.username}`}
                    >
                      <span className="truncate">@{activeAffiliateProfile.username}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                {/* Radiant Magenta Total Likes Pill (Synced with Profile, Ranking & Mis Finanzas) */}
                <div className="pt-1">
                  <div
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-[#ff2d85] via-[#d91463] to-[#b80c57] text-white text-xs sm:text-[13px] shadow-[0_8px_20px_-4px_rgba(217,20,99,0.55)] border border-pink-300/40"
                    title="Sincronizado en tiempo real con Likes Acumulados y el Ranking"
                  >
                    <Heart className="w-4 h-4 fill-white text-white shrink-0" />
                    <span className="font-semibold tracking-tight">Total Likes:</span>
                    <strong className="font-extrabold tabular-nums">
                      {syncedUserLikes.totalLikes.toLocaleString('es-ES')}
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-rose-600 font-semibold py-6">No tienes patrocinador asociado.</p>
            )}
          </div>
        </div>

        {/* CARD 2: TU RED DE PATROCINADOS — Luxury Crown Header + 3 Elevated Stat Rows */}
        <div className="lg:col-span-5 rounded-[24px] overflow-hidden border border-pink-200/90 shadow-[0_14px_34px_-10px_rgba(190,24,93,0.16)] bg-[#fff6fa] flex flex-col justify-between text-left">
          {/* Glossy Magenta Header with Golden Royal Crown */}
          <div className="relative px-5 py-3.5 bg-gradient-to-r from-[#ff2d85] via-[#d91463] to-[#9b0844] flex items-center justify-between gap-3 overflow-hidden">
            <div className="flex items-center gap-2.5 relative z-10 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/95 text-[#c8105b] flex items-center justify-center shadow-xs shrink-0">
                <Star className="w-4 h-4 fill-[#d91463] text-[#d91463]" />
              </div>
              <h3 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider truncate">
                TU RED DE REFERIDOS
              </h3>
            </div>
            <img
              src={goldCrownImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-12 w-16 object-contain mix-blend-screen -my-2 -mr-1 shrink-0 pointer-events-none select-none relative z-10"
            />
          </div>

          {/* 3 Clean Elevated Metric Rows */}
          <div className="p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-center">
            {/* STAT 1: COMISIONES ACUMULADAS */}
            <button
              type="button"
              onClick={() => scrollToNetworkTable('all')}
              className="w-full bg-white hover:bg-[#fffbfd] border border-pink-100/90 hover:border-pink-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-[0_4px_14px_-4px_rgba(190,24,93,0.08)] transition-all duration-200 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#ffe4f0] to-[#ffc8e2] flex items-center justify-center text-[#d91463] shrink-0 shadow-inner">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-extrabold text-[#d91463] uppercase tracking-wide block leading-tight">
                    COMISIONES
                  </span>
                  <span className="text-xs text-slate-500 font-medium block mt-0.5">Acumuladas</span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xl sm:text-2xl font-extrabold text-[#b80c57] tabular-nums tracking-tight">
                  {totalEarnings.toFixed(2)} €
                </span>
                <span className="w-6 h-6 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-slate-600 group-hover:bg-pink-100 group-hover:text-[#b80c57] transition-colors">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>

            {/* STAT 2: INGRESOS CICLO ACTUAL */}
            <button
              type="button"
              onClick={() => scrollToNetworkTable('all')}
              className="w-full bg-white hover:bg-[#fffbfd] border border-pink-100/90 hover:border-pink-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-[0_4px_14px_-4px_rgba(190,24,93,0.08)] transition-all duration-200 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#ffe4f0] to-[#ffc8e2] flex items-center justify-center text-[#d91463] shrink-0 shadow-inner">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-extrabold text-emerald-700 uppercase tracking-wide block leading-tight">
                    INGRESOS
                  </span>
                  <span className="text-xs text-slate-500 font-medium block mt-0.5">Ciclo actual</span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums tracking-tight">
                  +{(BASE_MONTHLY_SPONSOR_INCOME + monthlyExtraIncome + simulatedEarnings).toFixed(2)} €
                </span>
                <span className="w-6 h-6 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-slate-600 group-hover:bg-pink-100 group-hover:text-emerald-700 transition-colors">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>

            {/* STAT 3: PERSONAS EN TU RED */}
            <button
              type="button"
              onClick={() => scrollToNetworkTable('all')}
              className="w-full bg-white hover:bg-[#fffbfd] border border-pink-100/90 hover:border-pink-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-[0_4px_14px_-4px_rgba(190,24,93,0.08)] transition-all duration-200 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#ffe4f0] to-[#ffc8e2] flex items-center justify-center text-[#d91463] shrink-0 shadow-inner">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 uppercase tracking-wide block leading-tight">
                    PERSONAS
                  </span>
                  <span className="text-xs text-slate-500 font-medium block mt-0.5">En tu red</span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xl sm:text-2xl font-extrabold text-slate-950 tabular-nums tracking-tight">
                  {totalMembersCount}
                </span>
                <span className="w-6 h-6 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-slate-600 group-hover:bg-pink-100 group-hover:text-slate-900 transition-colors">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* HORIZONTAL CARD: MI PATROCINADOR (LA PERSONA QUE ME INVITÓ A ESTA APP) */}
      <div
        id="my-inviter-sponsor-card"
        className="w-full relative rounded-[24px] overflow-hidden border border-pink-200/90 shadow-[0_14px_34px_-10px_rgba(190,24,93,0.14)] bg-gradient-to-r from-white via-[#fff9fc] to-[#fff2f8] text-left"
      >
        {/* Subtle Couture Rose & Gold Top Accent Bar */}
        <div className="h-[3px] w-full bg-gradient-to-r from-[#ff2d85] via-[#d4af37] to-[#b80c57]" />

        <div className="px-5 sm:px-7 py-4 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          {myInviterSponsor ? (
            <>
              {/* Left: Avatar + Inviter Identity */}
              <div
                onClick={() => onSelectModel?.(myInviterSponsor.profileObj)}
                className="flex items-center gap-4 min-w-0 flex-1 cursor-pointer group"
              >
                {/* Circular Gold-Ringed Avatar */}
                <div className="relative shrink-0">
                  <div className="w-15 h-15 sm:w-17 sm:h-17 rounded-full p-[2.5px] bg-gradient-to-br from-[#f8e49c] via-[#d4af37] to-[#9b721c] shadow-[0_8px_18px_-4px_rgba(180,126,30,0.4)] transition-transform duration-200 group-hover:scale-105">
                    <img
                      src={myInviterSponsor.avatar}
                      alt={myInviterSponsor.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover border-2 border-white bg-pink-50"
                    />
                  </div>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-gradient-to-br from-[#ff2d85] to-[#b80c57] text-white flex items-center justify-center border-2 border-white shadow-xs"
                    title="Patrocinador verificado"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                </div>

                {/* Name, Label & Bio */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#b80c57]">
                      <Sparkles className="w-3.5 h-3.5 text-[#d91463] shrink-0" />
                      <span>MI PATROCINADOR · TE INVITÓ A ESTA APP</span>
                    </span>
                    <div className="hidden sm:block h-[1px] w-16 bg-gradient-to-r from-[#d4af37]/80 to-transparent" />
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h4 className="font-serif font-extrabold text-slate-950 text-xl sm:text-[22px] leading-tight tracking-tight group-hover:text-[#b80c57] transition-colors truncate">
                      {myInviterSponsor.name}
                    </h4>
                    <span className="text-xs sm:text-sm font-bold text-[#e11d74] inline-flex items-center gap-1">
                      <span>@{myInviterSponsor.username}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-pink-50 border border-pink-200/80 text-[10px] font-extrabold uppercase tracking-wider text-[#9b0844]">
                      {myInviterSponsor.role === 'investor' ? 'Inversor' : 'Modelo'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 font-medium line-clamp-1">
                    {myInviterSponsor.bio}
                  </p>
                </div>
              </div>

              {/* Right: Reference Info + Profile CTA */}
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-pink-100">
                <div className="flex items-center gap-2.5">
                  <div className="bg-white border border-pink-100/90 rounded-2xl px-3.5 py-2 shadow-[0_4px_12px_-4px_rgba(190,24,93,0.08)]">
                    <span className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                      Ref. Patrocinador
                    </span>
                    <span className="block text-xs sm:text-sm font-extrabold text-[#b80c57] font-mono tabular-nums mt-0.5">
                      #{myInviterSponsor.referenceNumber}
                    </span>
                  </div>

                  <div className="bg-white border border-pink-100/90 rounded-2xl px-3.5 py-2 shadow-[0_4px_12px_-4px_rgba(190,24,93,0.08)]">
                    <span className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                      {joinedViaSponsorDate ? 'Invitado el' : 'Estado'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold text-emerald-700 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{joinedViaSponsorDate || 'Activo'}</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectModel?.(myInviterSponsor.profileObj)}
                  className="custom-bg inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ff2d85] via-[#d91463] to-[#b80c57] hover:from-[#ff4293] hover:to-[#9b0844] text-white text-xs font-extrabold uppercase tracking-wider shadow-[0_8px_20px_-4px_rgba(217,20,99,0.48)] border border-pink-300/40 transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <span>Ver Perfil</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 py-1">
              <div className="w-11 h-11 rounded-full bg-pink-50 border border-pink-200 flex items-center justify-center text-[#d91463] shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#b80c57] block">
                  MI PATROCINADOR · TE INVITÓ A ESTA APP
                </span>
                <p className="text-xs text-slate-600 font-medium mt-0.5">
                  Aún no tienes un patrocinador asignado en tu cuenta.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LOWER ROW: PROGRAMA DE REGISTRO PREFERENTE (6 cols) & COMPARTIR EN INSTAGRAM (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">

        {/* CARD 3: PROGRAMA DE REGISTRO PREFERENTE / + INVITAR NUEVO INVERSOR */}
        <div className="lg:col-span-6 relative rounded-[24px] overflow-hidden border border-pink-200/90 shadow-[0_14px_34px_-10px_rgba(190,24,93,0.16)] bg-white flex flex-col justify-between text-left">
          {/* Silk Wave & Gold-Bowed Pink Gift Box Bottom Backdrop */}
          <img
            src={giftSilkCornerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-x-0 bottom-0 w-full h-56 sm:h-64 object-cover object-bottom pointer-events-none select-none"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-56 sm:h-64 pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,1) 0%, rgba(255,255,255,0.65) 28%, rgba(255,255,255,0) 65%)'
            }}
          />

          {/* Glossy Magenta Header Bar */}
          <div className="relative z-10 px-5 py-3 bg-gradient-to-r from-[#ff2d85] via-[#d91463] to-[#9b0844] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Gift className="w-4.5 h-4.5 text-white shrink-0" />
              <span className="text-xs sm:text-[13px] font-extrabold text-white uppercase tracking-wider truncate">
                PROGRAMA DE REGISTRO PREFERENTE
              </span>
            </div>
            <span className="bg-white text-[#9b0844] font-extrabold text-xs px-3.5 py-1 rounded-full shadow-xs tabular-nums shrink-0 whitespace-nowrap">
              Tu Ref: #{userReferenceNumber}
            </span>
          </div>

          {/* Card Body */}
          <div className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h3 className="font-serif font-extrabold text-xl sm:text-[25px] leading-tight tracking-tight">
                  <span className="text-[#d91463]">+ INVITAR</span>{' '}
                  <span className="text-slate-950">NUEVO INVERSOR O MODELO</span>
                </h3>
                <p className="text-sm text-slate-700 font-medium flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Comparte tu enlace y gana el 10% de sus premios</span>
                </p>
              </div>

              {/* Referral Link Field + Luxury Metallic Gold COPIAR Button */}
              <div className="bg-white border border-pink-200/90 rounded-2xl p-1.5 pl-4 flex items-center justify-between gap-2 shadow-[inset_0_2px_6px_rgba(190,24,93,0.06)]">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  aria-label="Enlace de referido"
                  className="bg-transparent text-xs sm:text-sm font-medium text-slate-800 select-all flex-1 py-1 min-w-0 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    void copyTextReliable(referralLink);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2500);
                  }}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#f7e296] via-[#d9a93d] to-[#b37e1e] hover:brightness-105 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-[0_6px_14px_-4px_rgba(179,126,30,0.5)] border border-[#ebd075] transition shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-900" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'COPIADO' : 'COPIAR'}</span>
                </button>
              </div>

              {/* 3 Glossy Pill Social Share Buttons */}
              <div className="grid grid-cols-3 gap-2.5">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Sigue mi enlace de Haute Couture en Fashion Finances y gana el 10% de premios: ${referralLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 bg-gradient-to-b from-[#25d366] to-[#128c3e] hover:brightness-105 text-white rounded-full text-[11px] font-extrabold uppercase tracking-wide transition flex items-center justify-center gap-1.5 shadow-[0_6px_14px_-4px_rgba(18,140,62,0.45)] active:scale-[0.98] whitespace-nowrap no-underline"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('Únete a mi red de patrocinados de Haute Couture en Fashion Finances.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 bg-gradient-to-b from-[#29a9ea] to-[#0077b5] hover:brightness-105 text-white rounded-full text-[11px] font-extrabold uppercase tracking-wide transition flex items-center justify-center gap-1.5 shadow-[0_6px_14px_-4px_rgba(0,119,181,0.45)] active:scale-[0.98] whitespace-nowrap no-underline"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Telegram</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setShowInstagramKit(true);
                    handleCopyInstagramInvitation();
                  }}
                  className="py-2.5 px-3 bg-gradient-to-r from-[#d91463] via-[#e11d74] to-[#b80c57] hover:brightness-110 text-white border-0 rounded-full text-[11px] font-extrabold uppercase tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_6px_14px_-4px_rgba(217,20,99,0.45)] active:scale-[0.98] whitespace-nowrap"
                >
                  <Instagram className="w-3.5 h-3.5 shrink-0" />
                  <span>Instagram</span>
                </button>
              </div>
            </div>

            {/* Bottom Centered Pill Actions Floating Cleanly Beside the Gift Box */}
            <div className="w-full max-w-[300px] mx-auto sm:ml-auto sm:mr-6 space-y-2.5 pt-4 pb-1">
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="w-full py-2.5 px-5 bg-white/95 hover:bg-pink-50 border border-pink-300/90 text-[#9b0844] font-extrabold text-xs uppercase tracking-wider rounded-full transition shadow-[0_6px_16px_-6px_rgba(190,24,93,0.2)] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[#d91463] shrink-0" />
                <span>MOSTRAR CÓDIGO QR</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenRegisterForm) {
                    onOpenRegisterForm();
                  } else {
                    setShowAddForm((prev) => !prev);
                  }
                }}
                className="w-full py-2.5 px-5 bg-[#fff5f9]/95 hover:bg-pink-100/80 border border-pink-300/90 text-[#9b0844] font-extrabold text-xs uppercase tracking-wider rounded-full transition shadow-[0_6px_16px_-6px_rgba(190,24,93,0.16)] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#d91463] shrink-0" />
                <span>REGISTRAR REFERIDO MANUAL (+)</span>
              </button>
            </div>
          </div>
        </div>

        {/* CARD 4: COMPARTIR EN INSTAGRAM — Editorial Video Preview + Kit de Difusión */}
        <div className="lg:col-span-6 rounded-[24px] overflow-hidden border border-pink-200/90 shadow-[0_14px_34px_-10px_rgba(190,24,93,0.16)] bg-white flex flex-col justify-between text-left">
          {/* Glossy Magenta Header Bar */}
          <div className="px-5 py-3 bg-gradient-to-r from-[#ff2d85] via-[#d91463] to-[#9b0844] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Instagram className="w-5 h-5 text-white shrink-0" />
              <span className="text-xs sm:text-[13px] font-extrabold text-white uppercase tracking-wider truncate">
                COMPARTIR EN INSTAGRAM
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyInstagramInvitation}
              className="bg-white hover:bg-pink-50 text-[#b80c57] font-extrabold text-[11px] uppercase tracking-wider px-3.5 py-1 rounded-full shadow-xs inline-flex items-center gap-1.5 cursor-pointer border-0 transition shrink-0 whitespace-nowrap"
              title="Copiar kit de difusión completo"
            >
              <span>{copiedInstagramMsg ? 'KIT COPIADO' : 'KIT DE DIFUSIÓN'}</span>
              {copiedInstagramMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Download className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Card Body */}
          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
            {/* Upper Row: Editorial Video Preview + Platform Copy */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <button
                type="button"
                onClick={() => setShowVideoPreviewModal(true)}
                className="sm:col-span-6 relative rounded-2xl overflow-hidden aspect-[16/10] border border-pink-200/90 shadow-md group cursor-pointer p-0 text-left bg-slate-950"
                title="Ver presentación de Fashion Finances"
              >
                <img
                  src={instagramPreviewImg}
                  alt="Fashion Finances Alta Costura"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                {/* Centered Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="w-11 h-11 rounded-full bg-black/55 border border-white/75 backdrop-blur-xs flex items-center justify-center text-white shadow-lg transition-transform duration-200 group-hover:scale-110">
                    <Play className="w-5 h-5 fill-white ml-0.5" />
                  </span>
                </div>
                {/* Editorial Title Scrim Bottom-Left */}
                <div className="absolute bottom-2.5 left-3 right-3">
                  <span className="font-serif font-bold text-white text-base sm:text-lg leading-none block tracking-wide drop-shadow">
                    FASHION
                  </span>
                  <span className="font-serif font-bold text-white text-base sm:text-lg leading-tight block tracking-wide drop-shadow">
                    FINANCES
                  </span>
                  <span className="text-[10px] text-pink-100/90 font-medium tracking-wider block mt-0.5">
                    Fashion · Finance · Success
                  </span>
                </div>
              </button>

              <div className="sm:col-span-6 space-y-3">
                <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed font-medium">
                  <strong className="text-slate-950 font-extrabold">Fashion Finances</strong> es la plataforma exclusiva que une la elegancia de la Alta Costura con estrategias avanzadas de patrocinio, permitiendo monetizar portafolios y expandir redes de contacto.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPlatformInfo((prev) => !prev)}
                  className="text-xs sm:text-[13px] font-bold text-[#d91463] hover:text-[#9b0844] inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0 transition-colors"
                >
                  <span>{showPlatformInfo ? 'Ocultar resumen' : 'Leer más sobre la plataforma'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {showPlatformInfo && (
                  <p className="text-[11.5px] text-slate-700 bg-[#fff5f9] border border-pink-200/80 rounded-xl p-2.5 leading-relaxed">
                    Cada referido registrado con tu enlace queda vinculado a tu red oficial: recibes automáticamente el <strong className="text-[#b80c57]">10% de comisión</strong> sobre sus premios en rondas y pasarelas.
                  </p>
                )}
              </div>
            </div>

            {/* Lower Blush Invitation Message Box */}
            <div className="bg-[#fff4f9] border border-pink-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#9b0844] uppercase tracking-wider">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>MENSAJE DE INVITACIÓN Y ENLACE</span>
                </div>
                <p className="text-xs text-slate-800 font-medium leading-relaxed select-all">
                  ✨ ¡Te invito a unirte a Fashion Finances! La primera plataforma que une la elegancia de la Alta Costura con inversiones inteligentes de patrocinio.{' '}
                  <span className="font-mono text-[#9b0844] font-semibold break-all">{referralLink}</span>
                </p>
                <p className="text-[11px] font-bold text-[#d91463]">
                  #FashionFinances #ModayFinanzas #HauteCouture
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyInstagramInvitation}
                className="px-4 py-2.5 bg-white hover:bg-pink-50 border border-pink-300/90 text-[#b80c57] font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 whitespace-nowrap active:scale-[0.98]"
              >
                {copiedInstagramMsg ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                <span className="leading-tight text-left">
                  {copiedInstagramMsg ? '¡COPIADO!' : 'COPIAR INVITACIÓN'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Editorial Preview Modal for Instagram Diffusion Card */}
      {showVideoPreviewModal && (
        <div
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in"
          onClick={() => setShowVideoPreviewModal(false)}
        >
          <div
            className="bg-white rounded-3xl overflow-hidden max-w-lg w-full border border-pink-200 shadow-2xl relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video bg-slate-950">
              <img
                src={instagramPreviewImg}
                alt="Fashion Finances Editorial"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <button
                type="button"
                onClick={() => setShowVideoPreviewModal(false)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/20 cursor-pointer"
                aria-label="Cerrar vista previa"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-widest text-pink-300">Kit Oficial de Difusión</p>
                <h4 className="font-serif font-extrabold text-2xl leading-tight mt-0.5">Fashion Finances</h4>
                <p className="text-xs text-pink-100/90 mt-1">Alta Costura, Patrocinio Estratégico y Recompensas del 10% en Tiempo Real.</p>
              </div>
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-3 bg-[#fff6fa]">
              <span className="text-xs font-mono font-bold text-[#9b0844] truncate">Ref: #{userReferenceNumber}</span>
              <button
                type="button"
                onClick={() => {
                  handleCopyInstagramInvitation();
                  setShowVideoPreviewModal(false);
                }}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#ff2d85] to-[#b80c57] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer border-0 shadow-xs inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar kit e invitación</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Form: Add New Patrocinado (Simulates manually registering referrals) */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-slate-900/90 text-slate-100 rounded-3xl border border-slate-700/70 p-6 sm:p-8 space-y-4 animate-fade-in text-left max-w-xl mx-auto shadow-md" id="form-add-patrocinado">
          <div className="border-b border-slate-700/60 pb-3">
            <h3 className="text-sm font-bold text-pink-400 font-sans uppercase tracking-widest">Registrar Nuevo Afiliado Manual</h3>
            <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">Simula el registro de inversores o modelos bajo tu enlace y asígnales un estado inicial.</p>
          </div>
          
          {/* Nombre Completo */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Nombre Completo *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Carmen Alvarez"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
            />
          </div>

          {/* Nombre de Usuario (Username) */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Nombre de Usuario (Username) *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. carmenval"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
            />
          </div>

          {/* Dirección */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Dirección (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Calle Gran Vía 45, Madrid"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
            />
          </div>

          {/* Teléfono */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Teléfono (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. +34 612 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
            />
          </div>

          {/* Correo Electrónico (Email) */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Correo Electrónico (Email) (Opcional)
            </label>
            <input
              type="email"
              placeholder="Ej. carmen@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
            />
          </div>

          {/* Elige Rol Principal */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Elige Rol Principal *
            </label>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setRole('investor')}
                className={`flex-1 py-2.5 text-xs rounded-xl font-bold border transition duration-200 flex items-center justify-center cursor-pointer ${
                  role === 'investor'
                    ? 'bg-pink-600/20 border-pink-500 text-pink-450 ring-1 ring-pink-500'
                    : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Inversor
              </button>
              <button
                type="button"
                onClick={() => setRole('model')}
                className={`flex-1 py-2.5 text-xs rounded-xl font-bold border transition duration-200 flex items-center justify-center cursor-pointer ${
                  role === 'model'
                    ? 'bg-pink-600/20 border-pink-500 text-pink-450 ring-1 ring-pink-500'
                    : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Modelo (Social e influencers)
              </button>
            </div>
          </div>

          {/* Estado inicial */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300">
              Estado del Referido *
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStatus('active')}
                className={`flex-1 py-2 text-xs rounded-xl font-bold border transition duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                  status === 'active'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-400'
                    : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>🟢 Online</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('pending')}
                className={`flex-1 py-2 text-xs rounded-xl font-bold border transition duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                  status === 'pending'
                    ? 'bg-amber-950 border-amber-500 text-amber-400'
                    : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>🟡 Pendiente</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('inactive')}
                className={`flex-1 py-2 text-xs rounded-xl font-bold border transition duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                  status === 'inactive'
                    ? 'bg-slate-800 border-slate-600 text-slate-300'
                    : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>⚪ Inactivo</span>
              </button>
            </div>
          </div>

          {/* Elige tu Sponsor de Afiliación (Modelo Top 50) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Elige tu Sponsor de Afiliación (Modelo Top 50)
            </label>
            
            <div className="relative">
              <input
                type="text"
                placeholder="🔍 Escribe para filtrar patrocinador..."
                value={sponsorSelectQuery}
                onChange={(e) => setSponsorSelectQuery(e.target.value)}
                className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-500 transition-all font-sans"
              />
              {sponsorSelectQuery && (
                <button
                  type="button"
                  onClick={() => setSponsorSelectQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer px-1 bg-transparent border-0"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={selectedSponsor}
              onChange={(e) => {
                setSelectedSponsor(e.target.value);
              }}
              className="bg-slate-800/80 border border-slate-700 rounded-xl w-full px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-pink-500 transition-colors font-medium cursor-pointer"
            >
              <option value="" className="text-slate-400 font-sans bg-slate-900">-- Elige un Patrocinador --</option>
              {models.length > 0 ? (
                models
                  .filter((m) => {
                    const query = sponsorSelectQuery.trim().toLowerCase();
                    if (!query) return true;
                    return (
                      m.name.toLowerCase().includes(query) ||
                      m.id.toLowerCase().includes(query) ||
                      (m.username && m.username.toLowerCase().includes(query))
                    );
                  })
                  .map((m) => (
                    <option key={m.id} value={m.username} className="bg-slate-900 text-white font-sans text-xs">
                      {m.name} (@{m.username})
                    </option>
                  ))
              ) : (
                <>
                  <option value="adria_v" className="bg-slate-900 text-white font-sans">Adria V. (@adria_v)</option>
                  <option value="bianca_th" className="bg-slate-900 text-white font-sans">Bianca Thorne (@bianca_th)</option>
                  <option value="carlos_g" className="bg-slate-900 text-white font-sans">Carlos Gomez (@carlos_g)</option>
                  <option value="daniela_r" className="bg-slate-900 text-white font-sans">Daniela R. (@daniela_r)</option>
                </>
              )}
            </select>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-5 py-2 text-xs font-bold text-slate-300 bg-transparent hover:bg-slate-800 rounded-xl transition cursor-pointer min-h-[38px] flex items-center justify-center border border-slate-700/50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-xs font-bold text-white bg-[#e11d48] hover:bg-rose-600 rounded-xl transition shadow-sm cursor-pointer min-h-[38px] flex items-center justify-center active:scale-95 border-0"
            >
              Registrar Referido
            </button>
          </div>

        </form>
      )}

      {/* FILTER TABS & SEARCH INPUT (Todos, Inversores, Modelos, Pendientes) */}
      <div id="patrocinados-filter-bar" className="space-y-4 pt-2">
        
        {/* Tab Pills Selection Header */}
        <div className="flex flex-wrap gap-2 justify-center sm:justify-start items-center">
          <button
            type="button"
            onClick={() => { setActiveTab('all'); setVisibleCount(5); }}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight uppercase cursor-pointer transition-all ${
              activeTab === 'all'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-pink-50 text-slate-600 hover:text-rose-700'
            }`}
          >
            Todos ({patrocinados.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('investor'); setVisibleCount(5); }}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight uppercase cursor-pointer transition-all ${
              activeTab === 'investor'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-pink-50 text-slate-600 hover:text-rose-700'
            }`}
          >
            Inversores ({patrocinados.filter(p => p.role === 'investor').length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('model'); setVisibleCount(5); }}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight uppercase cursor-pointer transition-all ${
              activeTab === 'model'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-pink-50 text-slate-600 hover:text-rose-700'
            }`}
          >
            Modelos ({patrocinados.filter(p => p.role === 'model').length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('pending'); setVisibleCount(5); }}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight uppercase cursor-pointer transition-all ${
              activeTab === 'pending'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-pink-50 text-slate-600 hover:text-rose-700'
            }`}
          >
            Pendientes ({patrocinados.filter(p => p.status === 'pending').length})
          </button>
        </div>

        {/* Search Input Filter & Collapse Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/80 p-3.5 rounded-2xl border border-pink-50/60 shadow-3xs text-left">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por nombre, apellido o ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl w-full pl-9 pr-4 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-50"
            />
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-[11px] font-semibold font-mono text-slate-500">
              Viendo {Math.min(filteredList.length, visibleCount)} de {patrocinados.length} ({activeTab === 'all' ? 'Todos' : activeTab === 'investor' ? 'Inversores' : activeTab === 'model' ? 'Modelos' : 'Pendientes'})
            </span>
          </div>
        </div>

      </div>

      {/* Main List Display of Sponsored/Referred */}
      {filteredList.length === 0 ? (
        <div className="border border-dashed border-pink-200 rounded-2xl p-8 text-center bg-pink-50/20">
          <AlertCircle className="w-8 h-8 text-rose-300 mx-auto mb-2" />
          <p className="text-rose-900 text-xs font-bold uppercase tracking-wide">No se encontraron patrocinados</p>
          <p className="text-slate-400 text-[10px] mt-0.5">Prueba a pulsar otro tab, escribir un término diferente o invitar a un nuevo inversor.</p>
        </div>
      ) : (
        <div id="patrocinados-table-top" className="overflow-hidden border border-pink-100/50 rounded-2xl bg-white shadow-3xs">
          <div className="grid grid-cols-1 divide-y divide-slate-100">
            {filteredList.slice(0, visibleCount).map((p) => {
              const personalBonus = simulatedBonuses[p.id] || 0;
              const displayEarnings = p.earningsGenerated + personalBonus;
              const currentAvatar = getValidAvatar(p);

              // Find or construct the full profile (supporting both models and investors)
              let targetProfile = models.find(
                m => (m.username && m.username.toLowerCase() === p.username.toLowerCase()) ||
                     (m.name && m.name.toLowerCase() === p.name.toLowerCase()) ||
                     (m.id && m.id === p.id)
              );

              if (!targetProfile) {
                targetProfile = {
                  id: p.id || `profile-${p.username}`,
                  name: p.name,
                  username: p.username,
                  avatar: currentAvatar,
                  role: p.role,
                  bio: `Perfil de ${p.role === 'model' ? 'Modelo Profesional' : 'Inversor Asociado'}: ${p.name}. Colaborador destacado en la red de Fashion Finances Inc.`,
                  totalLikes: Math.round((parseFloat(p.id.replace(/\D/g, '') || '5') * 15) % 150) + 40,
                  followersCount: Math.round((parseFloat(p.id.replace(/\D/g, '') || '8') * 132) % 1800) + 400,
                  photos: [
                    currentAvatar,
                    "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=600",
                    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=600"
                  ],
                  referidosCount: Math.round((parseFloat(p.id.replace(/\D/g, '') || '2') * 3) % 6),
                  socials: {
                    instagram: p.username,
                    tiktok: p.username
                  },
                  isOnline: p.status === 'active',
                  isCastingLive: false,
                  gender: p.name.toLowerCase().includes('marcus') || p.name.toLowerCase().includes('carlos') || p.name.toLowerCase().includes('juan') || p.name.toLowerCase().includes('pedro') ? 'male' : 'female'
                };
              } else {
                targetProfile = {
                  ...targetProfile,
                  role: p.role || targetProfile.role || 'model',
                  avatar: targetProfile.avatar || currentAvatar
                };
              }

              const handleNavigateToProfile = (e?: React.MouseEvent) => {
                if (e) e.stopPropagation();
                if (onSelectModel && targetProfile) {
                  onSelectModel(targetProfile);
                }
              };

              return (
                <div
                  key={p.id}
                  onClick={handleNavigateToProfile}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-rose-50/45 cursor-pointer border-b border-pink-50 last:border-0 transition-colors text-left group"
                  title={`Ver perfil de ${p.name} (@${p.username})`}
                >
                  {/* Profile info & name */}
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <img
                        src={currentAvatar}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150';
                        }}
                        onClick={handleNavigateToProfile}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200/80 shadow-3xs transition-transform cursor-pointer hover:scale-105 hover:border-pink-400 hover:ring-2 hover:ring-pink-100"
                        title={`Ver perfil de ${p.name}`}
                      />
                      {/* STATUS DOT: 🟢 Activo, 🟡 Pendiente, ⚪ Inactivo */}
                      <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        p.status === 'active' 
                          ? 'bg-emerald-500 animate-pulse' 
                          : p.status === 'pending'
                            ? 'bg-amber-500 shadow-xs'
                            : 'bg-slate-300'
                      }`} title={`Estado: ${p.status === 'active' ? 'Online' : p.status === 'pending' ? 'Pendiente' : 'Inactivo'}`} />
                    </div>

                    <div className="flex flex-col text-left">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4
                          onClick={handleNavigateToProfile}
                          className="font-bold text-slate-800 hover:text-rose-700 text-xs sm:text-sm capitalize transition-colors cursor-pointer flex items-center gap-1.5 group-hover:text-rose-700"
                          title={`Ver perfil de ${p.name}`}
                        >
                          <span>{p.name}</span>
                        </h4>
                        
                        {/* Role Badge */}
                        <span 
                          onClick={handleNavigateToProfile}
                          className={`px-2 py-0.5 rounded-full text-[8.5px] font-bold tracking-wider uppercase inline-flex items-center gap-0.5 cursor-pointer hover:opacity-85 transition ${
                            p.role === 'model'
                              ? 'bg-rose-50 text-rose-600 border border-rose-150'
                              : 'bg-indigo-50 text-indigo-600 border border-indigo-150'
                          }`}
                          title={`Ver perfil de ${p.name}`}
                        >
                          {p.role === 'model' ? <Heart className="w-2.5 h-2.5 fill-current" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                          <span>{p.role === 'model' ? 'Modelo' : 'Inversor'}</span>
                        </span>

                        {/* New Status Badge built with 🟢, 🟡, ⚪ as requested */}
                        <span className={`px-2 py-0.5 rounded-full text-[8.5px] font-bold inline-flex items-center gap-1 border ${
                          p.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                            : p.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          <span>{p.status === 'active' ? '🟢 Online' : p.status === 'pending' ? '🟡 Pendiente' : '⚪ Inactivo'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Referred info & dates */}
                  <div className="flex flex-col sm:items-end text-left sm:text-right gap-0.5 font-sans">
                    {/* Calendar view showcasing refer date cleanly */}
                    <div className="flex items-center gap-1 text-slate-500 text-[11px] font-medium" title="Fecha desde que fue referido">
                      <Calendar className="w-3.5 h-3.5 text-rose-400" />
                      <span>Referido desde: <strong className="text-slate-600 font-sans font-semibold">{p.registeredAt}</strong></span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                      {/* Generative Prizes with dynamic highlight block of high contrast */}
                      <div className="flex items-center text-xs text-slate-600 bg-pink-50/50 px-2 py-0.5 rounded-lg border border-pink-100/40" title="Premio acumulado por afiliación">
                        <DollarSign className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>Premio generado: <strong className="text-rose-600 font-mono text-[12px] font-bold">{displayEarnings.toFixed(2)}€</strong></span>
                      </div>
                    </div>
                  </div>

                </div>
              );
            })}

            {/* Bottom action controls: Expand more or Collapse users */}
            {filteredList.length > visibleCount ? (
              <div className="p-3 bg-slate-50/60 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2 transition-colors">
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => prev + 5)}
                  className="px-5 py-2 bg-white border border-pink-200 hover:bg-pink-50/40 text-xs font-bold text-rose-600 hover:text-rose-700 transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-3xs"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Desplegar más usuarios</span>
                  <span className="bg-rose-100 text-rose-700 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full font-mono">
                    +{filteredList.length - visibleCount}
                  </span>
                </button>
                {visibleCount > 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      setVisibleCount(5);
                      const el = document.getElementById('patrocinados-table-top');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className="px-4 py-2 bg-white border border-slate-200/90 hover:bg-slate-50 text-xs font-bold text-slate-600 hover:text-slate-800 transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-3xs"
                  >
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                    <span>Contraer usuarios</span>
                  </button>
                )}
              </div>
            ) : filteredList.length > 5 && (
              <div className="p-3 bg-slate-50/60 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2 transition-colors">
                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount(5);
                    const el = document.getElementById('patrocinados-table-top');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="px-4 py-2 bg-white border border-slate-200/90 hover:bg-slate-50 text-xs font-bold text-slate-600 hover:text-slate-800 transition rounded-xl flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-3xs"
                >
                  <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                  <span>Contraer usuarios</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Code Overlay Modal */}
      {showQrModal && <QrCodeModal />}

    </div>
  );

  function handleDownloadQrPng() {
    if (!qrDataUrl) return;
    const filename = `fashion-finances-qr-${userReferenceNumber}.png`;

    const triggerDownload = (href: string) => {
      const link = document.createElement('a');
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setQrDownloaded(true);
      setTimeout(() => setQrDownloaded(false), 2500);
    };

    try {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 860;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          triggerDownload(qrDataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#d91463';
        ctx.fillRect(0, 0, canvas.width, 96);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px serif';
        ctx.textAlign = 'center';
        ctx.fillText('FASHION FINANCES', canvas.width / 2, 50);
        ctx.font = 'bold 16px monospace';
        ctx.fillText('INVITACIÓN OFICIAL DE REGISTRO PREFERENTE', canvas.width / 2, 78);

        ctx.drawImage(img, 104, 132, 512, 512);

        ctx.fillStyle = '#881337';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(`SPONSOR REF: #${userReferenceNumber}`, canvas.width / 2, 704);

        ctx.fillStyle = '#475569';
        ctx.font = '18px sans-serif';
        ctx.fillText('Escanea este código QR para crear tu cuenta', canvas.width / 2, 748);
        ctx.fillText('y vincularte automáticamente con tu patrocinador', canvas.width / 2, 778);

        triggerDownload(canvas.toDataURL('image/png'));
      };
      img.onerror = () => triggerDownload(qrDataUrl);
      img.src = qrDataUrl;
    } catch (_) {
      triggerDownload(qrDataUrl);
    }
  }

  function QrCodeModal() {
    return (
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in"
        id="qr_code-modal-overlay"
        onClick={() => setShowQrModal(false)}
      >
        <div
          className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-pink-200 shadow-2xl relative text-center space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowQrModal(false)}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-pink-50 text-slate-400 hover:text-slate-600 cursor-pointer transition border-0 bg-transparent"
            aria-label="Cerrar código QR"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-1 text-center">
            <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest block font-mono">👑 COUTURES OFICIAL CLUB</span>
            <h3 className="text-lg font-serif font-black text-rose-950 uppercase">Tu Invitación Runway QR</h3>
            <p className="text-xs text-slate-500 font-medium">Escanea este código QR con cualquier cámara para abrir el registro con tu código de patrocinador.</p>
          </div>

          {/* Real Scannable QR Code Card */}
          <div className="bg-gradient-to-b from-rose-50/60 to-white p-5 rounded-2xl border border-pink-100 flex flex-col items-center justify-center relative shadow-inner">
            <div className="absolute top-2 right-2.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[8px] font-mono font-black text-emerald-600 block uppercase">QR Activo</span>
            </div>

            <div className="w-52 h-52 bg-white p-2.5 rounded-2xl shadow-xs border border-pink-100/80 flex items-center justify-center relative mt-2">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Código QR de registro preferente #${userReferenceNumber}`}
                  className="w-full h-full object-contain rounded-lg select-none"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-rose-400">
                  Generando QR...
                </div>
              )}
            </div>

            <span className="text-[10px] text-pink-700 font-mono font-black mt-3 block">
              SPONSOR REF: #{userReferenceNumber}
            </span>
            <span className="text-[10px] text-slate-500 font-mono mt-1 break-all line-clamp-2 px-1">
              {referralLink}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                void copyTextReliable(referralLink);
                setQrCopied(true);
                setTimeout(() => setQrCopied(false), 2500);
              }}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl transition shadow-3xs cursor-pointer border-0 flex items-center justify-center gap-1.5"
            >
              {qrCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{qrCopied ? '¡Copiado!' : 'Copiar Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadQrPng}
              disabled={!qrDataUrl}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer border-0 flex items-center justify-center gap-1.5"
            >
              {qrDownloaded ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5" />}
              <span>{qrDownloaded ? 'Guardado' : 'Descargar'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
