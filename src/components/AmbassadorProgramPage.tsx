import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Globe,
  Instagram,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  XCircle,
} from 'lucide-react';
import FashionsFinanceLogo from './FashionsFinanceLogo';
import LanguageTranslatorDropdown from './LanguageTranslatorDropdown';
import silkBackdropImg from '../assets/images/ambassador_silk_backdrop.webp';
import goldCrownImg from '../assets/images/ambassador_gold_crown.webp';
import facetedDiamondImg from '../assets/images/ambassador_faceted_diamond.webp';
import goldStarImg from '../assets/images/ambassador_gold_star.webp';
import pinkDiamondImg from '../assets/images/ambassador_pink_diamond.webp';

export interface AmbassadorUserProfile {
  id?: string;
  name?: string;
  username?: string;
  email?: string;
  avatar?: string;
  role: 'model' | 'investor' | 'admin' | 'visitor' | string;
  location?: string;
  instagram?: string;
  isNewlyRegistered?: boolean;
}

export interface AmbassadorApplicationRecord {
  id: string;
  userId: string;
  name: string;
  username: string;
  email: string;
  avatar?: string;
  role: 'model' | 'investor' | 'admin' | 'visitor';
  titlePreference: 'Embajadora' | 'Embajador';
  instagram: string;
  tiktok?: string;
  city: string;
  motivation: string;
  status: 'pending' | 'approved' | 'rejected';
  slotNumber?: 1 | 2 | 3;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

interface AmbassadorProgramPageProps {
  userProfile: AmbassadorUserProfile;
  isAdmin?: boolean;
  onBack: () => void;
  onOpenRegister: () => void;
  onOpenLogin: () => void;
}

const MAX_AMBASSADOR_SLOTS = 3;
const PUBLIC_SLOTS_STORAGE_KEY = 'ff_ambassador_public_slots_v1';

function loadPublicApprovedSlots(): AmbassadorApplicationRecord[] {
  try {
    const raw = localStorage.getItem(PUBLIC_SLOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((a) => a && a.status === 'approved').slice(0, MAX_AMBASSADOR_SLOTS)
      : [];
  } catch {
    return [];
  }
}

function savePublicApprovedSlots(records: AmbassadorApplicationRecord[]) {
  try {
    const sanitized = records
      .filter((a) => a && a.status === 'approved')
      .slice(0, MAX_AMBASSADOR_SLOTS)
      .map((a) => ({
        id: a.id,
        userId: a.userId,
        name: a.name,
        username: a.username,
        email: '',
        avatar: a.avatar,
        role: a.role,
        titlePreference: a.titlePreference,
        instagram: a.instagram,
        tiktok: a.tiktok,
        city: a.city,
        motivation: '',
        status: 'approved' as const,
        slotNumber: a.slotNumber,
        createdAt: a.createdAt,
      }));
    localStorage.setItem(PUBLIC_SLOTS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateEs(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function toWebpAvatarUrl(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('images.unsplash.com')) {
      parsed.searchParams.set('fm', 'webp');
      return parsed.toString();
    }
  } catch {
    // Non-absolute URL; return as-is
  }
  return url;
}

export default function AmbassadorProgramPage({
  userProfile,
  isAdmin = false,
  onBack,
  onOpenRegister,
  onOpenLogin,
}: AmbassadorProgramPageProps) {
  const formSectionRef = useRef<HTMLElement | null>(null);

  // Strict exclusive check: ONLY Adriana Lima (platform administrator) may view or manage received candidacies
  const isAdrianaLimaAdmin = useMemo(() => {
    if (!isAdmin || !userProfile || userProfile.role === 'visitor' || userProfile.isNewlyRegistered) {
      return false;
    }
    const name = (userProfile.name || '').toLowerCase().trim();
    const uname = (userProfile.username || '').toLowerCase().trim().replace(/^@+/, '');
    const id = (userProfile.id || '').toLowerCase().trim();
    const mail = (userProfile.email || '').toLowerCase().trim();
    const isOfficialHandle = uname === 'adrianalima' || uname === 'adrianalima_w1';
    const isOfficialSeedId =
      (id === 'topf-1' || id === 'friend-1' || id === 'model-1' || id === 'user-investor') &&
      (name === 'adriana lima' || name === 'adriana lim' || isOfficialHandle);
    const isOfficialEmail =
      mail === 'adriana.lima@investcollect.com' &&
      (name === 'adriana lima' || name === 'adriana lim' || isOfficialHandle);
    return isOfficialHandle || isOfficialSeedId || isOfficialEmail;
  }, [isAdmin, userProfile]);

  const adrianaActorHandle = useMemo(() => {
    const uname = (userProfile.username || '').toLowerCase().trim().replace(/^@+/, '');
    return uname === 'adrianalima_w1' ? 'adrianalima_w1' : 'adrianalima';
  }, [userProfile.username]);

  // Private full list of applications — strictly populated ONLY from server for Adriana Lima
  const [applications, setApplications] = useState<AmbassadorApplicationRecord[]>([]);
  // Public Honor Roll of admitted ambassadors (up to 3, no private PII)
  const [publicApproved, setPublicApproved] = useState<AmbassadorApplicationRecord[]>(() =>
    loadPublicApprovedSlots()
  );
  // Non-admin user's own active application (never exposes other users' candidacies)
  const [selfApplication, setSelfApplication] = useState<AmbassadorApplicationRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  // Form state pre-filled from active user profile
  const isVisitor = userProfile.role === 'visitor';
  const [titlePreference, setTitlePreference] = useState<'Embajadora' | 'Embajador'>('Embajadora');
  const [fullName, setFullName] = useState(() => (isVisitor ? '' : userProfile.name || ''));
  const [username, setUsername] = useState(() =>
    isVisitor ? '' : (userProfile.username || '').replace(/^@+/, '')
  );
  const [email, setEmail] = useState(() => (isVisitor ? '' : userProfile.email || ''));
  const [city, setCity] = useState(() => (isVisitor ? '' : userProfile.location || ''));
  const [instagram, setInstagram] = useState(() => {
    if (isVisitor) return '';
    const ig = userProfile.instagram || userProfile.username || '';
    return ig ? (ig.startsWith('@') ? ig : `@${ig.replace(/^@+/, '')}`) : '';
  });
  const [tiktok, setTiktok] = useState('');
  const [motivation, setMotivation] = useState('');

  // Clear private admin list immediately whenever active user is not Adriana Lima
  useEffect(() => {
    if (!isAdrianaLimaAdmin) {
      setApplications([]);
      setAdminFeedback(null);
    }
  }, [isAdrianaLimaAdmin]);

  // Sync applications from server on mount or when active account changes
  useEffect(() => {
    let active = true;
    const fetchAmbassadors = async () => {
      try {
        const query = new URLSearchParams();
        if (!isVisitor && !isAdrianaLimaAdmin) {
          const cleanUname = (userProfile.username || '').trim().replace(/^@+/, '');
          if (cleanUname) query.set('username', cleanUname);
          if (userProfile.id) query.set('userId', userProfile.id);
        }
        const endpoint = query.toString()
          ? `/api/admin/ambassadors?${query.toString()}`
          : '/api/admin/ambassadors';
        const headers: Record<string, string> = {};
        if (isAdrianaLimaAdmin) {
          headers['x-actor-username'] = adrianaActorHandle;
        }
        const res = await fetch(endpoint, { headers });
        if (!res.ok) throw new Error('fetch failed');
        const data = await res.json();
        if (!active) return;

        if (Array.isArray(data?.approvedAmbassadors)) {
          setPublicApproved(data.approvedAmbassadors);
          savePublicApprovedSlots(data.approvedAmbassadors);
        }
        if (isAdrianaLimaAdmin && Array.isArray(data?.applications)) {
          setApplications(data.applications);
          setSelfApplication(null);
        } else {
          setApplications([]);
          setSelfApplication(data?.myApplication || null);
        }
      } catch {
        // Fallback smoothly using cached public approved slots only
        if (!active) return;
        setPublicApproved(loadPublicApprovedSlots());
        if (!isAdrianaLimaAdmin) {
          setApplications([]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    fetchAmbassadors();
    return () => {
      active = false;
    };
  }, [isAdrianaLimaAdmin, adrianaActorHandle, isVisitor, userProfile.id, userProfile.username]);

  // Keep form fields synced if user signs in while on this page
  useEffect(() => {
    if (!isVisitor) {
      if (!fullName && userProfile.name) setFullName(userProfile.name);
      if (!username && userProfile.username) {
        setUsername(userProfile.username.replace(/^@+/, ''));
      }
      if (!email && userProfile.email) setEmail(userProfile.email);
      if (!city && userProfile.location) setCity(userProfile.location);
    }
  }, [isVisitor, userProfile, fullName, username, email, city]);

  const approvedAmbassadors = useMemo(() => {
    const source = isAdrianaLimaAdmin && applications.length > 0 ? applications : publicApproved;
    return source
      .filter((a) => a.status === 'approved')
      .sort((a, b) => (a.slotNumber || 99) - (b.slotNumber || 99))
      .slice(0, MAX_AMBASSADOR_SLOTS);
  }, [isAdrianaLimaAdmin, applications, publicApproved]);

  const approvedCount = approvedAmbassadors.length;
  const remainingSlots = Math.max(0, MAX_AMBASSADOR_SLOTS - approvedCount);

  const slots = useMemo(() => {
    return ([1, 2, 3] as const).map((slotNum) => {
      const assigned =
        approvedAmbassadors.find((a) => a.slotNumber === slotNum) ||
        approvedAmbassadors[slotNum - 1];
      const matchesSlot = assigned && (assigned.slotNumber === slotNum || !assigned.slotNumber);
      return {
        slotNumber: slotNum,
        ambassador: matchesSlot ? assigned : undefined,
      };
    });
  }, [approvedAmbassadors]);

  const currentUserApplication = useMemo(() => {
    if (isVisitor) return undefined;
    if (!isAdrianaLimaAdmin) {
      return selfApplication || undefined;
    }
    const normalizedUname = (userProfile.username || '').toLowerCase().trim().replace(/^@+/, '');
    const normalizedEmail = (userProfile.email || '').toLowerCase().trim();
    const uid = (userProfile.id || '').trim();
    return applications.find((item) => {
      if (item.status === 'rejected') return false;
      const itemUname = (item.username || '').toLowerCase().trim().replace(/^@+/, '');
      return (
        (normalizedUname && itemUname === normalizedUname) ||
        (normalizedEmail && item.email.toLowerCase().trim() === normalizedEmail) ||
        (uid && item.userId === uid)
      );
    });
  }, [applications, selfApplication, isAdrianaLimaAdmin, isVisitor, userProfile]);

  const scrollToApplication = (preferredRole?: 'Embajadora' | 'Embajador') => {
    if (preferredRole) setTitlePreference(preferredRole);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCity = city.trim();
    const trimmedInstagram = instagram.trim();
    const trimmedMotivation = motivation.trim();
    const cleanUsername = (username || userProfile.username || trimmedEmail.split('@')[0] || '')
      .trim()
      .replace(/^@+/, '');

    if (trimmedName.length < 2) {
      setFormError('Indica tu nombre completo para registrar tu candidatura.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Introduce un correo electrónico válido.');
      return;
    }
    if (trimmedCity.length < 2) {
      setFormError('Indica tu ciudad y país de residencia.');
      return;
    }
    if (trimmedInstagram.length < 2) {
      setFormError('Indica tu perfil de Instagram o enlace a tu portafolio.');
      return;
    }
    if (trimmedMotivation.length < 20) {
      setFormError('Cuéntanos en al menos 20 caracteres por qué quieres representar a Fashion Finances.');
      return;
    }
    if (remainingSlots <= 0) {
      setFormError('Las 3 plazas oficiales de Embajadora / Embajador ya están cubiertas.');
      return;
    }

    setIsSubmitting(true);
    const normalizedRole: 'model' | 'investor' | 'admin' | 'visitor' =
      userProfile.role === 'investor' || userProfile.role === 'admin' || userProfile.role === 'visitor'
        ? userProfile.role
        : 'model';
    const payload = {
      userId: userProfile.id || `usr-${cleanUsername || Date.now()}`,
      name: trimmedName,
      username: cleanUsername,
      email: trimmedEmail,
      avatar: userProfile.avatar || '',
      role: normalizedRole,
      titlePreference,
      instagram: trimmedInstagram,
      tiktok: tiktok.trim(),
      city: trimmedCity,
      motivation: trimmedMotivation,
    };

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (isAdrianaLimaAdmin) {
        headers['x-actor-username'] = adrianaActorHandle;
      }
      const res = await fetch('/api/admin/ambassadors/apply', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data?.error || 'No se pudo enviar tu candidatura. Inténtalo de nuevo.');
        return;
      }
      if (Array.isArray(data?.approvedAmbassadors)) {
        setPublicApproved(data.approvedAmbassadors);
        savePublicApprovedSlots(data.approvedAmbassadors);
      }
      if (isAdrianaLimaAdmin && Array.isArray(data?.applications)) {
        setApplications(data.applications);
      } else if (data?.application) {
        setSelfApplication(data.application);
        if (isAdrianaLimaAdmin) {
          setApplications((prev) => [data.application, ...prev]);
        }
      }
      setFormSuccess(
        `Tu candidatura como ${titlePreference} ha sido registrada correctamente. Nuestro comité seleccionará a los 3 miembros oficiales con plaza gratuita en el Ranking.`
      );
      setMotivation('');
    } catch {
      // Offline / local fallback
      const localRecord: AmbassadorApplicationRecord = {
        id: `amb-${Date.now()}`,
        ...payload,
        tiktok: payload.tiktok || undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setSelfApplication(localRecord);
      if (isAdrianaLimaAdmin) {
        setApplications((prev) => [localRecord, ...prev]);
      }
      setFormSuccess(
        `Tu candidatura como ${titlePreference} ha sido guardada. Si resultas admitido/a entre los 3 miembros oficiales, no tendrás que pagar tu plaza en el Ranking.`
      );
      setMotivation('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewApplication = async (
    applicationId: string,
    decision: 'approved' | 'rejected' | 'pending'
  ) => {
    if (!isAdrianaLimaAdmin) return;
    setAdminFeedback(null);
    setReviewingId(applicationId);

    try {
      const res = await fetch('/api/admin/ambassadors/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-actor-username': adrianaActorHandle,
        },
        body: JSON.stringify({
          applicationId,
          decision,
          reviewerUsername: adrianaActorHandle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminFeedback(data?.error || 'No se pudo actualizar la candidatura.');
        return;
      }
      if (Array.isArray(data?.approvedAmbassadors)) {
        setPublicApproved(data.approvedAmbassadors);
        savePublicApprovedSlots(data.approvedAmbassadors);
      }
      if (Array.isArray(data?.applications)) {
        setApplications(data.applications);
      }
      setAdminFeedback(
        decision === 'approved'
          ? 'Miembro admitido como Embajadora / Embajador Oficial con exención total de cuota de plaza en el Ranking.'
          : decision === 'rejected'
          ? 'Candidatura marcada como no seleccionada.'
          : 'Plaza liberada y devuelta a estado en revisión.'
      );
    } catch {
      // Local fallback update
      const next = applications.map((item) => {
        if (item.id !== applicationId) return item;
        if (decision === 'approved') {
          const used = new Set(
            applications
              .filter((a) => a.status === 'approved' && a.id !== applicationId)
              .map((a) => a.slotNumber)
          );
          const nextSlot: 1 | 2 | 3 = !used.has(1) ? 1 : !used.has(2) ? 2 : 3;
          return {
            ...item,
            status: 'approved' as const,
            slotNumber: nextSlot,
            reviewedAt: new Date().toISOString(),
          };
        }
        return {
          ...item,
          status: decision,
          slotNumber: undefined,
          reviewedAt: new Date().toISOString(),
        };
      });
      setApplications(next);
      const nextApproved = next.filter((a) => a.status === 'approved').slice(0, MAX_AMBASSADOR_SLOTS);
      setPublicApproved(nextApproved);
      savePublicApprovedSlots(nextApproved);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFBFC] text-slate-900 font-sans selection:bg-[#fce7f3] selection:text-[#9d174d]">
      {/* Sticky Minimal Luxury Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#f3d3e1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="custom-bg inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver
            </button>
            <div className="hidden sm:block h-5 w-px bg-slate-200" />
            <div className="flex items-center gap-2.5 min-w-0">
              <FashionsFinanceLogo className="w-8 h-8 shrink-0" />
              <span className="font-serif text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                Fashion Finances
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageTranslatorDropdown />
            <button
              type="button"
              onClick={() => scrollToApplication()}
              className="pearl-pink-btn px-4 py-2 text-xs font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUserApplication ? 'Ver mi candidatura' : 'Solicitar plaza'}
            </button>
          </div>
        </div>
      </header>

      <main className="w-full">
        {/* Hero Editorial Proposition */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#be185d] mb-4">
              Convocatoria Oficial · Máximo 3 Miembros Admitidos
            </p>
            <h1
              className="font-serif font-bold tracking-tight text-slate-950 leading-[1.08] mb-6 mx-auto"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)', textWrap: 'balance' }}
            >
              Conviértete en Embajadora o Embajador Oficial de Fashion Finances
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-8">
              Abrimos exclusivamente <strong className="font-semibold text-slate-900">3 plazas oficiales</strong>{' '}
              para modelos que representen nuestra plataforma a nivel internacional. Los tres miembros admitidos
              como embajadoras o embajadores{' '}
              <strong className="font-semibold text-[#9d174d]">
                no tendrán que pagar su plaza en el Ranking
              </strong>
              : su participación en el Ranking oficial es completamente gratuita.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToApplication()}
                className="custom-bg inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#be185d] hover:bg-[#9d174d] text-white text-sm font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                {currentUserApplication
                  ? 'Consultar estado de mi solicitud'
                  : remainingSlots > 0
                  ? 'Postularme como Embajadora / Embajador'
                  : 'Ver las 3 plazas cubiertas'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onBack}
                className="custom-bg inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Volver al Ranking
              </button>
            </div>
          </div>
        </section>

        {/* Luxury Silk & Gold Honor Panel (KPI Cards + Diamond Dividers + 3 Honor Plazas) */}
        <section
          className="relative overflow-hidden border-y border-[#e7c98f]/60"
          style={{
            backgroundImage: `url(${silkBackdropImg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Subtle pearlescent center luminance veil for effortless legibility */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,248,252,0.22) 0%, rgba(255,249,252,0.68) 42%, rgba(255,247,251,0.52) 78%, rgba(255,240,247,0.12) 100%)',
            }}
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-10 sm:pb-12">
            {/* Top 3 Floating Gold-Trimmed Luxury Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {/* Card 1: Cupo Estricto del Programa + 3D Gold Crown */}
              <div className="relative rounded-2xl border border-[#d6b267] bg-gradient-to-br from-white/95 via-[#fffafd]/92 to-[#fdf0f6]/90 backdrop-blur-sm px-5 py-5 sm:px-6 shadow-[0_12px_28px_-10px_rgba(165,105,125,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-between gap-2 overflow-hidden">
                <div className="min-w-0 text-left relative z-10">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-600 mb-1">
                    Cupo Estricto del Programa
                  </div>
                  <div className="font-serif text-3xl sm:text-[34px] font-bold text-slate-950 leading-tight tabular-nums">
                    3 miembros
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-snug max-w-[200px]">
                    Admitimos únicamente a tres embajadoras o embajadores oficiales.
                  </p>
                </div>
                <img
                  src={goldCrownImg}
                  alt=""
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 pointer-events-none select-none -mr-2 drop-shadow-[0_6px_12px_rgba(160,110,45,0.2)]"
                />
              </div>

              {/* Card 2: Beneficio Directo en el Ranking + 3D Faceted Diamond */}
              <div className="relative rounded-2xl border border-[#d6b267] bg-gradient-to-br from-white/95 via-[#fffafd]/92 to-[#fdf0f6]/90 backdrop-blur-sm px-5 py-5 sm:px-6 shadow-[0_12px_28px_-10px_rgba(165,105,125,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-between gap-2 overflow-hidden">
                <div className="min-w-0 text-left relative z-10">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#db166c] mb-1">
                    Beneficio Directo en el Ranking
                  </div>
                  <div className="font-serif text-3xl sm:text-[34px] font-bold text-[#c8105b] leading-tight tabular-nums">
                    0 €
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-snug max-w-[205px]">
                    Exención total del pago de tu plaza en el Ranking oficial de modelos.
                  </p>
                </div>
                <img
                  src={facetedDiamondImg}
                  alt=""
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 pointer-events-none select-none -mr-1 drop-shadow-[0_6px_12px_rgba(140,95,120,0.2)]"
                />
              </div>

              {/* Card 3: Disponibilidad Actual + 3D Gold Star Trophy */}
              <div className="relative rounded-2xl border border-[#d6b267] bg-gradient-to-br from-white/95 via-[#fffafd]/92 to-[#fdf0f6]/90 backdrop-blur-sm px-5 py-5 sm:px-6 shadow-[0_12px_28px_-10px_rgba(165,105,125,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-between gap-2 overflow-hidden">
                <div className="min-w-0 text-left relative z-10">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-600 mb-1">
                    Disponibilidad Actual
                  </div>
                  <div className="font-serif text-3xl sm:text-[34px] font-bold text-slate-950 leading-tight tabular-nums">
                    {remainingSlots} / {MAX_AMBASSADOR_SLOTS}
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-snug max-w-[200px]">
                    {remainingSlots > 0
                      ? `${remainingSlots} ${remainingSlots === 1 ? 'plaza abierta' : 'plazas abiertas'} para selección directa.`
                      : 'Las 3 plazas oficiales ya están adjudicadas.'}
                  </p>
                </div>
                <img
                  src={goldStarImg}
                  alt=""
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 pointer-events-none select-none -mr-2 drop-shadow-[0_6px_12px_rgba(160,110,45,0.22)]"
                />
              </div>
            </div>

            {/* Upper Gold Hairline Divider with Centered Transparent Diamond */}
            <div className="my-7 sm:my-9 flex items-center justify-center gap-3">
              <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#cfa556] to-[#d9b36c]" />
              <img
                src={facetedDiamondImg}
                alt=""
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(130,65,95,0.28)]"
              />
              <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#cfa556] to-[#d9b36c]" />
            </div>

            {/* Section 01 Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
              <div className="text-left">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#db166c] mb-1.5">
                  01. Cuadro de Honor Oficial
                </p>
                <h2 className="font-serif text-3xl sm:text-[36px] font-bold tracking-tight text-slate-950 leading-tight">
                  Las 3 plazas de Embajadora y Embajador
                </h2>
              </div>
              <p className="text-sm text-slate-700 max-w-sm leading-relaxed text-left md:text-left">
                Cada plaza otorgada garantiza la exención completa del pago de acceso al Ranking oficial.
              </p>
            </div>

            {/* The 3 Gold-Trimmed Honor Plaza Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {slots.map(({ slotNumber, ambassador }) => {
                const slotLabel = `0${slotNumber}`;
                if (ambassador) {
                  return (
                    <article
                      key={slotNumber}
                      className="rounded-2xl border border-[#d6b267] bg-gradient-to-b from-white/96 via-[#fffcfe]/95 to-[#fff5fa]/95 backdrop-blur-sm p-6 flex flex-col justify-between shadow-[0_14px_34px_-12px_rgba(165,105,125,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#f5e3eb]">
                          <span className="text-xs font-extrabold tracking-[0.14em] text-[#9d174d] tabular-nums">
                            PLAZA {slotLabel} / 03
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Admitido/a
                          </span>
                        </div>

                        <div className="flex items-center gap-3.5 mb-5">
                          {ambassador.avatar ? (
                            <img
                              src={toWebpAvatarUrl(ambassador.avatar)}
                              alt={ambassador.name}
                              className="w-14 h-14 rounded-full object-cover border-2 border-[#d6b267] shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-[#fdf2f8] border-2 border-[#d6b267] text-[#9d174d] font-serif font-bold text-lg flex items-center justify-center shrink-0">
                              {getInitials(ambassador.name)}
                            </div>
                          )}
                          <div className="min-w-0 text-left">
                            <h3 className="font-serif text-lg font-bold text-slate-950 truncate">
                              {ambassador.name}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">@{ambassador.username}</p>
                            <p className="text-xs font-semibold text-[#be185d] mt-0.5">
                              {ambassador.titlePreference} Oficial
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs text-slate-600 pt-4 border-t border-[#f3dce6]">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#c8105b]/70 shrink-0" />
                            <span className="truncate">{ambassador.city}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Instagram className="w-3.5 h-3.5 text-[#c8105b]/70 shrink-0" />
                            <span className="truncate">{ambassador.instagram}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-[#f3dce6] flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">Plaza en el Ranking</span>
                        <span className="font-extrabold text-[#c8105b] tabular-nums">Sin coste (0 €)</span>
                      </div>
                    </article>
                  );
                }

                return (
                  <article
                    key={slotNumber}
                    className="rounded-2xl border border-[#d6b267] bg-gradient-to-b from-white/96 via-[#fffcfe]/95 to-[#fff5fa]/95 backdrop-blur-sm p-6 flex flex-col justify-between shadow-[0_14px_34px_-12px_rgba(165,105,125,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]"
                  >
                    <div className="text-left">
                      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#f5e3eb]">
                        <span className="text-xs font-extrabold tracking-[0.14em] text-slate-600 tabular-nums">
                          PLAZA {slotLabel} / 03
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#db166c]">
                          Disponible
                        </span>
                      </div>

                      <div className="mb-5 flex items-center">
                        <img
                          src={pinkDiamondImg}
                          alt=""
                          className="h-12 w-auto object-contain pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(219,22,108,0.22)]"
                        />
                      </div>

                      <h3 className="font-serif text-2xl font-bold text-slate-950 mb-2.5">
                        Plaza vacante #{slotNumber}
                      </h3>
                      <p className="text-[13px] text-slate-600 leading-relaxed">
                        Abierta a modelos con proyección editorial y presencia digital. Quien ocupe esta
                        plaza accede al Ranking oficial sin pagar su plaza.
                      </p>
                    </div>

                    <div className="mt-7 pt-4 border-t border-[#f3dce6] flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Cuota Ranking: 0 €</span>
                      <button
                        type="button"
                        onClick={() => scrollToApplication()}
                        className="custom-bg inline-flex items-center gap-1 text-xs font-extrabold text-[#db166c] hover:text-[#9d174d] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Postularme
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Gold Hairline Divider with Centered Transparent Diamond */}
            <div className="mt-8 sm:mt-10 flex items-center justify-center gap-3">
              <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#cfa556] to-[#d9b36c]" />
              <img
                src={facetedDiamondImg}
                alt=""
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(130,65,95,0.28)]"
              />
              <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#cfa556] to-[#d9b36c]" />
            </div>
          </div>
        </section>

        {/* Remaining Editorial Content Container */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Section 02: Asymmetric Editorial Benefits Bento */}
          <section className="py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#db166c] mb-2">
                  02. Condiciones del Nombramiento
                </p>
                <h2 className="font-serif text-3xl sm:text-[34px] font-bold tracking-tight text-slate-950 leading-tight">
                  Qué obtiene cada miembro admitido
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
                Privilegios oficiales exclusivos para los 3 representantes seleccionados de la plataforma.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Marquee Benefit Card (7 cols) */}
              <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-[#d6b267] bg-gradient-to-br from-white via-[#fff9fc] to-[#fdf0f6] p-7 sm:p-8 flex flex-col justify-between shadow-[0_14px_34px_-12px_rgba(165,105,125,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#db166c] mb-3.5">
                      <Award className="w-4 h-4 shrink-0" />
                      Beneficio Principal Garantizado
                    </div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950 leading-snug mb-4">
                      Tu plaza en el Ranking oficial sin coste alguno
                    </h3>
                  </div>
                  <img
                    src={facetedDiamondImg}
                    alt=""
                    className="hidden sm:block w-20 h-20 object-contain shrink-0 pointer-events-none select-none -mt-1 -mr-1 drop-shadow-[0_6px_12px_rgba(140,95,120,0.2)]"
                  />
                </div>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-6">
                  Los 3 modelos seleccionados como embajadoras o embajadores de Fashion Finances quedan
                  totalmente exentos de abonar su plaza en el Ranking. Mantienes todos los derechos de
                  visibilidad, votaciones, recepción de regalos y premios del Ranking con cuota{' '}
                  <strong className="font-bold text-[#c8105b]">0 €</strong>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-5 border-t border-[#ebd8c3]">
                  <div className="flex items-start gap-2.5 text-xs text-slate-800">
                    <span className="w-5 h-5 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-[#db166c]" />
                    </span>
                    <span>Exención del 100% en la cuota de plaza del Ranking oficial.</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-slate-800">
                    <span className="w-5 h-5 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-[#db166c]" />
                    </span>
                    <span>Abierto indistintamente a embajadoras y embajadores.</span>
                  </div>
                </div>
              </div>

              {/* Secondary Editorial Privileges (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div className="rounded-2xl border border-[#e3c68b] bg-gradient-to-br from-white via-[#fffdfe] to-[#fff6fa] p-6 flex-1 shadow-[0_10px_26px_-12px_rgba(165,105,125,0.18)]">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-9 h-9 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center text-[#db166c] shrink-0">
                      <Globe className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                      Representación Internacional
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-slate-950 mb-2">
                    Imagen oficial de la plataforma
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Representa a Fashion Finances en campañas de lanzamiento, eventos de pasarela,
                    galas digitales y comunicaciones oficiales de la plataforma.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#e3c68b] bg-gradient-to-br from-white via-[#fffdfe] to-[#fff6fa] p-6 flex-1 shadow-[0_10px_26px_-12px_rgba(165,105,125,0.18)]">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-9 h-9 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center text-[#db166c] shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                      Reconocimiento Verificado
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-slate-950 mb-2">
                    Prioridad editorial y contacto directo
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Acreditación como miembro del trío oficial de embajadores con línea directa con el
                    equipo de dirección para castings y oportunidades de patrocinio.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Section 03: Luxury Silk & Champagne-Gold Candidacy Studio */}
        <section
          ref={formSectionRef}
          className="relative overflow-hidden border-t border-[#e7c98f]/70 scroll-mt-20"
          style={{
            backgroundImage: `url(${silkBackdropImg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Soft pearlescent editorial wash so inputs and prose remain effortlessly legible */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,251,253,0.88) 0%, rgba(255,248,252,0.82) 55%, rgba(255,243,249,0.58) 100%)',
            }}
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Left Column: Haute-Couture Editorial Dossier */}
              <div className="lg:col-span-4 space-y-6">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#db166c] mb-2.5">
                    03. Proceso de Admisión
                  </p>
                  <h2 className="font-serif text-3xl sm:text-[38px] font-bold tracking-tight text-slate-950 leading-[1.08] mb-3.5">
                    Presenta tu candidatura
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Cada perfil es evaluado individualmente por la dirección de Fashion Finances. Solo
                    admitiremos <strong className="font-bold text-slate-950">3 miembros</strong> en esta
                    edición oficial.
                  </p>
                </div>

                {/* Gold-Trimmed Dossier Summary Card */}
                <div className="rounded-2xl border border-[#d6b267] bg-gradient-to-b from-white/96 via-[#fffcfd]/95 to-[#fff4f9]/95 backdrop-blur-sm p-5 shadow-[0_14px_34px_-12px_rgba(165,105,125,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] space-y-5">
                  <div className="flex items-center gap-3.5 pb-4 border-b border-[#f3dce6]">
                    <img
                      src={goldCrownImg}
                      alt=""
                      className="w-14 h-14 object-contain shrink-0 pointer-events-none select-none drop-shadow-[0_4px_8px_rgba(160,110,45,0.2)]"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#db166c]">
                        Convocatoria Exclusiva
                      </div>
                      <div className="font-serif text-lg font-bold text-slate-950 tabular-nums">
                        {remainingSlots} de {MAX_AMBASSADOR_SLOTS} plazas abiertas
                      </div>
                      <div className="text-xs font-semibold text-slate-600">
                        Cuota de Ranking: <span className="text-[#c8105b] font-bold">0 €</span>
                      </div>
                    </div>
                  </div>

                  {/* Editorial Selection Milestones */}
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center text-[#db166c] shrink-0 mt-0.5">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs leading-relaxed text-slate-600">
                        <strong className="block text-slate-950 font-bold mb-0.5">
                          Sin pago de plaza
                        </strong>
                        Si eres admitido/a, tu plaza en el Ranking queda bonificada al 100% sin cuotas.
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-[#fdf2f8] border border-[#f5c7dc] flex items-center justify-center text-[#db166c] shrink-0 mt-0.5">
                        <UserCheck className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs leading-relaxed text-slate-600">
                        <strong className="block text-slate-950 font-bold mb-0.5">
                          Evaluación personalizada
                        </strong>
                        Valoramos presencia editorial, proyección en redes y afinidad con la moda de lujo.
                      </div>
                    </div>
                  </div>

                  {/* Subtle 3-step admission timeline */}
                  <div className="pt-4 border-t border-[#f3dce6] grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#fff8fb] border border-[#f5dce7] py-2.5 px-1.5">
                      <div className="font-serif text-sm font-bold text-[#c8105b] tabular-nums">01</div>
                      <div className="text-[10px] font-semibold text-slate-600 mt-0.5">Envío</div>
                    </div>
                    <div className="rounded-xl bg-[#fff8fb] border border-[#f5dce7] py-2.5 px-1.5">
                      <div className="font-serif text-sm font-bold text-[#c8105b] tabular-nums">02</div>
                      <div className="text-[10px] font-semibold text-slate-600 mt-0.5">Revisión</div>
                    </div>
                    <div className="rounded-xl bg-[#fff8fb] border border-[#f5dce7] py-2.5 px-1.5">
                      <div className="font-serif text-sm font-bold text-[#c8105b] tabular-nums">03</div>
                      <div className="text-[10px] font-semibold text-slate-600 mt-0.5">Plaza 0 €</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Champagne-Gold Couture Candidacy Card */}
              <div className="lg:col-span-8">
                <div className="rounded-3xl border border-[#d6b267] bg-gradient-to-b from-white/98 via-[#fffdfe]/97 to-[#fff6fa]/96 backdrop-blur-md shadow-[0_22px_54px_-16px_rgba(165,105,125,0.3),inset_0_1px_0_rgba(255,255,255,0.98)] overflow-hidden">
                  {/* Metallic Champagne-Gold Top Trim */}
                  <div className="h-1 bg-gradient-to-r from-[#cfa556] via-[#f4dfb0] to-[#cfa556]" />

                  {/* Couture Card Header */}
                  <div className="px-6 sm:px-8 py-5 border-b border-[#f3dce6] bg-gradient-to-r from-[#fff8fb] via-white to-[#fff5f9] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#db166c]">
                        Solicitud Oficial · Programa de Embajadores
                      </p>
                      <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 mt-0.5">
                        Ficha de Candidatura
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-[#e3c68b] bg-white px-3.5 py-2 shadow-2xs">
                      <Crown className="w-4 h-4 text-[#cfa556]" />
                      <span className="text-xs font-bold text-slate-800 tabular-nums">
                        {remainingSlots} / {MAX_AMBASSADOR_SLOTS} disponibles
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 sm:p-8">
                    {isLoading ? (
                      <div className="py-12 text-center text-sm text-slate-500">
                        Cargando disponibilidad de plazas oficiales...
                      </div>
                    ) : isVisitor ? (
                      <div className="py-6 text-center max-w-lg mx-auto">
                        <img
                          src={goldCrownImg}
                          alt=""
                          className="w-20 h-20 object-contain mx-auto mb-4 pointer-events-none select-none drop-shadow-[0_6px_12px_rgba(160,110,45,0.22)]"
                        />
                        <h3 className="font-serif text-2xl font-bold text-slate-950 mb-2">
                          Accede con tu cuenta de modelo para postularte
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed mb-6">
                          Para solicitar una de las 3 plazas de Embajadora o Embajador con plaza gratuita
                          en el Ranking, inicia sesión o crea tu perfil en Fashion Finances.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={onOpenRegister}
                            className="custom-bg px-6 py-3 rounded-xl bg-gradient-to-r from-[#db166c] via-[#be185d] to-[#9d174d] hover:brightness-105 text-white text-sm font-bold transition-all whitespace-nowrap cursor-pointer shadow-[0_10px_24px_-8px_rgba(190,24,93,0.5)]"
                          >
                            Crear cuenta de modelo
                          </button>
                          <button
                            type="button"
                            onClick={onOpenLogin}
                            className="custom-bg px-6 py-3 rounded-xl border border-[#e3c68b] bg-white hover:bg-[#fff8fb] text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Iniciar sesión
                          </button>
                        </div>
                      </div>
                    ) : currentUserApplication?.status === 'approved' ? (
                      <div className="py-4 space-y-5">
                        <div className="inline-flex items-center gap-2 text-emerald-700 text-xs font-extrabold uppercase tracking-wider">
                          <CheckCircle2 className="w-4 h-4" />
                          Miembro Oficial Admitido · Plaza 0{currentUserApplication.slotNumber || 1} de 3
                        </div>
                        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950">
                          Enhorabuena, {currentUserApplication.name}
                        </h3>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          Has sido admitido/a como{' '}
                          <strong>{currentUserApplication.titlePreference} Oficial</strong> de Fashion
                          Finances. Tu plaza en el Ranking oficial está cubierta al 100%{' '}
                          <strong className="text-[#c8105b]">(0 € — no tienes que pagar tu plaza)</strong>.
                        </p>
                        <div className="pt-4 border-t border-[#f3dce6] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
                          <div className="rounded-xl bg-[#fff8fb] border border-[#f3dce6] p-3.5">
                            <span className="text-slate-400 block mb-0.5">Usuario</span>
                            <span className="font-bold text-slate-950">
                              @{currentUserApplication.username}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[#fff8fb] border border-[#f3dce6] p-3.5">
                            <span className="text-slate-400 block mb-0.5">Ubicación</span>
                            <span className="font-bold text-slate-950">
                              {currentUserApplication.city}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[#fff8fb] border border-[#e3c68b] p-3.5">
                            <span className="text-slate-400 block mb-0.5">Cuota en Ranking</span>
                            <span className="font-extrabold text-[#c8105b]">Exenta (0 €)</span>
                          </div>
                        </div>
                      </div>
                    ) : currentUserApplication?.status === 'pending' ? (
                      <div className="py-4 space-y-5">
                        <div className="inline-flex items-center gap-2 text-[#db166c] text-xs font-extrabold uppercase tracking-wider">
                          <Clock className="w-4 h-4" />
                          Candidatura Recibida · En Evaluación
                        </div>
                        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950">
                          Tu solicitud como {currentUserApplication.titlePreference} está registrada
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          Hemos recibido tu candidatura el {formatDateEs(currentUserApplication.createdAt)}.
                          Si resultas seleccionado/a entre los 3 miembros admitidos como embajadoras o
                          embajadores, tu plaza en el Ranking oficial será totalmente gratuita.
                        </p>
                        <div className="rounded-2xl bg-[#fff8fb] border border-[#e3c68b] p-5 text-xs text-slate-700 space-y-2">
                          <div>
                            <strong className="text-slate-950">Candidato/a:</strong>{' '}
                            {currentUserApplication.name} (@{currentUserApplication.username})
                          </div>
                          <div>
                            <strong className="text-slate-950">Ciudad:</strong>{' '}
                            {currentUserApplication.city} ·{' '}
                            <strong className="text-slate-950">Instagram:</strong>{' '}
                            {currentUserApplication.instagram}
                          </div>
                          <div className="pt-2 border-t border-[#f3dce6] text-slate-600 italic leading-relaxed">
                            “{currentUserApplication.motivation}”
                          </div>
                        </div>
                      </div>
                    ) : remainingSlots <= 0 ? (
                      <div className="py-6 space-y-3 text-center max-w-lg mx-auto">
                        <h3 className="font-serif text-2xl font-bold text-slate-950">
                          Las 3 plazas oficiales ya han sido adjudicadas
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          En este momento los 3 miembros admitidos como embajadoras o embajadores ocupan
                          todas las plazas disponibles de esta edición. Si se libera una plaza, volveremos
                          a abrir el registro en esta misma página.
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitApplication} className="space-y-6" noValidate>
                        {formSuccess && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900 flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{formSuccess}</span>
                          </div>
                        )}

                        {formError && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900 flex items-start gap-2.5">
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>{formError}</span>
                          </div>
                        )}

                        {/* Title preference selector */}
                        <div>
                          <label className="block text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-600 mb-2.5">
                            Modalidad de candidatura
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {(['Embajadora', 'Embajador'] as const).map((option) => {
                              const active = titlePreference === option;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  onClick={() => setTitlePreference(option)}
                                  className={`custom-bg px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                    active
                                      ? 'border-[#d6b267] ring-1 ring-[#db166c]/25 bg-gradient-to-r from-[#fff4f9] via-[#fff9fc] to-[#fdebf3] text-[#9d174d] shadow-[0_6px_18px_-8px_rgba(219,22,108,0.28)]'
                                      : 'border-[#e7d6df] bg-white text-slate-700 hover:border-[#d6b267] hover:bg-[#fffbfd]'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                        active
                                          ? 'bg-[#db166c] text-white'
                                          : 'bg-[#fdf2f8] text-[#be185d] border border-[#f5c7dc]'
                                      }`}
                                    >
                                      <Crown className="w-4 h-4" />
                                    </span>
                                    <span className="font-serif text-base font-bold whitespace-nowrap">
                                      {option} Oficial
                                    </span>
                                  </span>
                                  <span
                                    className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                                      active
                                        ? 'border-[#db166c] bg-[#db166c] text-white'
                                        : 'border-slate-300 bg-white'
                                    }`}
                                  >
                                    {active && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Identity fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="amb-name"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              Nombre completo <span className="text-[#db166c]">*</span>
                            </label>
                            <div className="relative">
                              <User className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-name"
                                type="text"
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Ej. Valentina Morales"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="amb-username"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              Usuario en Fashion Finances
                            </label>
                            <div className="relative">
                              <AtSign className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                                placeholder="tu_usuario"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Contact & Location fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="amb-email"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              Correo electrónico <span className="text-[#db166c]">*</span>
                            </label>
                            <div className="relative">
                              <Mail className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="modelo@ejemplo.com"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="amb-city"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              Ciudad y país <span className="text-[#db166c]">*</span>
                            </label>
                            <div className="relative">
                              <MapPin className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-city"
                                type="text"
                                required
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="Ej. Madrid, España"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Social links */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="amb-instagram"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              Instagram o portafolio <span className="text-[#db166c]">*</span>
                            </label>
                            <div className="relative">
                              <Instagram className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-instagram"
                                type="text"
                                required
                                value={instagram}
                                onChange={(e) => setInstagram(e.target.value)}
                                placeholder="@tuinstagram"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="amb-tiktok"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              TikTok <span className="text-slate-400 font-normal">(opcional)</span>
                            </label>
                            <div className="relative">
                              <Sparkles className="w-4 h-4 text-[#be185d]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="amb-tiktok"
                                type="text"
                                value={tiktok}
                                onChange={(e) => setTiktok(e.target.value)}
                                placeholder="@tutiktok"
                                className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Motivation */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label
                              htmlFor="amb-motivation"
                              className="block text-xs font-bold text-slate-700"
                            >
                              ¿Por qué deseas convertirte en {titlePreference} de Fashion Finances?{' '}
                              <span className="text-[#db166c]">*</span>
                            </label>
                            <span
                              className={`text-[11px] font-semibold tabular-nums ${
                                motivation.trim().length >= 20 ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {motivation.trim().length} / 20 mín.
                            </span>
                          </div>
                          <textarea
                            id="amb-motivation"
                            rows={4}
                            required
                            value={motivation}
                            onChange={(e) => setMotivation(e.target.value)}
                            placeholder="Comparte tu trayectoria como modelo, tu alcance y cómo representarías la plataforma..."
                            className="w-full rounded-xl border border-[#e5d2dc] hover:border-[#d6b267] bg-[#fffefe] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#c8105b] focus:bg-white focus:ring-2 focus:ring-[#f9a8d4]/40 focus:outline-none resize-y transition-all"
                          />
                        </div>

                        {/* Luxury Submission Footer */}
                        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#f3dce6]">
                          <div className="text-xs text-slate-600 leading-relaxed">
                            Solo <strong className="text-slate-950">{remainingSlots}</strong> de 3 plazas
                            disponibles ·{' '}
                            <span className="text-[#c8105b] font-bold">
                              Exención total de pago en el Ranking (0 €)
                            </span>
                          </div>
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="custom-bg inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#db166c] via-[#be185d] to-[#9d174d] hover:brightness-105 disabled:opacity-60 text-white text-sm font-bold tracking-wide transition-all whitespace-nowrap cursor-pointer shadow-[0_12px_26px_-8px_rgba(190,24,93,0.55)] border border-[#f7c8de]/40"
                          >
                            {isSubmitting ? 'Enviando candidatura...' : `Enviar candidatura (${titlePreference})`}
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 04: Direction Admission Control (Visible exclusively to Adriana Lima / Platform Administrator) */}
        {isAdrianaLimaAdmin && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <section className="py-12 border-t border-[#e7c98f]/60">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#db166c] mb-1.5">
                    Gestión de Dirección · Acceso Privado Exclusivo (Adriana Lima)
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950">
                    Candidaturas recibidas ({applications.length})
                  </h2>
                </div>
                <div className="text-xs font-bold text-slate-600 tabular-nums rounded-xl border border-[#e3c68b] bg-white px-4 py-2">
                  Plazas admitidas: <strong className="text-[#c8105b]">{approvedCount} / 3</strong>
                </div>
              </div>

              {adminFeedback && (
                <div className="mb-5 rounded-xl border border-[#d6b267] bg-[#fff7fb] px-4 py-3 text-xs font-semibold text-[#9d174d]">
                  {adminFeedback}
                </div>
              )}

              {applications.length === 0 ? (
                <div className="rounded-2xl border border-[#e3c68b] bg-white p-8 text-center text-sm text-slate-500">
                  Todavía no se ha enviado ninguna candidatura de embajadora o embajador.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {applications.map((app) => {
                    const isBusy = reviewingId === app.id;
                    const canApprove = app.status !== 'approved' && approvedCount < MAX_AMBASSADOR_SLOTS;
                    return (
                      <div
                        key={app.id}
                        className="rounded-2xl border border-[#e3c68b] bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-serif text-base font-bold text-slate-950">
                              {app.name}
                            </span>
                            <span className="text-xs text-slate-500">@{app.username}</span>
                            <span className="text-xs font-bold text-[#db166c]">
                              {app.titlePreference}
                            </span>
                            <span className="text-xs text-slate-400">·</span>
                            <span
                              className={`text-xs font-bold ${
                                app.status === 'approved'
                                  ? 'text-emerald-700'
                                  : app.status === 'rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {app.status === 'approved'
                                ? `Admitido/a (Plaza 0${app.slotNumber || 1} · Ranking 0 €)`
                                : app.status === 'rejected'
                                ? 'No seleccionado/a'
                                : 'Pendiente de revisión'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            {app.city} · {app.instagram}
                            {app.tiktok ? ` · TikTok ${app.tiktok}` : ''} · {app.email}
                          </p>
                          <p className="text-xs text-slate-700 leading-relaxed pt-1">
                            {app.motivation}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {app.status !== 'approved' ? (
                            <button
                              type="button"
                              disabled={!canApprove || isBusy}
                              onClick={() => handleReviewApplication(app.id, 'approved')}
                              className="custom-bg px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Admitir ({approvedCount}/3)
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewApplication(app.id, 'pending')}
                              className="custom-bg px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Liberar plaza
                            </button>
                          )}
                          {app.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewApplication(app.id, 'rejected')}
                              className="custom-bg px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Rechazar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#e7c98f]/70 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <FashionsFinanceLogo className="w-6 h-6" />
            <span className="font-serif font-bold text-slate-800">Fashion Finances</span>
            <span>· Programa Oficial de Embajadoras y Embajadores</span>
          </div>
          <span>Máximo 3 miembros admitidos · Plaza en el Ranking sin coste</span>
        </div>
      </footer>
    </div>
  );
}
