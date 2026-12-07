import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { pushAppNotification } from './NotificationCenterModal';
import { clearAllContestParticipationStorage } from '../utils/roundsDatabase';
import { 
  BALMAIN_LOGO_DATA_URL, 
  CHANEL_LOGO_DATA_URL, 
  DIOR_LOGO_DATA_URL, 
  GUCCI_LOGO_DATA_URL, 
  PRADA_LOGO_DATA_URL, 
  YSL_LOGO_DATA_URL, 
  COUTURE_ELITE_LOGO_DATA_URL,
  VICTORIAS_SECRET_LOGO_DATA_URL,
  LOREAL_LOGO_DATA_URL,
  CAROLINA_HERRERA_LOGO_DATA_URL,
  RICHEMONT_LOGO_DATA_URL,
  VERSACE_LOGO_DATA_URL,
  BALENCIAGA_LOGO_DATA_URL,
  LOUIS_VUITTON_LOGO_DATA_URL,
  HERMES_LOGO_DATA_URL
} from '../utils/brandLogos';
import Top1ModelDonationCard from './Top1ModelDonationCard';
import {
  resolveProjectVideoUrl,
  getCachedProjectVideoUrl
} from '../utils/projectVideoStorage';
import { 
  Check, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  Crown, 
  Trophy, 
  Users, 
  Terminal, 
  Wallet, 
  ShieldCheck,
  FileText,
  Layers,
  Coins,
  Briefcase,
  Mail,
  Phone,
  ExternalLink,
  Calendar,
  TrendingUp,
  UploadCloud,
  User,
  Info,
  Gift,
  Heart,
  Sparkles,
  DollarSign,
  Send,
  Star,
  Award,
  Flame,
  CheckCircle2,
  Tag,
  CreditCard,
  Camera,
  Video
} from 'lucide-react';

const DossierDiamondIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <img
    src="/assets/aistudio/diamond_transparent.webp"
    alt=""
    aria-hidden="true"
    className={`${className} object-contain inline-block shrink-0 drop-shadow-xs select-none pointer-events-none`}
    draggable={false}
  />
);

const DossierResolvedVideo = ({ src }: { src: string }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => getCachedProjectVideoUrl(src));

  useEffect(() => {
    let active = true;
    resolveProjectVideoUrl(src).then((url) => {
      if (active) setResolvedSrc(url);
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-400 text-xs">
        Cargando vídeo...
      </div>
    );
  }

  return (
    <video
      src={resolvedSrc}
      controls
      playsInline
      preload="metadata"
      className="w-full h-full object-contain bg-black"
    />
  );
};

interface Participant {
  userId: string;
  name: string;
  avatar: string;
  hasVoted: boolean;
  votesReceived: number;
  projectId: string;
}

interface UserProject {
  id: string;
  userId: string;
  images: string[];
}

interface ModelProfile {
  id: string;
  name: string;
  username: string;
  avatar: string;
  bio?: string;
  patrocinadorId?: string;
  photos?: string[];
  selectedWinnerPhotos?: string[];
}

interface SessionResultsPodiumProps {
  completedSessionToDisplay: {
    id: string;
    reference?: string;
    roundNumber?: number;
    roundInstanceKey?: string;
    entryFee?: number;
    poolTotal?: number;
    title: string;
    winners?: string[];
    participants: Participant[];
  };
  userProfile: {
    id: string;
    name: string;
    username?: string;
    avatar?: string;
    patrocinadorId?: string;
    balance: number;
  };
  userProjects: UserProject[];
  models?: ModelProfile[];
  onSelectModel?: (model: ModelProfile) => void;
  onNavigateToTab?: (tabId: string, storeId?: string) => void;
  setCompletedSessionToDisplay: (session: any | null) => void;
  setSimulationLogs?: (logs: any[]) => void;
  setIsCastingPublished?: (pub: boolean) => void;
  isCastingPublished?: boolean;
  pool?: number;
  prizePerWinner?: number;
  isTie?: boolean;
  winnersToDisplay?: Participant[];
  maxVotes?: number;
  onFinishParticipationSession?: () => void;
}

const WinnerProjectSlider = ({ images }: { images: string[] }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  // Automatically reset the active index when the images array changes (i.e. different winner selected)
  React.useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  if (!images || images.length === 0) return null;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="w-full max-w-xl sm:max-w-2xl mx-auto bg-white border border-pink-200 rounded-2xl p-4 sm:p-5 flex flex-col space-y-3 relative shadow-md">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span className="text-xs font-bold uppercase text-slate-800 font-sans tracking-tight">
            Colección de Alta Costura del Proyecto Ganador
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-600 font-bold bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-full">
          {activeIndex + 1} de {images.length}
        </span>
      </div>
      
      {/* Single Large Image Slider with Left and Right Arrows */}
      <div className="relative w-full group select-none">
        <div className="relative w-full h-72 sm:h-96 md:h-[400px] rounded-2xl overflow-hidden border border-slate-100 bg-slate-900 shadow-sm">
          <img 
            key={activeIndex}
            src={images[activeIndex]} 
            alt={`Proyecto Imagen de Alta Costura ${activeIndex + 1}`} 
            className="w-full h-full object-cover transition-opacity duration-300"
            referrerPolicy="no-referrer"
          />

          {/* Bottom gradient overlay with current image index badge */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent p-3 sm:p-4 flex items-center justify-between pointer-events-none">
            <span className="text-white text-xs font-semibold drop-shadow-sm font-sans">
              Vista #{activeIndex + 1} • Alta Costura
            </span>
            <div className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-mono px-2.5 py-1 rounded-full font-bold">
              {activeIndex + 1} / {images.length}
            </div>
          </div>
        </div>
        
        {/* Navigation Arrows: Left and Right */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-lg border border-pink-150 flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all z-20"
              title="Ver imagen anterior"
            >
              <ChevronLeft className="w-5 h-5 text-rose-600" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-lg border border-pink-150 flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all z-20"
              title="Ver siguiente imagen"
            >
              <ChevronRight className="w-5 h-5 text-rose-600" />
            </button>
          </>
        )}
      </div>

      {/* Pagination indicators / thumbnails */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-2 pt-1">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(idx);
              }}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === activeIndex
                  ? 'w-7 bg-rose-500 shadow-2xs'
                  : 'w-2 bg-slate-200 hover:bg-slate-300'
              }`}
              title={`Ir a imagen ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const PRESET_SPONSOR_BRANDS: Record<string, {
  name: string;
  amount: number;
  logoUrl: string;
  sector: string;
  storeId: string;
  hasExclusivity: boolean;
  proposalDescription: string;
  pedestalTitle: string;
}> = {
  balmain: {
    name: 'BALMAIN PARIS',
    amount: 15000,
    logoUrl: BALMAIN_LOGO_DATA_URL,
    sector: 'CALZADO DE PASARELA Y LUJO 👠',
    storeId: 'balmain_paris_paloma',
    hasExclusivity: true,
    proposalDescription: 'Contrato de exclusividad para patrocinio de calzado de pasarela y lujo en la gala de resultados finales.',
    pedestalTitle: 'PATROCINADOR EXCLUSIVO GALA 👑'
  },
  balmain_paris_paloma: {
    name: 'BALMAIN PARIS',
    amount: 15000,
    logoUrl: BALMAIN_LOGO_DATA_URL,
    sector: 'CALZADO DE PASARELA Y LUJO 👠',
    storeId: 'balmain_paris_paloma',
    hasExclusivity: true,
    proposalDescription: 'Contrato de exclusividad para patrocinio de calzado de pasarela y lujo en la gala de resultados finales.',
    pedestalTitle: 'PATROCINADOR EXCLUSIVO GALA 👑'
  },
  victorias_secret: {
    name: "VICTORIA'S SECRET SPAIN",
    amount: 25000,
    logoUrl: VICTORIAS_SECRET_LOGO_DATA_URL,
    sector: 'PÓDIUM LOGO OFICIAL & GALA VERANO 🌸',
    storeId: 'victorias_secret_spain',
    hasExclusivity: true,
    proposalDescription: 'Patrocinador oficial de alas y vestuario exclusivo de gala con contrato de embajadora internacional.',
    pedestalTitle: 'PATROCINADOR DIAMANTE VS 🌸'
  },
  victorias_secret_spain: {
    name: "VICTORIA'S SECRET SPAIN",
    amount: 25000,
    logoUrl: VICTORIAS_SECRET_LOGO_DATA_URL,
    sector: 'PÓDIUM LOGO OFICIAL & GALA VERANO 🌸',
    storeId: 'victorias_secret_spain',
    hasExclusivity: true,
    proposalDescription: 'Patrocinador oficial de alas y vestuario exclusivo de gala con contrato de embajadora internacional.',
    pedestalTitle: 'PATROCINADOR DIAMANTE VS 🌸'
  },
  loreal: {
    name: "L'ORÉAL GROUP",
    amount: 18000,
    logoUrl: LOREAL_LOGO_DATA_URL,
    sector: 'CASTING LIVE PRODUCT ADS - MAQUILLAJE 💄',
    storeId: 'loreal_group',
    hasExclusivity: true,
    proposalDescription: 'Campaña publicitaria y patrocinio oficial en productos cosméticos de pasarela y televisión.',
    pedestalTitle: 'SPONSOR OFICIAL DE MAQUILLAJE 💄'
  },
  loreal_group: {
    name: "L'ORÉAL GROUP",
    amount: 18000,
    logoUrl: LOREAL_LOGO_DATA_URL,
    sector: 'CASTING LIVE PRODUCT ADS - MAQUILLAJE 💄',
    storeId: 'loreal_group',
    hasExclusivity: true,
    proposalDescription: 'Campaña publicitaria y patrocinio oficial en productos cosméticos de pasarela y televisión.',
    pedestalTitle: 'SPONSOR OFICIAL DE MAQUILLAJE 💄'
  },
  carolina_herrera: {
    name: 'CAROLINA HERRERA ESPAÑA',
    amount: 21000,
    logoUrl: CAROLINA_HERRERA_LOGO_DATA_URL,
    sector: 'SPONSOR DE PASARELA DE ALTA COSTURA 👑',
    storeId: 'carolina_herrera_spain',
    hasExclusivity: true,
    proposalDescription: 'Contrato de exclusividad en vestidos de noche y perfumería selecta para la gala de coronación.',
    pedestalTitle: 'PATROCINADOR SUPREMO ALTA COSTURA 👑'
  },
  carolina_herrera_spain: {
    name: 'CAROLINA HERRERA ESPAÑA',
    amount: 21000,
    logoUrl: CAROLINA_HERRERA_LOGO_DATA_URL,
    sector: 'SPONSOR DE PASARELA DE ALTA COSTURA 👑',
    storeId: 'carolina_herrera_spain',
    hasExclusivity: true,
    proposalDescription: 'Contrato de exclusividad en vestidos de noche y perfumería selecta para la gala de coronación.',
    pedestalTitle: 'PATROCINADOR SUPREMO ALTA COSTURA 👑'
  },
  richemont: {
    name: 'RICHEMONT LUXURY',
    amount: 24000,
    logoUrl: RICHEMONT_LOGO_DATA_URL,
    sector: 'RELOJERÍA DE LUJO SUIZA 🇨🇭',
    storeId: 'richemont_boutique',
    hasExclusivity: true,
    proposalDescription: 'Patrocinio en alta relojería y joyería de precisión para desfiles y eventos de gala.',
    pedestalTitle: 'PATROCINADOR DE ALTA RELOJERÍA ⌚'
  },
  richemont_boutique: {
    name: 'RICHEMONT LUXURY',
    amount: 24000,
    logoUrl: RICHEMONT_LOGO_DATA_URL,
    sector: 'RELOJERÍA DE LUJO SUIZA 🇨🇭',
    storeId: 'richemont_boutique',
    hasExclusivity: true,
    proposalDescription: 'Patrocinio en alta relojería y joyería de precisión para desfiles y eventos de gala.',
    pedestalTitle: 'PATROCINADOR DE ALTA RELOJERÍA ⌚'
  },
  gucci: {
    name: 'GUCCI FIRENZE',
    amount: 16000,
    logoUrl: GUCCI_LOGO_DATA_URL,
    sector: 'ACCESORIOS Y MODA DE VANGUARDIA 👜',
    storeId: 'gucci_firenze_atelier',
    hasExclusivity: true,
    proposalDescription: 'Alianza de patrocinio estratégico en accesorios icónicos, bolsos de autor y calzado vanguardista.',
    pedestalTitle: 'PATROCINADOR DE VANGUARDIA 🏆'
  },
  gucci_firenze_atelier: {
    name: 'GUCCI FIRENZE',
    amount: 16000,
    logoUrl: GUCCI_LOGO_DATA_URL,
    sector: 'ACCESORIOS Y MODA DE VANGUARDIA 👜',
    storeId: 'gucci_firenze_atelier',
    hasExclusivity: true,
    proposalDescription: 'Alianza de patrocinio estratégico en accesorios icónicos, bolsos de autor y calzado vanguardista.',
    pedestalTitle: 'PATROCINADOR DE VANGUARDIA 🏆'
  },
  versace: {
    name: 'VERSACE MILANO',
    amount: 20000,
    logoUrl: VERSACE_LOGO_DATA_URL,
    sector: 'PASARELA MEDUSA & GLAMOUR 👑',
    storeId: 'versace',
    hasExclusivity: true,
    proposalDescription: 'Acuerdo de patrocinio oficial en alta costura italiana, estampados barrocos y vestidos de alfombra roja.',
    pedestalTitle: 'PATROCINADOR MEDUSA GLAMOUR ✨'
  },
  balenciaga: {
    name: 'BALENCIAGA RUNWAY',
    amount: 19000,
    logoUrl: BALENCIAGA_LOGO_DATA_URL,
    sector: 'VANGUARDIA & MODA URBANA DE LUJO 🖤',
    storeId: 'balenciaga',
    hasExclusivity: true,
    proposalDescription: 'Línea de patrocinio en siluetas futuristas, calzado de pasarela y diseño disruptivo contemporáneo.',
    pedestalTitle: 'SPONSOR VANGUARDIA DE LUJO 🖤'
  },
  louis_vuitton: {
    name: 'LOUIS VUITTON MAISON',
    amount: 26000,
    logoUrl: LOUIS_VUITTON_LOGO_DATA_URL,
    sector: 'MARROQUINERÍA Y MONOGRAMA 🇫🇷',
    storeId: 'louis_vuitton',
    hasExclusivity: true,
    proposalDescription: 'Contrato de patrocinio global en marroquinería de lujo, equipaje de autor y prêt-à-porter de prestigio.',
    pedestalTitle: 'SPONSOR GLOBAL MONOGRAMA ⚜️'
  },
  ysl: {
    name: 'SAINT LAURENT PARIS',
    amount: 17500,
    logoUrl: YSL_LOGO_DATA_URL,
    sector: 'ELEGANCIA NOCTURNA Y FRAGANCIAS 🖤',
    storeId: 'ysl_paris_official',
    hasExclusivity: true,
    proposalDescription: 'Línea de patrocinio en prêt-à-porter de lujo y sastrería nocturna de alta gama.',
    pedestalTitle: 'PATROCINADOR DE LUJO NOCTURNO 🌙'
  },
  hermes: {
    name: 'HERMÈS PARIS',
    amount: 28000,
    logoUrl: HERMES_LOGO_DATA_URL,
    sector: 'CUERO ARTESANAL & CARRÉS DE SEDA 🐎',
    storeId: 'hermes',
    hasExclusivity: true,
    proposalDescription: 'Patrocinio artesanal exclusivo en marroquinería de herencia, pañuelos de seda y accesorios de alta artesanía.',
    pedestalTitle: 'SPONSOR PRESTIGIO ARTESANAL 🐎'
  },
  couture_elite: {
    name: 'COUTURE ELITE BOUTIQUE',
    amount: 23000,
    logoUrl: COUTURE_ELITE_LOGO_DATA_URL,
    sector: 'PÓDIUM PASARELA VIP & ALAS DE ORO 💎',
    storeId: 'couture_elite',
    hasExclusivity: true,
    proposalDescription: 'Patrocinio premier en pasarelas VIP internacionales y colecciones cápsula de edición limitada.',
    pedestalTitle: 'SPONSOR OFICIAL COUTURE ELITE 💎'
  },
  chanel: {
    name: 'CHANEL PARIS',
    amount: 22000,
    logoUrl: CHANEL_LOGO_DATA_URL,
    sector: 'ALTA COSTURA Y ALTA PERFUMERÍA ✨',
    storeId: 'chanel_paris_official',
    hasExclusivity: true,
    proposalDescription: 'Patrocinio premier en fragancias de autor, marroquinería y vestidos de gala para pasarelas internacionales.',
    pedestalTitle: 'SPONSOR DIAMANTE DE ALTA COSTURA 💎'
  },
  dior: {
    name: 'DIOR PARIS',
    amount: 18500,
    logoUrl: DIOR_LOGO_DATA_URL,
    sector: 'SASTRERÍA Y MARROQUINERÍA SUPREMA 👑',
    storeId: 'dior_couture_elite',
    hasExclusivity: true,
    proposalDescription: 'Acuerdo de patrocinio oficial para vestuario exclusivo, desfiles prêt-à-porter y joyería fina.',
    pedestalTitle: 'PATROCINADOR OFICIAL DE PASARELA 🌟'
  },
  prada: {
    name: 'PRADA MILANO',
    amount: 20000,
    logoUrl: PRADA_LOGO_DATA_URL,
    sector: 'PRÊT-À-PORTER & DISEÑO EDITORIAL 👗',
    storeId: 'prada_milano_fashion',
    hasExclusivity: true,
    proposalDescription: 'Contrato de mecenazgo editorial para colecciones de diseño contemporáneo y líneas ecológicas.',
    pedestalTitle: 'SPONSOR EDITORIAL DE PRESTIGIO ⚜️'
  }
};

const presetProjects: Record<string, any> = {
  'alessandra ambrosio': {
    title: "Atelier Ambrosio: Haute Couture Éco-Responsable",
    category: "Alta Costura & Diseño",
    descriptionShort: "Colección de vestidos de gala biodegradables confeccionados a partir de hilos de seda orgánica y tinturas botánicas.",
    descriptionLong: "Atelier Ambrosio redefine el lujo textil mediante un modelo de alta costura circular certificado bajo estándares GOTS. Cada vestido se esculpe y tiñe a mano utilizando compuestos florales silvestres locales y un empaque de biopolímero 100% hidro-soluble, reduciendo de forma drástica la contaminación textil e impulsando la artesanía local.",
    budget: 15000,
    fundingGoal: 20000,
    objective: "Confeccionar y presentar la primera línea cápsula en la semana de la alta costura de París, promoviendo vestidos de gala ecológicos de impacto cero de carbono.",
    fundUsage: "70% compra de insumos textiles orgánicos certificados y remuneración del personal de taller local, 20% relaciones públicas y marketing digital, 10% distribución sostenible de empaque.",
    timeline: "Fase 1: Curaduría de fibras y tintado ecológico. Fase 2: Patronaje y sastrería de gala a mano. Fase 3: Desfile oficial y pre-ventas editoriales.",
    contactEmail: "atelier.ambrosio@fashionfinances.net",
    contactPhone: "+33 6 4531 2901",
    budgetBreakdown: "Materiales Orgánicos Certificados (Seda GOTS): 5.500€\nTaller de Confección & Remuneración Ética: 5.000€\nFotografías Editoriales y Casting: 2.500€\nPrensa y Posicionamiento Digital: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "",
    documentationUrl: "",
    team: [{ name: "Alessandra Ambrosio", role: "Diseñadora Principal y Fundadora", experience: "8 años en alta costura", bio: "Graduada de la Chambre Syndicale de la Couture Parisienne. Apasionada del residuo cero." }],
    images: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'isabella dubois': {
    title: "Atelier Dubois: Haute Couture Éco-Responsable",
    category: "Alta Costura & Diseño",
    descriptionShort: "Colección de vestidos de gala biodegradables confeccionados a partir de hilos de seda orgánica y tinturas botánicas.",
    descriptionLong: "Atelier Dubois redefine el lujo textil mediante un modelo de alta costura circular certificado bajo estándares GOTS. Cada vestido se esculpe y tiñe a mano utilizando compuestos florales silvestres locales y un empaque de biopolímero 100% hidro-soluble, reduciendo de forma drástica la contaminación textil e impulsando la artesanía local francesa.",
    budget: 15000,
    fundingGoal: 20000,
    objective: "Confeccionar y presentar la primera línea cápsula en la semana de la alta costura de París, promoviendo vestidos de gala ecológicos de impacto cero de carbono.",
    fundUsage: "70% compra de insumos textiles orgánicos certificados y remuneración del personal de taller local, 20% relaciones públicas y marketing digital, 10% distribución sostenible de empaque.",
    timeline: "Fase 1: Curaduría de fibras y tintado ecológico. Fase 2: Patronaje y sastrería de gala a mano. Fase 3: Desfile oficial y pre-ventas editoriales.",
    contactEmail: "atelier.dubois@fashionfinances.net",
    contactPhone: "+33 6 4531 2901",
    budgetBreakdown: "Materiales Orgánicos Certificados (Seda GOTS): 5.500€\nTaller de Confección & Remuneración Ética: 5.000€\nFotografías Editoriales y Casting: 2.500€\nPrensa y Posicionamiento Digital: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "",
    documentationUrl: "",
    team: [{ name: "Isabella Dubois", role: "Diseñadora Principal y Fundadora", experience: "8 años en alta costura", bio: "Graduada de la Chambre Syndicale de la Couture Parisienne. Apasionada del residuo cero." }],
    images: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-isabella': {
    title: "Atelier Ambrosio: Haute Couture Éco-Responsable",
    category: "Alta Costura & Diseño",
    descriptionShort: "Colección de vestidos de gala biodegradables confeccionados a partir de hilos de seda orgánica y tinturas botánicas.",
    descriptionLong: "Redefine el lujo textil mediante un modelo de alta costura circular certificado bajo estándares GOTS. Cada vestido se esculpe y tiñe a mano utilizando compuestos florales silvestres locales y un empaque de biopolímero 100% hidro-soluble.",
    budget: 15000,
    fundingGoal: 20000,
    objective: "Confeccionar y presentar la primera línea cápsula en la semana de la alta costura de París, promoviendo vestidos de gala ecológicos.",
    fundUsage: "70% compra de insumos textiles orgánicos certificados y remuneración ética, 20% marketing digital y prensa, 10% distribución sostenible.",
    timeline: "Fase 1: Curaduría de fibras. Fase 2: Patronaje y sastrería a mano. Fase 3: Desfile oficial.",
    contactEmail: "atelier.ambrosio@fashionfinances.net",
    contactPhone: "+33 6 4531 2901",
    budgetBreakdown: "Materiales Orgánicos Certificados: 5.500€\nTaller de Confección: 5.000€\nFotografías y Casting: 2.500€\nPrensa: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "",
    documentationUrl: "",
    team: [{ name: "Alessandra Ambrosio", role: "Diseñadora Principal", experience: "8 años en alta costura", bio: "Especialista en sostenibilidad y vestidos de gala residuo cero." }],
    images: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'candice swanepoel': {
    title: "Milano Vintage Denim: Upcycling de Lujo",
    category: "Upcycling & Sostenibilidad",
    descriptionShort: "Reestructuración artesanal y customización de mezclilla retro clásica de archivo en la región de Lombardía.",
    descriptionLong: "Bajo la consigna de residuo cero, Milano Vintage Denim adquiere vaqueros de archivo clásicos de algodón puro y los desensambla a mano en la capital de la moda para construir chaquetas elegantes y corsés vanguardistas de edición ultra-limitada.",
    budget: 8500,
    fundingGoal: 11000,
    objective: "Montar un taller modelo de upcycling colaborativo en Milán y lanzar la plataforma de comercio electrónico internacional.",
    fundUsage: "45% abastecimiento y curaduría de inventario denim clásico, 40% sastrería artesanal fina, 15% producción de portafolio e-commerce.",
    timeline: "Paso 1: Adquisición selectiva de mezclilla. Paso 2: Diseño estructural en panel. Paso 3: Lanzamiento piloto online.",
    contactEmail: "candice.swanepoel.denim@fashionfinances.net",
    contactPhone: "+39 02 4432 9901",
    budgetBreakdown: "Inventario Vaquero de Archivo: 3.500€\nManufactura en Sastrería de Milán: 3.000€\nPlataforma E-commerce & Pasarela: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Proyecto_Upcycling_Indigo.pdf",
    documentationUrl: "#",
    team: [{ name: "Candice Swanepoel", role: "Directora Creativa", experience: "6 años especializada en mezclilla", bio: "Pionera del supra-reciclaje y preservación textil." }],
    images: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1550614000-4895a10e1bfd?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'sophia loren': {
    title: "Milano Vintage Denim: Upcycling de Lujo",
    category: "Upcycling & Sostenibilidad",
    descriptionShort: "Reestructuración artesanal y customización de mezclilla retro clásica de archivo en la región de Lombardía.",
    descriptionLong: "Bajo la consigna de residuo cero, Milano Vintage Denim adquiere vaqueros de archivo clásicos de algodón puro y los desensambla a mano en la capital de la moda para construir chaquetas elegantes y corsés vanguardistas de edición ultra-limitada.",
    budget: 8500,
    fundingGoal: 11000,
    objective: "Montar un taller modelo de upcycling colaborativo en Milán y lanzar la plataforma de comercio electrónico internacional.",
    fundUsage: "45% abastecimiento y curaduría de inventario denim clásico de alta calidad, 40% sastrería artesanal fina, 15% producción de portafolio conceptual e-commerce.",
    timeline: "Paso 1: Adquisición selectiva de mezclilla GOTS clásica. Paso 2: Diseño estructural en panel. Paso 3: Lanzamiento piloto online.",
    contactEmail: "sophia.loren.vintage@fashionfinances.net",
    contactPhone: "+39 02 4432 9901",
    budgetBreakdown: "Inventario Vaquero de Archivo Seleccionado: 3.500€\nManufactura en Sastrería de Milán: 3.000€\nPlataforma de E-commerce & Pasarela Segura: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Proyecto_Upcycling_Indigo.pdf",
    documentationUrl: "#",
    team: [{ name: "Sophia Loren", role: "Directora Creativa", experience: "6 años especializada en mezclilla", bio: "Pionera del supra-reciclaje italiano y preservación textil." }],
    images: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1550614000-4895a10e1bfd?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-sophia': {
    title: "Milano Vintage Denim: Upcycling de Lujo",
    category: "Upcycling & Sostenibilidad",
    descriptionShort: "Reestructuración artesanal y customización de mezclilla retro clásica de archivo en la región de Lombardía.",
    descriptionLong: "Bajo la consigna de residuo cero, adquiere vaqueros de archivo clásicos de algodón puro para construir chaquetas elegantes y corsés vanguardistas de edición ultra-limitada.",
    budget: 8500,
    fundingGoal: 11000,
    objective: "Montar un taller modelo de upcycling colaborativo en Milán y lanzar la plataforma de comercio electrónico.",
    fundUsage: "45% abastecimiento denim clásico, 40% sastrería artesanal fina, 15% producción e-commerce.",
    timeline: "Paso 1: Adquisición selectiva. Paso 2: Diseño estructural. Paso 3: Lanzamiento online.",
    contactEmail: "candice.swanepoel.denim@fashionfinances.net",
    contactPhone: "+39 02 4432 9901",
    budgetBreakdown: "Inventario Vaquero: 3.500€\nManufactura en Sastrería: 3.000€\nPlataforma E-commerce: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Proyecto_Upcycling_Indigo.pdf",
    documentationUrl: "#",
    team: [{ name: "Candice Swanepoel", role: "Directora Creativa", experience: "6 años especializada en mezclilla", bio: "Pionera del supra-reciclaje." }],
    images: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1550614000-4895a10e1bfd?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'marcus sterling': {
    title: "Sartorial Aero-Weave: Trajes Inteligentes",
    category: "Sastrería Tecnológica",
    descriptionShort: "Trajes premium termo-regulados y repelentes a manchas confeccionados con compuestos de cáñamo.",
    descriptionLong: "Elegancia masculina sin precedentes adaptada al clima urbano. Aero-Weave desarrolla sastrería formal de lujo utilizando una trama ecológica que difunde la temperatura corporal óptima y resiste vertidos hídricos sin emplear agentes plásticos.",
    budget: 25000,
    fundingGoal: 30000,
    objective: "Perfeccionar el algoritmo de escaneo digital 3D móvil a medida para entregas automatizadas en 72 horas.",
    fundUsage: "60% adquisición de textiles inteligentes eco-responsables, 25% desarrollo del software móvil, 15% transporte.",
    timeline: "Lanzamiento 1: Ensayo en taller. Lanzamiento 2: Integración app. Lanzamiento 3: Campaña de fidelización.",
    contactEmail: "marcus.sterling@aeroweave.com",
    contactPhone: "+44 20 7946 0192",
    budgetBreakdown: "Patentes de Tela Bioclimática: 15.000€\nTallaje Computarizado 3D: 6.000€\nCampañas de Prensa & RRPP: 4.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Sartorial_Aero_Proposal_v3.pdf",
    documentationUrl: "#",
    team: [{ name: "Marcus Sterling", role: "CEO & Ingeniero", experience: "10 años en tecnología textil", bio: "Investigador especialista en hilaturas sostenibles." }],
    images: [
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-marcus': {
    title: "Sartorial Aero-Weave: Trajes Inteligentes",
    category: "Sastrería Tecnológica",
    descriptionShort: "Trajes premium termo-regulados y repelentes a manchas confeccionados con compuestos de cáñamo.",
    descriptionLong: "Elegancia masculina sin precedentes adaptada al clima urbano. Aero-Weave desarrolla sastrería formal de lujo utilizando una trama ecológica que difunde la temperatura corporal óptima.",
    budget: 25000,
    fundingGoal: 30000,
    objective: "Perfeccionar el algoritmo de escaneo digital 3D móvil a medida para entregas automatizadas en 72 horas.",
    fundUsage: "60% adquisición de textiles inteligentes, 25% software móvil, 15% transporte.",
    timeline: "Fase 1: Taller y beta. Fase 2: App móvil. Fase 3: Fidelización.",
    contactEmail: "marcus.sterling@aeroweave.com",
    contactPhone: "+44 20 7946 0192",
    budgetBreakdown: "Patentes de Tela Bioclimática: 15.000€\nTallaje 3D: 6.000€\nPrensa y RRPP: 4.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Sartorial_Aero_Proposal_v3.pdf",
    documentationUrl: "#",
    team: [{ name: "Marcus Sterling", role: "CEO & Ingeniero", experience: "10 años en tecnología textil", bio: "Investigador especialista en hilaturas sostenibles." }],
    images: [
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'alexander vance': {
    title: "Vance Executive Sastrería & Relojería",
    category: "Sastrería & Alta Relojería",
    descriptionShort: "Colección exclusiva de trajes a medida y cronógrafos suizos para inversores de alta costura.",
    descriptionLong: "Elegancia masculina sin precedentes adaptada al entorno financiero y eventos de gala. Alexander Vance desarrolla sastrería formal de lujo combinando paños italianos de lana virgen con acabados repelentes y cronógrafos de precisión.",
    budget: 35000,
    fundingGoal: 40000,
    objective: "Perfeccionar la línea de trajes bespoke y consolidar alianzas con casas de alta relojería suiza.",
    fundUsage: "60% adquisición de textiles de lana virgen italiana, 25% acabados de precisión, 15% transporte y showroom.",
    timeline: "Fase 1: Taller y patronaje. Fase 2: Pasarela Milano. Fase 3: Showroom privado.",
    contactEmail: "alexander.vance@vancestyle.com",
    contactPhone: "+34 91 789 2201",
    budgetBreakdown: "Lanas Italianas & Sedas: 21.000€\nPatronaje y Corte Bespoke: 9.000€\nShowroom Milano: 5.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Alexander_Vance_Executive_v1.pdf",
    documentationUrl: "#",
    team: [{ name: "Alexander Vance", role: "CEO & Embajador de Estilo", experience: "12 años en alta costura masculina", bio: "Modelo internacional y consultor de sastrería ejecutiva." }],
    images: [
      "/assets/aistudio/tarjeta_alexander_vance.png",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-alexander': {
    title: "Vance Executive Sastrería & Relojería",
    category: "Sastrería & Alta Relojería",
    descriptionShort: "Colección exclusiva de trajes a medida y cronógrafos suizos para inversores de alta costura.",
    descriptionLong: "Elegancia masculina sin precedentes adaptada al entorno financiero y eventos de gala.",
    budget: 35000,
    fundingGoal: 40000,
    objective: "Perfeccionar la línea de trajes bespoke y consolidar alianzas con casas de alta relojería suiza.",
    fundUsage: "60% textiles, 25% patronaje, 15% showroom.",
    timeline: "Fase 1: Taller. Fase 2: Milano. Fase 3: Showroom.",
    contactEmail: "alexander.vance@vancestyle.com",
    contactPhone: "+34 91 789 2201",
    budgetBreakdown: "Lanas & Sedas: 21.000€\nPatronaje Bespoke: 9.000€\nShowroom: 5.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Alexander_Vance_Executive_v1.pdf",
    documentationUrl: "#",
    team: [{ name: "Alexander Vance", role: "CEO & Embajador de Estilo", experience: "12 años en alta costura masculina", bio: "Modelo internacional y consultor de sastrería ejecutiva." }],
    images: [
      "/assets/aistudio/tarjeta_alexander_vance.png",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'clara mendez': {
    title: "Mendez Silk Flora: Alta Costura Botánica",
    category: "Alta Costura & Seda",
    descriptionShort: "Prendas etéreas de seda natural hiladas a mano con estampados botánicos de flor prensada.",
    descriptionLong: "Mendez Silk Flora combina la riqueza textil artesanal con el prensado de flores naturales sobre sedas puras y crepés de máxima ligereza, creando piezas de gala irrepetibles con fragancias botánicas sutiles.",
    budget: 9500,
    fundingGoal: 14000,
    objective: "Lanzar la primera pasarela de vestidos con tinturas orgánicas prensadas y consolidar venta privada.",
    fundUsage: "50% sedas naturales de hilado manual, 30% taller de estampación botánica, 20% catálogo editorial.",
    timeline: "Fase 1: Recolección y tintado. Fase 2: Modelaje sobre maniquí. Fase 3: Venta exclusiva.",
    contactEmail: "clara.mendez@mendezcouture.es",
    contactPhone: "+34 91 555 8822",
    budgetBreakdown: "Sedas Puras y Crepés: 4.500€\nTaller de Prensado Botánico: 3.000€\nCatálogo Editorial: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Mendez_Flora_Dossier.pdf",
    documentationUrl: "#",
    team: [{ name: "Clara Mendez", role: "Diseñadora de Alta Costura", experience: "7 años en sastrería botánica", bio: "Artesana de sedas naturales y extractos florales." }],
    images: [
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-clara': {
    title: "Mendez Silk Flora: Alta Costura Botánica",
    category: "Alta Costura & Seda",
    descriptionShort: "Prendas etéreas de seda natural hiladas a mano con estampados botánicos de flor prensada.",
    descriptionLong: "Mendez Silk Flora combina la riqueza textil artesanal con el prensado de flores naturales sobre sedas puras y crepés de máxima ligereza.",
    budget: 9500,
    fundingGoal: 14000,
    objective: "Lanzar la primera pasarela de vestidos con tinturas orgánicas prensadas y consolidar venta privada.",
    fundUsage: "50% sedas naturales, 30% taller de estampación botánica, 20% catálogo editorial.",
    timeline: "Fase 1: Tintado floral. Fase 2: Modelaje en maniquí. Fase 3: Gala privada.",
    contactEmail: "clara.mendez@mendezcouture.es",
    contactPhone: "+34 91 555 8822",
    budgetBreakdown: "Sedas Puras: 4.500€\nTaller Botánico: 3.000€\nCatálogo Editorial: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Mendez_Flora_Dossier.pdf",
    documentationUrl: "#",
    team: [{ name: "Clara Mendez", role: "Diseñadora", experience: "7 años en alta costura", bio: "Artesana de sedas botánicas." }],
    images: [
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'liam alvarez': {
    title: "Myco-Sneakers: Calzado 3D Orgánico",
    category: "Calzado de Vanguardia",
    descriptionShort: "Zapatillas deportivas impresas en 3D con poliuretano de base fúngica flexible y compostable.",
    descriptionLong: "La iniciativa Myco-Sneakers diseña calzado deportivo de vanguardia a partir de hilos elásticos de micelio de hongo lignificado. Garantiza una amortiguación física ergonómica fantástica, y al final de su vida útil se截composta en tierra vegetal.",
    budget: 12000,
    fundingGoal: 15000,
    objective: "Completar los ensayos mecánicos de impacto en planta y comercializar el primer lote de 500 pares beta.",
    fundUsage: "50% optimización de impresoras 3D industriales, 30% ensayos de biodegradabilidad, 20% posicionamiento digital.",
    timeline: "Fase A: Ajuste elástico. Fase B: Moldes 3D. Fase C: Campaña y envíos.",
    contactEmail: "liam.alvarez@mycosneakers.io",
    contactPhone: "+34 601 234 567",
    budgetBreakdown: "Maquinaria 3D Industrial: 6.000€\nEnsayos de Laboratorio: 3.500€\nMarketing Digital: 2.500€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Myco_Tech_Evaluation.pdf",
    documentationUrl: "#",
    team: [{ name: "Liam Alvarez", role: "Diseñador de Calzado", experience: "7 años en calzado deportivo", bio: "Especialista en impresión aditiva en calzado ergonómico biodegradable." }],
    images: [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-liam': {
    title: "Myco-Sneakers: Calzado 3D Orgánico",
    category: "Calzado de Vanguardia",
    descriptionShort: "Zapatillas deportivas impresas en 3D con poliuretano de base fúngica flexible y compostable.",
    descriptionLong: "La iniciativa Myco-Sneakers diseña calzado deportivo de vanguardia a partir de hilos elásticos de micelio de hongo lignificado.",
    budget: 12000,
    fundingGoal: 15000,
    objective: "Completar los ensayos mecánicos de impacto en planta y comercializar el primer lote de 500 pares beta.",
    fundUsage: "50% maquinaria 3D, 30% certificaciones, 20% marketing.",
    timeline: "Fase A: Flexión elástica. Fase B: Moldes 3D. Fase C: Envíos.",
    contactEmail: "liam.alvarez@mycosneakers.io",
    contactPhone: "+34 601 234 567",
    budgetBreakdown: "Maquinaria 3D: 6.000€\nEnsayos: 3.500€\nMarketing: 2.500€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Myco_Tech_Evaluation.pdf",
    documentationUrl: "#",
    team: [{ name: "Liam Alvarez", role: "Diseñador de Calzado", experience: "7 años en calzado deportivo", bio: "Especialista en impresión aditiva." }],
    images: [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'mia kincaid': {
    title: "Nordic Frost: Abrigos de Cáñamo y Alpaca",
    category: "Ropa de Abrigo Premium",
    descriptionShort: "Gabardinas y prendas de invierno termo-aislantes rellenas de cáñamo silvestre procesado libre de plásticos.",
    descriptionLong: "Abrigos de invierno de alto rendimiento diseñados para mitigar temperaturas bajo cero sin requerir rellenos plásticos ni poliéster sintético. Capa interna compuesta por lana de alpaca de comercio justo que conserva las propiedades transpirables e impermeables.",
    budget: 18000,
    fundingGoal: 22000,
    objective: "Exponer la línea cápsula invernal en las ferias comerciales internacionales de Copenhague y Estocolmo.",
    fundUsage: "55% hilatura ética y de abastecimiento andino, 30% pruebas hídricas con cámara de frío, 15% publicidad sostenible en redes de diseño.",
    timeline: "Periodo 1: Adquisición ética de lana. Periodo 2: Confección de muestras híbridas. Periodo 3: Ferias y ventas.",
    contactEmail: "mia.kincaid@nordicfrost.se",
    contactPhone: "+46 8 123 4567",
    budgetBreakdown: "Fibras de Alpaca & Logística Ética: 9.000€\nSimulación Climática & Pruebas: 5.000€\nMarca Internacional: 4.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Dossier_NordicFrost_Alpaca.pdf",
    documentationUrl: "#",
    team: [{ name: "Mia Kincaid", role: "Fundadora", experience: "5 años confección nórdica", bio: "Apasionada del desarrollo rural y recolección de fibras orgánicas." }],
    images: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'proj-mia': {
    title: "Nordic Frost: Abrigos de Cáñamo y Alpaca",
    category: "Ropa de Abrigo Premium",
    descriptionShort: "Gabardinas y prendas de invierno termo-aislantes rellenas de cáñamo silvestre procesado libre de plásticos.",
    descriptionLong: "Abrigos de invierno de alto rendimiento diseñados para mitigar temperaturas bajo cero sin requerir rellenos plásticos.",
    budget: 18000,
    fundingGoal: 22000,
    objective: "Exponer la línea cápsula invernal en las ferias comerciales internacionales de Copenhague y Estocolmo.",
    fundUsage: "55% hilatura ética, 30% pruebas climáticas, 15% publicidad.",
    timeline: "Periodo 1: Fibras. Periodo 2: Confección. Periodo 3: Ferias.",
    contactEmail: "mia.kincaid@nordicfrost.se",
    contactPhone: "+46 8 123 4567",
    budgetBreakdown: "Fibras de Alpaca: 9.000€\nPruebas Climáticas: 5.000€\nMarca Internacional: 4.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Dossier_NordicFrost_Alpaca.pdf",
    documentationUrl: "#",
    team: [{ name: "Mia Kincaid", role: "Fundadora", experience: "5 años confección", bio: "Diseñadora de prendas de abrigo sostenibles." }],
    images: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'oliver finch': {
    title: "Echo Circular: Modas Desmontables",
    category: "Moda Modular & Circular",
    descriptionShort: "Colección urbana modular de paneles intercambiables con broches de aluminio reciclado.",
    descriptionLong: "Combatimos la sobreproducción textil ofreciendo una única chaqueta estructural convertible en chaleco ligero o gabardina ejecutiva según se añadan o remuevan sus módulos.",
    budget: 14000,
    fundingGoal: 16500,
    objective: "Consolidar el desarrollo de broche modular patentado y automatizar el muestrario digital.",
    fundUsage: "55% herrajes y cierres patentados, 30% materiales termo-sellados, 15% muestrario virtual.",
    timeline: "Fase 1: Matricería. Fase 2: Confección. Fase 3: Lanzamiento.",
    contactEmail: "oliver.finch@echocircular.co.uk",
    contactPhone: "+44 7700 900077",
    budgetBreakdown: "Cierres de Precisión: 7.000€\nMateriales Termo-Sellados: 4.550€\nMuestrario Virtual 3D: 2.500€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Echo_Circular_Modular_Dossier.pdf",
    documentationUrl: "#",
    team: [{ name: "Oliver Finch", role: "Arquitecto Textil", experience: "9 años de diseño industrial", bio: "Ingeniero convertido a la moda buscando reducir la huella de descarte." }],
    images: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'amara okafor': {
    title: "Afro-Heritage AvantGarde",
    category: "Couture Cultural de Impacto",
    descriptionShort: "Alta costura de gala elaborada con textiles tradicionales Adire creados por artesanas nigerianas.",
    descriptionLong: "Fomentamos la economía local de cooperativas de artesanas de tintura índigo en Nigeria rindiendo tributo a sus técnicas históricas. Reconvertimos tejidos Adire en trajes majestuosos asimétricos.",
    budget: 16000,
    fundingGoal: 18000,
    objective: "Financiar el pago directo y transporte de 45 costureras locales nigerianas y lanzar la marca en la bienal de Milán.",
    fundUsage: "65% retribución justa, 25% acabados de alta costura a mano, 10% campaña institucional.",
    timeline: "Fase A: Producción en Lagos. Fase B: Siluetas asimétricas. Fase C: Presentación.",
    contactEmail: "amara.okafor@afroheritage.org",
    contactPhone: "+234 1 234 5678",
    budgetBreakdown: "Compensación Directa: 9.500€\nPatronaje y Armado: 4.500€\nEventos Editoriales: 2.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Impact_Afro_Heritage_GOTS.pdf",
    documentationUrl: "#",
    team: [{ name: "Amara Okafor", role: "Diseñadora en Jefe", experience: "8 años de couture étnico", bio: "Graduada de Central Saint Martins dedicada al renacimiento de saberes tradicionales." }],
    images: [
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200"
    ]
  },
  'julian brooks': {
    title: "Vino-Leather: Marroquinería de Uva",
    category: "Marroquinería Premium Vegana",
    descriptionShort: "Bolsos de mano ejecutivos y monederos premium creados a partir de descarte de uvas de viñedos ecológicos.",
    descriptionLong: "Alternativa premium de alta definición libre de piel animal, fabricada a partir de cáscaras y semillas de uva u orujo obtenido de bodegas biodinámicas en España.",
    budget: 11000,
    fundingGoal: 13500,
    objective: "Consolidar el primer taller piloto de corte digital láser y costura de bolsos premium de piel vegetal.",
    fundUsage: "45% abastecimiento cuero vegetal, 40% manufactura artesana, 15% empaque.",
    timeline: "Fase 1: Curtido ecológico. Fase 2: Costura artesana. Fase 3: Comercialización.",
    contactEmail: "julian.brooks@vinoleather.es",
    contactPhone: "+34 912 345 678",
    budgetBreakdown: "Cuero de Uva: 4.500€\nManufactura Artesanal: 3.500€\nHerrajes de Precisión: 3.000€",
    videos: ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"],
    documentationName: "Viabilidad_VinoLeather.pdf",
    documentationUrl: "#",
    team: [{ name: "Julian Brooks", role: "Diseñador Industrial & Fundador", experience: "4 años de artes de calzado", bio: "Artesano de curtición botánica." }],
    images: [
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200",
      "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&q=80&w=1200"
    ]
  }
};

export default function SessionResultsPodium({
  completedSessionToDisplay,
  userProfile,
  userProjects,
  models = [],
  onSelectModel,
  onNavigateToTab,
  setCompletedSessionToDisplay,
  setSimulationLogs = () => {},
  setIsCastingPublished = () => {},
  isCastingPublished = false,
  pool = 1000,
  prizePerWinner = 800,
  isTie = false,
  winnersToDisplay = [],
  maxVotes = 5,
  onFinishParticipationSession
}: SessionResultsPodiumProps) {
  const [showFullTally, setShowFullTally] = useState(false);
  const [activeWinnerIndex, setActiveWinnerIndex] = useState(0);
  const [isSimulatedFiveWinners, setIsSimulatedFiveWinners] = useState(false);
  const lastBottomScrollTimeRef = useRef<number>(0);
  const podiumRootRef = useRef<HTMLDivElement>(null);

  // Immediately cancel any active speech synthesis and set pending contest close when results page mounts
  useEffect(() => {
    try {
      localStorage.setItem('finanzas_contest_pending_close', 'true');
    } catch (e) {}

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) {}
    }

    // Keep speech cancelled throughout the duration of this results page
    const interval = setInterval(() => {
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {}
      }
    }, 250);

    return () => {
      clearInterval(interval);
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {}
      }
    };
  }, []);

  // 🎯 Desplazamiento fluido y confiable con la rueda del ratón y teclado en la pantalla de resultados (permanece fija)
  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('#full-project-dossier-modal')) return;
      const wrapper = document.getElementById('podium-scrollable-content-wrapper');
      if (!wrapper) return;
      if (target && (target.closest('#finanzas-results-in-channel') || target.closest('#podium-scrollable-content-wrapper') || target.closest('#podium-results-screen') || target.closest('[id^="finanzas-results-in-channel"]'))) {
        // 🛑 La página de resultados permanece FIJA en pantalla.
        // Permitir desplazarse cómodamente con el ratón hasta abajo del todo.
        if (!target.closest('#podium-scrollable-content-wrapper')) {
          wrapper.scrollBy({ top: e.deltaY, behavior: 'auto' });
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;
      const dossierScrollBody = document.getElementById('full-project-dossier-scroll-body');
      if (dossierScrollBody) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setSelectedFullProject(null);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          dossierScrollBody.scrollBy({ top: 80, behavior: 'auto' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          dossierScrollBody.scrollBy({ top: -80, behavior: 'auto' });
        } else if (e.key === 'PageDown' || e.key === ' ') {
          e.preventDefault();
          dossierScrollBody.scrollBy({ top: 260, behavior: 'auto' });
        } else if (e.key === 'PageUp') {
          e.preventDefault();
          dossierScrollBody.scrollBy({ top: -260, behavior: 'auto' });
        }
        return;
      }
      const wrapper = document.getElementById('podium-scrollable-content-wrapper');
      if (!wrapper) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        wrapper.scrollBy({ top: 80, behavior: 'auto' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        wrapper.scrollBy({ top: -80, behavior: 'auto' });
      } else if (e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        wrapper.scrollBy({ top: 320, behavior: 'auto' });
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        wrapper.scrollBy({ top: -320, behavior: 'auto' });
      } else if (e.key === 'Home') {
        e.preventDefault();
        wrapper.scrollTo({ top: 0, behavior: 'auto' });
      } else if (e.key === 'End') {
        e.preventDefault();
        wrapper.scrollTo({ top: wrapper.scrollHeight, behavior: 'auto' });
      }
    };

    window.addEventListener('wheel', handleGlobalWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleGlobalWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement, Event>, name: string) => {
    const target = e.currentTarget;
    const nameLower = name.toLowerCase();

    // Guard against infinite loops if the fallback image also fails to load
    if (target.getAttribute('data-error-tried') === 'true') {
      // Final resilient inline SVG fallback representing a generic profile avatar
      target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ec4899'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";
      return;
    }
    target.setAttribute('data-error-tried', 'true');

    if (nameLower.includes('amara')) {
      target.src = 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=300';
    } else if (nameLower.includes('mia')) {
      target.src = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('oliver')) {
      target.src = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('sophia')) {
      target.src = 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('dante')) {
      target.src = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('kenji')) {
      target.src = 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('isabella')) {
      target.src = 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('marcus')) {
      target.src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150';
    } else if (nameLower.includes('liam')) {
      target.src = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=150';
    } else {
      target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150';
    }
  };
  const [sponsorViewMode, setSponsorViewMode] = useState<'individual' | 'mosaic'>('individual');

  const simulatedWinners: Participant[] = [
    {
      userId: 'topf-2',
      name: 'Alessandra Ambrosio',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      projectId: 'proj-isabella',
      hasVoted: true,
      votesReceived: 5
    },
    {
      userId: 'topf-4',
      name: 'Candice Swanepoel',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=256',
      projectId: 'proj-sophia',
      hasVoted: true,
      votesReceived: 5
    },
    {
      userId: 'model-alexander',
      name: 'Alexander Vance',
      avatar: '/assets/aistudio/marcus_vance_executive.png',
      projectId: 'proj-alexander',
      hasVoted: true,
      votesReceived: 5
    },
    {
      userId: 'model-clara',
      name: 'Clara Mendez',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=256',
      projectId: 'proj-clara',
      hasVoted: true,
      votesReceived: 5
    },
    {
      userId: 'model-mia',
      name: 'Mia Kincaid',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=256',
      projectId: 'proj-mia',
      hasVoted: true,
      votesReceived: 5
    }
  ];

  const [selectedFullProject, setSelectedFullProject] = useState<any | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'info' | 'financial' | 'team'>('info');
  const [showDossierAdvancedMedia, setShowDossierAdvancedMedia] = useState(false);
  const [sponsorSliderIndex, setSponsorSliderIndex] = useState(0);
  const [winnerSponsorSlideIndex, setWinnerSponsorSlideIndex] = useState(0);
  const [selectedPodiumSponsorDetail, setSelectedPodiumSponsorDetail] = useState<any | null>(null);

  useEffect(() => {
    setWinnerSponsorSlideIndex(activeWinnerIndex);
  }, [activeWinnerIndex, isSimulatedFiveWinners]);
  const [modelBrandOverrides, setModelBrandOverrides] = useState<Record<string, string>>({});
  const [showBrandAssigner, setShowBrandAssigner] = useState(false);
  const [userTop1BoutiqueId, setUserTop1BoutiqueId] = useState<string>(() => {
    return localStorage.getItem('user_top1_boutique_id') || localStorage.getItem('user_selected_boutique_id') || 'balmain_paris_paloma';
  });

  useEffect(() => {
    const handleBoutiqueChange = (e: any) => {
      const bId = e.detail?.id || localStorage.getItem('user_top1_boutique_id') || localStorage.getItem('user_selected_boutique_id');
      if (bId) setUserTop1BoutiqueId(bId);
    };
    window.addEventListener('user_boutique_sponsor_changed', handleBoutiqueChange);
    window.addEventListener('storage', handleBoutiqueChange);
    return () => {
      window.removeEventListener('user_boutique_sponsor_changed', handleBoutiqueChange);
      window.removeEventListener('storage', handleBoutiqueChange);
    };
  }, []);
  const inferredPoolFromSession =
    completedSessionToDisplay?.poolTotal && Number(completedSessionToDisplay.poolTotal) > 0
      ? Number(completedSessionToDisplay.poolTotal)
      : completedSessionToDisplay?.entryFee && Number(completedSessionToDisplay.entryFee) > 0
        ? Number(completedSessionToDisplay.entryFee) * 10
        : 0;
  const effectivePool = inferredPoolFromSession > 0 ? inferredPoolFromSession : (pool > 0 ? pool : 100);
  const prizeTotal80 = effectivePool * 0.80;

  // Helper to reliably find and navigate to a model's profile when clicked
  const handleNavigateToModelProfile = (person: any) => {
    if (!person) return;
    const personId = person.userId || person.id;
    const personName = (person.name || '').trim();

    let matched = models ? models.find(m => 
      (personId && m.id === personId) || 
      (personName && m.name.toLowerCase().trim() === personName.toLowerCase().trim())
    ) : null;

    if (!matched && personName) {
      const firstName = personName.toLowerCase().split(' ')[0];
      if (firstName.length >= 3) {
        matched = models ? models.find(m => m.name.toLowerCase().includes(firstName)) : null;
      }
    }

    if (matched && onSelectModel) {
      onSelectModel(matched);
    } else if (onSelectModel) {
      onSelectModel({
        id: personId || (personName ? personName.toLowerCase().replace(/\s+/g, '-') : 'model-profile'),
        name: personName || 'Modelo',
        username: person.username || (personName ? personName.toLowerCase().replace(/\s+/g, '_') : 'model_user'),
        avatar: person.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        bio: 'Modelo participante en la sesión de financiación de alta costura.',
        role: 'model',
        rating: 5.0,
        followersCount: 125000,
        verified: true
      } as ModelProfile);
    }
  };

  // Load custom model sponsors from localStorage, chosen by the model with custom uploaded logos
  const resultsSponsors = (() => {
    try {
      const saved = localStorage.getItem(`model_sponsors_${userProfile.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const selected = parsed.filter(s => {
            if (!s.isSelectedForResults) return false;
            // Check if contract is in force (active today)
            const today = new Date().toISOString().split('T')[0];
            const start = s.startDate || s.hiredDate || '2026-01-01';
            const end = s.endDate || '2029-12-31';
            return today >= start && today <= end;
          });
          const balmainSponsor = selected.find(s => (s.name || '').toLowerCase().includes('balmain') || s.storeId === 'balmain_paris_paloma');
          if (balmainSponsor) {
            return [{
              ...balmainSponsor,
              name: 'BALMAIN PARIS',
              amount: 15000,
              logoUrl: BALMAIN_LOGO_DATA_URL,
              storeId: 'balmain_paris_paloma',
              hasExclusivity: true,
              sector: 'CALZADO DE PASARELA Y LUJO 👠'
            }];
          }
        }
      }
    } catch (e) {
      console.error("Error reading model sponsors on podium:", e);
    }
    // Default empty sponsors list
    return [];
  })();

  const handleSponsorClick = (sponsor: any) => {
    localStorage.setItem('came_from_results_podium', 'true');
    const targetStore = sponsor?.storeId || 'balmain_paris_paloma';
    localStorage.setItem('initial_selected_store_id', targetStore);
    if (completedSessionToDisplay) {
      try {
        localStorage.setItem('podium_session_backup', JSON.stringify(completedSessionToDisplay));
      } catch (e) {
        console.error(e);
      }
    }
    if (setCompletedSessionToDisplay) {
      setCompletedSessionToDisplay(null);
    }
    if (onNavigateToTab) {
      onNavigateToTab('casting_live');
    }
  };

  // Assign specific spots on the Podium based on chosen list length (fills automatically with fallbacks)
  const goldSponsor = resultsSponsors[0] || {
    name: 'LVMH Group',
    logoInitials: 'LVMH',
    logoStyle: 'bg-[#2a1b18] text-amber-200 border border-amber-400 font-serif font-black',
    sector: 'Alta Costura Élite 🇫🇷',
    amount: 45000,
    logoUrl: null
  };

  const silverSponsor = resultsSponsors[1] || {
    name: 'Kering Group',
    logoInitials: 'KER',
    logoStyle: 'bg-[#1e2c1e] text-[#e3ded4] font-bold border border-[#e3ded4]/20',
    sector: 'Costura Suprema 🇮🇹',
    amount: 50000,
    logoUrl: null
  };

  const bronzeSponsor = resultsSponsors[2] || {
    name: 'Richemont',
    logoInitials: 'RICH',
    logoStyle: 'bg-zinc-900 text-white border border-zinc-800 font-serif font-bold',
    sector: 'Relojería de Lujo 🇨🇭',
    amount: 35000,
    logoUrl: null
  };

  // Helper to dynamically look up the human sponsor profile of a specific participant
  const getSponsorForWinner = (winner: Participant) => {
    if (!winner) return null;
    // 1. First check user Profile's sponsor if present
    if (userProfile?.patrocinadorId) {
      const userSponsor = models.find(m => m.id === userProfile.patrocinadorId);
      if (userSponsor) return userSponsor;
    }
    // 2. Default to Alexander Vance as the primary official sponsor
    const alexander = models.find(m => m.name.toLowerCase().includes('alexander') || m.username.includes('alexander') || m.id === 'topm-1');
    if (alexander) return alexander;

    // 3. Otherwise try to check the matching winner profile in models and find their sponsor
    const matchedModel = models.find(m => m.id === winner.userId || m.name.toLowerCase() === winner.name.toLowerCase());
    if (matchedModel && matchedModel.patrocinadorId) {
      const sponsor = models.find(m => m.id === matchedModel.patrocinadorId);
      if (sponsor) return sponsor;
    }
    return models[0] || null;
  };

  // Helper to find the complete project detail for the winner
  const getWinnerFullProject = (part: Participant) => {
    if (!part) return {} as any;
    const isWinnerSelf = part.userId === userProfile.id || part.name?.toLowerCase() === userProfile.name?.toLowerCase();
    
    const userProj: any = isWinnerSelf ? userProjects.find(p => p.userId === userProfile.id) : null;
      
    const userKey = part.name ? part.name.toLowerCase().trim() : '';
    const projId = part.projectId ? part.projectId.toLowerCase().trim() : '';
    const matchedPreset = presetProjects[userKey] 
      || (projId ? presetProjects[projId] : null)
      || Object.entries(presetProjects).find(([k, v]: any) => userKey.includes(k) || k.includes(userKey) || v.title?.toLowerCase().includes(userKey))?.[1]
      || {};
    
    const projectImages = (isWinnerSelf && userProj?.images && userProj.images.length > 0)
      ? userProj.images
      : (matchedPreset.images && matchedPreset.images.length > 0 ? matchedPreset.images : (userProj?.images || [part.avatar]));

    return {
      id: userProj?.id || matchedPreset.id || `proj-sim-${part.userId}`,
      userId: part.userId,
      title: (isWinnerSelf ? userProj?.title : matchedPreset.title) || `Colección Sustentable - ${part.name}`,
      category: (isWinnerSelf ? userProj?.category : matchedPreset.category) || 'Modas Circulares',
      descriptionShort: (isWinnerSelf ? userProj?.descriptionShort : matchedPreset.descriptionShort) || `Fórmula de diseño ecológico, optimización textil y proyección cruzada de marca.`,
      descriptionLong: (isWinnerSelf ? userProj?.descriptionLong : matchedPreset.descriptionLong) || `Este proyecto estratégico busca mitigar la generación de desechos textiles mediante metodologías de confección de residuo cero con siluetas versátiles y minimalistas.`,
      budget: (isWinnerSelf ? userProj?.budget : matchedPreset.budget) || 5000,
      fundingGoal: (isWinnerSelf ? userProj?.fundingGoal : matchedPreset.fundingGoal) || 12000,
      objective: (isWinnerSelf ? userProj?.objective : matchedPreset.objective) || `Maximizar el atractivo comercial e impacto social de la colección en mesas de inversión.`,
      fundUsage: (isWinnerSelf ? userProj?.fundUsage : matchedPreset.fundUsage) || '75% abastecimiento ético de tejidos locales, 25% promoción interactiva e-commerce.',
      timeline: (isWinnerSelf ? userProj?.timeline : matchedPreset.timeline) || 'Consagrado en 3 fases críticas: abastecimiento, corte experimental de patrón, y desfiles e-commerce.',
      team: (isWinnerSelf ? userProj?.team : matchedPreset.team) || [{ name: part.name, role: 'Líder Creativo', experience: '5 años de trayectoria', bio: 'Apasionado de la sastrería circular sostenible.' }],
      termsAccepted: true,
      images: projectImages,
      status: 'active',
      contactEmail: (isWinnerSelf ? userProj?.contactEmail : matchedPreset.contactEmail) || `${part.name.toLowerCase().replace(/\s+/g, '.')}@fashionfinances.net`,
      contactPhone: (isWinnerSelf ? userProj?.contactPhone : matchedPreset.contactPhone) || '+34 600 555 123',
      budgetBreakdown: (isWinnerSelf ? userProj?.budgetBreakdown : matchedPreset.budgetBreakdown) || 'Adquisición de Insumos: 2.000€\nTaller de Confección: 1.500€\nPublicidad & Promoción: 1.500€',
      videos: (isWinnerSelf && userProj?.videos) ? userProj.videos : (matchedPreset.videos || ["https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4"]),
      documentationName: (() => {
        const rawDoc = (isWinnerSelf && userProj?.documentationName) ? userProj.documentationName : (matchedPreset.documentationName || '');
        return rawDoc === 'Plan-de-Viabilidad-Sostenible.pdf' ? '' : rawDoc;
      })(),
      documentationUrl: (isWinnerSelf && userProj?.documentationUrl && userProj?.documentationName !== 'Plan-de-Viabilidad-Sostenible.pdf') ? userProj.documentationUrl : (matchedPreset.documentationUrl || '')
    };
  };

  // Find store brand information
  const getWinnerBrand = (name: string) => {
    const brandMap: Record<string, { brandName: string; emoji: string }> = {
      'valentina rossi': { brandName: 'Rossi Leather', emoji: '👜' },
      'alexander vance': { brandName: 'Vance Streetwear', emoji: '👟' },
      'isabella dubois': { brandName: 'Dubois Perfumes', emoji: '✨' },
      'sophia loren': { brandName: 'Loren Sunglasses', emoji: '🕶️' },
      'mia kincaid': { brandName: 'Kincaid Cosmetics', emoji: '💄' },
      'elena rostova': { brandName: 'Rostov Schmuck', emoji: '💎' },
      'marcus sterling': { brandName: 'Sterling Watches', emoji: '⌚' },
      'clara mendez': { brandName: 'Mendez Couture', emoji: '👗' },
    };
    const key = name.toLowerCase().trim();
    return brandMap[key] || null;
  };

  const activeWinnersList = isSimulatedFiveWinners ? simulatedWinners : winnersToDisplay;
  const activeIsTie = isSimulatedFiveWinners ? true : isTie;

  // Construct the list of winning brands (5 curated luxury brands always fully scrollable)
  const defaultBrandKeys = ['balmain', 'chanel', 'dior', 'gucci', 'prada', 'ysl'];
  
  const winningBrandsList = defaultBrandKeys.map((brandKey, idx) => {
    const winner = activeWinnersList[idx] || activeWinnersList[0] || {
      userId: 'topf-1',
      name: 'Paloma Elsesser',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      votesReceived: 5
    };
    
    // Check if this winner is the Top 1 winner or current user
    const isTop1OrUser = idx === 0 || winner.userId === userProfile?.id || (winner.name && userProfile?.name && winner.name.toLowerCase() === userProfile.name.toLowerCase());
    const top1ChosenBoutique = isTop1OrUser ? (userTop1BoutiqueId || localStorage.getItem('user_top1_boutique_id') || localStorage.getItem('user_selected_boutique_id')) : null;

    const assignedBrandKey = modelBrandOverrides[winner.userId] 
      || modelBrandOverrides[winner.name?.toLowerCase()] 
      || (top1ChosenBoutique && PRESET_SPONSOR_BRANDS[top1ChosenBoutique] ? top1ChosenBoutique : null)
      || brandKey;
    
    const brandData = PRESET_SPONSOR_BRANDS[assignedBrandKey] || PRESET_SPONSOR_BRANDS[brandKey] || PRESET_SPONSOR_BRANDS.balmain;

    return {
      id: `winner-brand-${winner.userId || idx}-${assignedBrandKey}-${idx}`,
      brandKey: assignedBrandKey,
      ...brandData,
      modelUserId: winner.userId,
      modelName: winner.name,
      modelAvatar: winner.avatar,
      votesReceived: winner.votesReceived
    };
  });

  const activeSponsorIndex = Math.min(sponsorSliderIndex, Math.max(0, winningBrandsList.length - 1));
  const currentWinningBrand = winningBrandsList[activeSponsorIndex] || {
    id: 'default-brand-balmain',
    brandKey: 'balmain',
    name: 'BALMAIN PARIS',
    amount: 15000,
    logoUrl: BALMAIN_LOGO_DATA_URL,
    sector: 'CALZADO DE PASARELA Y LUJO 👠',
    storeId: 'balmain_paris_paloma',
    hasExclusivity: true,
    pedestalTitle: 'PATROCINADOR EXCLUSIVO GALA 👑',
    proposalDescription: 'Contrato de exclusividad para patrocinio de calzado de pasarela y lujo en la gala de resultados finales.',
    modelUserId: '',
    modelName: '',
    modelAvatar: '',
    votesReceived: 0
  };

  const winnersWithBrands = activeWinnersList.map(w => {
    return {
      winner: w,
      brand: getWinnerBrand(w.name)
    };
  });

  const allWinnersRepresentBrands = activeIsTie && winnersWithBrands.every(item => item.brand !== null);

  const sortedParticipantsForRanking = [...completedSessionToDisplay.participants]
    .sort((a, b) => b.votesReceived - a.votesReceived);

  const isMultiWinner = activeIsTie && activeWinnersList.length > 1;

  const firstPlace = activeWinnersList[activeWinnerIndex] || activeWinnersList[0] || sortedParticipantsForRanking[0];

  // Helper to detect if a participant is male to render the masculine card (Financiación concedida_ Alessia Vance (2).png)
  const isMaleParticipant = (participant?: { name?: string; gender?: string; role?: string } | null): boolean => {
    if (!participant?.name) return false;
    if ((participant as any)?.gender === 'male' || (participant as any)?.gender === 'm') return true;
    if ((participant as any)?.gender === 'female' || (participant as any)?.gender === 'f') return false;

    const nameLower = participant.name.toLowerCase().trim();
    
    // Explicit female exclusions
    if (nameLower.includes('alessia') || nameLower.includes('alessandra') || nameLower.includes('gisele') || 
        nameLower.includes('sienna') || nameLower.includes('elena') || nameLower.includes('sofia') || 
        nameLower.includes('yasmin') || nameLower.includes('clara') || nameLower.includes('paula') || 
        nameLower.includes('natalia') || nameLower.includes('lucía') || nameLower.includes('lucia') || 
        nameLower.includes('marina') || nameLower.includes('candice') || nameLower.includes('karlie') || 
        nameLower.includes('joan') || nameLower.includes('adriana') || nameLower.includes('bella') || 
        nameLower.includes('gigi') || nameLower.includes('naomi') || nameLower.includes('cara') || 
        nameLower.includes('irina') || nameLower.includes('alice') || nameLower.includes('abigail') || 
        nameLower.includes('françoise') || nameLower.includes('valentina') || nameLower.includes('isabella') ||
        nameLower.includes('mia') || nameLower.includes('carmen')) {
      return false;
    }

    const knownMales = [
      'marcus', 'liam', 'david', 'carlos', 'lucas', 'mateo', 'hugo', 'alvaro', 'álvaro', 
      'daniel', 'warren', 'bernard', 'francois', 'françois', 'amancio', 'ray', 'tadashi', 
      'alain', 'gerard', 'gérard', 'elon', 'jeff', 'mark', 'larry', 'bill', 'steve', 
      'mukesh', 'gautam', 'pablo', 'javier', 'alejandro', 'sergio', 'adrian', 'adrián',
      'manuel', 'jorge', 'miguel', 'antonio', 'enrique', 'diego', 'victor', 'víctor', 'alexander'
    ];

    return knownMales.some(m => nameLower.includes(m));
  };

  // Helper to ensure exactly 3 distinct images for the slider
  const ensureThreeImages = (images: string[] | undefined) => {
    const defaultImages = [
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=600'
    ];
    const list = [...(images || [])].filter(Boolean);
    if (list.length === 0) {
      return [defaultImages[0], defaultImages[1], defaultImages[2]];
    }
    while (list.length < 3) {
      const nextImg = defaultImages.find(img => !list.includes(img)) || defaultImages[list.length % defaultImages.length];
      list.push(nextImg);
    }
    return list.slice(0, 3);
  };

  // Helper to find project images for winner
  const getWinnerProjectImages = (part: Participant) => {
    if (!part) return ensureThreeImages([]);
    const fullProj = getWinnerFullProject(part);
    return ensureThreeImages(fullProj.images);
  };

  const resolvedWinnerSponsors = useMemo(() => {
    const winnersSource = (activeWinnersList && activeWinnersList.length > 0)
      ? activeWinnersList
      : (firstPlace ? [firstPlace] : []);

    const curatedSponsorPool = [
      {
        name: 'Alexander Vance',
        avatar: '/assets/aistudio/marcus_vance_executive.png',
        username: 'alexandervance_exec',
        id: 'topm-1'
      },
      {
        name: 'Adriana Lima',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
        username: 'adrianalima_w1',
        id: 'topf-1'
      },
      {
        name: 'Marcus Sterling',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
        username: 'marcussterling_m2',
        id: 'topm-2'
      },
      {
        name: 'Gisele Bündchen',
        avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=400',
        username: 'giselebundchen_w6',
        id: 'topf-6'
      },
      {
        name: 'Jasmine Tookes',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=400',
        username: 'jasminetookes_w4',
        id: 'topf-4'
      },
      {
        name: 'Lucas Alvarez',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400',
        username: 'lucasalvarez_m3',
        id: 'topm-3'
      },
      {
        name: 'Miranda Kerr',
        avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=400',
        username: 'mirandakerr_w5',
        id: 'topf-5'
      }
    ];

    const normalizeText = (v?: string) =>
      (v || '')
        .replace(' (Tú)', '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

    let storedPatrocinados: any[] = [];
    try {
      const rawPat = localStorage.getItem('coll_patrocinados');
      if (rawPat) {
        const parsed = JSON.parse(rawPat);
        if (Array.isArray(parsed)) storedPatrocinados = parsed;
      }
    } catch {}

    const usedSponsorNames = new Set<string>();
    const cleanUserName = normalizeText(userProfile?.name);
    const cleanUserUsername = normalizeText(userProfile?.username);

    const resolveModelProfile = (name: string, idHint?: string, fallbackAvatar?: string, fallbackUsername?: string) => {
      const lowerName = name.toLowerCase().trim();
      const matched = models.find(m =>
        (idHint && m.id === idHint) ||
        m.name.toLowerCase().trim() === lowerName ||
        m.name.toLowerCase().includes(lowerName.split(' ')[0])
      );
      if (matched) return matched;
      return {
        id: idHint || `sponsor-${lowerName.replace(/\s+/g, '-')}`,
        name,
        username: fallbackUsername || lowerName.replace(/[^a-z0-9]/g, '_'),
        avatar: fallbackAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
      } as ModelProfile;
    };

    return winnersSource.map((winner, idx) => {
      const cleanWinnerName = normalizeText(winner.name);
      const isWinnerSelf = Boolean(
        winner.userId === userProfile?.id ||
        (winner as any).isSelf ||
        (cleanUserName && cleanWinnerName === cleanUserName)
      );

      let chosenModel: ModelProfile | null = null;

      if (isWinnerSelf && userProfile?.patrocinadorId) {
        const selfSponsor = models.find(m => m.id === userProfile.patrocinadorId);
        if (selfSponsor && normalizeText(selfSponsor.name) !== cleanWinnerName) {
          chosenModel = selfSponsor;
        }
      }

      if (!chosenModel && !isWinnerSelf) {
        const matchedPatrocinado = storedPatrocinados.find((pat: any) => {
          if (pat.status === 'inactive') return false;
          if (pat.sponsorId && userProfile?.id && pat.sponsorId !== userProfile.id) return false;
          const patName = normalizeText(pat.name);
          const patUsername = normalizeText(pat.username);
          return (
            pat.id === winner.userId ||
            (patName && patName === cleanWinnerName) ||
            (patUsername && cleanWinnerName.includes(patUsername))
          );
        });
        if (matchedPatrocinado && userProfile?.name) {
          chosenModel = resolveModelProfile(
            userProfile.name,
            userProfile.id,
            userProfile.avatar,
            userProfile.username
          );
        }
      }

      if (!chosenModel) {
        const matchedWinnerModel = models.find(m =>
          m.id === winner.userId || normalizeText(m.name) === cleanWinnerName
        );
        if (matchedWinnerModel?.patrocinadorId) {
          const explicitSponsor = models.find(m => m.id === matchedWinnerModel.patrocinadorId);
          if (explicitSponsor && normalizeText(explicitSponsor.name) !== cleanWinnerName && !usedSponsorNames.has(explicitSponsor.name.toLowerCase())) {
            chosenModel = explicitSponsor;
          }
        }
      }

      if (!chosenModel) {
        const fallbackCandidate = curatedSponsorPool.find(c =>
          normalizeText(c.name) !== cleanWinnerName &&
          !usedSponsorNames.has(c.name.toLowerCase())
        ) || curatedSponsorPool[idx % curatedSponsorPool.length];

        const resolved = resolveModelProfile(
          fallbackCandidate.name,
          fallbackCandidate.id,
          fallbackCandidate.avatar,
          fallbackCandidate.username
        );
        chosenModel = {
          ...resolved,
          avatar: fallbackCandidate.name === 'Alexander Vance'
            ? '/assets/aistudio/marcus_vance_executive.png'
            : (resolved.avatar || fallbackCandidate.avatar)
        };
      }

      const finalName = chosenModel?.name || 'Alexander Vance';
      usedSponsorNames.add(finalName.toLowerCase());
      const finalAvatar = finalName.toLowerCase().includes('alexander vance')
        ? '/assets/aistudio/marcus_vance_executive.png'
        : (chosenModel?.avatar || '/assets/aistudio/marcus_vance_executive.png');

      const finalNameNorm = normalizeText(finalName);
      const finalUsernameNorm = normalizeText(chosenModel?.username);
      const isSponsorCurrentUser = Boolean(
        !isWinnerSelf && (
          (chosenModel?.id && userProfile?.id && chosenModel.id === userProfile.id) ||
          (cleanUserName && finalNameNorm === cleanUserName) ||
          (cleanUserUsername && finalUsernameNorm === cleanUserUsername) ||
          (cleanUserName === 'adriana lima' && chosenModel?.id === 'topf-1')
        )
      );

      return {
        winner,
        winnerName: (winner.name || '').replace(' (Tú)', '').trim(),
        sponsorModel: chosenModel,
        sponsorName: finalName,
        sponsorAvatar: finalAvatar,
        isWinnerSelf,
        isSponsorCurrentUser
      };
    });
  }, [activeWinnersList, firstPlace, models, userProfile?.id, userProfile?.name, userProfile?.username, userProfile?.avatar, userProfile?.patrocinadorId]);

  useEffect(() => {
    if (isSimulatedFiveWinners || !completedSessionToDisplay?.id || !userProfile) return;

    const normalizeText = (v?: string) =>
      (v || '')
        .replace(' (Tú)', '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

    const cleanMyName = normalizeText(userProfile.name);
    const roundKey = completedSessionToDisplay.roundInstanceKey || `${completedSessionToDisplay.id}_${completedSessionToDisplay.reference || 'r1'}`;
    const winnersSource = (activeWinnersList && activeWinnersList.length > 0) ? activeWinnersList : [];

    const myWinnerEntry = winnersSource.find(w =>
      w.userId === userProfile.id ||
      (w as any).isSelf ||
      (cleanMyName && normalizeText(w.name) === cleanMyName)
    );

    if (myWinnerEntry) {
      const wonAmount = Number((prizeTotal80 / Math.max(1, winnersSource.length)).toFixed(2));
      const isMulti = winnersSource.length > 1;
      const winnerProj = getWinnerFullProject(myWinnerEntry);

      pushAppNotification({
        id: `notif-round-win-${roundKey}`,
        category: 'rondas',
        title: isMulti
          ? `🏆 ¡Entre los ganadores de ${completedSessionToDisplay.title}!`
          : `🏆 ¡Has ganado ${completedSessionToDisplay.title}!`,
        message: `Tu proyecto "${winnerProj.title}" obtuvo ${myWinnerEntry.votesReceived} votos y consiguió una financiación de ${wonAmount.toFixed(2)}€${isMulti ? ` (empate entre ${winnersSource.length} ganadores)` : ' (Posición #1 - Seleccionado)'}.`,
        timestamp: Date.now(),
        read: false,
        icon: '🏆',
        amount: wonAmount,
        actionLabel: 'Ver Historial',
        targetTab: 'sessions'
      });
    }

    const sponsorTotal10 = effectivePool * 0.10;
    const commissionPerSponsor = Number((sponsorTotal10 / Math.max(1, resolvedWinnerSponsors.length)).toFixed(2));

    resolvedWinnerSponsors.forEach((slide) => {
      if (!slide.isWinnerSelf && slide.isSponsorCurrentUser && commissionPerSponsor > 0) {
        const winnerSlug = normalizeText(slide.winnerName).replace(/[^a-z0-9]+/g, '-') || 'winner';
        pushAppNotification({
          id: `notif-sponsor-comm-${roundKey}-${winnerSlug}`,
          category: 'comisiones',
          title: `💶 ¡Comisión de Patrocinio: +${commissionPerSponsor.toFixed(2)}€!`,
          message: `Has recibido el 10% por éxito del patrocinio (+${commissionPerSponsor.toFixed(2)}€) porque tu patrocinado/a ${slide.winnerName} ganó o quedó entre los ganadores en ${completedSessionToDisplay.title}.`,
          timestamp: Date.now(),
          read: false,
          icon: '💶',
          amount: commissionPerSponsor,
          actionLabel: 'Ver Patrocinados',
          targetTab: 'patrocinados'
        });
      }
    });
  }, [isSimulatedFiveWinners, completedSessionToDisplay?.id, completedSessionToDisplay?.reference, completedSessionToDisplay?.roundInstanceKey, completedSessionToDisplay?.title, activeWinnersList, resolvedWinnerSponsors, pool, prizePerWinner, effectivePool, prizeTotal80, userProfile?.id, userProfile?.name]);

  return (
    <div 
      ref={podiumRootRef}
      className="bg-[#fff0f3] text-slate-900 rounded-none border-0 px-[1px] py-3 pb-6 sm:pb-8 space-y-5 animate-fade-in text-left relative w-full max-w-full overflow-x-hidden min-h-full box-border touch-pan-y overscroll-contain scrollbar-none no-scrollbar" 
      id="podium-results-screen"
      style={{ backgroundColor: '#fff0f3' }}
    >
      
      {/* Immersive stadium visual background effects - Blanco Rosado Ambient Glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-rose-200/40 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDuration: '6s' }} />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-pink-200/35 rounded-full blur-3xl pointer-events-none" />

      {/* SECTION 1: HEADER BRAND TITLE */}
      <div className="text-center pt-4 sm:pt-6 pb-4 border-b border-rose-200/70 relative z-10 flex flex-col items-center">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-wider uppercase text-slate-900 mt-2 mb-1.5 animate-fade-in">
          Resultados Finales
        </h2>
      </div>

      {/* 🧪 TESTING CONTROLLER FOR MULTI-WINNER SCENARIOS */}
      <div className="bg-white/90 border border-rose-200/90 p-3.5 sm:p-4 rounded-3xl relative z-10 flex flex-col items-center gap-3 text-center shadow-xs animate-fade-in">
        <div className="space-y-1 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-black text-amber-800 tracking-wider">
            <span className="animate-pulse">✨</span> <span>SIMULADOR DE GANADORES MÚLTIPLES</span>
          </div>
          <p className="text-[10.5px] sm:text-[11px] text-slate-600 leading-relaxed max-w-md font-medium">
            Prueba cómo responde la interfaz interactiva en tiempo real al haber un empate de <strong>5 ganadores</strong>. Cambia el escenario a continuación para explorar cada uno de sus proyectos.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => {
              setIsSimulatedFiveWinners(false);
              setSponsorViewMode('individual');
              setActiveWinnerIndex(0);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition duration-150 cursor-pointer ${
              !isSimulatedFiveWinners
                ? 'bg-slate-900 text-white shadow-md font-black border border-slate-700'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-3xs'
            }`}
          >
            Escenario Original
          </button>
          <button
            onClick={() => {
              setIsSimulatedFiveWinners(true);
              setSponsorViewMode('individual');
              setActiveWinnerIndex(0);
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition duration-150 flex items-center gap-1 cursor-pointer ${
              isSimulatedFiveWinners
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md font-black ring-2 ring-amber-300'
                : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 border border-amber-400/40'
            }`}
          >
            🔥 Simular 5 Ganadores Empatados
          </button>
        </div>
      </div>

      {/* 🏷️ FRASE CON LETRAS NEGRAS Y CONTORNO ROSA PINK EN FONDO ROSA PERLA */}
      <div className="flex justify-center my-2 sm:my-3 relative z-10 animate-fade-in select-none">
        <div 
          className="inline-flex flex-col items-center justify-center text-center px-5 py-2 sm:px-7 sm:py-2.5 rounded-2xl border border-[#f9a8d4] shadow-sm max-w-xs sm:max-w-md mx-auto"
          style={{
            backgroundColor: '#fce7f3',
            backgroundImage: 'linear-gradient(135deg, #fff1f5 0%, #fce7f3 50%, #fbcfe8 100%)',
            boxShadow: '0 2px 10px rgba(244, 114, 182, 0.2)'
          }}
        >
          <h3
            className="font-black uppercase tracking-wider text-xs sm:text-sm md:text-base leading-tight m-0"
            style={{
              color: '#000000',
              WebkitTextStroke: '1px #ff2a85',
              paintOrder: 'stroke fill',
              textShadow: '-0.5px -0.5px 0 #ff2a85, 0.5px -0.5px 0 #ff2a85, -0.5px 0.5px 0 #ff2a85, 0.5px 0.5px 0 #ff2a85'
            }}
          >
            Round
          </h3>
          <p
            className="font-black uppercase tracking-wider text-[11px] sm:text-xs md:text-sm leading-tight mt-0.5 m-0"
            style={{
              color: '#000000',
              WebkitTextStroke: '1px #ff2a85',
              paintOrder: 'stroke fill',
              textShadow: '-0.5px -0.5px 0 #ff2a85, 0.5px -0.5px 0 #ff2a85, -0.5px 0.5px 0 #ff2a85, 0.5px 0.5px 0 #ff2a85'
            }}
          >
            Streetwear and Urban
          </p>
        </div>
      </div>

      {/* 🏛️ CONTENEDORES ORDENADOS VERTICALMENTE CON DISEÑO COHESIVO Y ELEGANTE */}
      <div className="flex flex-col gap-6 relative z-10 w-full max-w-full">
        {/* 🏆 CONTENEDOR 1: EL PODIO DE NUESTROS GANADORES */}
        <div className="bg-white/95 p-4 sm:p-6 rounded-3xl border border-rose-200/90 shadow-xl relative overflow-hidden flex flex-col justify-center text-center space-y-5" style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}>
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-rose-200/20 to-transparent pointer-events-none" />
          


            {/* Podium pedestal columns or Multi-winner Slider */}
            {isMultiWinner ? (
              <div className="space-y-6 relative z-10 w-full animate-fade-in">
                {/* Tie Headline Announcement */}
                <div className="text-center space-y-1.5 animate-fade-in">
                  <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-amber-500/20 border border-amber-400/60 px-5 py-1.5 rounded-full text-xs sm:text-sm font-serif font-black text-amber-300 tracking-wider uppercase shadow-sm">
                    <span className="text-amber-400 text-xs">✦</span>
                    <span>EMPATE HISTÓRICO</span>
                    <span className="text-amber-400 text-xs">✦</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-sans font-black text-slate-900 uppercase tracking-tight">
                    {activeWinnersList.length} PROYECTOS HAN CONSEGUIDO FINANCIACIÓN
                  </h4>
                </div>

                {/* 🏆 MAIN SPOTLIGHT CARD FOR FUNDED PROJECT (LUXURY FINTECH REDESIGN) */}
                {(() => {
                  const winnerFundingAmount = prizeTotal80 / Math.max(1, activeWinnersList.length);
                  const roundedFunding = Math.round(winnerFundingAmount * 100) / 100;
                  const formattedFunding = Number.isInteger(roundedFunding)
                    ? `€${roundedFunding.toLocaleString('es-ES')}`
                    : `€${roundedFunding.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const isMale = isMaleParticipant(firstPlace);
                  const isAlexander = isMale && (
                    firstPlace.name.toLowerCase().includes('alexander') || 
                    (firstPlace as any)?.username?.toLowerCase().includes('alexander') ||
                    firstPlace.name.toLowerCase().includes('alex')
                  );
                  const isAlessia = firstPlace.name.toLowerCase().includes('alessia') || 
                                    firstPlace.name.toLowerCase().includes('alexia') || 
                                    (firstPlace as any)?.username?.toLowerCase().includes('alessia') || 
                                    (firstPlace as any)?.username?.toLowerCase().includes('alexia');

                  return (
                    <div className="max-w-md mx-auto w-full space-y-4">
                      {isMale ? (
                        <div className="w-full max-w-[420px] mx-auto rounded-[32px] overflow-hidden shadow-2xl relative border-2 border-[#d4af37] ring-4 ring-[#fde68a]/40 bg-gradient-to-b from-[#0a192f] via-[#102a4e] to-[#051124] transition-all duration-300 hover:shadow-cyan-900/40 group/luxcard">
                          {/* High-fidelity masculine card asset from z.png (Alexander Vance) */}
                          <img 
                            src="/assets/aistudio/tarjeta_alexander_vance.png"
                            alt={`Tarjeta de Financiación Ejecutiva - ${firstPlace.name}`}
                            className="w-full h-auto block select-none pointer-events-none rounded-[30px]"
                            referrerPolicy="no-referrer"
                          />

                          {/* If custom male avatar (different from default executive crop), gracefully position inside the golden ring */}
                          {!isAlexander && firstPlace.avatar && !firstPlace.avatar.includes('tarjeta_') && !firstPlace.avatar.includes('marcus_vance_executive') && (
                            <div className="absolute top-[21.1%] left-[29.7%] w-[40.6%] h-[28.8%] rounded-full overflow-hidden pointer-events-none border-2 border-amber-400/60 shadow-inner z-0">
                              <img
                                src={firstPlace.avatar}
                                alt={firstPlace.name}
                                className="w-full h-full object-cover rounded-full"
                              />
                            </div>
                          )}

                          {/* Interactive hotspot 1: Male model avatar */}
                          <button
                            type="button"
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="custom-bg absolute top-[20.5%] left-[28.5%] w-[43%] h-[30%] rounded-full cursor-pointer focus:outline-none focus:ring-4 focus:ring-amber-400/50 hover:bg-white/10 transition-colors bg-transparent border-0 shadow-none z-10"
                            title={`Ver perfil de ${firstPlace.name}`}
                            aria-label={`Ver perfil de ${firstPlace.name}`}
                          />

                          {/* For Alexander Vance: transparent interactive click area directly over his name as shown in z.png */}
                          {isAlexander ? (
                            <button
                              type="button"
                              onClick={() => handleNavigateToModelProfile(firstPlace)}
                              className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[72%] h-[6.8%] rounded-xl cursor-pointer hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-colors bg-transparent border-0 shadow-none z-10"
                              title={`Ver perfil de ${firstPlace.name}`}
                              aria-label={`Ver perfil de ${firstPlace.name}`}
                            />
                          ) : (
                            /* Contenedor elegante de alta costura para otros modelos masculinos */
                            <button
                              type="button"
                              onClick={() => handleNavigateToModelProfile(firstPlace)}
                              className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[74%] h-[6.5%] rounded-xl bg-gradient-to-r from-[#0a192f] via-[#102a4e] to-[#0a192f] text-amber-200 hover:text-amber-300 border border-amber-400/80 shadow-md hover:border-amber-300 flex items-center justify-center cursor-pointer transition-all duration-200 px-3 z-10"
                              title={`Ver perfil de ${firstPlace.name}`}
                              aria-label={`Ver perfil de ${firstPlace.name}`}
                            >
                              <span className="font-serif font-black text-base sm:text-lg md:text-xl text-amber-100 tracking-tight truncate select-none leading-none">
                                {firstPlace.name}
                              </span>
                            </button>
                          )}

                          {/* Dynamic Votes Overlay */}
                          <div className="absolute top-[55.2%] left-1/2 -translate-x-1/2 w-[58%] h-[4.4%] rounded-full bg-[#f3f4f6] flex items-center justify-center gap-1.5 pointer-events-none z-10">
                            <span className="text-rose-500 text-xs sm:text-sm leading-none">💖</span>
                            <span className="font-serif font-bold text-[11px] sm:text-xs text-[#0f172a] leading-none">
                              {firstPlace.votesReceived || 0} votos recibidos
                            </span>
                          </div>

                          {/* Dynamic Funding Box Overlay (replaces hardcoded €800 inside image) */}
                          <div className="absolute top-[63.0%] left-1/2 -translate-x-1/2 w-[82%] h-[16.4%] rounded-[14px] sm:rounded-[18px] bg-gradient-to-b from-[#faf8f4] via-[#f7f4ee] to-[#f4f0e8] flex flex-col items-center justify-center text-center px-2 pointer-events-none z-10">
                            <span className="text-[9px] sm:text-[10.5px] font-serif font-bold uppercase tracking-[0.2em] text-[#8a5a19] leading-tight">
                              FINANCIACIÓN CONSEGUIDA
                            </span>
                            <span className="text-2xl sm:text-4xl font-sans font-black text-[#0f172a] leading-none tracking-tight my-0.5 sm:my-1">
                              {formattedFunding}
                            </span>
                            <span className="text-[7px] sm:text-[8.5px] font-serif font-bold uppercase tracking-[0.05em] text-[#0f172a] leading-tight">
                              CAPITAL ASIGNADO POR SELECCIÓN COMUNITARIA
                            </span>
                          </div>
                        </div>
                      ) : isAlessia ? (
                        <div className="w-full max-w-[420px] mx-auto rounded-[32px] overflow-hidden shadow-2xl relative border-2 border-[#d4af37] ring-4 ring-[#fde68a]/40 bg-gradient-to-b from-[#fce4ec] to-[#f8bbd0] transition-all duration-300 hover:shadow-pink-300/50 group/luxcard">
                          {/* High-fidelity card asset from Tarjeta de financiación con diamantes.png */}
                          <img 
                            src="/assets/aistudio/tarjeta_financiacion_diamantes.png"
                            alt="Tarjeta de Financiación con Diamantes - Alessia Vance"
                            className="w-full h-auto block select-none pointer-events-none rounded-[30px]"
                            referrerPolicy="no-referrer"
                          />

                          {/* Interactive hotspot 1: Alessia Vance avatar */}
                          <button
                            type="button"
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="custom-bg absolute top-[21%] left-[28%] w-[44%] h-[27%] rounded-full cursor-pointer focus:outline-none focus:ring-4 focus:ring-pink-400/50 hover:bg-white/10 transition-colors bg-transparent border-0 shadow-none"
                            title={`Ver perfil de ${firstPlace.name}`}
                            aria-label={`Ver perfil de ${firstPlace.name}`}
                          />

                          {/* Contenedor con el nombre de Alessia Vance debajo de su imagen */}
                          <button
                            type="button"
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[74%] h-[6.5%] rounded-xl bg-white/95 hover:bg-white text-[#0f172a] hover:text-[#9e134a] border border-pink-200/90 hover:border-pink-400 shadow-xs hover:shadow-sm flex items-center justify-center cursor-pointer transition-all duration-200 px-3 z-10"
                            title={`Ver perfil de ${firstPlace.name}`}
                            aria-label={`Ver perfil de ${firstPlace.name}`}
                          >
                            <span className="font-serif font-black text-base sm:text-lg md:text-xl text-[#0f172a] tracking-tight truncate select-none leading-none">
                              {firstPlace.name}
                            </span>
                          </button>

                          {/* Dynamic Votes Overlay */}
                          <div className="absolute top-[55.4%] left-1/2 -translate-x-1/2 w-[58%] h-[4.4%] rounded-full bg-[#fff5f8] flex items-center justify-center gap-1.5 pointer-events-none z-10">
                            <span className="text-rose-500 text-xs sm:text-sm leading-none">💖</span>
                            <span className="font-serif font-bold text-[11px] sm:text-xs text-[#0f172a] leading-none">
                              {firstPlace.votesReceived || 0} votos recibidos
                            </span>
                          </div>

                          {/* Dynamic Funding Box Overlay (replaces hardcoded €800 inside image) */}
                          <div className="absolute top-[63.5%] left-1/2 -translate-x-1/2 w-[80%] h-[16.4%] rounded-[14px] sm:rounded-[18px] bg-gradient-to-b from-[#fff7fa] via-[#fff2f6] to-[#ffedf3] flex flex-col items-center justify-center text-center px-2 pointer-events-none z-10">
                            <span className="text-[9px] sm:text-[10.5px] font-serif font-bold uppercase tracking-[0.2em] text-[#be185d] leading-tight">
                              FINANCIACIÓN CONSEGUIDA
                            </span>
                            <span className="text-2xl sm:text-4xl font-sans font-black text-[#be185d] leading-none tracking-tight my-0.5 sm:my-1">
                              {formattedFunding}
                            </span>
                            <span className="text-[7px] sm:text-[8.5px] font-serif font-bold uppercase tracking-[0.05em] text-[#0f172a] leading-tight">
                              CAPITAL ASIGNADO POR SELECCIÓN COMUNITARIA
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="max-w-md mx-auto bg-gradient-to-b from-[#fff5f8] via-[#fef0f5] to-[#fce4ec] border-2 border-[#d4af37] ring-4 ring-amber-300/30 rounded-3.5xl p-5 sm:p-7 shadow-xl relative overflow-hidden transition-all duration-300 group/spotlight text-center space-y-4">
                          {/* 1. Top Badge */}
                          <div className="relative z-10 flex justify-center">
                            <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#e6c875] via-[#fff3cc] to-[#dfbc60] border border-[#d4af37] text-[#5c3e0a] text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-[0.2em] px-4 py-1 rounded-full shadow-3xs">
                              <span>✦</span> FINANCIACIÓN CONCEDIDA <span>✦</span>
                            </div>
                          </div>

                          {/* 2. Brilliant Pink Diamond Emblem */}
                          <div className="relative z-10 flex flex-col items-center justify-center pt-1">
                            <div className="relative inline-flex items-center justify-center group/diamond">
                              <div className="absolute inset-0 bg-gradient-to-r from-pink-400 via-rose-300 to-pink-500 blur-md opacity-70 rounded-full scale-125 animate-pulse pointer-events-none" />
                              <img
                                src="/assets/aistudio/pink_diamond_brilliant.png"
                                alt="Diamante Rosa Brillante"
                                className="w-14 h-auto sm:w-16 max-h-11 sm:max-h-12 object-contain relative z-10 filter drop-shadow-[0_4px_12px_rgba(244,63,94,0.45)] hover:scale-110 transition-transform duration-300"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>

                          {/* 3. Circular creator photo */}
                          <div className="relative z-10 my-2 flex justify-center">
                            <div className="relative inline-block">
                              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 blur-md scale-105 opacity-60 pointer-events-none" />
                              <img 
                                src={firstPlace.avatar} 
                                alt={firstPlace.name} 
                                onClick={() => handleNavigateToModelProfile(firstPlace)}
                                className="w-28 h-28 sm:w-34 sm:h-34 rounded-full object-cover mx-auto border-4 border-amber-300 ring-4 ring-amber-50 shadow-xl cursor-pointer hover:scale-105 transition-all duration-300 relative z-10"
                                title={`Ver perfil de ${firstPlace.name}`}
                              />
                            </div>
                          </div>

                          {/* 4. Information of Creator & Votes */}
                          <div className="space-y-1 relative z-10">
                            <h4 
                              className="text-xl sm:text-2xl font-serif font-black text-slate-900 cursor-pointer hover:text-amber-700 transition-colors tracking-tight block"
                              onClick={() => handleNavigateToModelProfile(firstPlace)}
                              title={`Ver perfil de ${firstPlace.name}`}
                            >
                              {firstPlace.name}
                            </h4>
                            <p className="text-xs text-slate-600 font-semibold flex items-center justify-center gap-1.5">
                              <span className="text-rose-500">💖</span> 
                              <span>{firstPlace.votesReceived} votos recibidos</span>
                            </p>
                          </div>

                          {/* Subtle luxury divider */}
                          <div className="border-t border-rose-200/80 my-2 relative z-10" />

                          {/* 5. FINANCIACIÓN CONSEGUIDA */}
                          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-white/90 via-[#fff8fa] to-[#ffeef4] border border-[#e2a85c] shadow-xs relative z-10 space-y-1">
                            <span className="text-[10px] sm:text-[10.5px] font-mono font-black uppercase tracking-[0.2em] text-[#be185d] block">
                              FINANCIACIÓN CONSEGUIDA
                            </span>
                            <div className="text-2xl sm:text-3xl font-serif font-black text-[#831843] tracking-tight block py-0.5">
                              {formattedFunding}
                            </div>
                            <p className="text-[9.5px] text-slate-600 uppercase tracking-wider font-semibold">
                              Capital asignado por selección comunitaria
                            </p>
                          </div>

                          {/* 8. Badge de Empate · Posición #1 */}
                          <div className="relative z-10 flex justify-center pt-1">
                            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#ffd3e2] via-[#ffeef5] to-[#fcc2d7] text-[#831843] border border-[#d4af37] text-[10px] sm:text-[10.5px] font-black uppercase tracking-widest shadow-xs">
                              <span>✧</span> EMPATE · POSICIÓN #1 <span>✧</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 7. Navegación entre los Ganadores */}
                      <div className="flex items-center justify-between pt-3 border-t border-rose-200/80 relative z-10">
                        <button 
                          onClick={() => setActiveWinnerIndex(prev => prev === 0 ? activeWinnersList.length - 1 : prev - 1)}
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-rose-50 text-slate-800 transition-all border border-rose-200 shadow-sm flex items-center justify-center cursor-pointer active:scale-90"
                          title="Proyecto financiado anterior"
                          aria-label="Proyecto financiado anterior"
                        >
                          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                        </button>
                        
                        <span className="text-[10px] sm:text-[11px] font-mono tracking-widest text-slate-600 font-bold uppercase">
                          PROYECTO FINANCIADO · {activeWinnerIndex + 1} / {activeWinnersList.length}
                        </span>

                        <button 
                          onClick={() => setActiveWinnerIndex(prev => prev === activeWinnersList.length - 1 ? 0 : prev + 1)}
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-rose-50 text-slate-800 transition-all border border-rose-200 shadow-sm flex items-center justify-center cursor-pointer active:scale-90"
                          title="Siguiente proyecto financiado"
                          aria-label="Siguiente proyecto financiado"
                        >
                          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Co-Winners List Selector Grid/Row below */}
                <div className="space-y-2">
                  <p className="text-[9px] font-black tracking-widest text-slate-500 uppercase font-mono">SELECCIONA PARA EXPLORAR SU PROYECTO</p>
                  <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto">
                    {activeWinnersList.map((winner, idx) => {
                      const isSelected = idx === activeWinnerIndex;
                      return (
                        <button
                          key={winner.userId || idx}
                          onClick={() => setActiveWinnerIndex(idx)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all duration-200 cursor-pointer ${
                            isSelected 
                              ? 'bg-amber-400 text-slate-900 border-amber-400 font-extrabold shadow-sm scale-105' 
                              : 'bg-white hover:bg-rose-50 text-slate-700 border-rose-200'
                          }`}
                        >
                          <img 
                            src={winner.avatar} 
                            alt={winner.name} 
                            className="w-4.5 h-4.5 rounded-full object-cover border border-rose-200"
                          />
                          <span className="truncate max-w-[100px]">{winner.name}</span>
                          <span className="text-[10px] opacity-75">({winner.votesReceived} votos)</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center pt-2 max-w-md mx-auto w-full relative z-10 animate-fade-in">
                {firstPlace && (() => {
                  const winnerFundingAmount = prizeTotal80;
                  const roundedFunding = Math.round(winnerFundingAmount * 100) / 100;
                  const formattedFunding = Number.isInteger(roundedFunding)
                    ? `€${roundedFunding.toLocaleString('es-ES')}`
                    : `€${roundedFunding.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const isMale = isMaleParticipant(firstPlace);
                  const isAlexander = isMale && (
                    firstPlace.name.toLowerCase().includes('alexander') || 
                    (firstPlace as any)?.username?.toLowerCase().includes('alexander') ||
                    firstPlace.name.toLowerCase().includes('alex')
                  );
                  const isAlessia = firstPlace.name.toLowerCase().includes('alessia') || 
                                    firstPlace.name.toLowerCase().includes('alexia') || 
                                    (firstPlace as any)?.username?.toLowerCase().includes('alessia') || 
                                    (firstPlace as any)?.username?.toLowerCase().includes('alexia');

                  if (isMale) {
                    return (
                      <div className="w-full max-w-[420px] mx-auto rounded-[32px] overflow-hidden shadow-2xl relative border-2 border-[#d4af37] ring-4 ring-[#fde68a]/40 bg-gradient-to-b from-[#0a192f] via-[#102a4e] to-[#051124] transition-all duration-300 hover:shadow-cyan-900/40 group/luxcard">
                        {/* High-fidelity masculine card asset from z.png (Alexander Vance) */}
                        <img 
                          src="/assets/aistudio/tarjeta_alexander_vance.png"
                          alt={`Tarjeta de Financiación Ejecutiva - ${firstPlace.name}`}
                          className="w-full h-auto block select-none pointer-events-none rounded-[30px]"
                          referrerPolicy="no-referrer"
                        />

                        {/* If custom male avatar (different from default executive crop), gracefully position inside the golden ring */}
                        {!isAlexander && firstPlace.avatar && !firstPlace.avatar.includes('tarjeta_') && !firstPlace.avatar.includes('marcus_vance_executive') && (
                          <div className="absolute top-[21.1%] left-[29.7%] w-[40.6%] h-[28.8%] rounded-full overflow-hidden pointer-events-none border-2 border-amber-400/60 shadow-inner z-0">
                            <img
                              src={firstPlace.avatar}
                              alt={firstPlace.name}
                              className="w-full h-full object-cover rounded-full"
                            />
                          </div>
                        )}

                        {/* Interactive hotspot 1: Male model avatar */}
                        <button
                          type="button"
                          onClick={() => handleNavigateToModelProfile(firstPlace)}
                          className="custom-bg absolute top-[20.5%] left-[28.5%] w-[43%] h-[30%] rounded-full cursor-pointer focus:outline-none focus:ring-4 focus:ring-amber-400/50 hover:bg-white/10 transition-colors bg-transparent border-0 shadow-none z-10"
                          title={`Ver perfil de ${firstPlace.name}`}
                          aria-label={`Ver perfil de ${firstPlace.name}`}
                        />

                        {/* For Alexander Vance: transparent interactive click area directly over his name as shown in z.png */}
                        {isAlexander ? (
                          <button
                            type="button"
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[72%] h-[6.8%] rounded-xl cursor-pointer hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-colors bg-transparent border-0 shadow-none z-10"
                            title={`Ver perfil de ${firstPlace.name}`}
                            aria-label={`Ver perfil de ${firstPlace.name}`}
                          />
                        ) : (
                          /* Contenedor elegante de alta costura para otros modelos masculinos */
                          <button
                            type="button"
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[74%] h-[6.5%] rounded-xl bg-gradient-to-r from-[#0a192f] via-[#102a4e] to-[#0a192f] text-amber-200 hover:text-amber-300 border border-amber-400/80 shadow-md hover:border-amber-300 flex items-center justify-center cursor-pointer transition-all duration-200 px-3 z-10"
                            title={`Ver perfil de ${firstPlace.name}`}
                            aria-label={`Ver perfil de ${firstPlace.name}`}
                          >
                            <span className="font-serif font-black text-base sm:text-lg md:text-xl text-amber-100 tracking-tight truncate select-none leading-none">
                              {firstPlace.name}
                            </span>
                          </button>
                        )}

                        {/* Dynamic Votes Overlay */}
                        <div className="absolute top-[55.2%] left-1/2 -translate-x-1/2 w-[58%] h-[4.4%] rounded-full bg-[#f3f4f6] flex items-center justify-center gap-1.5 pointer-events-none z-10">
                          <span className="text-rose-500 text-xs sm:text-sm leading-none">💖</span>
                          <span className="font-serif font-bold text-[11px] sm:text-xs text-[#0f172a] leading-none">
                            {firstPlace.votesReceived || 0} votos recibidos
                          </span>
                        </div>

                        {/* Dynamic Funding Box Overlay (replaces hardcoded €800 inside image) */}
                        <div className="absolute top-[63.0%] left-1/2 -translate-x-1/2 w-[82%] h-[16.4%] rounded-[14px] sm:rounded-[18px] bg-gradient-to-b from-[#faf8f4] via-[#f7f4ee] to-[#f4f0e8] flex flex-col items-center justify-center text-center px-2 pointer-events-none z-10">
                          <span className="text-[9px] sm:text-[10.5px] font-serif font-bold uppercase tracking-[0.2em] text-[#8a5a19] leading-tight">
                            FINANCIACIÓN CONSEGUIDA
                          </span>
                          <span className="text-2xl sm:text-4xl font-sans font-black text-[#0f172a] leading-none tracking-tight my-0.5 sm:my-1">
                            {formattedFunding}
                          </span>
                          <span className="text-[7px] sm:text-[8.5px] font-serif font-bold uppercase tracking-[0.05em] text-[#0f172a] leading-tight">
                            CAPITAL ASIGNADO POR SELECCIÓN COMUNITARIA
                          </span>
                        </div>
                      </div>
                    );
                  }

                  if (isAlessia) {
                    return (
                      <div className="w-full max-w-[420px] mx-auto rounded-[32px] overflow-hidden shadow-2xl relative border-2 border-[#d4af37] ring-4 ring-[#fde68a]/40 bg-gradient-to-b from-[#fce4ec] to-[#f8bbd0] transition-all duration-300 hover:shadow-pink-300/50 group/luxcard">
                        {/* High-fidelity card asset from Tarjeta de financiación con diamantes.png */}
                        <img 
                          src="/assets/aistudio/tarjeta_financiacion_diamantes.png"
                          alt="Tarjeta de Financiación con Diamantes - Alessia Vance"
                          className="w-full h-auto block select-none pointer-events-none rounded-[30px]"
                          referrerPolicy="no-referrer"
                        />

                        {/* Interactive hotspot 1: Alessia Vance avatar */}
                        <button
                          type="button"
                          onClick={() => handleNavigateToModelProfile(firstPlace)}
                          className="custom-bg absolute top-[21%] left-[28%] w-[44%] h-[27%] rounded-full cursor-pointer focus:outline-none focus:ring-4 focus:ring-pink-400/50 hover:bg-white/10 transition-colors bg-transparent border-0 shadow-none"
                          title={`Ver perfil de ${firstPlace.name}`}
                          aria-label={`Ver perfil de ${firstPlace.name}`}
                        />

                        {/* Contenedor con el nombre de Alessia Vance debajo de su imagen */}
                        <button
                          type="button"
                          onClick={() => handleNavigateToModelProfile(firstPlace)}
                          className="custom-bg absolute top-[48.8%] left-1/2 -translate-x-1/2 w-[74%] h-[6.5%] rounded-xl bg-white/95 hover:bg-white text-[#0f172a] hover:text-[#9e134a] border border-pink-200/90 hover:border-pink-400 shadow-xs hover:shadow-sm flex items-center justify-center cursor-pointer transition-all duration-200 px-3 z-10"
                          title={`Ver perfil de ${firstPlace.name}`}
                          aria-label={`Ver perfil de ${firstPlace.name}`}
                        >
                          <span className="font-serif font-black text-base sm:text-lg md:text-xl text-[#0f172a] tracking-tight truncate select-none leading-none">
                            {firstPlace.name}
                          </span>
                        </button>

                        {/* Dynamic Votes Overlay */}
                        <div className="absolute top-[55.4%] left-1/2 -translate-x-1/2 w-[58%] h-[4.4%] rounded-full bg-[#fff5f8] flex items-center justify-center gap-1.5 pointer-events-none z-10">
                          <span className="text-rose-500 text-xs sm:text-sm leading-none">💖</span>
                          <span className="font-serif font-bold text-[11px] sm:text-xs text-[#0f172a] leading-none">
                            {firstPlace.votesReceived || 0} votos recibidos
                          </span>
                        </div>

                        {/* Dynamic Funding Box Overlay (replaces hardcoded €800 inside image) */}
                        <div className="absolute top-[63.5%] left-1/2 -translate-x-1/2 w-[80%] h-[16.4%] rounded-[14px] sm:rounded-[18px] bg-gradient-to-b from-[#fff7fa] via-[#fff2f6] to-[#ffedf3] flex flex-col items-center justify-center text-center px-2 pointer-events-none z-10">
                          <span className="text-[9px] sm:text-[10.5px] font-serif font-bold uppercase tracking-[0.2em] text-[#be185d] leading-tight">
                            FINANCIACIÓN CONSEGUIDA
                          </span>
                          <span className="text-2xl sm:text-4xl font-sans font-black text-[#be185d] leading-none tracking-tight my-0.5 sm:my-1">
                            {formattedFunding}
                          </span>
                          <span className="text-[7px] sm:text-[8.5px] font-serif font-bold uppercase tracking-[0.05em] text-[#0f172a] leading-tight">
                            CAPITAL ASIGNADO POR SELECCIÓN COMUNITARIA
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="w-full max-w-[420px] mx-auto bg-gradient-to-b from-[#fff5f8] via-[#fef0f5] to-[#fce4ec] border-2 border-[#d4af37] ring-4 ring-amber-300/30 rounded-3.5xl p-6 sm:p-8 shadow-xl relative overflow-hidden text-center space-y-4">
                      {/* Subtle golden ambient background glow */}
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-gradient-to-b from-pink-200/25 to-transparent rounded-full blur-3xl pointer-events-none" />

                      {/* Top Badge */}
                      <div className="relative z-10 flex justify-center">
                        <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#e6c875] via-[#fff3cc] to-[#dfbc60] border border-[#d4af37] text-[#5c3e0a] text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-[0.2em] px-4 py-1 rounded-full shadow-3xs">
                          <span>✦</span> FINANCIACIÓN CONCEDIDA <span>✦</span>
                        </div>
                      </div>

                      {/* Brilliant Pink Diamond Emblem from unnamed.png */}
                      <div className="relative z-10 flex justify-center pt-1">
                        <div className="relative inline-flex items-center justify-center group/diamond">
                          <div className="absolute inset-0 bg-gradient-to-r from-pink-400 via-rose-300 to-pink-500 blur-md opacity-70 rounded-full scale-125 animate-pulse pointer-events-none" />
                          <img
                            src="/assets/aistudio/pink_diamond_brilliant.png"
                            alt="Diamante Rosa Brillante"
                            className="w-14 h-auto sm:w-16 max-h-11 sm:max-h-12 object-contain relative z-10 filter drop-shadow-[0_4px_12px_rgba(244,63,94,0.45)] hover:scale-110 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      </div>

                      {/* Circular creator photo */}
                      <div className="relative z-10 my-2 flex justify-center">
                        <div className="relative inline-block">
                          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 blur-md scale-105 opacity-60 pointer-events-none" />
                          <img 
                            src={firstPlace.avatar} 
                            alt={firstPlace.name} 
                            onClick={() => handleNavigateToModelProfile(firstPlace)}
                            className="w-28 h-28 sm:w-34 sm:h-34 rounded-full object-cover mx-auto border-4 border-amber-400/80 ring-4 ring-amber-300/40 shadow-xl cursor-pointer hover:scale-105 transition-all duration-300 relative z-10"
                            title={`Ver perfil de ${firstPlace.name}`}
                          />
                        </div>
                      </div>

                      {/* Name & votes */}
                      <div className="space-y-1 relative z-10">
                        <h4 
                          className="text-xl sm:text-2xl font-serif font-black text-slate-900 cursor-pointer hover:text-amber-700 transition-colors tracking-tight block"
                          onClick={() => handleNavigateToModelProfile(firstPlace)}
                          title={`Ver perfil de ${firstPlace.name}`}
                        >
                          {firstPlace.name}
                        </h4>
                        <p className="text-xs text-slate-600 font-semibold flex items-center justify-center gap-1.5">
                          <span className="text-rose-500">💖</span> 
                          <span>{firstPlace.votesReceived} votos recibidos</span>
                        </p>
                      </div>

                      {/* Divider */}
                      <div className="border-t border-rose-200/80 my-2 relative z-10" />

                      {/* Funding block */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-white/90 via-[#fff8fa] to-[#ffeef4] border border-[#e2a85c] shadow-xs relative z-10 space-y-1">
                        <span className="text-[10px] sm:text-[10.5px] font-mono font-black uppercase tracking-[0.2em] text-[#be185d] block">
                          FINANCIACIÓN CONSEGUIDA
                        </span>
                        <div className="text-2xl sm:text-3xl font-serif font-black text-[#831843] tracking-tight block py-0.5">
                          {formattedFunding}
                        </div>
                        <p className="text-[9.5px] text-slate-600 uppercase tracking-wider font-semibold">
                          Capital asignado por selección comunitaria
                        </p>
                      </div>

                      {/* Position Badge */}
                      <div className="relative z-10 flex justify-center pt-1">
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#ffd3e2] via-[#ffeef5] to-[#fcc2d7] text-[#831843] border border-[#d4af37] text-[10px] sm:text-[10.5px] font-black uppercase tracking-widest shadow-xs">
                          <span>✧</span> POSICIÓN #1 - SELECCIONADO <span>✧</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Congratulatory message */}
            <p className="text-xs text-rose-950 font-medium max-w-lg mx-auto leading-relaxed bg-pink-50/50 px-5 py-3 rounded-2xl border border-pink-100">
              ¡Enhorabuena! Tu esfuerzo y dedicación de alta costura han dado frutos memorables, y este posicionamiento es totalmente merecido. ¡Mucho éxito en el siguiente desfile!
            </p>
          </div>

          {/* 👥 CONTENEDOR 2: 10 PARTICIPANTES TOTALES Y RECUENTO DE VOTOS */}
          <div className="bg-white/95 border border-rose-200/90 rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xl text-left" id="ranking-participantes-ronda">
            <div className="flex items-center justify-between gap-2 px-1 border-b border-rose-200/80 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-800 font-mono">
                <span>👥</span>
                <span>10 PARTICIPANTES TOTALES</span>
              </div>
              <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-400 text-emerald-800 text-[10px] font-black font-mono px-2.5 py-0.5 rounded-full shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>100% VOTOS EMITIDOS</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
              {[...completedSessionToDisplay.participants]
                .sort((a, b) => b.votesReceived - a.votesReceived)
                .map((part) => {
                const isSelf = part.userId === userProfile.id;
                return (
                  <div 
                    key={part.userId} 
                    onClick={() => handleNavigateToModelProfile(part)}
                    className="bg-gradient-to-r from-rose-50/40 via-white to-pink-50/40 hover:bg-rose-50 rounded-2xl p-2.5 sm:p-3 border border-rose-200/80 hover:border-amber-400/80 flex flex-col justify-between items-start gap-2 transition hover:scale-[1.01] active:scale-98 cursor-pointer select-none shadow-xs"
                  >
                    <div className="flex items-center gap-2 truncate w-full text-left">
                      <img 
                        src={part.avatar} 
                        alt={part.name} 
                        onError={(e) => handleAvatarError(e, part.name)}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border border-rose-200 shrink-0" 
                      />
                      <span className="text-slate-900 font-extrabold text-xs truncate">
                        {part.name}
                      </span>
                    </div>
                    
                    <div className="w-full text-left flex items-center justify-between pt-1.5 border-t border-rose-100">
                      {isSelf ? (
                        <span className="text-[8px] sm:text-[8.5px] font-bold text-cyan-800 bg-cyan-100 border border-cyan-300 px-1.5 py-0.5 rounded uppercase tracking-tight">
                          Mesa
                        </span>
                      ) : (
                        <span className="text-[8px] sm:text-[8.5px] font-bold text-rose-800 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded uppercase tracking-tight">
                          Votado
                        </span>
                      )}
                      <span className="text-[10px] sm:text-[10.5px] font-black text-amber-700 font-mono">
                        {part.votesReceived} votos
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 🎨 CONTENEDOR 3: DYNAMIC WINNER CAROUSEL VIEW */}
          {firstPlace && (() => {
            const winnerProjectImages = getWinnerProjectImages(firstPlace);
            const winnerProject = getWinnerFullProject(firstPlace);
            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-800/80 pb-2">
                  <h3 className="text-xs sm:text-sm font-black tracking-widest uppercase text-amber-400 font-sans flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    {isMultiWinner ? 'GALERÍA DE ALTA COSTURA DE LOS PROYECTOS FINANCIADOS' : 'GALERÍA DE ALTA COSTURA DEL PROYECTO FINANCIADO'}
                  </h3>
                </div>

                {/* INTERACTIVE CAROUSEL SLIDER OF THE WINNING PROJECTS */}
                {isMultiWinner && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black tracking-widest text-slate-400 uppercase font-mono">
                        CARRUSEL DE PROYECTOS FINANCIADOS (SELECCIONA UNO):
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const container = document.getElementById('winning-projects-scroller');
                            if (container) container.scrollBy({ left: -260, behavior: 'smooth' });
                          }}
                          className="w-6 h-6 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-amber-600 border border-slate-200 flex items-center justify-center cursor-pointer transition-all active:scale-90 shadow-4xs"
                          title="Desplazar a la izquierda"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const container = document.getElementById('winning-projects-scroller');
                            if (container) container.scrollBy({ left: 260, behavior: 'smooth' });
                          }}
                          className="w-6 h-6 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-amber-600 border border-slate-200 flex items-center justify-center cursor-pointer transition-all active:scale-90 shadow-4xs"
                          title="Desplazar a la derecha"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <div 
                        id="winning-projects-scroller"
                        className="flex gap-4 overflow-x-auto snap-x scrollbar-none pb-3 pt-1 px-1 scroll-smooth"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                      >
                        {activeWinnersList.map((winner, idx) => {
                          const isSelected = idx === activeWinnerIndex;
                          const proj = getWinnerFullProject(winner);
                          const images = getWinnerProjectImages(winner);
                          const coverImage = images[0] || winner.avatar;
                          return (
                            <div
                              key={winner.userId || idx}
                              onClick={() => {
                                setActiveWinnerIndex(idx);
                              }}
                              className={`flex-none w-64 sm:w-72 snap-start rounded-2xl overflow-hidden border-2 cursor-pointer transition-all duration-300 relative group flex flex-col justify-end text-left h-40 ${
                                isSelected
                                  ? 'border-amber-400 ring-4 ring-amber-400/20 scale-[1.01] shadow-md shadow-amber-500/10'
                                  : 'border-slate-200/80 hover:border-slate-350 opacity-90 hover:opacity-100'
                              }`}
                            >
                              {/* Background project cover image */}
                              <img 
                                src={coverImage} 
                                alt={proj.title} 
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-500 pointer-events-none"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent pointer-events-none" />

                              {/* Creator badge on top */}
                              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
                                <div 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleNavigateToModelProfile(winner);
                                  }}
                                  className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10 hover:bg-amber-950/80 cursor-pointer transition"
                                  title={`Ver perfil de ${winner.name}`}
                                >
                                  <img 
                                    src={winner.avatar} 
                                    alt={winner.name} 
                                    className="w-4 h-4 rounded-full object-cover border border-white/20"
                                  />
                                  <span className="text-[9px] text-white font-bold truncate max-w-[120px] hover:underline">{winner.name}</span>
                                </div>
                                {isSelected ? (
                                  <span className="text-[8px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse shadow-xs">
                                    ✦ SELECCIONADO
                                  </span>
                                ) : (
                                  <span className="text-[8px] bg-amber-100/90 text-amber-900 border border-amber-300/80 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                    FINANCIADO
                                  </span>
                                )}
                              </div>

                              {/* Project info overlay at bottom */}
                              <div className="p-3 relative z-10 space-y-1 mt-auto pointer-events-none">
                                <span className="inline-block text-[7px] font-black text-amber-300 bg-amber-950/60 backdrop-blur-xs px-1.5 py-0.2 rounded uppercase font-mono">
                                  {proj.category}
                                </span>
                                <h4 className="text-xs font-black text-white leading-tight line-clamp-1 group-hover:text-amber-200 transition-colors">
                                  {proj.title}
                                </h4>
                                <div className="flex items-center justify-between text-[8.5px] text-slate-300 font-bold pt-1 border-t border-white/10 mt-1">
                                  <span>Presupuesto: <strong className="text-white">{proj.budget.toLocaleString()}€</strong></span>
                                  <span>{winner.votesReceived} Votos</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {/* Reuse the custom high-fashion WinnerProjectSlider with dynamic automatic index resetting */}
                  <WinnerProjectSlider images={winnerProjectImages} />
                </div>

                {/* PROJECT SUMMARY AND DETAIL VIEW ACTION (MATCHING imagen.png STYLE) */}
                <div className="bg-gradient-to-r from-white via-amber-50/20 to-[#fffdfa] border border-amber-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-4 hover:border-amber-300 transition-all text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-100 pb-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-block text-[8.5px] font-black tracking-widest text-amber-900 bg-amber-100/70 px-2.5 py-0.5 rounded-full">
                          ✦ DETALLES DEL PROYECTO FINANCIADO
                        </span>
                        <button
                          type="button"
                          onClick={() => handleNavigateToModelProfile(firstPlace)}
                          className="inline-flex items-center gap-1 text-[9px] font-black text-amber-800 hover:text-amber-950 bg-amber-100/80 hover:bg-amber-200 px-2.5 py-0.5 rounded-full transition cursor-pointer"
                          title={`Ver perfil de ${firstPlace?.name}`}
                        >
                          <span>👤 Creadora: <strong>{firstPlace?.name}</strong></span>
                        </button>
                      </div>
                      <h4 
                        onClick={() => handleNavigateToModelProfile(firstPlace)}
                        className="text-base sm:text-lg font-serif font-bold text-slate-900 mt-1 cursor-pointer hover:text-amber-700 transition-colors"
                        title={`Ver perfil de ${firstPlace?.name}`}
                      >
                        {winnerProject.title}
                      </h4>
                      <p className="text-[11px] font-semibold text-amber-700 font-mono">
                        CATEGORÍA: {winnerProject.category.toUpperCase()}
                      </p>
                    </div>
                    <div className="bg-[#fffbfc] border border-amber-200/60 px-3.5 py-2 rounded-xl font-mono text-center shrink-0 self-start sm:self-center">
                      <p className="text-[8px] text-slate-400 font-black uppercase tracking-wider">PRESUPUESTO</p>
                      <p className="text-xs sm:text-sm font-black text-slate-800">{winnerProject.budget.toLocaleString()}€</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">RESUMEN EJECUTIVO</p>
                    <p className="text-xs text-slate-650 leading-relaxed italic font-medium">
                      "{winnerProject.descriptionShort}"
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs py-1">
                    <div className="space-y-1 bg-[#fffcfd]/40 rounded-xl p-3 border border-pink-100/40">
                      <p className="font-extrabold text-amber-800 flex items-center gap-1.5">
                        <span className="text-xs">🎯</span> Objetivo Estratégico
                      </p>
                      <p className="text-[11px] text-slate-550 leading-relaxed line-clamp-3">
                        {winnerProject.objective}
                      </p>
                    </div>
                    <div className="space-y-1 bg-[#fffcfd]/40 rounded-xl p-3 border border-pink-100/40">
                      <p className="font-extrabold text-amber-800 flex items-center gap-1.5">
                        <span className="text-xs">📈</span> Plan de Gasto Recomendado
                      </p>
                      <p className="text-[11px] text-slate-550 leading-relaxed line-clamp-3">
                        {winnerProject.fundUsage}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setSelectedFullProject(winnerProject)}
                      className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-50 via-amber-100 to-amber-200 hover:brightness-105 hover:shadow-md text-slate-900 border border-amber-300 font-black text-[11px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer shadow-xs flex items-center justify-center gap-2"
                    >
                      <span>📂 Ver Proyecto Completo</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* COMPONENT: BENEFICIO DE PATROCINADOR - Slider dinámico de patrocinadores de cada ganador */}
          {(() => {
            const safeSlides = resolvedWinnerSponsors.length > 0
              ? resolvedWinnerSponsors
              : [{
                  winner: firstPlace,
                  winnerName: firstPlace?.name || 'Ganador',
                  sponsorModel: models.find(m => m.id === 'topm-1' || m.name.toLowerCase().includes('alexander vance')) || {
                    id: 'topm-1',
                    name: 'Alexander Vance',
                    username: 'alexandervance_exec',
                    avatar: '/assets/aistudio/marcus_vance_executive.png'
                  },
                  sponsorName: 'Alexander Vance',
                  sponsorAvatar: '/assets/aistudio/marcus_vance_executive.png',
                  isWinnerSelf: false,
                  isSponsorCurrentUser: false
                }];

            const activeIdx = Math.min(winnerSponsorSlideIndex, safeSlides.length - 1);
            const currentSlide = safeSlides[activeIdx];
            const hasMultipleSponsors = safeSlides.length > 1;
            const sponsorTotal10 = effectivePool * 0.10;
            const commissionPerSponsor = sponsorTotal10 / Math.max(1, safeSlides.length);
            const formattedCommission = commissionPerSponsor.toFixed(2);

            const handlePrevSponsorSlide = (e: React.MouseEvent) => {
              e.stopPropagation();
              setWinnerSponsorSlideIndex(prev => (prev <= 0 ? safeSlides.length - 1 : prev - 1));
            };

            const handleNextSponsorSlide = (e: React.MouseEvent) => {
              e.stopPropagation();
              setWinnerSponsorSlideIndex(prev => (prev >= safeSlides.length - 1 ? 0 : prev + 1));
            };

            return (
              <div 
                className="w-full max-w-sm mx-auto rounded-[24px] sm:rounded-[28px] border-2 border-[#d4af37]/80 shadow-[0_8px_30px_rgba(225,29,72,0.12),0_4px_12px_rgba(217,119,6,0.1)] relative overflow-hidden p-4 sm:p-5 animate-fade-in text-center my-2.5 box-border" 
                style={{
                  background: 'linear-gradient(135deg, #FFF0F6 0%, #FFE2EC 25%, #FFF5F9 50%, #FFD8E7 70%, #FFF0F6 100%)'
                }}
                id="financial-share-angels"
              >
                {/* Silky satin ambient drapery and sparkles */}
                <div className="absolute -top-10 -left-10 w-44 h-44 bg-gradient-to-br from-pink-300/30 via-rose-200/15 to-transparent rounded-full blur-xl pointer-events-none" />
                <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-gradient-to-tl from-rose-300/25 via-pink-200/20 to-transparent rounded-full blur-xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/70 via-transparent to-pink-200/20 pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-2.5 sm:space-y-3 w-full max-w-xs mx-auto">
                  {/* Top indicator pill when multiple winners have sponsors */}
                  {hasMultipleSponsors && (
                    <div className="w-full flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 bg-white/85 backdrop-blur-xs border border-[#d4af37]/60 text-slate-900 text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-2xs max-w-full truncate">
                        <span>👑</span>
                        <span className="truncate">Patrocinador de {currentSlide.winnerName}</span>
                        <span className="text-[#be185d] font-mono shrink-0">({activeIdx + 1}/{safeSlides.length})</span>
                      </span>
                    </div>
                  )}

                  {/* Slider Row: Left Arrow + Sponsor Medallion + Right Arrow */}
                  <div className="relative w-full flex items-center justify-center my-1">
                    {hasMultipleSponsors && (
                      <button
                        type="button"
                        onClick={handlePrevSponsorSlide}
                        className="custom-bg absolute left-0 sm:-left-1 z-30 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-800 hover:text-[#be185d] border border-[#d4af37]/70 shadow-md flex items-center justify-center cursor-pointer transition active:scale-90"
                        title="Patrocinador anterior"
                        aria-label="Patrocinador anterior"
                        id="btn-prev-winner-sponsor"
                      >
                        <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    )}

                    {/* Top: Active Sponsor in Golden Ring + Medallion + Diamonds */}
                    <div className="relative shrink-0 flex items-center justify-center" key={`${currentSlide.sponsorName}-${activeIdx}`}>
                      {/* Golden Ring Medallion (Compact & Centered) */}
                      <div 
                        onClick={() => {
                          if (currentSlide.sponsorModel && onSelectModel) {
                            onSelectModel(currentSlide.sponsorModel);
                          }
                        }}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 sm:p-1.5 bg-gradient-to-tr from-[#996515] via-[#f7d070] to-[#b8860b] shadow-[0_6px_18px_rgba(184,134,11,0.38)] cursor-pointer hover:scale-[1.03] transition-transform duration-200 relative group"
                        title={`Ver perfil de ${currentSlide.sponsorName} (Patrocinador)`}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#fff9e6] shadow-inner bg-slate-900">
                          <img
                            src={currentSlide.sponsorAvatar}
                            alt={currentSlide.sponsorName}
                            onError={(e) => handleAvatarError(e, currentSlide.sponsorName)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      </div>

                      {/* Gold Seal / Medal with 10% and Ribbon Tails (Compact) */}
                      <div className="absolute -bottom-1.5 -right-1.5 z-20 flex flex-col items-center">
                        {/* Round Golden Medal */}
                        <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full p-0.5 bg-gradient-to-tr from-[#b8860b] via-[#ffd700] to-[#fff3b0] shadow-[0_4px_12px_rgba(0,0,0,0.25)] flex items-center justify-center border border-amber-200 relative z-20">
                          <div className="w-full h-full rounded-full bg-gradient-to-b from-[#ffd54f] via-[#ffca28] to-[#ffb300] border border-[#ffecb3] flex flex-col items-center justify-center p-0.5 text-center shadow-inner relative overflow-hidden">
                            {/* Crown on top of medal */}
                            <div className="text-[7.5px] sm:text-[8.5px] text-amber-900 leading-none mb-0.5">
                              👑
                            </div>
                            {/* 10% in crimson serif */}
                            <span className="text-[#9f1239] font-black font-serif text-[11px] sm:text-xs leading-none tracking-tight">
                              10%
                            </span>
                            {/* Laurel leaf stars */}
                            <span className="text-[6.5px] sm:text-[7.5px] text-amber-900/80 font-serif leading-none mt-0.5">
                              ★★★
                            </span>
                          </div>
                        </div>

                        {/* Notched Ribbon Tails */}
                        <div className="flex items-center justify-center -mt-1 gap-0.5 z-10">
                          <div 
                            className="w-2.5 sm:w-3 h-4 sm:h-5 bg-gradient-to-b from-[#db2777] to-[#9f1239] shadow-sm origin-top -rotate-12"
                            style={{
                              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)'
                            }}
                          />
                          <div 
                            className="w-2.5 sm:w-3 h-4 sm:h-5 bg-gradient-to-b from-[#db2777] to-[#9f1239] shadow-md origin-top rotate-12"
                            style={{
                              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)'
                            }}
                          />
                        </div>
                      </div>

                    </div>

                    {hasMultipleSponsors && (
                      <button
                        type="button"
                        onClick={handleNextSponsorSlide}
                        className="custom-bg absolute right-0 sm:-right-1 z-30 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-800 hover:text-[#be185d] border border-[#d4af37]/70 shadow-md flex items-center justify-center cursor-pointer transition active:scale-90"
                        title="Siguiente patrocinador"
                        aria-label="Siguiente patrocinador"
                        id="btn-next-winner-sponsor"
                      >
                        <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    )}
                  </div>

                  {/* Pink Diamond in place of the Golden Crown */}
                  <div className="flex items-center justify-center pt-0.5 pointer-events-none">
                    <div className="relative flex items-end justify-center">
                      <img
                        src="/assets/aistudio/pink_diamond_brilliant.png"
                        alt="Diamante Rosa"
                        className="w-8 h-6 sm:w-10 sm:h-7 drop-shadow-[0_2px_6px_rgba(219,39,119,0.35)] filter brightness-110"
                      />
                      <span className="text-pink-400 text-[10px] animate-pulse -ml-1.5 -mb-0.5">✦</span>
                    </div>
                  </div>

                  {/* BENEFICIO DEL PATROCINADOR Headline */}
                  <h3 className="font-serif font-black tracking-[0.14em] sm:tracking-[0.18em] text-slate-900 uppercase text-[11px] sm:text-xs md:text-sm m-0 leading-tight max-w-full px-1">
                    BENEFICIO DEL PATROCINADOR
                  </h3>

                  {/* Glossy Ruby-Rose Pill Banner: Active Sponsor Name */}
                  <div 
                    onClick={() => {
                      if (currentSlide.sponsorModel && onSelectModel) {
                        onSelectModel(currentSlide.sponsorModel);
                      }
                    }}
                    className="px-6 sm:px-8 py-1.5 sm:py-2 rounded-full bg-gradient-to-r from-[#c2185b] via-[#e91e63] to-[#c2185b] border border-amber-300 shadow-[0_4px_14px_rgba(233,30,99,0.38),inset_0_1.5px_3px_rgba(255,255,255,0.45)] cursor-pointer hover:scale-[1.02] transition-transform duration-200 inline-block max-w-[90%]"
                    title={`Ver perfil de ${currentSlide.sponsorName}`}
                  >
                    <span className="font-serif font-bold text-sm sm:text-base md:text-lg text-white tracking-wide drop-shadow-xs block truncate">
                      {currentSlide.sponsorName}
                    </span>
                  </div>

                  {/* Reward explanation text in vertical layout */}
                  <div className="font-serif text-slate-900 leading-snug space-y-0.5 pt-0.5 text-center">
                    <p className="text-xs sm:text-sm font-bold m-0">
                      Recibe el <span className="text-[#e11d48] font-black text-xs sm:text-sm">10 %</span> por éxito
                    </p>
                    <p className="text-xs sm:text-sm font-bold m-0">
                      del patrocinio equivalente a
                    </p>
                    <p className="text-xs sm:text-sm font-black m-0 pt-0.5">
                      <span className="text-[#e11d48] font-black text-sm sm:text-base tracking-tight">+{formattedCommission}€</span> de comisión.
                    </p>
                  </div>

                  {/* Slider pagination dots & quick selector thumbnails for all winners' sponsors */}
                  {hasMultipleSponsors && (
                    <div className="w-full pt-2.5 border-t border-rose-200/80 space-y-2">
                      {/* Dots */}
                      <div className="flex items-center justify-center gap-1.5">
                        {safeSlides.map((item, sIdx) => (
                          <button
                            key={`${item.sponsorName}-${sIdx}`}
                            type="button"
                            onClick={() => setWinnerSponsorSlideIndex(sIdx)}
                            className={`custom-bg h-1.5 rounded-full transition-all duration-200 cursor-pointer border-0 p-0 ${
                              sIdx === activeIdx
                                ? 'w-5 bg-[#e11d48]'
                                : 'w-1.5 bg-rose-300 hover:bg-rose-400'
                            }`}
                            title={`${item.sponsorName} (Patrocinador de ${item.winnerName})`}
                            aria-label={`Ver patrocinador ${sIdx + 1}: ${item.sponsorName}`}
                          />
                        ))}
                      </div>

                      {/* Mini sponsor avatar strip so all 5 sponsors are visible and clickable at a glance */}
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {safeSlides.map((item, sIdx) => {
                          const isSelected = sIdx === activeIdx;
                          return (
                            <button
                              key={`thumb-${item.sponsorName}-${sIdx}`}
                              type="button"
                              onClick={() => setWinnerSponsorSlideIndex(sIdx)}
                              className={`custom-bg inline-flex items-center gap-1 px-2 py-1 rounded-full text-[9.5px] font-bold transition-all cursor-pointer border ${
                                isSelected
                                  ? 'bg-[#c2185b] text-white border-amber-300 shadow-sm scale-105'
                                  : 'bg-white/85 hover:bg-white text-slate-800 border-rose-200/90'
                              }`}
                              title={`Patrocinador de ${item.winnerName}: ${item.sponsorName}`}
                              id={`btn-winner-sponsor-slide-${sIdx}`}
                            >
                              <img
                                src={item.sponsorAvatar}
                                alt={item.sponsorName}
                                onError={(e) => handleAvatarError(e, item.sponsorName)}
                                className="w-4 h-4 rounded-full object-cover border border-amber-300/80 shrink-0"
                              />
                              <span className="truncate max-w-[68px]">
                                {item.sponsorName.split(' ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 💼 CONTENEDOR 5: MI PORTAFOLIO CREATIVO */}
          <div className="bg-white/95 border border-rose-200/90 rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xl text-center">
            <h4 className="text-xs sm:text-[13px] font-black text-amber-800 uppercase tracking-widest flex items-center justify-center gap-1.5 font-mono">
              <Wallet className="w-4 h-4 text-amber-600" />
              <span>Mi Portafolio Creativo</span>
            </h4>
            <p className="text-[11px] text-slate-600 font-medium leading-relaxed max-w-md mx-auto">
              Consulte sus retornos acumulados, movimientos de fondos u operaciones inmediatas.
            </p>
            <button
              onClick={() => {
                setCompletedSessionToDisplay(null);
                setSimulationLogs([]);
                if (onNavigateToTab) onNavigateToTab('finance');
              }}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer shadow-md"
            >
              Ir a Mi Portafolio
            </button>
          </div>

          {/* 👑 CONTENEDOR 6: MODELO LÍDER DEL RANKING (MODELO DIAMANTE #1) CON SISTEMA DE DONACIONES Y REGALOS */}
          <Top1ModelDonationCard
            models={models}
            userProfile={userProfile}
            onSelectModel={onSelectModel}
            onNavigateToTab={onNavigateToTab}
          />
      </div>

      {/* BOTTOM CONTROL ACTIONS */}
      <div className="text-center pt-3.5 pb-1 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800/80 relative z-10">
        <div className="flex items-center gap-2 text-slate-400 text-[10px] text-left font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Asignación del 10% de afiliación y 10% de comisión de plataforma ejecutado con éxito.</span>
        </div>
        
        <button
           onClick={() => {
             // Clear all participation state across EVERY round so the user is no longer enrolled anywhere
             try {
               clearAllContestParticipationStorage(userProfile);

               const activeSessId = (completedSessionToDisplay as any)?.id || 'sess-trabajadores-1';
               localStorage.removeItem(`finanzas_is_voting_phase_active_${activeSessId}`);
               localStorage.setItem(`finanzas_is_voting_phase_active_${activeSessId}`, 'false');
               localStorage.removeItem('finanzas_is_voting_phase_active');
             } catch (e) {}

             if (onFinishParticipationSession) {
               onFinishParticipationSession();
             } else {
               setCompletedSessionToDisplay(null);
               setSimulationLogs([]);
               setIsCastingPublished(false);
             }
             try {
               clearAllContestParticipationStorage(userProfile);
               window.dispatchEvent(new CustomEvent('finanzas-contest-closed'));
               window.dispatchEvent(new Event('storage'));
               window.dispatchEvent(new CustomEvent('tiktok-feed-scroll-round', { detail: { direction: 'next', force: true } }));
             } catch (e) {}
           }}
           id="btn-cerrar-concurso-podium"
           className="px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-black text-xs uppercase rounded-xl tracking-wider shadow-sm transition active:scale-95 cursor-pointer flex flex-col items-center justify-center leading-tight whitespace-nowrap"
        >
          <span>CERRAR</span>
          <span>CONCURSO</span>
        </button>
      </div>

      {/* FULL WINNING PROJECT DOSSIER MODAL EMBEDDED INSIDE PHONE SCREEN */}
      {selectedFullProject && (() => {
        const phoneScreenContainer =
          (podiumRootRef.current?.closest('#finanzas-results-in-channel') as HTMLElement | null) ||
          (typeof document !== 'undefined' ? document.getElementById('finanzas-results-in-channel') : null);

        const projectImages: string[] = Array.isArray(selectedFullProject.images)
          ? selectedFullProject.images.filter(Boolean)
          : [];
        const projectVideos: string[] = Array.isArray(selectedFullProject.videos)
          ? selectedFullProject.videos.filter(Boolean)
          : [];
        const totalMediaFiles = Math.max(projectImages.length + projectVideos.length, 2);

        const parsedBudgetItems = (() => {
          if (typeof selectedFullProject.budgetBreakdown === 'string' && selectedFullProject.budgetBreakdown.trim()) {
            const lines = selectedFullProject.budgetBreakdown
              .split('\n')
              .map((l: string) => l.trim())
              .filter(Boolean);
            const items = lines.map((line: string, idx: number) => {
              const match = line.match(/^(.*?)[:\-]\s*([\d.,]+)\s*€?/);
              if (match) {
                const numericVal = Number(match[2].replace(/\./g, '').replace(',', '.'));
                return {
                  id: `pb-${idx}`,
                  item: match[1].trim(),
                  amount: Number.isFinite(numericVal) ? numericVal : 0
                };
              }
              return { id: `pb-${idx}`, item: line, amount: 0 };
            });
            if (items.length > 0) return items;
          }
          const baseGoal = Number(selectedFullProject.fundingGoal || selectedFullProject.budget || 5000);
          return [
            { id: 'pb-def-1', item: 'Telas Origen Orgánico Certificado', amount: Math.round(baseGoal * 0.6) },
            { id: 'pb-def-2', item: 'Servicios de Patronaje y Taller', amount: Math.round(baseGoal * 0.24) },
            { id: 'pb-def-3', item: 'Book Fotográfico y Filmación Dron', amount: Math.round(baseGoal * 0.16) }
          ];
        })();

        const totalBudgetItemsSum = parsedBudgetItems.reduce(
          (acc: number, curr: { amount: number }) => acc + (curr.amount || 0),
          0
        );
        const resolvedFundingGoal =
          selectedFullProject.fundingGoal ||
          selectedFullProject.budget ||
          5000;

        const dossierModalNode = (
          <div
            className="absolute inset-0 z-[150] flex flex-col w-full h-full max-h-full p-2 overflow-hidden backdrop-blur-sm bg-slate-950/60 animate-fade-in pointer-events-auto box-border"
            id="full-project-dossier-modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedFullProject(null);
              }
            }}
            onWheel={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="bg-white border border-pink-200 rounded-2xl w-full h-full max-h-full shadow-2xl relative flex flex-col overflow-hidden animate-scale-up text-left font-sans">
              
              {/* Top Close Button + 3-STEP DIAMOND PROGRESS BAR (matching z.png / ProjectForm) */}
              <div className="px-3.5 pt-3 pb-3 border-b border-stone-200/80 bg-white relative shrink-0">
                <button 
                  type="button" 
                  onClick={() => setSelectedFullProject(null)}
                  className="custom-bg absolute top-2.5 right-2.5 z-20 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-full w-7 h-7 flex items-center justify-center focus:outline-none transition cursor-pointer"
                  title="Cerrar Dossier"
                  id="close-dossier-button"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="relative pt-1 pr-6">
                  {/* Connecting line between the 3 diamond steps */}
                  <div className="absolute top-6 left-9 right-14 h-0.5 bg-gradient-to-r from-pink-500 via-pink-300 to-pink-200 z-0" />

                  <div className="grid grid-cols-3 gap-1 relative z-10">
                    {/* Step 1: IDENTIDAD CREATIVA */}
                    <button
                      type="button"
                      onClick={() => setActiveModalTab('info')}
                      className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none bg-transparent border-0 p-0"
                      id="tab-label-info"
                    >
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center p-1.5 transition-all duration-300 ${
                          activeModalTab === 'info'
                            ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] shadow-md shadow-pink-300/45 scale-105 ring-2 ring-[#fdf2f8]'
                            : 'bg-white border-2 border-pink-300 hover:border-pink-500 shadow-xs'
                        }`}
                      >
                        <DossierDiamondIcon className="w-7 h-7" />
                      </div>
                      <span className="text-[9px] font-bold text-slate-800 bg-pink-100/70 px-1.5 py-0.5 rounded-full font-mono leading-none">
                        1
                      </span>
                      <span
                        className={`text-[8.5px] font-black uppercase tracking-wider text-center leading-tight transition-colors ${
                          activeModalTab === 'info' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                        }`}
                      >
                        IDENTIDAD CREATIVA
                      </span>
                    </button>

                    {/* Step 2: ECONOMÍA Y FONDOS */}
                    <button
                      type="button"
                      onClick={() => setActiveModalTab('financial')}
                      className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none bg-transparent border-0 p-0"
                      id="tab-label-financial"
                    >
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center p-1.5 transition-all duration-300 ${
                          activeModalTab === 'financial'
                            ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] shadow-md shadow-pink-300/45 scale-105 ring-2 ring-[#fdf2f8]'
                            : 'bg-white border-2 border-pink-300 hover:border-pink-500 shadow-xs'
                        }`}
                      >
                        <DossierDiamondIcon className="w-7 h-7" />
                      </div>
                      <span className="text-[9px] font-bold text-slate-800 bg-pink-100/70 px-1.5 py-0.5 rounded-full font-mono leading-none">
                        2
                      </span>
                      <span
                        className={`text-[8.5px] font-black uppercase tracking-wider text-center leading-tight transition-colors ${
                          activeModalTab === 'financial' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                        }`}
                      >
                        ECONOMÍA Y FONDOS
                      </span>
                    </button>

                    {/* Step 3: EQUIPO HUMANO */}
                    <button
                      type="button"
                      onClick={() => setActiveModalTab('team')}
                      className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none bg-transparent border-0 p-0"
                      id="tab-label-team"
                    >
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center p-1.5 transition-all duration-300 ${
                          activeModalTab === 'team'
                            ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] shadow-md shadow-pink-300/45 scale-105 ring-2 ring-[#fdf2f8]'
                            : 'bg-white border-2 border-pink-300 hover:border-pink-500 shadow-xs'
                        }`}
                      >
                        <DossierDiamondIcon className="w-7 h-7" />
                      </div>
                      <span className="text-[9px] font-bold text-slate-800 bg-pink-100/70 px-1.5 py-0.5 rounded-full font-mono leading-none">
                        3
                      </span>
                      <span
                        className={`text-[8.5px] font-black uppercase tracking-wider text-center leading-tight transition-colors ${
                          activeModalTab === 'team' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                        }`}
                      >
                        EQUIPO HUMANO
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Scrollable Content Container (identical structure & content to z.png / ProjectForm) */}
              <div
                id="full-project-dossier-scroll-body"
                className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 space-y-4 podium-results-scrollbar touch-pan-y overscroll-contain bg-white"
              >
                
                {/* PASO 1 DE 3: IDENTIDAD CREATIVA DEL PROYECTO */}
                {activeModalTab === 'info' && (
                  <div className="space-y-4 animate-fade-in text-left">
                    <div>
                      <span className="text-[10px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-0.5">
                        PASO 1 DE 3
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                        Identidad Creativa del Proyecto
                      </h3>
                      <p className="text-[11px] text-stone-500 leading-relaxed mt-1">
                        Define los pilares centrales de tu proyecto creativo de indumentaria, modelaje o producción de moda.
                      </p>
                    </div>

                    <hr className="border-stone-200" />

                    {/* 2-Column Grid: Título del Proyecto + Categoría Comercial */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5 min-w-0">
                        <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                          <DossierDiamondIcon className="w-3.5 h-3.5" />
                          <span>TÍTULO DEL PROYECTO *</span>
                        </label>
                        <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium break-words">
                          {selectedFullProject.title || 'Proyecto de Alta Costura'}
                        </div>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                          <Tag className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>CATEGORÍA COMERCIAL *</span>
                        </label>
                        <div className="relative w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 pr-8 text-xs text-slate-900 font-medium truncate">
                          <span>{selectedFullProject.category || 'Moda y belleza'}</span>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Lema o Descripción Breve */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                        <FileText className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <span>LEMA O DESCRIPCIÓN BREVE (MÁX. 120 CARACTERES) *</span>
                      </label>
                      <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium leading-relaxed break-words">
                        {selectedFullProject.descriptionShort || selectedFullProject.title}
                      </div>
                    </div>

                    {/* Descripción Detallada o Abstract */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                        <Sparkles className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>DESCRIPCIÓN DETALLADA O ABSTRACT *</span>
                      </label>
                      <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-medium leading-relaxed whitespace-pre-line min-h-[82px] break-words">
                        {selectedFullProject.descriptionLong}
                      </div>
                    </div>

                    {/* Collapsible Datos de Contacto y Multimedia del Proyecto */}
                    <div className="border border-pink-200/80 rounded-2xl overflow-hidden bg-pink-50/20">
                      <button
                        type="button"
                        onClick={() => setShowDossierAdvancedMedia((prev) => !prev)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left bg-pink-100/40 hover:bg-pink-100/60 transition cursor-pointer border-0"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <Sparkles className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                          <span className="text-[10px] font-bold text-slate-800 tracking-wide uppercase">
                            DATOS DE CONTACTO Y MULTIMEDIA DEL PROYECTO
                          </span>
                          <span className="text-[9.5px] text-pink-700 font-bold bg-pink-200/60 px-2 py-0.5 rounded-full shrink-0">
                            {totalMediaFiles} archivos
                          </span>
                        </div>
                        {showDossierAdvancedMedia ? (
                          <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                        )}
                      </button>

                      {showDossierAdvancedMedia && (
                        <div className="p-3.5 space-y-3.5 bg-white">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1 min-w-0">
                              <span className="text-[10px] font-bold text-slate-700 uppercase flex items-center gap-1">
                                <Mail className="w-3 h-3 text-pink-600 shrink-0" />
                                <span>Correo Electrónico *</span>
                              </span>
                              <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3 py-2 text-[11px] text-slate-900 font-medium break-all">
                                <a href={`mailto:${selectedFullProject.contactEmail}`} className="hover:underline hover:text-pink-600">
                                  {selectedFullProject.contactEmail || 'contacto@fashionfinances.net'}
                                </a>
                              </div>
                            </div>

                            <div className="space-y-1 min-w-0">
                              <span className="text-[10px] font-bold text-slate-700 uppercase flex items-center gap-1">
                                <Phone className="w-3 h-3 text-pink-600 shrink-0" />
                                <span>Teléfono Móvil *</span>
                              </span>
                              <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3 py-2 text-[11px] text-slate-900 font-medium break-all">
                                {selectedFullProject.contactPhone || '+34 654 321 098'}
                              </div>
                            </div>
                          </div>

                          {(projectImages.length > 0 || projectVideos.length > 0) && (
                            <div className="space-y-2">
                              <span className="text-[10px] font-bold text-slate-700 uppercase flex items-center gap-1">
                                <Camera className="w-3 h-3 text-pink-600 shrink-0" />
                                <span>Archivos Multimedia y Books</span>
                              </span>

                              {projectImages.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {projectImages.map((imgUrl, idx) => (
                                    <div
                                      key={`img-${idx}`}
                                      className="w-16 h-16 rounded-xl overflow-hidden border border-pink-200 shadow-2xs shrink-0 bg-stone-100"
                                    >
                                      <img
                                        src={imgUrl}
                                        alt={`Book ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}

                              {projectVideos.length > 0 && (
                                <div className="aspect-video w-full bg-slate-950 rounded-xl overflow-hidden shadow-sm border border-pink-100">
                                  <DossierResolvedVideo src={projectVideos[0]} />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Centered Action Button: [ 💎 Siguiente paso → ] */}
                    <div className="pt-2 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setActiveModalTab('financial')}
                        className="custom-bg px-7 py-2.5 rounded-full text-white font-bold text-xs bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] shadow-lg shadow-pink-600/30 hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2 border border-pink-300/40 cursor-pointer"
                      >
                        <DossierDiamondIcon className="w-4 h-4" />
                        <span>Siguiente paso</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* PASO 2 DE 3: ASPECTOS ECONÓMICOS E IMPACTO */}
                {activeModalTab === 'financial' && (
                  <div className="space-y-4 animate-fade-in text-left">
                    <div>
                      <span className="text-[10px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-0.5">
                        PASO 2 DE 3
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                        Aspectos Económicos e Impacto
                      </h3>
                      <p className="text-[11px] text-stone-500 leading-relaxed mt-1">
                        El presupuesto se define en base a la mesa de inversión que deseas calificar.
                      </p>
                    </div>

                    <hr className="border-stone-200" />

                    {/* Objetivo de Recaudación */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                        OBJETIVO DE RECAUDACIÓN (EUR) *
                      </label>
                      <div className="relative w-full bg-[#fcfbfa] border border-stone-300 rounded-xl pl-7 pr-3.5 py-2.5 text-xs text-slate-900 font-bold font-mono">
                        <span className="absolute left-3 top-2.5 text-emerald-600 font-bold">€</span>
                        <span>{Number(resolvedFundingGoal).toLocaleString('es-ES')}</span>
                      </div>
                      <span className="text-[9.5px] text-stone-400 block">
                        Meta total de financiación requerida para el desarrollo del proyecto.
                      </span>
                    </div>

                    {/* Uso Detallado de Fondos */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                        USO DETALLADO DE FONDOS (DISTRIBUCIÓN) *
                      </label>
                      <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium leading-relaxed break-words">
                        {selectedFullProject.fundUsage}
                      </div>
                    </div>

                    {/* Objetivo del Financiamiento */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                        OBJETIVO DEL FINANCIAMIENTO *
                      </label>
                      <div className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-medium leading-relaxed break-words">
                        {selectedFullProject.objective}
                      </div>
                    </div>

                    {/* Partidas de Gasto Desglosadas */}
                    <div className="bg-[#faf8f7] rounded-2xl p-3.5 border border-pink-100 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                          <span>Partidas de Gasto Desglosadas</span>
                        </span>
                        <span className="text-[10px] bg-pink-100 text-pink-800 border border-pink-200 px-2.5 py-0.5 rounded-full font-mono font-bold">
                          Total Sumado: {totalBudgetItemsSum.toLocaleString('es-ES')}€
                        </span>
                      </div>

                      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden divide-y divide-stone-100">
                        {parsedBudgetItems.map((bItem: { id: string; item: string; amount: number }) => (
                          <div key={bItem.id} className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-slate-800 flex-1 break-words">{bItem.item}</span>
                            {bItem.amount > 0 && (
                              <span className="font-mono font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded border border-pink-100 shrink-0">
                                {bItem.amount.toLocaleString('es-ES')} €
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Vídeo de Presentación del Proyecto */}
                    {projectVideos.length > 0 && (
                      <div className="bg-[#faf8f7] rounded-2xl p-3.5 border border-pink-100 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Video className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                            <span>Vídeo de Presentación del Proyecto</span>
                          </span>
                          <span className="text-[10px] bg-pink-100 text-pink-800 border border-pink-200 px-2 py-0.5 rounded-full font-mono font-bold">
                            {projectVideos.length} {projectVideos.length === 1 ? 'vídeo' : 'vídeos'}
                          </span>
                        </div>
                        <div className="flex justify-center">
                          <div className="w-full max-w-sm bg-white rounded-xl border border-pink-200/80 overflow-hidden shadow-xs">
                            <div className="relative bg-slate-950 aspect-video w-full overflow-hidden">
                              <DossierResolvedVideo src={projectVideos[0]} />
                              <span className="absolute top-2 left-2 bg-pink-600/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-md shadow-sm pointer-events-none">
                                Vídeo principal
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Documentación Oficial o Dossier Corporativo */}
                    {selectedFullProject.documentationName && selectedFullProject.documentationName !== 'Plan-de-Viabilidad-Sostenible.pdf' && (
                      <div className="bg-[#faf8f7] rounded-2xl p-3.5 border border-pink-100 space-y-2">
                        <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <UploadCloud className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                          <span>Documentación Oficial o Dossier Corporativo</span>
                        </span>
                        <div className="bg-white rounded-xl border border-dashed border-stone-300 p-3.5 text-center space-y-2">
                          <div className="mx-auto w-9 h-9 bg-pink-50 rounded-full flex items-center justify-center text-pink-600">
                            <FileText className="w-4 h-4" />
                          </div>
                          <span className="text-[11px] text-slate-700 font-bold block break-all">
                            {selectedFullProject.documentationName}
                          </span>
                          {selectedFullProject.documentationUrl && (
                            <a
                              href={selectedFullProject.documentationUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 bg-pink-50 hover:bg-pink-100 text-pink-800 border border-pink-200 text-[10px] px-3 py-1 rounded-lg font-bold transition"
                            >
                              <span>Descargar Dossier PDF</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 2 Navigation Buttons */}
                    <div className="pt-2 flex flex-wrap justify-between items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveModalTab('info')}
                        className="custom-bg px-4 py-2 rounded-full border border-stone-300 text-slate-700 font-bold text-[11px] hover:bg-stone-100 transition cursor-pointer flex items-center gap-1.5 bg-white"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver al Paso 1</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveModalTab('team')}
                        className="custom-bg px-5 py-2.5 rounded-full text-white font-bold text-[11px] bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] shadow-md shadow-pink-600/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <DossierDiamondIcon className="w-3.5 h-3.5" />
                        <span>Siguiente: Equipo Humano</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* PASO 3 DE 3: EQUIPO DETRÁS DEL BACKSTAGE */}
                {activeModalTab === 'team' && (
                  <div className="space-y-4 animate-fade-in text-left">
                    <div>
                      <span className="text-[10px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-0.5">
                        PASO 3 DE 3
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                        Equipo detrás del Backstage
                      </h3>
                      <p className="text-[11px] text-stone-500 leading-relaxed mt-1">
                        La solvencia de una propuesta recae en su talento humano. Registra los roles clave del proyecto.
                      </p>
                    </div>

                    <hr className="border-stone-200" />

                    {/* Team Members List */}
                    <div className="space-y-2.5">
                      {selectedFullProject.team && selectedFullProject.team.map((member: any, i: number) => {
                        const lower = (member.name || '').toLowerCase();
                        const isErn = lower.includes('ernesto');
                        const isAdr = lower.includes('adriana');
                        const avatarUrl = member.avatar || (
                          isErn
                            ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300'
                            : isAdr
                              ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'
                              : undefined
                        );
                        const displayName = isErn ? 'Ernesto V. S.' : member.name;

                        return (
                          <div
                            key={i}
                            className="bg-[#faf8f7] border border-pink-100 rounded-2xl p-3.5 flex flex-col gap-2 transition"
                          >
                            <div className="flex items-center gap-2.5">
                              {avatarUrl ? (
                                <img
                                  src={avatarUrl}
                                  alt={displayName}
                                  className="w-9 h-9 rounded-full object-cover border-2 border-pink-200 shadow-xs shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-600 to-rose-400 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                                  {displayName.substring(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 text-xs truncate">{displayName}</p>
                                <p className="text-[10.5px] text-stone-500 break-words">
                                  <span>Rol: <strong className="text-pink-700">{member.role}</strong></span> • <span>Exp: {member.experience || 'Acreditada'}</span>
                                </p>
                              </div>
                            </div>

                            {(member.bio || true) && (
                              <p className="text-[11px] text-stone-600 italic leading-relaxed">
                                "{member.bio || 'Diseñador integral de alta costura.'}"
                              </p>
                            )}

                            {member.profileLink && member.profileLink !== '#' && (
                              <a
                                href={member.profileLink}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] font-bold text-pink-600 hover:text-pink-800 items-center gap-1 hover:underline inline-flex"
                              >
                                <span>Visitar Perfil Profesional</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Legal Truthfulness Verification Callout */}
                    <div className="p-3.5 bg-amber-500/5 border border-amber-300/80 rounded-2xl flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
                      <div className="text-[10.5px] text-slate-700 leading-relaxed">
                        Manifiesto bajo juramento que los datos del proyecto y la viabilidad de financiamiento son <strong>100% verídicos y reales</strong> dentro del ecosistema Fashion Finances.
                      </div>
                    </div>

                    {/* Step 3 Navigation Button */}
                    <div className="pt-1 flex justify-start">
                      <button
                        type="button"
                        onClick={() => setActiveModalTab('financial')}
                        className="custom-bg px-4 py-2 rounded-full border border-stone-300 text-slate-700 font-bold text-[11px] hover:bg-stone-100 transition cursor-pointer flex items-center gap-1.5 bg-white"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver al Paso 2</span>
                      </button>
                    </div>
                  </div>
                )}

              </div>

              {/* Modal Footer with Rosa Perla y Blanco button */}
              <div className="p-3 border-t border-pink-100 bg-[#fffbfc] text-center flex flex-col items-center gap-2 shrink-0">
                <span className="text-[9px] text-slate-400 font-bold font-mono leading-tight">
                  REGISTRADO SECRETAMENTE EN PASARELAS DE ALTA COSTURA
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFullProject(null)}
                  className="custom-bg w-full px-4 py-2.5 bg-gradient-to-r from-[#ffffff] via-[#ffe4ec] to-[#ffd1dc] hover:from-[#fff8fa] hover:via-[#ffd8e4] hover:to-[#fbc0d1] text-[#831843] border border-[#f4a8b9] font-black text-[11px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer shadow-sm"
                >
                  Volver a Resultados
                </button>
              </div>

            </div>
          </div>
        );

        return phoneScreenContainer
          ? createPortal(dossierModalNode, phoneScreenContainer)
          : dossierModalNode;
      })()}

      {/* 📜 B2B SPONSORSHIP CONTRACT DETAIL MODAL FOR PODIUM VIEW */}
      {selectedPodiumSponsorDetail && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 animate-fade-in font-sans backdrop-blur-md overflow-y-auto">
          <div className="bg-white border-2 border-emerald-300 rounded-3xl w-full max-w-lg p-6 sm:p-8 text-slate-900 space-y-6 shadow-2xl relative my-auto transform scale-100 transition duration-300">
            
            {/* Absolute close button */}
            <button 
              onClick={() => setSelectedPodiumSponsorDetail(null)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition cursor-pointer border-0 shadow-3xs hover:scale-105 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header & Logo */}
            <div className="text-center space-y-3 pb-4 border-b border-dashed border-slate-200">
              {selectedPodiumSponsorDetail.logoUrl ? (
                <img 
                  src={selectedPodiumSponsorDetail.logoUrl} 
                  alt={selectedPodiumSponsorDetail.name} 
                  className="w-20 h-20 rounded-full object-cover border-2 border-emerald-400 shadow-lg mx-auto" 
                />
              ) : (
                <div className={`w-20 h-20 rounded-full flex items-center justify-center text-xl uppercase tracking-widest font-black shadow-lg mx-auto ${selectedPodiumSponsorDetail.logoStyle || 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
                  {selectedPodiumSponsorDetail.logoInitials || selectedPodiumSponsorDetail.name.substring(0, 3)}
                </div>
              )}
              
              <div>
                <span className="bg-emerald-100 text-emerald-850 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full inline-block">
                  ✓ Contrato B2B Homologado
                </span>
                <h4 className="text-xl font-black text-slate-950 mt-1.5 uppercase font-display tracking-tight">
                  {selectedPodiumSponsorDetail.name}
                </h4>
                <p className="text-xs text-slate-500 font-medium italic mt-0.5">
                  {selectedPodiumSponsorDetail.sector || 'Patrocinio Comercial'}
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
                    € {Number(selectedPodiumSponsorDetail.amount || 35000).toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">REPRESENTANTE</span>
                  <span className="text-xs font-bold text-slate-700 mt-0.5 block">
                    {userProfile.name}
                  </span>
                </div>
              </div>

              {/* Fechas de Alianza B2B */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">FECHA DE INICIO</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5 font-mono">
                    {selectedPodiumSponsorDetail.startDate || '2026-06-21'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">FIN DE ACTIVACIÓN</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5 font-mono">
                    {selectedPodiumSponsorDetail.endDate || '2026-12-31'}
                  </span>
                </div>
              </div>

              {/* Descripción de la Propuesta (Bloque de texto) */}
              <div className="space-y-1.5 text-left font-sans">
                <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono font-bold">DESCRIPCIÓN DE LA PROPUESTA (DEAL TERMS)</span>
                <div className="bg-amber-50/40 p-4 rounded-xl border border-amber-100 text-slate-750 italic leading-relaxed text-xs relative">
                  <span className="absolute -top-3 left-3 bg-amber-200 text-amber-950 text-[8px] px-1.5 py-0.5 rounded font-black font-mono">PROPUESTA OFICIAL</span>
                  "{selectedPodiumSponsorDetail.proposalDescription || 'Alianza de branding estratégico para el impulso de marcas del sector en los resultados finales del certamen de alta costura, garantizando visibilidad en podium y materiales interactivos.'}"
                </div>
              </div>

              {/* Terminos legales adicionales */}
              <div className="text-[9.5px] text-slate-400 text-center leading-relaxed pt-2 border-t border-slate-100 font-mono">
                Este dossier de contratación certifica legalmente los términos oficiales bajo el marco del simulador de resultados finales.
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  localStorage.setItem('came_from_results_podium', 'true');
                  const targetStore = selectedPodiumSponsorDetail?.storeId || 'balmain_paris_paloma';
                  localStorage.setItem('initial_selected_store_id', targetStore);
                  if (completedSessionToDisplay) {
                    try {
                      localStorage.setItem('podium_session_backup', JSON.stringify(completedSessionToDisplay));
                    } catch (e) {
                      console.error(e);
                    }
                  }
                  if (setCompletedSessionToDisplay) {
                    setCompletedSessionToDisplay(null);
                  }
                  setSelectedPodiumSponsorDetail(null);
                  if (onNavigateToTab) {
                    onNavigateToTab('casting_live');
                  }
                }}
                className="px-6 py-2.5 bg-slate-950 hover:bg-black text-amber-300 font-black text-xs rounded-xl shadow-md transition cursor-pointer border border-amber-400/40 hover:scale-[1.01] flex items-center justify-center gap-2"
              >
                <span>🛍️ Visitar Tienda Oficial</span>
              </button>
              <button
                onClick={() => setSelectedPodiumSponsorDetail(null)}
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs rounded-xl shadow-xs transition cursor-pointer border border-slate-200"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
