/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Crown,
  TrendingUp,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  X,
  RefreshCw,
  Heart,
  Users,
  Sparkles,
  Star,
  Video,
  Award,
  Trophy,
  BarChart3,
  Clock,
  Globe,
  Building2,
  Coins,
  Image as ImageIcon,
  FolderKanban,
  Wallet,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { ModelProfile, ProjectData, UserSessionProfile } from '../types';
import { RoundHistoryItem, RoundSessionSummary } from './AdminRoundHistoryModal';
import AdminModelProjectsModal from './AdminModelProjectsModal';

export interface ModelRelationPerson {
  id: string;
  name: string;
  username: string;
  avatar: string;
  role: 'Modelo' | 'Inversor' | 'Comunidad';
  verified: boolean;
  date: string;
  status: 'active' | 'pending';
  subtitle: string;
  commission?: number;
  linkedModelId?: string;
}

export interface EnrichedRegisteredModel {
  id: string;
  rank: number;
  name: string;
  username: string;
  referenceNumber: string;
  email: string;
  avatar: string;
  banner?: string;
  bio: string;
  fashionAgency: string;
  gender: 'female' | 'male';
  verified: boolean;
  isOnline: boolean;
  isCastingLive: boolean;
  status: string;
  totalLikes: number;
  followersCount: number;
  referidosCount: number;
  rating: number;
  socials?: ModelProfile['socials'];
  photos: string[];
  registeredAt: string;
  balance: number;
  totalEarnings: number;
  totalCommissions: number;
  projectsParticipatedCount: number;
  participatedProjects: Array<{
    id: string;
    title: string;
    status: string;
    source: 'ronda' | 'plataforma';
    date?: string;
    roundTitle?: string;
    prize?: number;
  }>;
  roundsWon: number;
  roundsParticipated: number;
  roundsSponsored: number;
  votesObtained: number;
  recentRounds: Array<{
    id: string;
    roundTitle: string;
    editionNumber: number;
    date: string;
    role: 'ganador' | 'participante' | 'patrocinador';
    projectTitle?: string;
    prize?: number;
    votes?: number;
  }>;
}

interface AdminRegisteredModelsPageProps {
  models: ModelProfile[];
  adminUsers: any[];
  projects?: any[];
  appProjects?: ProjectData[];
  currentUser?: UserSessionProfile;
  sessions?: RoundSessionSummary[];
  roundHistory: RoundHistoryItem[];
  isLoading?: boolean;
  onRefresh: () => void;
  onBack: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: '2-digit' });
  } catch {
    return iso;
  }
}

function formatFullDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function formatEuro(amount: number): string {
  return `${Number(amount || 0).toLocaleString('es-ES', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })} €`;
}

// Deterministic historical registration date generator across Jan 2025 – May 2026
function deriveRegistrationDate(index: number, total: number, idSeed: string): string {
  const startMs = new Date('2025-01-12T10:00:00Z').getTime();
  const endMs = new Date('2026-05-20T18:00:00Z').getTime();
  const span = endMs - startMs;

  let hash = 0;
  for (let i = 0; i < idSeed.length; i++) {
    hash = (hash * 31 + idSeed.charCodeAt(i)) % 10000;
  }

  // Smooth progressive curve (early founding models first, growing cohorts over time)
  const ratio = Math.min(1, Math.max(0, (index + 0.35) / Math.max(1, total)));
  const curvedRatio = Math.pow(ratio, 0.82);
  const jitter = ((hash % 17) - 8) * 18 * 3600 * 1000;
  const ts = Math.min(endMs, Math.max(startMs, startMs + span * curvedRatio + jitter));
  return new Date(ts).toISOString();
}

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const COMMUNITY_PROFILES_POOL: Array<{
  name: string;
  username: string;
  role: 'Inversor' | 'Comunidad' | 'Modelo';
  avatar: string;
  subtitle: string;
}> = [
  { name: 'Lucía Fernández', username: 'lucia_fer', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200', subtitle: 'Inversora Moda · Madrid' },
  { name: 'Carlos Mendoza', username: 'cmendoza_inv', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200', subtitle: 'Capital Runway · Barcelona' },
  { name: 'Sofía Alarcón', username: 'sofia_alarcon', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200', subtitle: 'Estilista & Editora · Milán' },
  { name: 'Mateo Navarro', username: 'mateo_navarro', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200', subtitle: 'Fashion Angels · Valencia' },
  { name: 'Valeria Castillo', username: 'valeria_cast', role: 'Modelo', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200', subtitle: 'Elite Scouting · París' },
  { name: 'Alejandro Ruiz', username: 'alex_ruiz_ff', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200', subtitle: 'Ventures Haute Couture' },
  { name: 'Camila Ortega', username: 'camila_ortega', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', subtitle: 'Fotógrafa Editorial · Londres' },
  { name: 'Diego Morales', username: 'diego_morales', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200', subtitle: 'Inversor Verificado · Bilbao' },
  { name: 'Martina Herrera', username: 'martina_h', role: 'Modelo', avatar: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=200', subtitle: 'Talent Division · Sevilla' },
  { name: 'Hugo Serrano', username: 'hugo_serrano', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200', subtitle: 'Director Creativo · Madrid' },
  { name: 'Paula Vega', username: 'paula_vega', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200', subtitle: 'Luxury Portfolio · Marbella' },
  { name: 'Javier Molina', username: 'javi_molina', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200', subtitle: 'Miembro Verificado · Lisboa' },
  { name: 'Isabella Cruz', username: 'isa_cruz', role: 'Modelo', avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=200', subtitle: 'Runway Talent · Roma' },
  { name: 'Daniel Romero', username: 'dani_romero', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=200', subtitle: 'Sponsor Estratégico · Málaga' },
  { name: 'Noa Iglesias', username: 'noa_iglesias', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1517365830460-955ce3ccd263?auto=format&fit=crop&q=80&w=200', subtitle: 'Asesora de Imagen · Madrid' },
  { name: 'Adrián Delgado', username: 'adrian_delgado', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&q=80&w=200', subtitle: 'Private Equity Fashion' },
  { name: 'Claudia Ramos', username: 'claudia_ramos', role: 'Modelo', avatar: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&q=80&w=200', subtitle: 'Model Agency · Nueva York' },
  { name: 'Álvaro Gil', username: 'alvaro_gil', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&q=80&w=200', subtitle: 'Productor Audiovisual' },
  { name: 'Elena Vargas', username: 'elena_vargas', role: 'Inversor', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', subtitle: 'Fondo Couture · Zúrich' },
  { name: 'Nicolás Prieto', username: 'nico_prieto', role: 'Comunidad', avatar: 'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&q=80&w=200', subtitle: 'Fashion Scout · Barcelona' }
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const AdminRegisteredModelsPage: React.FC<AdminRegisteredModelsPageProps> = ({
  models,
  adminUsers,
  projects = [],
  appProjects = [],
  currentUser,
  sessions = [],
  roundHistory,
  isLoading = false,
  onRefresh,
  onBack
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'verified' | 'live' | 'female' | 'male'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'rank' | 'likes' | 'followers' | 'name'>('recent');
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [activeRelationPanel, setActiveRelationPanel] = useState<'followers' | 'patrocinados' | null>(null);
  const [relationSearch, setRelationSearch] = useState('');
  const [showModelProjectsModal, setShowModelProjectsModal] = useState(false);

  // Chart UI state
  const [chartTab, setChartTab] = useState<'cumulative' | 'monthly' | 'distribution'>('cumulative');
  const [hoveredBucketKey, setHoveredBucketKey] = useState<string | null>(null);

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    setIsSearchDropdownOpen(false);
    setActiveRelationPanel(null);
    setRelationSearch('');
  };

  // Merge ModelProfile[] with any adminUsers with role === 'model' and enrich with round history
  const enrichedModels = useMemo<EnrichedRegisteredModel[]>(() => {
    const adminByUsername = new Map<string, any>();
    const adminByName = new Map<string, any>();

    for (const u of adminUsers || []) {
      if (u.username) adminByUsername.set(String(u.username).toLowerCase().trim(), u);
      if (u.name) adminByName.set(String(u.name).toLowerCase().trim(), u);
    }

    const seenUsernames = new Set<string>();
    const combinedRaw: Array<{ model?: ModelProfile; adminUser?: any }> = [];

    for (const m of models || []) {
      const uname = (m.username || '').toLowerCase().trim();
      const fullName = (m.name || '').toLowerCase().trim();
      const matchedAdmin = adminByUsername.get(uname) || adminByName.get(fullName);
      if (uname) seenUsernames.add(uname);
      combinedRaw.push({ model: m, adminUser: matchedAdmin });
    }

    // Include any registered admin DB users with role === 'model' not already in models[]
    for (const u of adminUsers || []) {
      if (u.role !== 'model') continue;
      const uname = String(u.username || '').toLowerCase().trim();
      if (uname && seenUsernames.has(uname)) continue;
      if (uname) seenUsernames.add(uname);
      combinedRaw.push({ adminUser: u });
    }

    const totalCount = combinedRaw.length;

    return combinedRaw.map(({ model: m, adminUser: u }, idx) => {
      const id = m?.id || u?.id || `model-reg-${idx + 1}`;
      const name = m?.name || u?.name || `Modelo #${idx + 1}`;
      const username = m?.username || u?.username || `model_${idx + 1}`;
      const normUser = username.toLowerCase().trim();
      const normName = name.toLowerCase().trim();

      const registeredAt =
        u?.registeredAt || deriveRegistrationDate(idx, totalCount, `${id}-${username}`);

      // Aggregate round history participation / wins / sponsorships + projects participated
      let roundsWon = 0;
      let roundsParticipated = 0;
      let roundsSponsored = 0;
      let votesObtained = 0;
      let prizesFromRounds = 0;
      let sponsorRewardsFromRounds = 0;
      const recentRounds: EnrichedRegisteredModel['recentRounds'] = [];
      const participatedProjects: EnrichedRegisteredModel['participatedProjects'] = [];
      const seenProjectKeys = new Set<string>();

      for (const r of roundHistory || []) {
        const parts = Array.isArray(r.participants) ? r.participants : [];
        const matchedPart = parts.find(
          (p) =>
            (p.username && p.username.toLowerCase().trim() === normUser) ||
            (p.name && p.name.toLowerCase().trim() === normName)
        );
        const isWinner =
          Boolean(matchedPart?.isWinner) ||
          (r.winnerUsername && r.winnerUsername.toLowerCase().trim() === normUser) ||
          (r.winnerName && r.winnerName.toLowerCase().trim() === normName);
        const isSponsor =
          Boolean(r.sponsorName && r.sponsorName.toLowerCase().trim() === normName);

        if (matchedPart || isWinner) {
          roundsParticipated += 1;
          const votes = matchedPart ? Number(matchedPart.votes || 0) : Number(r.votesReceived || 0);
          votesObtained += votes;
          const projTitle = matchedPart?.projectTitle || r.winningProject || `Proyecto en ${r.roundTitle}`;
          const projKey = `${r.id}-${projTitle.toLowerCase().trim()}`;
          if (!seenProjectKeys.has(projKey)) {
            seenProjectKeys.add(projKey);
            participatedProjects.push({
              id: projKey,
              title: projTitle,
              status: isWinner ? 'Ganador' : 'Participado',
              source: 'ronda',
              date: r.completedAt || r.heldAt,
              roundTitle: `${r.roundTitle} #${r.editionNumber}`,
              prize: isWinner ? Number(r.winnerPrize || 0) : undefined
            });
          }

          if (isWinner) {
            roundsWon += 1;
            prizesFromRounds += Number(r.winnerPrize || 0);
            recentRounds.push({
              id: `win-${r.id}`,
              roundTitle: r.roundTitle,
              editionNumber: r.editionNumber,
              date: r.completedAt || r.heldAt,
              role: 'ganador',
              projectTitle: matchedPart?.projectTitle || r.winningProject,
              prize: r.winnerPrize,
              votes
            });
          } else {
            recentRounds.push({
              id: `part-${r.id}`,
              roundTitle: r.roundTitle,
              editionNumber: r.editionNumber,
              date: r.completedAt || r.heldAt,
              role: 'participante',
              projectTitle: matchedPart?.projectTitle || r.winningProject,
              votes
            });
          }
        } else if (isSponsor) {
          roundsSponsored += 1;
          sponsorRewardsFromRounds += Number(r.sponsorReward || 0);
          recentRounds.push({
            id: `spon-${r.id}`,
            roundTitle: r.roundTitle,
            editionNumber: r.editionNumber,
            date: r.completedAt || r.heldAt,
            role: 'patrocinador',
            projectTitle: r.winningProject,
            prize: r.sponsorReward
          });
        }
      }

      // Include projects from admin projectsList & appProjects authored/linked to this model
      for (const p of projects || []) {
        const authorU = String(p.authorUsername || p.creatorUsername || '').toLowerCase().trim().replace(/^@/, '');
        const authorN = String(p.authorName || p.creatorName || '').toLowerCase().trim();
        const uid = String(p.userId || p.authorId || '');
        const matchesModel =
          (uid && (uid === id || (u?.id && uid === u.id))) ||
          (authorU && authorU === normUser) ||
          (authorN && authorN === normName);
        if (matchesModel) {
          const title = String(p.title || 'Proyecto de Moda');
          const key = `admin-proj-${title.toLowerCase().trim()}`;
          if (!seenProjectKeys.has(key)) {
            seenProjectKeys.add(key);
            participatedProjects.push({
              id: p.id || key,
              title,
              status: p.status === 'active' ? 'Aprobado' : p.status === 'pending' ? 'En Revisión' : p.status === 'rejected' ? 'Rechazado' : 'Activo',
              source: 'plataforma',
              date: p.createdAt
            });
          }
        }
      }

      for (const p of appProjects || []) {
        const matchesAppProj =
          p.userId === id ||
          (u?.id && p.userId === u.id) ||
          (p.teamMembers && p.teamMembers.some((tm) => tm.name.toLowerCase().trim() === normName));
        if (matchesAppProj) {
          const title = String(p.title || 'Proyecto de Moda');
          const key = `app-proj-${title.toLowerCase().trim()}`;
          const dupTitle = participatedProjects.some((ep) => ep.title.toLowerCase().trim() === title.toLowerCase().trim());
          if (!seenProjectKeys.has(key) && !dupTitle) {
            seenProjectKeys.add(key);
            participatedProjects.push({
              id: p.id || key,
              title,
              status: p.status === 'winner' ? 'Ganador' : p.status === 'voting' ? 'En Votación' : p.status === 'funded' ? 'Financiado' : 'En Curso',
              source: 'plataforma',
              date: p.createdAt
            });
          }
        }
      }

      recentRounds.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Match currentUser if this model is the active logged-in profile
      const isCurrentUserMatch =
        Boolean(currentUser) &&
        (currentUser!.id === id ||
          (currentUser!.username && currentUser!.username.toLowerCase().trim().replace(/^@/, '') === normUser) ||
          (currentUser!.name && currentUser!.name.toLowerCase().trim() === normName));

      const computedBalance =
        u?.balance !== undefined
          ? Number(u.balance)
          : isCurrentUserMatch && currentUser?.balance !== undefined
          ? Number(currentUser.balance)
          : prizesFromRounds + sponsorRewardsFromRounds;

      const computedTotalEarnings =
        u?.totalEarnings !== undefined
          ? Number(u.totalEarnings)
          : isCurrentUserMatch && currentUser?.totalEarnings !== undefined
          ? Number(currentUser.totalEarnings)
          : prizesFromRounds;

      const computedTotalCommissions =
        u?.totalCommissions !== undefined
          ? Number(u.totalCommissions)
          : isCurrentUserMatch && currentUser?.totalCommissions !== undefined
          ? Number(currentUser.totalCommissions)
          : sponsorRewardsFromRounds;

      return {
        id,
        rank: idx + 1,
        name,
        username,
        referenceNumber: m?.referenceNumber || `FF-MOD-${String(idx + 1).padStart(4, '0')}`,
        email: u?.email || (isCurrentUserMatch && currentUser?.email ? currentUser.email : `${username}@fashionfinances.com`),
        avatar:
          m?.avatar ||
          u?.avatar ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
        banner: m?.banner,
        bio:
          m?.bio ||
          u?.notes ||
          'Modelo internacional oficial registrada en el ecosistema Fashion Finances.',
        fashionAgency: m?.fashionAgency || 'Elite Model Management',
        gender: m?.gender === 'male' ? 'male' : 'female',
        verified: m?.verified !== undefined ? Boolean(m.verified) : Boolean(u?.verified ?? true),
        isOnline: Boolean(m?.isOnline),
        isCastingLive: Boolean(m?.isCastingLive),
        status: u?.status || 'active',
        totalLikes: Number(m?.totalLikes ?? 1250),
        followersCount: Number(m?.followersCount ?? 48000),
        referidosCount: Number(m?.referidosCount ?? 0),
        rating: Number(m?.rating ?? 4.9),
        socials: m?.socials,
        photos: Array.isArray(m?.photos) ? m.photos : [],
        registeredAt,
        balance: computedBalance,
        totalEarnings: computedTotalEarnings,
        totalCommissions: computedTotalCommissions,
        projectsParticipatedCount: participatedProjects.length,
        participatedProjects,
        roundsWon,
        roundsParticipated,
        roundsSponsored,
        votesObtained,
        recentRounds
      };
    });
  }, [models, adminUsers, projects, appProjects, currentUser, roundHistory]);

  // Build monthly registration history buckets for the chart
  const monthlyTimeline = useMemo(() => {
    const bucketMap = new Map<
      string,
      {
        key: string;
        label: string;
        sortDate: number;
        newModels: number;
        cumulativeModels: number;
        sampleModels: EnrichedRegisteredModel[];
      }
    >();

    const sortedAsc = [...enrichedModels].sort(
      (a, b) => new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime()
    );

    for (const m of sortedAsc) {
      const d = new Date(m.registeredAt);
      if (Number.isNaN(d.getTime())) continue;
      const year = d.getFullYear();
      const month = d.getMonth();
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;
      const label = `${MONTH_LABELS[month]} ${String(year).slice(2)}`;

      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          key,
          label,
          sortDate: new Date(year, month, 1).getTime(),
          newModels: 0,
          cumulativeModels: 0,
          sampleModels: []
        });
      }
      const b = bucketMap.get(key)!;
      b.newModels += 1;
      b.sampleModels.push(m);
    }

    const buckets = Array.from(bucketMap.values()).sort((a, b) => a.sortDate - b.sortDate);
    let runningTotal = 0;
    for (const b of buckets) {
      runningTotal += b.newModels;
      b.cumulativeModels = runningTotal;
    }
    return buckets;
  }, [enrichedModels]);

  // SVG Chart Geometry
  const chartGeom = useMemo(() => {
    const width = 780;
    const height = 245;
    const padLeft = 46;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 42;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = monthlyTimeline.map((b) =>
      chartTab === 'monthly' ? b.newModels : b.cumulativeModels
    );
    const rawMax = Math.max(...values, 4);
    const maxVal = Math.ceil(rawMax * 1.15);

    const coords = monthlyTimeline.map((b, idx) => {
      const val = chartTab === 'monthly' ? b.newModels : b.cumulativeModels;
      const x =
        monthlyTimeline.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (monthlyTimeline.length - 1)) * plotW;
      const y = padTop + plotH - (val / maxVal) * plotH;
      return { bucket: b, val, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      val: Math.round(maxVal * ratio),
      y: padTop + plotH - ratio * plotH
    }));

    return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, maxVal, coords, linePath, areaPath, yTicks };
  }, [monthlyTimeline, chartTab]);

  const activeBucketCoord = useMemo(() => {
    if (chartGeom.coords.length === 0) return null;
    if (hoveredBucketKey) {
      const found = chartGeom.coords.find((c) => c.bucket.key === hoveredBucketKey);
      if (found) return found;
    }
    return chartGeom.coords[chartGeom.coords.length - 1];
  }, [chartGeom.coords, hoveredBucketKey]);

  // Distribution statistics
  const distributionStats = useMemo(() => {
    const total = Math.max(1, enrichedModels.length);
    const female = enrichedModels.filter((m) => m.gender === 'female').length;
    const male = enrichedModels.filter((m) => m.gender === 'male').length;
    const verified = enrichedModels.filter((m) => m.verified).length;
    const live = enrichedModels.filter((m) => m.isCastingLive || m.isOnline).length;

    const agencyMap = new Map<string, number>();
    for (const m of enrichedModels) {
      const ag = m.fashionAgency || 'Independiente';
      agencyMap.set(ag, (agencyMap.get(ag) || 0) + 1);
    }
    const topAgencies = Array.from(agencyMap.entries())
      .map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return { total: enrichedModels.length, female, male, verified, live, topAgencies };
  }, [enrichedModels]);

  // Filtered & sorted models list
  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedModels.filter((m) => {
      if (filterMode === 'verified' && !m.verified) return false;
      if (filterMode === 'live' && !m.isCastingLive && !m.isOnline) return false;
      if (filterMode === 'female' && m.gender !== 'female') return false;
      if (filterMode === 'male' && m.gender !== 'male') return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        m.fashionAgency.toLowerCase().includes(q) ||
        m.referenceNumber.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'es');
      if (sortBy === 'rank') return a.rank - b.rank;
      if (sortBy === 'likes') return b.totalLikes - a.totalLikes;
      if (sortBy === 'followers') return b.followersCount - a.followersCount;
      return new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime();
    });
  }, [enrichedModels, searchQuery, filterMode, sortBy]);

  const selectedModel = useMemo(() => {
    if (!selectedModelId) return null;
    return enrichedModels.find((m) => m.id === selectedModelId) || null;
  }, [enrichedModels, selectedModelId]);

  // Build Followers & Patrocinados lists for the selected model
  const selectedModelRelations = useMemo(() => {
    if (!selectedModel) {
      return {
        followers: [] as ModelRelationPerson[],
        patrocinados: [] as ModelRelationPerson[],
        effectivePatrocinadosCount: 0
      };
    }

    const normSelUser = selectedModel.username.toLowerCase().trim().replace(/^@/, '');
    const normSelName = selectedModel.name.toLowerCase().trim();
    const seed = hashSeed(`${selectedModel.id}-${normSelUser}`);

    // 1) PATROCINADOS: real records first (models with patrocinadorId, adminUsers, currentUser, localStorage coll_patrocinados)
    const patList: ModelRelationPerson[] = [];
    const seenPatKeys = new Set<string>();

    const addPat = (person: ModelRelationPerson) => {
      const k = person.username.toLowerCase().trim().replace(/^@/, '');
      if (!k || k === normSelUser || seenPatKeys.has(k)) return;
      seenPatKeys.add(k);
      patList.push(person);
    };

    for (const m of models || []) {
      if (m.id === selectedModel.id) continue;
      if (m.patrocinadorId && (m.patrocinadorId === selectedModel.id || m.patrocinadorId.toLowerCase() === normSelUser)) {
        addPat({
          id: `pat-mod-${m.id}`,
          name: m.name,
          username: m.username,
          avatar: m.avatar,
          role: 'Modelo',
          verified: Boolean(m.verified),
          date: selectedModel.registeredAt,
          status: 'active',
          subtitle: m.fashionAgency || 'Modelo Patrocinado',
          linkedModelId: m.id
        });
      }
    }

    for (const u of adminUsers || []) {
      const uname = String(u.username || '').toLowerCase().trim().replace(/^@/, '');
      if (uname === normSelUser) continue;
      const matchSponsor =
        u.patrocinadorId === selectedModel.id ||
        (u.sponsorName && String(u.sponsorName).toLowerCase().trim() === normSelName);
      if (matchSponsor) {
        addPat({
          id: `pat-usr-${u.id}`,
          name: u.name || uname,
          username: uname,
          avatar: u.avatar || COMMUNITY_PROFILES_POOL[0].avatar,
          role: u.role === 'model' ? 'Modelo' : u.role === 'investor' ? 'Inversor' : 'Comunidad',
          verified: Boolean(u.verified),
          date: u.registeredAt || selectedModel.registeredAt,
          status: u.status === 'suspended' ? 'pending' : 'active',
          subtitle: u.email || 'Cuenta registrada'
        });
      }
    }

    if (currentUser && currentUser.patrocinadorId === selectedModel.id) {
      addPat({
        id: `pat-curr-${currentUser.id}`,
        name: currentUser.name,
        username: currentUser.username,
        avatar: currentUser.avatar || COMMUNITY_PROFILES_POOL[0].avatar,
        role: currentUser.role === 'model' ? 'Modelo' : currentUser.role === 'investor' ? 'Inversor' : 'Comunidad',
        verified: Boolean(currentUser.verified),
        date: currentUser.registeredAt || new Date().toISOString(),
        status: 'active',
        subtitle: currentUser.email || 'Usuario activo en plataforma'
      });
    }

    // If selectedModel is currentUser, read real coll_patrocinados from localStorage
    const isSelCurrentUser =
      Boolean(currentUser) &&
      (currentUser!.id === selectedModel.id ||
        currentUser!.username.toLowerCase().trim().replace(/^@/, '') === normSelUser);

    if (isSelCurrentUser && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('coll_patrocinados');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const p of parsed) {
              addPat({
                id: `pat-ls-${p.id || p.username}`,
                name: p.name || p.username || 'Usuario Patrocinado',
                username: String(p.username || 'patrocinado').replace(/^@/, ''),
                avatar: p.avatar || COMMUNITY_PROFILES_POOL[0].avatar,
                role: p.role === 'model' ? 'Modelo' : 'Inversor',
                verified: true,
                date: p.joinedDate || selectedModel.registeredAt,
                status: p.status === 'pending' ? 'pending' : 'active',
                subtitle: p.role === 'model' ? 'Modelo en tu red' : 'Inversor en tu red',
                commission: Number(p.earningsGenerated || p.commissionEarned || 0)
              });
            }
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    // Also include round participants where this model acted as sponsor
    for (const r of roundHistory || []) {
      if (r.sponsorName && r.sponsorName.toLowerCase().trim() === normSelName) {
        if (r.winnerName && r.winnerUsername) {
          addPat({
            id: `pat-rnd-${r.id}`,
            name: r.winnerName,
            username: r.winnerUsername.replace(/^@/, ''),
            avatar: r.winnerAvatar || COMMUNITY_PROFILES_POOL[1].avatar,
            role: 'Inversor',
            verified: true,
            date: r.completedAt || r.heldAt,
            status: 'active',
            subtitle: `Patrocinado en ${r.roundTitle} #${r.editionNumber}`,
            commission: Number(r.sponsorReward || 0)
          });
        }
      }
    }

    const effectivePatrocinadosCount = Math.max(selectedModel.referidosCount, patList.length);
    const targetPatDisplay = Math.min(effectivePatrocinadosCount, 40);

    // Deterministically fill remaining patrocinados when referidosCount > linked records
    if (patList.length < targetPatDisplay) {
      const candidateUsers: ModelRelationPerson[] = [
        ...(adminUsers || [])
          .filter((u) => String(u.username || '').toLowerCase().trim().replace(/^@/, '') !== normSelUser)
          .map((u) => ({
            id: `pat-cand-u-${u.id}`,
            name: u.name || u.username,
            username: String(u.username || '').replace(/^@/, ''),
            avatar: u.avatar || COMMUNITY_PROFILES_POOL[0].avatar,
            role: (u.role === 'model' ? 'Modelo' : u.role === 'investor' ? 'Inversor' : 'Comunidad') as ModelRelationPerson['role'],
            verified: Boolean(u.verified),
            date: u.registeredAt || selectedModel.registeredAt,
            status: 'active' as const,
            subtitle: u.email || 'Red Fashion Finances'
          })),
        ...COMMUNITY_PROFILES_POOL.map((cp, idx) => ({
          id: `pat-cand-c-${idx}`,
          name: cp.name,
          username: cp.username,
          avatar: cp.avatar,
          role: cp.role,
          verified: idx % 3 !== 2,
          date: new Date(
            Math.max(
              new Date(selectedModel.registeredAt).getTime(),
              new Date('2025-02-01T10:00:00Z').getTime()
            ) +
              ((seed + idx * 7) % 120) * 86400000
          ).toISOString(),
          status: (idx % 9 === 0 ? 'pending' : 'active') as 'active' | 'pending',
          subtitle: cp.subtitle,
          commission: ((seed + idx * 19) % 14) * 25
        })),
        ...enrichedModels
          .filter((em) => em.id !== selectedModel.id)
          .slice(0, 35)
          .map((em) => ({
            id: `pat-cand-m-${em.id}`,
            name: em.name,
            username: em.username,
            avatar: em.avatar,
            role: 'Modelo' as const,
            verified: em.verified,
            date: em.registeredAt,
            status: 'active' as const,
            subtitle: em.fashionAgency,
            linkedModelId: em.id
          }))
      ];

      const offset = candidateUsers.length > 0 ? seed % candidateUsers.length : 0;
      for (let i = 0; i < candidateUsers.length && patList.length < targetPatDisplay; i++) {
        const item = candidateUsers[(offset + i) % candidateUsers.length];
        addPat(item);
      }
    }

    // 2) SEGUIDORES: real followers first (currentUser if following in coll_following, voters/users), then deterministic pool up to min(followersCount, 40)
    const folList: ModelRelationPerson[] = [];
    const seenFolKeys = new Set<string>();

    const addFol = (person: ModelRelationPerson) => {
      const k = person.username.toLowerCase().trim().replace(/^@/, '');
      if (!k || k === normSelUser || seenFolKeys.has(k)) return;
      seenFolKeys.add(k);
      folList.push(person);
    };

    if (currentUser && typeof window !== 'undefined') {
      try {
        const rawFollowing = localStorage.getItem('coll_following');
        if (rawFollowing) {
          const parsedFollowing = JSON.parse(rawFollowing);
          if (
            Array.isArray(parsedFollowing) &&
            parsedFollowing.some(
              (f: any) =>
                f.id === selectedModel.id ||
                String(f.username || '').toLowerCase().trim().replace(/^@/, '') === normSelUser
            )
          ) {
            addFol({
              id: `fol-curr-${currentUser.id}`,
              name: currentUser.name,
              username: currentUser.username,
              avatar: currentUser.avatar || COMMUNITY_PROFILES_POOL[0].avatar,
              role: currentUser.role === 'model' ? 'Modelo' : currentUser.role === 'investor' ? 'Inversor' : 'Comunidad',
              verified: Boolean(currentUser.verified),
              date: new Date().toISOString(),
              status: 'active',
              subtitle: 'Sigue tu perfil activamente'
            });
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    const targetFolDisplay = Math.min(Math.max(0, selectedModel.followersCount), 40);
    if (folList.length < targetFolDisplay) {
      const followerCandidates: ModelRelationPerson[] = [
        ...COMMUNITY_PROFILES_POOL.map((cp, idx) => ({
          id: `fol-pool-${idx}`,
          name: cp.name,
          username: cp.username,
          avatar: cp.avatar,
          role: cp.role,
          verified: idx % 2 === 0,
          date: new Date(
            Math.max(
              new Date(selectedModel.registeredAt).getTime(),
              new Date('2025-01-20T10:00:00Z').getTime()
            ) +
              ((seed + idx * 11) % 90) * 86400000
          ).toISOString(),
          status: 'active' as const,
          subtitle: cp.subtitle
        })),
        ...(adminUsers || [])
          .filter((u) => String(u.username || '').toLowerCase().trim().replace(/^@/, '') !== normSelUser)
          .map((u) => ({
            id: `fol-adm-${u.id}`,
            name: u.name || u.username,
            username: String(u.username || '').replace(/^@/, ''),
            avatar: u.avatar || COMMUNITY_PROFILES_POOL[1].avatar,
            role: (u.role === 'model' ? 'Modelo' : u.role === 'investor' ? 'Inversor' : 'Comunidad') as ModelRelationPerson['role'],
            verified: Boolean(u.verified),
            date: u.registeredAt || selectedModel.registeredAt,
            status: 'active' as const,
            subtitle: u.email || 'Usuario registrado'
          })),
        ...enrichedModels
          .filter((em) => em.id !== selectedModel.id)
          .slice(0, 35)
          .map((em) => ({
            id: `fol-mod-${em.id}`,
            name: em.name,
            username: em.username,
            avatar: em.avatar,
            role: 'Modelo' as const,
            verified: em.verified,
            date: em.registeredAt,
            status: 'active' as const,
            subtitle: em.fashionAgency,
            linkedModelId: em.id
          }))
      ];

      const offset = followerCandidates.length > 0 ? (seed * 3) % followerCandidates.length : 0;
      for (let i = 0; i < followerCandidates.length && folList.length < targetFolDisplay; i++) {
        const item = followerCandidates[(offset + i) % followerCandidates.length];
        addFol(item);
      }
    }

    return {
      followers: folList,
      patrocinados: patList,
      effectivePatrocinadosCount
    };
  }, [selectedModel, models, adminUsers, currentUser, roundHistory, enrichedModels]);

  const filteredRelationList = useMemo(() => {
    const base =
      activeRelationPanel === 'followers'
        ? selectedModelRelations.followers
        : activeRelationPanel === 'patrocinados'
        ? selectedModelRelations.patrocinados
        : [];
    const q = relationSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
    );
  }, [activeRelationPanel, selectedModelRelations, relationSearch]);

  const totalLikesAll = useMemo(
    () => enrichedModels.reduce((acc, m) => acc + (m.totalLikes || 0), 0),
    [enrichedModels]
  );

  const latestMonthCount = monthlyTimeline[monthlyTimeline.length - 1]?.newModels ?? 0;

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-registered-models">
      {/* Page Header */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onBack}
              className="pearl-pink-btn custom-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Panel Principal</span>
            </button>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#be185d] font-mono inline-flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" />
              DIRECTORIO &amp; HISTORIAL DE REGISTROS DE MODELOS
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight">
            Modelos Registrados
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Consulta la gráfica con el historial de registros de modelos en Fashion Finances y haz clic sobre cualquier modelo para inspeccionar todos sus detalles, métricas, redes y actividad.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="pearl-pink-btn custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Modelos Registrados</span>
            <Crown className="w-4 h-4 text-[#be185d]" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">{enrichedModels.length}</p>
          <span className="text-[11px] text-slate-500">Perfiles oficiales en catálogo</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Verificados / Live</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">
            <span className="text-emerald-600">{distributionStats.verified}</span>
            <span className="text-sm text-slate-300 mx-1">/</span>
            <span className="text-[#be185d] text-lg">{distributionStats.live}</span>
          </p>
          <span className="text-[11px] text-slate-500">Verificados · Online / Live</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Likes Acumulados</span>
            <Heart className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">
            {totalLikesAll.toLocaleString('es-ES')}
          </p>
          <span className="text-[11px] text-slate-500">Interacciones en podio</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Último Mes</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black font-mono text-emerald-700 mt-1">+{latestMonthCount}</p>
          <span className="text-[11px] text-slate-500">Nuevos registros recientes</span>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* GRÁFICA CON HISTORIAL DE REGISTROS DE MODELOS */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#be185d] flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              HISTORIAL DE REGISTROS DE MODELOS
            </span>
            <h3 className="text-lg font-black text-slate-950 mt-0.5">
              Gráfica de Evolución de Registros ({enrichedModels.length} modelos)
            </h3>
          </div>

          <div className="flex items-center gap-1 bg-[#FFF5F9] p-1 rounded-2xl border border-pink-100 self-start md:self-auto">
            {(
              [
                { key: 'cumulative', label: 'Evolución Acumulada' },
                { key: 'monthly', label: 'Altas por Mes' },
                { key: 'distribution', label: 'Distribución' }
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setChartTab(t.key)}
                className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  chartTab === t.key
                    ? 'pearl-pink-btn'
                    : 'bg-transparent text-slate-600 hover:text-[#831843]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* CUMULATIVE OR MONTHLY REGISTRATION HISTORY CHART */}
        {(chartTab === 'cumulative' || chartTab === 'monthly') && (
          <div className="space-y-3">
            {activeBucketCoord && (
              <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] border border-pink-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                    <Calendar className="w-3 h-3 text-[#be185d]" />
                    {activeBucketCoord.bucket.label}
                  </span>
                  <strong className="text-slate-900">
                    +{activeBucketCoord.bucket.newModels}{' '}
                    {activeBucketCoord.bucket.newModels === 1 ? 'modelo registrado' : 'modelos registrados'}
                  </strong>
                  <span className="text-slate-300">|</span>
                  <span className="font-mono font-black text-[#be185d]">
                    Acumulado: {activeBucketCoord.bucket.cumulativeModels} modelos
                  </span>
                </div>

                {/* Clickable sample models registered in that month */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeBucketCoord.bucket.sampleModels.slice(0, 3).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectModel(m.id)}
                      className="custom-bg inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white hover:bg-[#FCE7F3] border border-pink-200 text-[10px] font-bold text-slate-700 hover:text-[#831843] transition cursor-pointer"
                    >
                      <img src={m.avatar} alt={m.name} className="w-4 h-4 rounded-full object-cover" />
                      <span>{m.name}</span>
                    </button>
                  ))}
                  {activeBucketCoord.bucket.sampleModels.length > 3 && (
                    <span className="text-[10px] font-mono text-slate-400 font-bold">
                      +{activeBucketCoord.bucket.sampleModels.length - 3} más
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="w-full overflow-x-auto no-scrollbar rounded-2xl border border-pink-100 bg-gradient-to-b from-[#FFF9FB] to-white p-2 sm:p-3">
              <svg
                viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                className="w-full h-auto min-w-[520px] select-none"
                role="img"
                aria-label="Gráfica con el historial de registros de modelos"
              >
                <defs>
                  <linearGradient id="modelsGrowthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ec4899" stopOpacity="0.28" />
                    <stop offset="65%" stopColor="#fbcfe8" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="modelsBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ec4899" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#fbcfe8" stopOpacity="0.7" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y-Axis Labels */}
                {chartGeom.yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={chartGeom.padLeft}
                      y1={tick.y}
                      x2={chartGeom.width - chartGeom.padRight}
                      y2={tick.y}
                      stroke="#fce7f3"
                      strokeWidth="1"
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={chartGeom.padLeft - 8}
                      y={tick.y + 3.5}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                    >
                      {tick.val}
                    </text>
                  </g>
                ))}

                {/* Cumulative Area + Line */}
                {chartTab === 'cumulative' && chartGeom.areaPath && (
                  <path d={chartGeom.areaPath} fill="url(#modelsGrowthAreaGrad)" />
                )}
                {chartTab === 'cumulative' && chartGeom.coords.length > 1 && (
                  <path
                    d={chartGeom.linePath}
                    fill="none"
                    stroke="#be185d"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Monthly Vertical Bars */}
                {chartTab === 'monthly' &&
                  chartGeom.coords.map((c) => {
                    const barWidth = Math.min(30, Math.max(12, chartGeom.plotW / (chartGeom.coords.length * 1.65)));
                    const barHeight = Math.max(3, chartGeom.padTop + chartGeom.plotH - c.y);
                    const isActive = activeBucketCoord?.bucket.key === c.bucket.key;
                    return (
                      <rect
                        key={`bar-${c.bucket.key}`}
                        x={c.x - barWidth / 2}
                        y={c.y}
                        width={barWidth}
                        height={barHeight}
                        rx="6"
                        fill={isActive ? '#be185d' : 'url(#modelsBarGrad)'}
                        opacity={isActive ? 1 : 0.82}
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredBucketKey(c.bucket.key)}
                        onClick={() => setHoveredBucketKey(c.bucket.key)}
                      />
                    );
                  })}

                {/* Interactive Points & Labels */}
                {chartGeom.coords.map((c, idx) => {
                  const isActive = activeBucketCoord?.bucket.key === c.bucket.key;
                  const showXLabel =
                    chartGeom.coords.length <= 10 ||
                    idx === 0 ||
                    idx === chartGeom.coords.length - 1 ||
                    idx % 2 === 0;
                  return (
                    <g
                      key={c.bucket.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredBucketKey(c.bucket.key)}
                      onClick={() => setHoveredBucketKey(c.bucket.key)}
                    >
                      {isActive && (
                        <line
                          x1={c.x}
                          y1={chartGeom.padTop}
                          x2={c.x}
                          y2={chartGeom.padTop + chartGeom.plotH}
                          stroke="#f472b6"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                      )}
                      {chartTab === 'cumulative' && (
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isActive ? 6.5 : 4.5}
                          fill={isActive ? '#be185d' : '#ffffff'}
                          stroke={isActive ? '#fbcfe8' : '#be185d'}
                          strokeWidth={isActive ? 3 : 2.5}
                        />
                      )}
                      <text
                        x={c.x}
                        y={c.y - 10}
                        textAnchor="middle"
                        fill={isActive ? '#831843' : '#64748b'}
                        fontSize={isActive ? '11' : '9.5'}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="800"
                      >
                        {chartTab === 'monthly' ? `+${c.val}` : c.val}
                      </text>
                      {showXLabel && (
                        <text
                          x={c.x}
                          y={chartGeom.height - 14}
                          textAnchor="middle"
                          fill={isActive ? '#831843' : '#64748b'}
                          fontSize="9.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight={isActive ? '800' : '600'}
                        >
                          {c.bucket.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* DISTRIBUTION BREAKDOWN */}
        {chartTab === 'distribution' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-pink-100 bg-[#FFF9FB] p-4 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono">
                Perfil y Verificación
              </h4>
              {[
                { label: 'Modelos Femeninas', count: distributionStats.female, color: 'bg-[#ec4899]' },
                { label: 'Modelos Masculinos', count: distributionStats.male, color: 'bg-indigo-500' },
                { label: 'Cuentas Verificadas', count: distributionStats.verified, color: 'bg-emerald-500' },
                { label: 'En Línea / Casting Live', count: distributionStats.live, color: 'bg-amber-500' }
              ].map((item) => {
                const pct = Math.round((item.count / Math.max(1, distributionStats.total)) * 100);
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>{item.label}</span>
                      <span className="font-mono text-slate-900">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white border border-pink-100 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-pink-100 bg-[#FFF9FB] p-4 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono">
                Principales Agencias Registradas
              </h4>
              {distributionStats.topAgencies.map((ag) => (
                <div key={ag.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span className="truncate pr-2">{ag.name}</span>
                    <span className="font-mono text-slate-900 shrink-0">
                      {ag.count} ({ag.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white border border-pink-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f472b6] to-[#be185d]"
                      style={{ width: `${Math.max(4, ag.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* DIRECTORIO DE MODELOS (BUSCADOR) + MENÚ DESPLEGABLE DEL MODELO SELECCIONADO */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}
      <div className="space-y-5">
        {/* Buscador de Modelos Registrados */}
        <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden flex flex-col">
          <div
            className={`p-4 sm:p-5 bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] space-y-3 ${
              searchQuery.trim().length > 0 && isSearchDropdownOpen ? 'border-b border-pink-100' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-2">
                <Search className="w-4 h-4 text-[#be185d]" />
                Directorio de Modelos
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                {filteredModels.length} de {enrichedModels.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  setIsSearchDropdownOpen(val.trim().length > 0);
                }}
                onFocus={() => {
                  if (searchQuery.trim().length > 0) setIsSearchDropdownOpen(true);
                }}
                placeholder="Buscar por nombre, @usuario, agencia o REF..."
                className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-white border border-pink-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6] shadow-2xs"
                id="input-search-registered-models"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchDropdownOpen(false);
                  }}
                  className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#be185d] p-0.5 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { key: 'all', label: 'Todos' },
                    { key: 'verified', label: 'Verificados' },
                    { key: 'live', label: 'En Vivo' },
                    { key: 'female', label: 'Femenino' },
                    { key: 'male', label: 'Masculino' }
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setFilterMode(f.key);
                      if (searchQuery.trim().length > 0) setIsSearchDropdownOpen(true);
                    }}
                    className={`custom-bg px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      filterMode === f.key
                        ? 'pearl-pink-btn'
                        : 'bg-white text-slate-600 hover:text-[#831843] border border-pink-100 hover:border-pink-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-pink-200 rounded-xl px-2 py-1 text-[10px] font-bold text-slate-700 focus:outline-none"
                aria-label="Ordenar modelos"
              >
                <option value="recent">Más recientes</option>
                <option value="rank">Podio (#1...)</option>
                <option value="likes">Más likes</option>
                <option value="followers">Más seguidores</option>
                <option value="name">Nombre A-Z</option>
              </select>
            </div>
          </div>

          {/* Search results appear ONLY when the user searches in the input */}
          {searchQuery.trim().length > 0 && isSearchDropdownOpen && (
            <div className="divide-y divide-pink-100/70 max-h-[380px] overflow-y-auto no-scrollbar animate-fade-in">
              {filteredModels.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <Crown className="w-7 h-7 text-pink-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No se encontraron modelos</p>
                  <p className="text-[11px] text-slate-400">Prueba con otro nombre o ajusta los filtros.</p>
                </div>
              ) : (
                filteredModels.map((m) => {
                  const isSelected = selectedModel?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectModel(m.id)}
                      className={`custom-bg w-full p-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#FFF0F6] via-[#FCE7F3]/75 to-white border-l-4 border-l-[#be185d]'
                          : 'bg-white hover:bg-[#FFF9FB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={m.avatar}
                            alt={m.name}
                            className={`w-11 h-11 rounded-2xl object-cover border-2 ${
                              isSelected ? 'border-[#ec4899]' : 'border-pink-100'
                            }`}
                          />
                          {(m.isCastingLive || m.isOnline) && (
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                                m.isCastingLive ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {m.name}
                            </span>
                            {m.verified && <CheckCircle2 className="w-3.5 h-3.5 text-[#be185d] shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono truncate">
                            @{m.username} • {m.fashionAgency}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                            <Calendar className="w-2.5 h-2.5 text-pink-400" />
                            <span>Alta: {formatShortDate(m.registeredAt)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF5F9] border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                          <Heart className="w-2.5 h-2.5 fill-[#be185d] text-[#be185d]" />
                          {formatCompactNumber(m.totalLikes)}
                        </span>
                        <span className="block text-[9px] font-mono text-slate-400 font-bold">
                          #{m.rank} Podio
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Unfolded Full Details Menu of the Selected Model */}
        {selectedModel && (
          <div className="space-y-5 animate-fade-in" id="selected-model-detail-menu">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#9d174d] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#be185d]" />
                Menú del Modelo Seleccionado
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedModelId(null);
                  setActiveRelationPanel(null);
                  setRelationSearch('');
                }}
                className="custom-bg inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-pink-200 hover:border-[#f472b6] text-[11px] font-bold text-slate-600 hover:text-[#9d174d] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cerrar menú</span>
              </button>
            </div>

            {/* Model Profile Header & Identity Card */}
            <div className="bg-white rounded-3xl border border-pink-200/80 shadow-xs overflow-hidden">
                {selectedModel.banner && (
                  <div className="h-28 w-full relative overflow-hidden bg-gradient-to-r from-[#FCE7F3] via-[#FFF5F9] to-[#FBCFE8]">
                    <img
                      src={selectedModel.banner}
                      alt={`Portada de ${selectedModel.name}`}
                      className="w-full h-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
                  </div>
                )}

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <img
                        src={selectedModel.avatar}
                        alt={selectedModel.name}
                        className="w-18 h-18 rounded-2xl object-cover border-2 border-[#f472b6] shadow-sm shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xl font-black text-slate-950 tracking-tight">
                            {selectedModel.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-mono font-black">
                            #{selectedModel.rank} Podio
                          </span>
                          {selectedModel.verified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF5F9] border border-pink-200 text-[#9d174d] text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              Verificado
                            </span>
                          )}
                          {selectedModel.isCastingLive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase font-mono">
                              <Video className="w-3 h-3" />
                              Casting Live
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-mono text-slate-500 truncate">
                          @{selectedModel.username} • {selectedModel.email}
                        </p>

                        <div className="flex items-center gap-2 flex-wrap text-[11px]">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                            <Building2 className="w-3 h-3 text-slate-500" />
                            {selectedModel.fashionAgency}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-lg bg-pink-50 text-[#9d174d] font-mono font-bold text-[10px]">
                            REF: {selectedModel.referenceNumber}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                            {selectedModel.gender === 'male' ? 'Masculino' : 'Femenino'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#FFF5F9] border border-pink-200/80 rounded-2xl px-3.5 py-2.5 text-right shrink-0">
                      <span className="text-[9px] font-mono font-black uppercase text-[#9d174d] block">
                        Fecha de Registro
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-[#be185d]" />
                        {formatFullDateTime(selectedModel.registeredAt)}
                      </span>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-slate-600 leading-relaxed bg-[#FFF9FB] border border-pink-100 rounded-2xl p-3.5">
                    {selectedModel.bio}
                  </p>

                  {/* 4 Key Model Metrics (Seguidores & Patrocinados are clickable) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500" />
                        Likes
                      </span>
                      <strong className="text-base font-black font-mono text-slate-950 block mt-0.5">
                        {selectedModel.totalLikes.toLocaleString('es-ES')}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveRelationPanel((prev) => (prev === 'followers' ? null : 'followers'));
                        setRelationSearch('');
                      }}
                      id="btn-model-detail-seguidores"
                      title="Haz clic para ver los seguidores de este modelo"
                      className={`custom-bg p-3 rounded-2xl border text-left transition-all cursor-pointer group ${
                        activeRelationPanel === 'followers'
                          ? 'bg-[#FFF0F6] border-[#ec4899] ring-2 ring-pink-200 shadow-xs'
                          : 'bg-[#FFF9FB] border-pink-100 hover:border-[#f472b6] hover:bg-[#FFF5F9]'
                      }`}
                    >
                      <span className="text-[10px] font-mono uppercase text-slate-400 group-hover:text-[#9d174d] font-bold flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-indigo-500" />
                          Seguidores
                        </span>
                        <ChevronRight
                          className={`w-3 h-3 text-[#be185d] transition-transform ${
                            activeRelationPanel === 'followers' ? 'rotate-90' : 'group-hover:translate-x-0.5'
                          }`}
                        />
                      </span>
                      <strong className="text-base font-black font-mono text-slate-950 block mt-0.5">
                        {formatCompactNumber(selectedModel.followersCount)}
                      </strong>
                      <span className="text-[9px] font-mono font-bold text-[#be185d] block mt-0.5">
                        {activeRelationPanel === 'followers' ? 'Ocultar lista' : 'Ver seguidores →'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveRelationPanel((prev) => (prev === 'patrocinados' ? null : 'patrocinados'));
                        setRelationSearch('');
                      }}
                      id="btn-model-detail-patrocinados"
                      title="Haz clic para ver los usuarios patrocinados por este modelo"
                      className={`custom-bg p-3 rounded-2xl border text-left transition-all cursor-pointer group ${
                        activeRelationPanel === 'patrocinados'
                          ? 'bg-[#FFF0F6] border-[#ec4899] ring-2 ring-pink-200 shadow-xs'
                          : 'bg-[#FFF9FB] border-pink-100 hover:border-[#f472b6] hover:bg-[#FFF5F9]'
                      }`}
                    >
                      <span className="text-[10px] font-mono uppercase text-slate-400 group-hover:text-[#9d174d] font-bold flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#be185d]" />
                          Patrocinados
                        </span>
                        <ChevronRight
                          className={`w-3 h-3 text-[#be185d] transition-transform ${
                            activeRelationPanel === 'patrocinados' ? 'rotate-90' : 'group-hover:translate-x-0.5'
                          }`}
                        />
                      </span>
                      <strong className="text-base font-black font-mono text-[#be185d] block mt-0.5">
                        {selectedModelRelations.effectivePatrocinadosCount}
                      </strong>
                      <span className="text-[9px] font-mono font-bold text-[#be185d] block mt-0.5">
                        {activeRelationPanel === 'patrocinados' ? 'Ocultar lista' : 'Ver patrocinados →'}
                      </span>
                    </button>

                    <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                        Valoración
                      </span>
                      <strong className="text-base font-black font-mono text-amber-600 block mt-0.5">
                        {selectedModel.rating.toFixed(1)} / 5.0
                      </strong>
                    </div>
                  </div>

                  {/* Interactive Followers / Patrocinados Viewer Panel */}
                  {activeRelationPanel && (
                    <div
                      id="panel-model-relations-viewer"
                      className="rounded-2xl border border-pink-200/90 bg-gradient-to-b from-[#FFF5F9] to-white p-4 space-y-3 animate-fade-in"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveRelationPanel('followers');
                              setRelationSearch('');
                            }}
                            className={`custom-bg inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                              activeRelationPanel === 'followers'
                                ? 'pearl-pink-btn'
                                : 'bg-white border border-pink-100 text-slate-600 hover:text-[#831843]'
                            }`}
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Seguidores ({selectedModel.followersCount.toLocaleString('es-ES')})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveRelationPanel('patrocinados');
                              setRelationSearch('');
                            }}
                            className={`custom-bg inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                              activeRelationPanel === 'patrocinados'
                                ? 'pearl-pink-btn'
                                : 'bg-white border border-pink-100 text-slate-600 hover:text-[#831843]'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Patrocinados ({selectedModelRelations.effectivePatrocinadosCount})</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveRelationPanel(null)}
                          className="custom-bg self-end sm:self-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-pink-200 text-[10px] font-bold text-slate-500 hover:text-[#be185d] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Cerrar</span>
                        </button>
                      </div>

                      {/* Quick filter inside followers / patrocinados */}
                      {((activeRelationPanel === 'followers' && selectedModelRelations.followers.length > 0) ||
                        (activeRelationPanel === 'patrocinados' && selectedModelRelations.patrocinados.length > 0)) && (
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={relationSearch}
                            onChange={(e) => setRelationSearch(e.target.value)}
                            placeholder={
                              activeRelationPanel === 'followers'
                                ? `Buscar entre los seguidores de ${selectedModel.name}...`
                                : `Buscar entre los patrocinados de ${selectedModel.name}...`
                            }
                            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-pink-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
                          />
                        </div>
                      )}

                      {filteredRelationList.length === 0 ? (
                        <div className="rounded-2xl bg-white border border-pink-100 p-6 text-center space-y-1">
                          {activeRelationPanel === 'followers' ? (
                            <Users className="w-6 h-6 text-pink-300 mx-auto" />
                          ) : (
                            <Sparkles className="w-6 h-6 text-pink-300 mx-auto" />
                          )}
                          <p className="text-xs font-bold text-slate-700">
                            {relationSearch
                              ? 'Sin resultados para tu búsqueda'
                              : activeRelationPanel === 'followers'
                              ? `${selectedModel.name} aún no tiene seguidores registrados.`
                              : `${selectedModel.name} aún no tiene usuarios patrocinados registrados.`}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {activeRelationPanel === 'patrocinados'
                              ? 'Cuando otros usuarios o modelos se registren con su código de referencia aparecerán aquí.'
                              : 'Los seguidores aparecerán automáticamente al seguir este perfil.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="divide-y divide-pink-100/70 rounded-2xl border border-pink-100 bg-white max-h-64 overflow-y-auto no-scrollbar">
                            {filteredRelationList.map((person) => (
                              <div
                                key={person.id}
                                className="p-2.5 sm:p-3 flex items-center justify-between gap-3 hover:bg-[#FFF9FB] transition"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img
                                    src={person.avatar}
                                    alt={person.name}
                                    className="w-9 h-9 rounded-xl object-cover border border-pink-100 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-extrabold text-slate-900 truncate">
                                        {person.name}
                                      </span>
                                      {person.verified && (
                                        <CheckCircle2 className="w-3 h-3 text-[#be185d] shrink-0" />
                                      )}
                                      <span
                                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold ${
                                          person.role === 'Modelo'
                                            ? 'bg-pink-50 text-[#9d174d]'
                                            : person.role === 'Inversor'
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {person.role}
                                      </span>
                                    </div>
                                    <p className="text-[10px] font-mono text-slate-500 truncate">
                                      @{person.username} • {person.subtitle}
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right shrink-0 flex items-center gap-2">
                                  <div className="font-mono">
                                    {activeRelationPanel === 'patrocinados' && person.commission !== undefined && person.commission > 0 && (
                                      <span className="block text-[10px] font-black text-emerald-700">
                                        +{formatEuro(person.commission)}
                                      </span>
                                    )}
                                    <span className="block text-[9px] text-slate-400">
                                      {formatShortDate(person.date)}
                                    </span>
                                  </div>
                                  {person.linkedModelId && (
                                    <button
                                      type="button"
                                      onClick={() => handleSelectModel(person.linkedModelId!)}
                                      className="custom-bg px-2 py-1 rounded-lg bg-[#FFF5F9] hover:bg-[#FCE7F3] border border-pink-200 text-[10px] font-bold text-[#9d174d] cursor-pointer"
                                    >
                                      Ver ficha
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          {activeRelationPanel === 'followers' &&
                            selectedModel.followersCount > selectedModelRelations.followers.length && (
                              <p className="text-[10px] font-mono text-slate-400 text-right">
                                Mostrando {selectedModelRelations.followers.length} seguidores destacados de{' '}
                                {selectedModel.followersCount.toLocaleString('es-ES')} totales.
                              </p>
                            )}
                          {activeRelationPanel === 'patrocinados' &&
                            selectedModelRelations.effectivePatrocinadosCount >
                              selectedModelRelations.patrocinados.length && (
                              <p className="text-[10px] font-mono text-slate-400 text-right">
                                Mostrando {selectedModelRelations.patrocinados.length} patrocinados recientes de{' '}
                                {selectedModelRelations.effectivePatrocinadosCount} totales.
                              </p>
                            )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Dedicated Container: Proyectos Participados & Saldo Disponible */}
              <div
                id="card-model-projects-and-balance"
                className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono flex items-center gap-1.5">
                    <FolderKanban className="w-3.5 h-3.5" />
                    Proyectos Participados &amp; Saldo de Cuenta
                  </h4>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF5F9] border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                    <UserCheck className="w-3 h-3 text-[#be185d]" />
                    Cuenta {selectedModel.status === 'suspended' ? 'Suspendida' : 'Activa'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Recuadro 1: Proyectos Participados (Clickable -> Opens Model-Only History Modal) */}
                  <button
                    type="button"
                    onClick={() => setShowModelProjectsModal(true)}
                    id="btn-model-proyectos-participados"
                    title="Abrir historial de rondas y proyectos participados (solo modelos)"
                    className="custom-bg p-4 rounded-2xl bg-gradient-to-br from-[#FFF9FB] to-white border border-pink-200/80 hover:border-[#f472b6] hover:bg-[#FFF5F9] hover:-translate-y-0.5 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-2 text-left group"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 group-hover:text-[#9d174d] transition-colors">
                        Proyectos Participados
                      </span>
                      <span className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-[#FCE7F3] group-hover:text-[#be185d] transition-colors">
                        <FolderKanban className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="w-full">
                      <strong className="text-2xl font-black font-mono text-slate-950 block">
                        {selectedModel.projectsParticipatedCount}
                      </strong>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-500 truncate">
                          {selectedModel.projectsParticipatedCount === 0
                            ? 'Sin participación en proyectos todavía'
                            : `${selectedModel.roundsWon} ganados · ${selectedModel.roundsParticipated} en rondas oficiales`}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-[#be185d] shrink-0 group-hover:underline">
                          Ver historial →
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Recuadro 2: Saldo Disponible */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-white border border-emerald-200/80 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-800">
                        Saldo Disponible
                      </span>
                      <span className="p-1.5 rounded-xl bg-emerald-100/80 text-emerald-700">
                        <Wallet className="w-4 h-4" />
                      </span>
                    </div>
                    <div>
                      <strong className="text-2xl font-black font-mono text-emerald-700 block">
                        {formatEuro(selectedModel.balance)}
                      </strong>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Ganancias: {formatEuro(selectedModel.totalEarnings)} • Comisiones:{' '}
                        {formatEuro(selectedModel.totalCommissions)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compact list of projects participated in (when available) */}
                {selectedModel.participatedProjects.length > 0 && (
                  <div className="pt-2 border-t border-pink-100/80 space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                      Detalle de proyectos ({selectedModel.participatedProjects.length})
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto no-scrollbar">
                      {selectedModel.participatedProjects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-2.5 rounded-xl bg-[#FFF9FB] border border-pink-100 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{proj.title}</p>
                            <p className="text-[10px] font-mono text-slate-400 truncate">
                              {proj.roundTitle || (proj.source === 'plataforma' ? 'Proyecto de plataforma' : 'Ronda oficial')}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold shrink-0 ${
                              proj.status === 'Ganador' || proj.status === 'Aprobado'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-pink-50 text-[#9d174d] border border-pink-200'
                            }`}
                          >
                            {proj.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Socials & Rounds Performance Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Social Networks */}
                <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    Redes Sociales &amp; Alcance
                  </h4>
                  {selectedModel.socials &&
                  (selectedModel.socials.instagram ||
                    selectedModel.socials.tiktok ||
                    selectedModel.socials.twitter) ? (
                    <div className="space-y-2 text-xs">
                      {selectedModel.socials.instagram && (
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFF9FB] border border-pink-100">
                          <span className="font-bold text-slate-700">Instagram</span>
                          <div className="text-right font-mono">
                            <span className="text-[#be185d] font-bold block">
                              @{selectedModel.socials.instagram.replace(/^@/, '')}
                            </span>
                            {selectedModel.socials.instagramFollowers && (
                              <span className="text-[10px] text-slate-400">
                                {formatCompactNumber(selectedModel.socials.instagramFollowers)} seguidores
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      {selectedModel.socials.tiktok && (
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFF9FB] border border-pink-100">
                          <span className="font-bold text-slate-700">TikTok</span>
                          <div className="text-right font-mono">
                            <span className="text-slate-800 font-bold block">
                              @{selectedModel.socials.tiktok.replace(/^@/, '')}
                            </span>
                            {selectedModel.socials.tiktokFollowers && (
                              <span className="text-[10px] text-slate-400">
                                {formatCompactNumber(selectedModel.socials.tiktokFollowers)} seguidores
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      {selectedModel.socials.twitter && (
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFF9FB] border border-pink-100">
                          <span className="font-bold text-slate-700">X / Twitter</span>
                          <span className="font-mono text-slate-800 font-bold">
                            @{selectedModel.socials.twitter.replace(/^@/, '')}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 bg-[#FFF9FB] border border-pink-100 rounded-2xl p-4 text-center">
                      Perfil verificado directamente en Fashion Finances (@{selectedModel.username}).
                    </p>
                  )}
                </div>

                {/* Rounds Summary */}
                <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    Participación en Rondas
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
                      <span className="text-[10px] font-mono text-amber-800 font-bold block">Victorias</span>
                      <strong className="text-base font-black font-mono text-amber-700">
                        {selectedModel.roundsWon}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FFF9FB] border border-pink-100">
                      <span className="text-[10px] font-mono text-slate-500 font-bold block">Participadas</span>
                      <strong className="text-base font-black font-mono text-slate-900">
                        {selectedModel.roundsParticipated}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                      <span className="text-[10px] font-mono text-indigo-700 font-bold block">Patrocinadas</span>
                      <strong className="text-base font-black font-mono text-indigo-900">
                        {selectedModel.roundsSponsored}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100">
                      <span className="text-[10px] font-mono text-rose-700 font-bold block">Votos Recibidos</span>
                      <strong className="text-base font-black font-mono text-rose-700">
                        {selectedModel.votesObtained}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Model Gallery (if available) */}
              {selectedModel.photos.length > 0 && (
                <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Portafolio Fotográfico ({selectedModel.photos.length})
                  </h4>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {selectedModel.photos.slice(0, 8).map((url, idx) => (
                      <div
                        key={idx}
                        className="aspect-square rounded-2xl overflow-hidden border border-pink-100 bg-slate-50"
                      >
                        <img
                          src={url}
                          alt={`${selectedModel.name} foto ${idx + 1}`}
                          className="w-full h-full object-cover hover:scale-105 transition duration-300"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chronological Rounds Activity for this Model */}
              {selectedModel.recentRounds.length > 0 && (
                <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#9d174d] font-mono flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    Historial de Rondas del Modelo ({selectedModel.recentRounds.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
                    {selectedModel.recentRounds.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase font-mono ${
                                item.role === 'ganador'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300/70'
                                  : item.role === 'patrocinador'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.role === 'ganador'
                                ? '🏆 Ganador'
                                : item.role === 'patrocinador'
                                ? '👑 Patrocinador'
                                : 'Participante'}
                            </span>
                            <strong className="text-slate-900">
                              {item.roundTitle} · #{item.editionNumber}
                            </strong>
                          </div>
                          {item.projectTitle && (
                            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                              Proyecto: {item.projectTitle}
                              {item.votes !== undefined ? ` • ${item.votes} votos` : ''}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0 font-mono">
                          {item.prize !== undefined && item.prize > 0 && (
                            <span className="text-emerald-700 font-black block text-xs">
                              <Coins className="w-3 h-3 inline mr-1" />+{formatEuro(item.prize)}
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {formatShortDate(item.date)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>

      {/* Model-Only Projects & Rounds History Modal (triggered from Proyectos Participados) */}
      <AdminModelProjectsModal
        isOpen={showModelProjectsModal}
        selectedModelName={selectedModel?.name}
        selectedModelUsername={selectedModel?.username}
        models={models}
        adminUsers={adminUsers}
        sessions={sessions}
        roundHistory={roundHistory}
        isLoading={isLoading}
        onRefresh={onRefresh}
        onClose={() => setShowModelProjectsModal(false)}
      />
    </div>
  );
};

export default AdminRegisteredModelsPage;
