import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ProjectData, ProjectTeamMember } from '../types';
import { 
  FileText, 
  Trash2, 
  AlertTriangle, 
  ArrowRight, 
  ArrowLeft,
  UploadCloud, 
  CreditCard, 
  Camera, 
  Lock, 
  Check, 
  Mail, 
  Phone, 
  Eye, 
  Tag,
  Sparkles,
  Download,
  ChevronDown,
  ChevronUp,
  Video,
  Link2,
  X,
  Volume2,
  VolumeX
} from 'lucide-react';
import { generateProjectPDF } from '../utils/pdfGenerator';
import FashionsFinanceLogo from './FashionsFinanceLogo';
import luxurySidebarArtwork from '../assets/images/luxury_fashion_sidebar_1795816756530.jpg';
import luxuryFinanceSidebarArtwork from '../assets/images/luxury_finance_sidebar_1795817040019.jpg';
import luxuryBackstageSidebarArtwork from '../assets/images/luxury_backstage_sidebar_1795817339200.jpg';
import {
  storeProjectVideoFile,
  resolveProjectVideoUrl,
  getCachedProjectVideoUrl,
  saveUserUploadedProjectVideos,
  getUserUploadedProjectVideos,
  DEFAULT_SAMPLE_VIDEO_URL,
  StoredProjectVideoEntry
} from '../utils/projectVideoStorage';

interface ProjectFormProps {
  userProjects: ProjectData[];
  userId: string;
  onAddProject: (project: ProjectData) => void;
  userVerified: boolean;
  onVerifyUserToggle: () => void;
  onNavigateToTab?: (tab: 'home' | 'finance' | 'sessions' | 'create_project' | 'chat' | 'profile' | 'patrocinados' | 'saved_projects' | 'casting_live') => void;
}

// Realistic brilliant diamond image from z.png (clean transparent cutout, no background layer)
const DiamondIcon = ({ className = "w-5 h-5", alt = "Diamante" }: { className?: string; alt?: string }) => (
  <img 
    src="/assets/aistudio/diamond_transparent.webp" 
    alt={alt} 
    className={`${className} object-contain inline-block shrink-0 drop-shadow-xs select-none`} 
    draggable={false}
  />
);

const ResolvedFormVideo = ({ src }: { src: string }) => {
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

export default function ProjectForm({
  userProjects,
  userId,
  onAddProject,
  userVerified,
  onVerifyUserToggle,
  onNavigateToTab
}: ProjectFormProps) {
  // Stepper flow configuration
  const [activeStep, setActiveStep] = useState<'basic' | 'finance' | 'team'>('basic');
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const [formCardHeight, setFormCardHeight] = useState<number | null>(null);

  // Welcome Video Popup shown automatically whenever this page opens
  const [showIntroVideoPopup, setShowIntroVideoPopup] = useState<boolean>(true);
  const [isIntroVideoMuted, setIsIntroVideoMuted] = useState<boolean>(false);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!showIntroVideoPopup) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIntroVideoPopup(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const videoEl = introVideoRef.current;
    if (videoEl) {
      videoEl.muted = false;
      videoEl.volume = 1.0;
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (introVideoRef.current) {
            introVideoRef.current.muted = true;
            setIsIntroVideoMuted(true);
            introVideoRef.current.play().catch(() => {});
          }
        });
      }
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showIntroVideoPopup]);

  // Step 1: Basic Info state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Inteligencia artificial y automatización');
  const [descShort, setDescShort] = useState('');
  const [descLong, setDescLong] = useState('');
  const [contactEmail, setContactEmail] = useState('contacto@fashionfinances.net');
  const [contactPhone, setContactPhone] = useState('+34 654 321 098');
  const [showAdvancedMedia, setShowAdvancedMedia] = useState(false);

  const [imagesList, setImagesList] = useState<string[]>([
    'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?auto=format&fit=crop&q=80&w=600'
  ]);
  const [videosList, setVideosList] = useState<string[]>(() => {
    const saved = getUserUploadedProjectVideos(userId);
    if (saved.length > 0) {
      return saved.map((v) => v.key);
    }
    return [DEFAULT_SAMPLE_VIDEO_URL];
  });
  const [hoveredMedia, setHoveredMedia] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  
  // Input for adding urls dynamically
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [uploadedVideoMeta, setUploadedVideoMeta] = useState<Record<string, { name: string; sizeMB: string }>>(() => {
    const saved = getUserUploadedProjectVideos(userId);
    const metaMap: Record<string, { name: string; sizeMB: string }> = {};
    saved.forEach((v) => {
      if (v.name || v.sizeMB) {
        metaMap[v.key] = { name: v.name || 'Vídeo del proyecto', sizeMB: v.sizeMB || 'Vídeo' };
      }
    });
    return metaMap;
  });
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);

  // Step 2: Financials Info state
  const [budget, setBudget] = useState(100);
  const [fundingGoal, setFundingGoal] = useState<number>(5000);
  const [objective, setObjective] = useState('');
  const [timeline, setTimeline] = useState('');
  
  // Interactive Expense Breakdown
  const [budgetItems, setBudgetItems] = useState<{ id: string; item: string; amount: number }[]>([
    { id: 'b-1', item: 'Telas Origen Orgánico Certificado', amount: 3000 },
    { id: 'b-2', item: 'Servicios de Patronaje y Taller', amount: 1200 },
    { id: 'b-3', item: 'Book Fotográfico y Filmación Dron', amount: 800 }
  ]);
  const [newBudgetItem, setNewBudgetItem] = useState('');
  const [newBudgetAmount, setNewBudgetAmount] = useState('');

  // Documentation upload state
  const [uploadedDocName, setUploadedDocName] = useState('');
  const [uploadedDocUrl, setUploadedDocUrl] = useState('');
  const [uploadedDocSize, setUploadedDocSize] = useState<string | null>(null);
  const [docUploadError, setDocUploadError] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Step 3: Team state (restores custom founder photo if user uploaded one)
  const founderAvatarStorageKey = `ff_team_founder_avatar_${userId || 'default'}`;
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>(() => {
    let savedFounderAvatar: string | undefined = undefined;
    try {
      const stored = window.localStorage.getItem(`ff_team_founder_avatar_${userId || 'default'}`);
      if (stored && (stored.startsWith('data:image/') || stored.startsWith('http'))) {
        savedFounderAvatar = stored;
      }
    } catch {
      // Ignore storage errors (e.g. Safari private mode)
    }
    return [
      { 
        name: 'Ernesto V. S.', 
        role: 'Fundador y Diseñador', 
        experience: '5 años en el sector creativo',
        avatar: savedFounderAvatar,
        profileLink: 'https://instagram.com/ernestovs',
        bio: 'Apasionado de la sastrería minimalista y textiles orgánicos compostables.'
      }
    ];
  });
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [newMemberExp, setNewMemberExp] = useState('');
  const [newMemberProfile, setNewMemberProfile] = useState('');
  const [newMemberBio, setNewMemberBio] = useState('');
  const [newMemberAvatar, setNewMemberAvatar] = useState<string | undefined>(undefined);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useLayoutEffect(() => {
    const el = formCardRef.current;
    if (!el) return;

    const updateHeight = () => {
      const nextHeight = Math.round(el.getBoundingClientRect().height);
      if (nextHeight > 0) {
        setFormCardHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateHeight());
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [activeStep, isSuccess]);

  // Helper to add budget items
  const addBudgetItem = () => {
    if (!newBudgetItem || !newBudgetAmount) return;
    const amountVal = Number(newBudgetAmount);
    if (isNaN(amountVal) || amountVal <= 0) return;

    setBudgetItems([...budgetItems, {
      id: `bi-${Date.now()}`,
      item: newBudgetItem.trim(),
      amount: amountVal
    }]);
    setNewBudgetItem('');
    setNewBudgetAmount('');
  };

  const removeBudgetItem = (itemId: string) => {
    setBudgetItems(budgetItems.filter(item => item.id !== itemId));
  };

  // Real local .pdf upload handler for Plan de Negocio
  const processBusinessPlanPdfFile = (file: File) => {
    setDocUploadError(null);
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setDocUploadError('Por favor, selecciona únicamente un documento en formato .pdf.');
      return;
    }

    const maxBytes = 25 * 1024 * 1024; // 25 MB
    if (file.size > maxBytes) {
      setDocUploadError('El documento PDF supera el límite máximo permitido de 25 MB.');
      return;
    }

    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    setIsUploadingDoc(true);
    setUploadProgress(25);

    // For larger PDFs (> 4 MB), use an instant Object URL; for <= 4 MB store a data URL
    if (file.size > 4 * 1024 * 1024) {
      const objectUrl = URL.createObjectURL(file);
      setUploadProgress(100);
      setUploadedDocName(file.name);
      setUploadedDocUrl(objectUrl);
      setUploadedDocSize(sizeLabel);
      setIsUploadingDoc(false);
      return;
    }

    const reader = new FileReader();
    reader.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const pct = Math.min(95, Math.max(25, Math.round((evt.loaded / evt.total) * 100)));
        setUploadProgress(pct);
      }
    };
    reader.onerror = () => {
      setIsUploadingDoc(false);
      setDocUploadError('No se pudo leer el archivo PDF seleccionado. Inténtalo de nuevo.');
    };
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file);
      setUploadProgress(100);
      setUploadedDocName(file.name);
      setUploadedDocUrl(dataUrl);
      setUploadedDocSize(sizeLabel);
      setIsUploadingDoc(false);
    };
    reader.readAsDataURL(file);
  };

  const handleBusinessPlanPdfInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processBusinessPlanPdfFile(file);
  };

  const handleBusinessPlanPdfDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    processBusinessPlanPdfFile(file);
  };

  const handleDesktopFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (!isImage && !isVideo) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const resultUrl = event.target?.result as string;
        if (resultUrl) {
          if (isImage) {
            setImagesList((prev) => [...prev, resultUrl]);
          } else if (isVideo) {
            setVideosList((prev) => [...prev, resultUrl]);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const processProjectVideoFiles = (fileList: FileList | File[]) => {
    setVideoUploadError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const validVideoExtensions = /\.(mp4|webm|mov|m4v|ogv|avi|mkv)$/i;
    let rejectedAny = false;

    const persistSyncedVideos = (nextList: string[], nextMeta: Record<string, { name: string; sizeMB: string }>) => {
      const userEntries: StoredProjectVideoEntry[] = nextList
        .filter((k) => k !== DEFAULT_SAMPLE_VIDEO_URL)
        .map((k) => ({
          key: k,
          name: nextMeta[k]?.name,
          sizeMB: nextMeta[k]?.sizeMB,
          uploadedAt: Date.now()
        }));
      saveUserUploadedProjectVideos(userId, userEntries);
    };

    files.forEach((file) => {
      const isVideo = file.type.startsWith('video/') || validVideoExtensions.test(file.name);
      if (!isVideo) {
        rejectedAny = true;
        return;
      }

      void storeProjectVideoFile(file).then(({ key, name, sizeMB }) => {
        setUploadedVideoMeta((prevMeta) => {
          const updatedMeta = {
            ...prevMeta,
            [key]: { name, sizeMB }
          };
          setVideosList((prevList) => {
            const withoutSample = prevList.filter((existing) => existing !== DEFAULT_SAMPLE_VIDEO_URL && existing !== key);
            const nextList = [key, ...withoutSample];
            persistSyncedVideos(nextList, updatedMeta);
            return nextList;
          });
          return updatedMeta;
        });
      });
    });

    if (rejectedAny) {
      setVideoUploadError('Solo se admiten archivos de vídeo (MP4, MOV, WebM).');
    }
  };

  const handleProjectVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processProjectVideoFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleAddVideoUrl = () => {
    const trimmed = newVideoUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setVideoUploadError('Introduce una URL válida que empiece por http:// o https://');
      return;
    }
    setVideoUploadError(null);
    const updatedMeta = {
      ...uploadedVideoMeta,
      [trimmed]: { name: 'Vídeo por enlace externo', sizeMB: 'URL' }
    };
    setUploadedVideoMeta(updatedMeta);
    setVideosList((prev) => {
      const withoutSample = prev.filter((u) => u !== DEFAULT_SAMPLE_VIDEO_URL && u !== trimmed);
      const nextList = [trimmed, ...withoutSample];
      const userEntries: StoredProjectVideoEntry[] = nextList
        .filter((k) => k !== DEFAULT_SAMPLE_VIDEO_URL)
        .map((k) => ({
          key: k,
          name: updatedMeta[k]?.name,
          sizeMB: updatedMeta[k]?.sizeMB,
          uploadedAt: Date.now()
        }));
      saveUserUploadedProjectVideos(userId, userEntries);
      return nextList;
    });
    setNewVideoUrl('');
  };

  const handleRemoveProjectVideo = (indexToRemove: number) => {
    setVideosList((prev) => {
      const nextList = prev.filter((_, i) => i !== indexToRemove);
      const userEntries: StoredProjectVideoEntry[] = nextList
        .filter((k) => k !== DEFAULT_SAMPLE_VIDEO_URL)
        .map((k) => ({
          key: k,
          name: uploadedVideoMeta[k]?.name,
          sizeMB: uploadedVideoMeta[k]?.sizeMB,
          uploadedAt: Date.now()
        }));
      saveUserUploadedProjectVideos(userId, userEntries);
      return nextList;
    });
  };

  const processAvatarFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG, WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      reader.onload = () => {
        const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!rawDataUrl) {
          reject(new Error('Imagen vacía.'));
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 400;
            const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
            const targetW = Math.max(1, Math.round(img.width * scale));
            const targetH = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawDataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, targetW, targetH);
            resolve(canvas.toDataURL('image/jpeg', 0.86));
          } catch {
            resolve(rawDataUrl);
          }
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleTeamMemberAvatarChange = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    try {
      const optimizedDataUrl = await processAvatarFile(file);
      setTeamMembers((prev) =>
        prev.map((member, i) => (i === index ? { ...member, avatar: optimizedDataUrl } : member))
      );
      if (index === 0) {
        try {
          window.localStorage.setItem(founderAvatarStorageKey, optimizedDataUrl);
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'No se pudo cargar la foto.');
    }
  };

  const handleRemoveTeamMemberAvatar = (index: number) => {
    setTeamMembers((prev) =>
      prev.map((member, i) => (i === index ? { ...member, avatar: undefined } : member))
    );
    if (index === 0) {
      try {
        window.localStorage.removeItem(founderAvatarStorageKey);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleNewMemberAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    try {
      const optimizedDataUrl = await processAvatarFile(file);
      setNewMemberAvatar(optimizedDataUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'No se pudo cargar la foto.');
    }
  };

  const addTeamMember = () => {
    if (!newMemberName || !newMemberRole) return;
    setTeamMembers([...teamMembers, { 
      name: newMemberName, 
      role: newMemberRole, 
      experience: newMemberExp || 'Experiencia acreditada en el sector.',
      avatar: newMemberAvatar,
      profileLink: newMemberProfile || undefined,
      bio: newMemberBio || undefined
    }]);
    setNewMemberName('');
    setNewMemberRole('');
    setNewMemberExp('');
    setNewMemberProfile('');
    setNewMemberBio('');
    setNewMemberAvatar(undefined);
  };

  const removeTeamMember = (index: number) => {
    if (index === 0) return; // Founder protected
    setTeamMembers(teamMembers.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !descLong || !objective) {
      alert('Por favor, rellena todos los campos obligatorios del proyecto.');
      return;
    }

    if (!termsAccepted) {
      alert('Debe leer y aceptar los términos de veracidad legal del proyecto.');
      return;
    }

    const itemizedText = budgetItems.map(item => `${item.item}: ${item.amount}€`).join('\n');

    const newProject: ProjectData = {
      id: `proj-${Date.now()}`,
      userId,
      title,
      category,
      descriptionShort: descShort || title,
      descriptionLong: descLong,
      budget,
      objective,
      fundUsage: itemizedText || 'Desglose según partidas de gasto registradas.',
      timeline: timeline || 'Fase única de implantación en el ecosistema Fashion Finances.',
      team: teamMembers,
      termsAccepted,
      images: imagesList,
      status: 'submitted',
      fundingGoal: fundingGoal || (budget * 50),
      budgetBreakdown: itemizedText,
      videos: videosList,
      contactEmail: contactEmail || 'contacto@fashionfinances.net',
      contactPhone: contactPhone || '+34 654 321 098',
      documentationName: uploadedDocName || undefined,
      documentationUrl: uploadedDocUrl || undefined
    };

    onAddProject(newProject);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setTitle('');
      setDescShort('');
      setDescLong('');
      setObjective('');
      setTimeline('');
      setActiveStep('basic');
      if (onNavigateToTab) {
        onNavigateToTab('saved_projects');
      }
    }, 2000);
  };

  const handleDownloadPDF = () => {
    const itemizedSummary = budgetItems.map(b => `${b.item}: ${b.amount}€`).join(', ');
    generateProjectPDF({
      project: {
        title: title || 'Borrador de Proyecto',
        category,
        budget,
        fundingGoal: fundingGoal || (budget * 50),
        descriptionShort: descShort,
        descriptionLong: descLong,
        objective,
        fundUsage: itemizedSummary,
        timeline,
        team: teamMembers,
        budgetItems: budgetItems.map(b => ({ item: b.item, amount: b.amount })),
        contactEmail,
        contactPhone,
      },
      authorName: teamMembers[0]?.name || 'Ernesto V. S.'
    });
  };

  return (
    <div 
      className="w-full flex-1 flex flex-col min-h-[max(calc(100vh-140px),680px)] 2xl:min-h-[820px] bg-gradient-to-br from-[#FEF5F6] via-[#FDF2F4] to-[#FCE7F3] rounded-[32px] sm:rounded-[40px] border border-pink-200/80 p-5 sm:p-8 lg:p-12 relative overflow-hidden text-left shadow-2xl shadow-pink-950/10 font-sans"
      id="luxury-fashion-finances-portal"
    >
      {/* GLAMOROUS MODEL BACKGROUND ACCENT AT TOP-RIGHT */}
      <div className="absolute top-0 right-0 w-[460px] max-w-[50vw] h-[400px] pointer-events-none z-0 overflow-hidden">
        <img 
          src="/assets/aistudio/hero_model_clean.png" 
          alt="Fashion Model" 
          className="w-full h-full object-cover object-top opacity-90 mix-blend-multiply mask-radial-fade"
          style={{
            maskImage: 'radial-gradient(circle at 75% 30%, black 55%, transparent 95%)',
            WebkitMaskImage: 'radial-gradient(circle at 75% 30%, black 55%, transparent 95%)'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#FDF2F4]/40 to-[#FDF2F4]" />
      </div>

      {/* LUXURY TOP HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 relative z-10 border-b border-pink-200/60">
        
        {/* Brand Logo de la Página Inicial */}
        <div className="flex items-center gap-3.5 sm:gap-4 select-none">
          <FashionsFinanceLogo mode="light" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 shadow-xs" />
          <div className="flex flex-col">
            <h2 className="font-display font-semibold text-2xl sm:text-3xl lg:text-[32px] text-slate-950 leading-tight">
              Fashion Finances
            </h2>
            <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 tracking-[0.25em] uppercase mt-1 font-mono">
              Casting Live & Fashion Models
            </div>
          </div>
        </div>

        {/* Action Button: "Volver" */}
        <div className="flex items-center gap-3 relative z-20">
          {onNavigateToTab && (
            <button
              type="button"
              onClick={() => onNavigateToTab('saved_projects')}
              className="custom-bg flex items-center gap-2 px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 text-[#000000] text-xs sm:text-sm font-bold shadow-md shadow-pink-950/10 transition-all hover:scale-105 active:scale-95 border border-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#000000]" />
              <span>Volver</span>
            </button>
          )}
        </div>

      </div>

      {/* HERO SLOGAN: "Tu idea, TU SIGUIENTE NIVEL" */}
      <div className="mt-5 mb-6 text-left relative z-10 max-w-2xl">
        <span className="block text-2xl sm:text-3xl lg:text-[32px] text-[#db2777] font-['Alex_Brush',cursive] leading-none mb-1 -rotate-2 transform origin-left">
          Tu idea,
        </span>
        <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-black font-serif tracking-tight text-slate-900 leading-[1.1] uppercase">
          TU SIGUIENTE NIVEL
        </h1>
        <div className="text-[10px] sm:text-xs font-extrabold text-slate-700 tracking-[0.32em] uppercase mt-2">
          FINANCIA • CRECE • BRILLA
        </div>
      </div>

      {/* MAIN CONTAINER: SIDEBAR + FORM CARD */}
      {isSuccess ? (
        <div className="bg-slate-900 text-white rounded-3xl p-10 text-center space-y-4 max-w-xl mx-auto shadow-2xl border border-pink-500/30 animate-fade-in relative z-10 my-12">
          <div className="w-16 h-16 bg-pink-500/10 text-pink-400 border border-pink-500/40 rounded-2xl flex items-center justify-center mx-auto text-3xl">
            ✓
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-serif font-bold text-white">¡Proyecto Registrado Oficialmente!</h3>
            <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
              Tu proyecto <strong className="text-pink-400">"{title}"</strong> ya califica en el ecosistema Fashion Finances y ha quedado registrado de manera exitosa.
            </p>
          </div>
          <div className="pt-2">
            <span className="inline-block px-4 py-1.5 bg-slate-800 text-pink-300 border border-pink-500/30 rounded-full text-[10px] font-mono animate-pulse">
              Redirigiendo a tus proyectos guardados...
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 items-start relative z-10">

          {/* LEFT LUXURY COLUMN: CREATIVIDAD QUE GENERA VALOR (nueva imagen editorial más ancha y larga + textos traducibles) */}
          <div
            className="hidden lg:block shrink-0 sticky top-6 w-[275px] xl:w-[310px]"
            style={{
              height:
                activeStep === 'finance' || activeStep === 'team'
                  ? `${Math.min(Math.max(formCardHeight ?? 880, 820), 960)}px`
                  : formCardHeight
                    ? `${Math.max(formCardHeight, 760)}px`
                    : '780px'
            }}
          >
            <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-2xl border border-pink-300/70 transition-all duration-300 hover:shadow-pink-900/20 bg-[#1a0710]">
              <img
                src={
                  activeStep === 'finance'
                    ? luxuryFinanceSidebarArtwork
                    : activeStep === 'team'
                      ? luxuryBackstageSidebarArtwork
                      : luxurySidebarArtwork
                }
                alt={
                  activeStep === 'finance'
                    ? 'Aspectos Económicos e Impacto: Moda, Finanzas y Oportunidades Globales'
                    : activeStep === 'team'
                      ? 'Equipo detrás del Backstage: Moda, Finanzas y Oportunidades Globales'
                      : 'Moda, Finanzas y Oportunidades Globales'
                }
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center block select-none transition-opacity duration-300"
              />

              {/* Sutil velo superior para máxima legibilidad de la tipografía manteniendo libre la seda rosa y el detalle inferior */}
              <div
                className={`absolute inset-x-0 top-0 pointer-events-none bg-gradient-to-b from-[#1a0710]/60 via-[#220916]/40 to-transparent ${
                  activeStep === 'finance' || activeStep === 'team' ? 'h-[55%]' : 'h-[60%]'
                }`}
              />

              {/* Capa de textos y emblemas dorados (100% traducible) */}
              <div
                translate="yes"
                className={`absolute inset-x-0 top-0 px-6 pt-7 pb-4 flex flex-col items-center justify-between pointer-events-none select-text ${
                  activeStep === 'finance'
                    ? 'h-[50%]'
                    : activeStep === 'team'
                      ? 'h-[52%]'
                      : 'h-[58%]'
                }`}
              >
                {/* Emblema diamante dorado + Título principal */}
                <div className="flex flex-col items-center text-center gap-4 w-full">
                  <svg
                    viewBox="0 0 64 52"
                    fill="none"
                    className="w-12 h-10 text-[#F3D8A0] drop-shadow-[0_0_12px_rgba(243,216,160,0.6)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M15 4H49L60 18L32 48L4 18L15 4Z"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4 18H60M15 4L22 18L32 48L42 18L49 4M22 18L32 4L42 18"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <p className="m-0 font-serif font-medium uppercase tracking-[0.06em] text-[#F9F2EC] leading-[1.3] text-[17px] xl:text-[19px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                    Creatividad que genera valor
                  </p>

                  {/* Línea divisoria dorada */}
                  <div className="w-32 h-px bg-gradient-to-r from-transparent via-[#E9C98E] to-transparent relative my-1">
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#F8E2B4] shadow-[0_0_8px_#F8E2B4]" />
                  </div>
                </div>

                {/* Pilares: MODA, FINANZAS, OPORTUNIDADES GLOBALES */}
                <div className="w-full space-y-5 px-1 my-auto">
                  {/* Moda */}
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 shrink-0 flex items-center justify-center text-[#E9C98E] drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
                      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8" aria-hidden="true">
                        <path
                          d="M12 5C12 3.8 13.8 3 16 3C18.2 3 20 3.8 20 5L18.5 11.5C18.2 12.6 18.6 13.8 19.4 14.8L23 26.5C20.8 27.5 18.5 28 16 28C13.5 28 11.2 27.5 9 26.5L12.6 14.8C13.4 13.8 13.8 12.6 13.5 11.5L12 5Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                        <path d="M12.8 14H19.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </div>
                    <span className="font-sans font-semibold uppercase tracking-[0.15em] text-[#F9F2EC] text-[13px] xl:text-[14px] leading-tight drop-shadow-[0_2px_5px_rgba(0,0,0,0.65)]">
                      Moda
                    </span>
                  </div>

                  {/* Finanzas */}
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 shrink-0 flex items-center justify-center text-[#E9C98E] drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
                      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8" aria-hidden="true">
                        <path
                          d="M5 20L12 13L17 17L26 8M26 8H20M26 8V14"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M7 26V22M13 26V19M19 26V21M25 26V17"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                    <span className="font-sans font-semibold uppercase tracking-[0.15em] text-[#F9F2EC] text-[13px] xl:text-[14px] leading-tight drop-shadow-[0_2px_5px_rgba(0,0,0,0.65)]">
                      Finanzas
                    </span>
                  </div>

                  {/* Oportunidades globales */}
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 shrink-0 flex items-center justify-center text-[#E9C98E] drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
                      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8" aria-hidden="true">
                        <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.8" />
                        <ellipse cx="16" cy="16" rx="5.2" ry="11" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M5.5 12.5H26.5M5.5 19.5H26.5" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                    </div>
                    <span className="font-sans font-semibold uppercase tracking-[0.12em] text-[#F9F2EC] text-[12px] xl:text-[13px] leading-[1.35] drop-shadow-[0_2px_5px_rgba(0,0,0,0.65)]">
                      Oportunidades globales
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MAIN LUXURY WHITE FORM CARD */}
          <div
            ref={formCardRef}
            className="w-full lg:flex-1 lg:min-w-0 bg-white rounded-3xl sm:rounded-[36px] p-6 sm:p-10 shadow-2xl shadow-pink-950/5 border border-[#fce7f3] relative space-y-8"
          >
            
            {/* 3-STEP DIAMOND PROGRESS BAR */}
            <div className="relative pb-6 border-b border-stone-200/80">
              {/* Connecting line between the 3 steps */}
              <div className="absolute top-8 sm:top-10 left-12 right-12 h-0.5 bg-gradient-to-r from-pink-500 via-pink-300 to-pink-200 -z-0" />

              <div className="flex justify-between items-start relative z-10">

                {/* Step 1: IDENTIDAD CREATIVA */}
                <button
                  type="button"
                  onClick={() => setActiveStep('basic')}
                  className="flex flex-col items-center gap-2 group cursor-pointer focus:outline-none"
                >
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center p-2 transition-all duration-300 ${
                    activeStep === 'basic'
                      ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] text-[#be185d] shadow-xl shadow-pink-300/45 scale-105 ring-4 ring-[#fdf2f8]'
                      : 'bg-white border-2 border-pink-300 text-pink-600 hover:border-pink-500 shadow-sm hover:scale-105'
                  }`}>
                    <DiamondIcon className="w-12 h-12 sm:w-16 sm:h-16 drop-shadow-md transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 bg-pink-100/70 px-2 py-0.5 rounded-full font-mono">1</span>
                  <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                    activeStep === 'basic' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                  }`}>
                    IDENTIDAD CREATIVA
                  </span>
                </button>

                {/* Step 2: ECONOMÍA Y FONDOS */}
                <button
                  type="button"
                  onClick={() => setActiveStep('finance')}
                  className="flex flex-col items-center gap-2 group cursor-pointer focus:outline-none"
                >
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center p-2 transition-all duration-300 ${
                    activeStep === 'finance'
                      ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] text-[#be185d] shadow-xl shadow-pink-300/45 scale-105 ring-4 ring-[#fdf2f8]'
                      : 'bg-white border-2 border-pink-300 text-pink-600 hover:border-pink-500 shadow-sm hover:scale-105'
                  }`}>
                    <DiamondIcon className="w-12 h-12 sm:w-16 sm:h-16 drop-shadow-md transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 bg-pink-100/70 px-2 py-0.5 rounded-full font-mono">2</span>
                  <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                    activeStep === 'finance' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                  }`}>
                    ECONOMÍA Y FONDOS
                  </span>
                </button>

                {/* Step 3: EQUIPO HUMANO */}
                <button
                  type="button"
                  onClick={() => setActiveStep('team')}
                  className="flex flex-col items-center gap-2 group cursor-pointer focus:outline-none"
                >
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center p-2 transition-all duration-300 ${
                    activeStep === 'team'
                      ? 'bg-gradient-to-tr from-[#fdf2f8] via-[#fce7f3] to-[#fbcfe8] border-2 border-[#f9a8d4] text-[#be185d] shadow-xl shadow-pink-300/45 scale-105 ring-4 ring-[#fdf2f8]'
                      : 'bg-white border-2 border-pink-300 text-pink-600 hover:border-pink-500 shadow-sm hover:scale-105'
                  }`}>
                    <DiamondIcon className="w-12 h-12 sm:w-16 sm:h-16 drop-shadow-md transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 bg-pink-100/70 px-2 py-0.5 rounded-full font-mono">3</span>
                  <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                    activeStep === 'team' ? 'text-[#db2777]' : 'text-slate-600 group-hover:text-pink-600'
                  }`}>
                    EQUIPO HUMANO
                  </span>
                </button>

              </div>
            </div>

            {/* FORM CONTAINER */}
            <form onSubmit={(e) => e.preventDefault()} className="space-y-6">

              {/* STEP 1: IDENTIDAD CREATIVA */}
              {activeStep === 'basic' && (
                <div className="space-y-6 animate-fade-in text-left">
                  
                  {/* Step Title Header */}
                  <div>
                    <span className="text-[11px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-1">
                      PASO 1 DE 3
                    </span>
                    <h3 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-900 tracking-tight leading-tight">
                      Identidad Creativa del Proyecto
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-500 leading-relaxed mt-1.5">
                      Define los pilares centrales de tu proyecto creativo de indumentaria, modelaje o producción de moda.
                    </p>
                  </div>

                  <hr className="border-stone-200" />

                  {/* Form Fields matching Registro_de_Moda_y_Finanzas_de_Lujo */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    
                    {/* TÍTULO DEL PROYECTO */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                        <DiamondIcon className="w-4 h-4 text-amber-600" />
                        <span>TÍTULO DEL PROYECTO *</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Ej. Eco-Lux Runway Primavera"
                        className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-stone-400 font-medium focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 transition"
                      />
                    </div>

                    {/* CATEGORÍA COMERCIAL */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                        <Tag className="w-4 h-4 text-rose-600" />
                        <span>CATEGORÍA COMERCIAL *</span>
                      </label>
                      <div className="relative">
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 font-medium appearance-none focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 transition cursor-pointer pr-10"
                        >
                          <option value="Inteligencia artificial y automatización">Inteligencia artificial y automatización</option>
                          <option value="Agricultura y alimentos">Agricultura y alimentos</option>
                          <option value="Realidad virtual y aumentada">Realidad virtual y aumentada</option>
                          <option value="Energía y recursos">Energía y recursos</option>
                          <option value="Transporte y movilidad">Transporte y movilidad</option>
                          <option value="Gaming y e-sports">Gaming y e-sports</option>
                          <option value="Ciberseguridad">Ciberseguridad</option>
                          <option value="Marketplace">Marketplace</option>
                          <option value="Moda y belleza">Moda y belleza</option>
                          <option value="Bienes raíces o proptech">Bienes raíces o proptech</option>
                          <option value="Tecnología y software">Tecnología y software</option>
                          <option value="Salud y biotecnología">Salud y biotecnología</option>
                          <option value="Educación y formación">Educación y formación</option>
                          <option value="Finanzas y fintech">Finanzas y fintech</option>
                          <option value="Sostenibilidad o impacto ambiental">Sostenibilidad o impacto ambiental</option>
                          <option value="Comercio y retail">Comercio y retail</option>
                          <option value="Servicios profesionales">Servicios profesionales</option>
                          <option value="Operaciones o logística">Operaciones o logística</option>
                          <option value="Turismo y viajes">Turismo y viajes</option>
                          <option value="Hostelería y restauración">Hostelería y restauración</option>
                          <option value="Construcción e infraestructura">Construcción e infraestructura</option>
                          <option value="Industria y manufactura">Industria y manufactura</option>
                          <option value="Telecomunicaciones">Telecomunicaciones</option>
                          <option value="Medios de comunicación">Medios de comunicación</option>
                          <option value="Marketing y publicidad">Marketing y publicidad</option>
                          <option value="Recursos humanos y empleo">Recursos humanos y empleo</option>
                          <option value="Legal o legaltech">Legal o legaltech</option>
                          <option value="Seguros o insurtech">Seguros o insurtech</option>
                          <option value="Economía colaborativa">Economía colaborativa</option>
                          <option value="Arte y cultura">Arte y cultura</option>
                          <option value="Música y audio">Música y audio</option>
                          <option value="Deportes y fitness">Deportes y fitness</option>
                          <option value="Mascotas">Mascotas</option>
                          <option value="Hogar y decoración">Hogar y decoración</option>
                          <option value="Electrónica de consumo">Electrónica de consumo</option>
                          <option value="Automoción">Automoción</option>
                          <option value="Aeroespacial y defensa">Aeroespacial y defensa</option>
                          <option value="Blockchain y Web3">Blockchain y Web3</option>
                          <option value="Criptomonedas">Criptomonedas</option>
                          <option value="IoT (Internet de las Cosas)">IoT (Internet de las Cosas)</option>
                          <option value="Robótica">Robótica</option>
                          <option value="Smart Cities">Smart Cities</option>
                          <option value="Gobierno o GovTech">Gobierno o GovTech</option>
                          <option value="ONG e impacto social">ONG e impacto social</option>
                          <option value="Eventos">Eventos</option>
                          <option value="Lujo">Lujo</option>
                          <option value="Infantil y familia">Infantil y familia</option>
                          <option value="Recursos naturales y minería">Recursos naturales y minería</option>
                          <option value="Ciencia e investigación">Ciencia e investigación</option>
                          <option value="Otros">Otros</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3.5 top-4 pointer-events-none" />
                      </div>
                    </div>

                  </div>

                  {/* LEMA O DESCRIPCIÓN BREVE */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                      <FileText className="w-4 h-4 text-slate-600" />
                      <span>LEMA O DESCRIPCIÓN BREVE (MÁX. 120 CARACTERES) *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={descShort}
                      onChange={(e) => setDescShort(e.target.value)}
                      placeholder="Ej. Fusión de lino biodegradable de Galicia con cortes futuristas y alta costura."
                      maxLength={120}
                      className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-stone-400 font-medium focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 transition"
                    />
                  </div>

                  {/* DESCRIPCIÓN DETALLADA O ABSTRACT */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4 text-rose-600" />
                      <span>DESCRIPCIÓN DETALLADA O ABSTRACT *</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={descLong}
                      onChange={(e) => setDescLong(e.target.value)}
                      placeholder="¿Cuál es la visión comercial del proyecto? ¿Cómo vas a promocionar sus diseños en pasarelas compartidas con influencers? Explica aquí la estética, cortes de tela, inspiraciones artísticas y materialidad..."
                      className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-stone-400 font-medium focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 transition resize-none leading-relaxed"
                    />
                  </div>

                  {/* COLLAPSIBLE ADVANCED MEDIA & CONTACT DETAILS */}
                  <div className="border border-pink-200/80 rounded-2xl overflow-hidden bg-pink-50/20">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedMedia(!showAdvancedMedia)}
                      className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-pink-100/40 hover:bg-pink-100/60 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-pink-600" />
                        <span className="text-xs font-bold text-slate-800 tracking-wide uppercase">
                          Datos de Contacto y Multimedia del Proyecto
                        </span>
                        <span className="text-[10px] text-pink-700 font-bold bg-pink-200/60 px-2 py-0.5 rounded-full">
                          {imagesList.length + videosList.length} archivos
                        </span>
                      </div>
                      {showAdvancedMedia ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
                    </button>

                    {showAdvancedMedia && (
                      <div className="p-5 space-y-5 bg-white">
                        {/* Contact info inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-pink-600" />
                              Correo Electrónico *
                            </label>
                            <input
                              type="email"
                              value={contactEmail}
                              onChange={(e) => setContactEmail(e.target.value)}
                              className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-pink-600" />
                              Teléfono Móvil *
                            </label>
                            <input
                              type="tel"
                              value={contactPhone}
                              onChange={(e) => setContactPhone(e.target.value)}
                              className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                            />
                          </div>
                        </div>

                        {/* Media previews */}
                        <div className="space-y-3">
                          <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-pink-600" />
                            Archivos Multimedia y Books
                          </label>

                          <div className="flex flex-wrap gap-3">
                            {imagesList.map((url, index) => (
                              <div 
                                key={index} 
                                onMouseEnter={() => setHoveredMedia({ url, type: 'image' })}
                                onMouseLeave={() => setHoveredMedia(null)}
                                className="relative group w-24 h-24 rounded-2xl overflow-hidden border border-pink-200 shadow-sm shrink-0 hover:scale-105 transition bg-stone-100"
                              >
                                <img src={url} alt={`Preview ${index}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                  <Eye className="w-4 h-4 text-white" />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setImagesList(imagesList.filter((_, i) => i !== index))}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[9px] flex items-center justify-center font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                            {videosList.map((url, index) => (
                              <div 
                                key={index} 
                                onMouseEnter={() => {
                                  void resolveProjectVideoUrl(url).then((resolved) => {
                                    if (resolved) setHoveredMedia({ url: resolved, type: 'video' });
                                  });
                                }}
                                onMouseLeave={() => setHoveredMedia(null)}
                                className="relative group w-24 h-24 rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col items-center justify-center shrink-0 p-2 text-white"
                              >
                                <span className="font-bold text-[10px]">📹 Video</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveProjectVideo(index)}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[9px] flex items-center justify-center font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>

                          {/* Desktop file upload */}
                          <div className="border border-dashed border-stone-300 rounded-xl p-4 text-center bg-[#faf8f7] hover:bg-pink-50/30 transition">
                            <input
                              type="file"
                              id="desktop-media-upload"
                              multiple
                              accept="image/*,video/*"
                              className="hidden"
                              onChange={handleDesktopFilesUpload}
                            />
                            <label htmlFor="desktop-media-upload" className="cursor-pointer flex flex-col items-center gap-1.5">
                              <UploadCloud className="w-5 h-5 text-pink-600" />
                              <span className="text-xs font-bold text-slate-800">Subir imágenes o vídeos desde el dispositivo</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PRIMARY ACTION BUTTON: [ 💎 Siguiente paso → ] */}
                  <div className="pt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setActiveStep('finance')}
                      className="px-10 py-3.5 rounded-full text-white font-bold text-sm bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] shadow-lg shadow-pink-600/35 hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 border border-pink-300/40 cursor-pointer"
                    >
                      <DiamondIcon className="w-4 h-4" />
                      <span>Siguiente paso</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              )}

              {/* STEP 2: FINANZAS E IMPACTO */}
              {activeStep === 'finance' && (
                <div className="space-y-6 animate-fade-in text-left">
                  
                  {/* Step Title Header */}
                  <div>
                    <span className="text-[11px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-1">
                      PASO 2 DE 3
                    </span>
                    <h3 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-900 tracking-tight leading-tight">
                      Aspectos Económicos e Impacto
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-500 leading-relaxed mt-1.5">
                      El presupuesto se define en base a la mesa de inversión que deseas calificar.
                    </p>
                  </div>

                  <hr className="border-stone-200" />

                  {/* Goal */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Objetivo de Recaudación (EUR) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-3 text-sm text-emerald-600 font-bold font-mono">€</span>
                      <input
                        type="number"
                        required
                        value={fundingGoal}
                        onChange={(e) => setFundingGoal(Number(e.target.value))}
                        placeholder="Ej. 5000"
                        className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl pl-8 pr-4 py-3 text-sm text-slate-900 font-bold font-mono focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <span className="text-[10px] text-stone-400 block">
                      Meta total de financiación requerida para el desarrollo del proyecto.
                    </span>
                  </div>

                  {/* Objective */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Objetivo del Financiamiento *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      placeholder="Ej. Financiar la compra de hilos reciclados de alta resistencia y organizar una pasarela filmada para las redes de afiliados de nuestras modelos sponsors."
                      className="w-full bg-[#fcfbfa] border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-stone-400 font-medium focus:outline-none focus:border-pink-500 resize-none leading-relaxed"
                    />
                  </div>

                  {/* Expense Breakdown */}
                  <div className="bg-[#faf8f7] rounded-2xl p-5 border border-pink-100 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-pink-600" />
                          Partidas de Gasto Desglosadas
                        </span>
                        <p className="text-xs text-stone-500 leading-relaxed">
                          Describe cada uno de los gastos que vas a tener.
                        </p>
                      </div>
                      <span className="text-xs bg-pink-100 text-pink-800 border border-pink-200 px-3 py-1 rounded-full font-mono font-bold shrink-0">
                        Total Sumado: {budgetItems.reduce((acc, current) => acc + current.amount, 0)}€
                      </span>
                    </div>

                    <div className="bg-white rounded-xl border border-stone-200 overflow-hidden divide-y divide-stone-100 max-h-48 overflow-y-auto">
                      {budgetItems.map(item => (
                        <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-slate-800 flex-1">{item.item}</span>
                          <span className="font-mono font-bold text-pink-600 bg-pink-50 px-2.5 py-1 rounded border border-pink-100">{item.amount} €</span>
                          <button
                            type="button"
                            onClick={() => removeBudgetItem(item.id)}
                            className="text-red-500 hover:text-red-700 bg-red-50 p-1.5 rounded-lg transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Concepto de gasto (Ej. Telas seda, Patronaje)"
                        value={newBudgetItem}
                        onChange={(e) => setNewBudgetItem(e.target.value)}
                        className="bg-white border border-stone-300 rounded-xl flex-1 px-3.5 py-2 text-xs text-slate-800 focus:outline-none"
                      />
                      <input
                        type="number"
                        placeholder="Monto €"
                        value={newBudgetAmount}
                        onChange={(e) => setNewBudgetAmount(e.target.value)}
                        className="w-24 bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-mono font-bold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={addBudgetItem}
                        className="bg-slate-900 hover:bg-pink-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        + Añadir
                      </button>
                    </div>
                  </div>

                  {/* Vídeo del Proyecto (Subida directa desde dispositivo o URL) */}
                  <div className="bg-[#faf8f7] rounded-2xl p-5 border border-pink-100 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="project-step2-video-upload"
                        className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5"
                      >
                        <Video className="w-4 h-4 text-pink-600" />
                        <span>Vídeo de Presentación del Proyecto</span>
                      </label>
                      <span className="text-[11px] bg-pink-100 text-pink-800 border border-pink-200 px-3 py-0.5 rounded-full font-mono font-bold">
                        {videosList.length} {videosList.length === 1 ? 'vídeo' : 'vídeos'}
                      </span>
                    </div>

                    <p className="text-[11px] text-stone-500 leading-relaxed">
                      Sube un vídeo presentando tu colección, pasarela, prototipo o pitch comercial para que los inversores y modelos sponsors puedan verlo antes de votar.
                    </p>

                    {/* Zona Drag & Drop + Selector de archivo de vídeo */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingVideo(true);
                      }}
                      onDragLeave={() => setIsDraggingVideo(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingVideo(false);
                        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                          processProjectVideoFiles(e.dataTransfer.files);
                        }
                      }}
                      className={`bg-white rounded-xl border-2 border-dashed p-5 text-center transition-all ${
                        isDraggingVideo
                          ? 'border-pink-500 bg-pink-50/60 scale-[1.01]'
                          : 'border-stone-300 hover:border-pink-400 hover:bg-pink-50/20'
                      }`}
                    >
                      <input
                        type="file"
                        id="project-step2-video-upload"
                        accept="video/mp4,video/webm,video/quicktime,video/*"
                        multiple
                        className="hidden"
                        onChange={handleProjectVideoUpload}
                      />
                      <label
                        htmlFor="project-step2-video-upload"
                        className="cursor-pointer flex flex-col items-center justify-center gap-2"
                      >
                        <div className="w-11 h-11 rounded-full bg-pink-50 border border-pink-200 flex items-center justify-center text-pink-600">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-slate-800">
                          Subir vídeo de tu proyecto desde tu dispositivo
                        </span>
                        <span className="text-[11px] text-stone-400">
                          Arrastra y suelta aquí o haz clic para elegir archivo (MP4, MOV, WebM)
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] text-white text-[11px] font-bold shadow-sm hover:brightness-110 transition">
                          <Video className="w-3.5 h-3.5" />
                          <span>Seleccionar vídeo</span>
                        </span>
                      </label>
                    </div>

                    {/* Enlace opcional directo de vídeo */}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Link2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="url"
                          value={newVideoUrl}
                          onChange={(e) => setNewVideoUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddVideoUrl();
                            }
                          }}
                          placeholder="O pega un enlace directo de vídeo (https://.../mi-proyecto.mp4)"
                          className="w-full bg-white border border-stone-300 rounded-xl pl-8 pr-3.5 py-2 text-xs text-slate-800 placeholder-stone-400 focus:outline-none focus:border-pink-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddVideoUrl}
                        className="bg-slate-900 hover:bg-pink-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        + Añadir enlace
                      </button>
                    </div>

                    {videoUploadError && (
                      <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{videoUploadError}</span>
                      </div>
                    )}

                    {/* Vista previa reproducible de los vídeos subidos (centrada) */}
                    {videosList.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-4 pt-1">
                        {videosList.map((videoSrc, idx) => {
                          const meta = uploadedVideoMeta[videoSrc];
                          return (
                            <div
                              key={`${videoSrc.slice(0, 48)}-${idx}`}
                              className="w-full max-w-3xl bg-white rounded-2xl border-2 border-pink-200/90 overflow-hidden shadow-md flex flex-col"
                            >
                              <div className="relative bg-slate-950 aspect-video w-full overflow-hidden">
                                <ResolvedFormVideo src={videoSrc} />
                                {idx === 0 && (
                                  <span className="absolute top-3 left-3 bg-pink-600/95 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md pointer-events-none">
                                    Vídeo principal
                                  </span>
                                )}
                              </div>
                              <div className="px-4 py-3 flex items-center justify-between gap-3 bg-white border-t border-stone-100">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                                    {meta?.name || `Vídeo del proyecto #${idx + 1}`}
                                  </p>
                                  <p className="text-[11px] text-stone-400 font-mono">
                                    {meta?.sizeMB ? (meta.sizeMB === 'URL' ? 'Enlace externo' : `${meta.sizeMB} MB · Listo`) : 'Vídeo adjunto'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveProjectVideo(idx)}
                                  className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl border border-rose-200/70 transition cursor-pointer shrink-0"
                                  title="Eliminar vídeo"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Document upload (real local .pdf file upload) */}
                  <div className="bg-[#faf8f7] rounded-2xl p-5 border border-pink-100 space-y-3">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <UploadCloud className="w-4 h-4 text-pink-600" />
                      Documentación Oficial o Dossier Corporativo
                    </label>

                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleBusinessPlanPdfDrop}
                      className="bg-white rounded-xl border border-dashed border-stone-300 hover:border-pink-400 transition p-5 text-center space-y-3"
                    >
                      {isUploadingDoc ? (
                        <div className="space-y-2 py-2">
                          <span className="text-xs text-pink-600 font-bold block animate-pulse">Cargando documento PDF desde tu equipo...</span>
                          <div className="w-full bg-stone-200 rounded-full h-2 overflow-hidden mx-auto max-w-xs">
                            <div className="bg-gradient-to-r from-pink-500 to-rose-400 h-full transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
                          </div>
                          <span className="text-[10px] text-stone-400 font-mono block">{uploadProgress}% Completado</span>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="mx-auto w-10 h-10 bg-pink-50 rounded-full flex items-center justify-center text-pink-600">
                            <FileText className="w-5 h-5" />
                          </div>
                          {(uploadedDocName || uploadedDocSize) && (
                            <div className="space-y-0.5">
                              {uploadedDocName && (
                                <span className="text-xs text-slate-700 font-bold block break-all">
                                  {uploadedDocName}
                                </span>
                              )}
                              {uploadedDocSize && (
                                <span className="text-[10.5px] text-emerald-600 font-semibold block">
                                  ✓ Archivo PDF cargado ({uploadedDocSize})
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 justify-center pt-1">
                            <input
                              id="business-plan-pdf-input"
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={handleBusinessPlanPdfInputChange}
                              className="hidden"
                            />
                            <label
                              htmlFor="business-plan-pdf-input"
                              className="inline-flex items-center gap-1.5 bg-pink-50 hover:bg-pink-100 text-pink-800 border border-pink-200 hover:border-pink-300 text-xs px-4 py-2 rounded-xl font-bold transition cursor-pointer shadow-2xs"
                            >
                              <span>📄 Cargar Plan de Negocio.pdf</span>
                            </label>
                            {uploadedDocSize && uploadedDocUrl && (
                              <a
                                href={uploadedDocUrl}
                                download={uploadedDocName}
                                className="inline-flex items-center gap-1.5 bg-white hover:bg-stone-50 text-slate-700 border border-stone-200 text-xs px-3 py-2 rounded-xl font-semibold transition"
                              >
                                <Download className="w-3.5 h-3.5 text-pink-600" />
                                <span>Descargar</span>
                              </a>
                            )}
                          </div>

                          {docUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 pt-1 m-0">
                              {docUploadError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="pt-6 flex justify-between items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveStep('basic')}
                      className="px-6 py-3 rounded-full border border-stone-300 text-slate-700 font-bold text-xs hover:bg-stone-100 transition cursor-pointer flex items-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Volver al Paso 1</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveStep('team')}
                      className="px-10 py-3.5 rounded-full text-white font-bold text-sm bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] shadow-lg shadow-pink-600/35 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <DiamondIcon className="w-4 h-4" />
                      <span>Siguiente: Equipo Humano</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              )}

              {/* STEP 3: EQUIPO HUMANO */}
              {activeStep === 'team' && (
                <div className="space-y-6 animate-fade-in text-left">
                  
                  {/* Step Title Header */}
                  <div>
                    <span className="text-[11px] font-extrabold text-amber-800/90 uppercase tracking-[0.2em] block mb-1">
                      PASO 3 DE 3
                    </span>
                    <h3 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-900 tracking-tight leading-tight">
                      Equipo detrás del Backstage
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-500 leading-relaxed mt-1.5">
                      La solvencia de una propuesta recae en su talento humano. Registra los roles clave del proyecto.
                    </p>
                  </div>

                  <hr className="border-stone-200" />

                  {/* Registered team list */}
                  <div className="space-y-3">
                    {avatarError && (
                      <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{avatarError}</span>
                      </div>
                    )}

                    {teamMembers.map((m, idx) => {
                      const inputId = `team-member-avatar-upload-${idx}`;
                      return (
                        <div 
                          key={idx} 
                          className="bg-[#faf8f7] border border-pink-100 rounded-2xl p-4 flex flex-col gap-2 transition"
                        >
                          <div className="flex flex-wrap justify-between items-start gap-3">
                            <div className="flex items-center gap-3.5">
                              {/* Editable avatar photo */}
                              <label
                                htmlFor={inputId}
                                title="Haz clic para cambiar la foto"
                                className="relative w-12 h-12 rounded-full cursor-pointer group shrink-0 block"
                              >
                                <input
                                  id={inputId}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleTeamMemberAvatarChange(idx, e)}
                                  className="hidden"
                                />
                                {m.avatar ? (
                                  <img
                                    src={m.avatar}
                                    alt={m.name}
                                    referrerPolicy="no-referrer"
                                    className="w-12 h-12 rounded-full object-cover border-2 border-pink-300 shadow-sm group-hover:brightness-90 transition"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-pink-600 to-rose-400 text-white flex items-center justify-center font-bold text-xs shadow-sm group-hover:brightness-95 transition">
                                    {m.name.substring(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white border border-pink-300 text-pink-600 flex items-center justify-center shadow-xs group-hover:bg-pink-600 group-hover:text-white group-hover:border-pink-600 transition">
                                  <Camera className="w-2.5 h-2.5" />
                                </span>
                              </label>

                              <div>
                                <p className="font-bold text-slate-900 text-sm">{m.name}</p>
                                <p className="text-xs text-stone-500">
                                  <span>Rol: <strong className="text-pink-700">{m.role}</strong></span> • <span>Exp: {m.experience}</span>
                                </p>
                              </div>
                            </div>

                            {(m.avatar || idx > 0) && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {m.avatar && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTeamMemberAvatar(idx)}
                                    className="custom-bg px-2.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 text-[11px] font-semibold transition cursor-pointer"
                                    title="Quitar foto"
                                  >
                                    Quitar
                                  </button>
                                )}

                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => removeTeamMember(idx)}
                                    className="custom-bg p-1.5 text-rose-500 hover:text-rose-700 bg-white rounded-lg border border-rose-200 transition cursor-pointer"
                                    title="Eliminar miembro"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {m.bio && (
                            <p className="text-xs text-stone-600 pl-15 italic">"{m.bio}"</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add member box */}
                  <div className="p-5 bg-white rounded-2xl border border-dashed border-pink-300 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                        + Añadir Miembro del Equipo
                      </span>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="new-team-member-avatar-input"
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-[11px] font-bold transition cursor-pointer"
                        >
                          <input
                            id="new-team-member-avatar-input"
                            type="file"
                            accept="image/*"
                            onChange={handleNewMemberAvatarChange}
                            className="hidden"
                          />
                          {newMemberAvatar ? (
                            <img
                              src={newMemberAvatar}
                              alt="Vista previa"
                              referrerPolicy="no-referrer"
                              className="w-5 h-5 rounded-full object-cover border border-pink-300"
                            />
                          ) : (
                            <Camera className="w-3.5 h-3.5" />
                          )}
                          <span>{newMemberAvatar ? 'Cambiar foto' : 'Añadir foto (opcional)'}</span>
                        </label>
                        {newMemberAvatar && (
                          <button
                            type="button"
                            onClick={() => setNewMemberAvatar(undefined)}
                            className="custom-bg px-2 py-1 text-[11px] font-semibold text-stone-500 hover:text-rose-600 cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Nombre completo *"
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        className="bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                      />
                      <input
                        type="text"
                        placeholder="Función / Rol *"
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value)}
                        className="bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                      />
                      <input
                        type="text"
                        placeholder="Experiencia"
                        value={newMemberExp}
                        onChange={(e) => setNewMemberExp(e.target.value)}
                        className="bg-[#fcfbfa] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={addTeamMember}
                      className="custom-bg w-full py-2.5 bg-slate-900 hover:bg-pink-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Añadir Miembro
                    </button>
                  </div>

                  {/* Legal terms check */}
                  <div className="p-5 bg-amber-500/5 border border-amber-300/80 rounded-2xl space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="w-5 h-5 text-pink-600 mt-0.5 focus:ring-0 cursor-pointer shrink-0 rounded border-amber-300 accent-pink-600"
                      />
                      <div className="text-xs text-slate-700 leading-relaxed">
                        Manifiesto bajo juramento que los datos del proyecto y la viabilidad de financiamiento son <strong>100% verídicos y reales</strong>. Consiento que cualquier información falsa resultará en la exclusión inmediata del ecosistema Fashion Finances.
                      </div>
                    </label>
                  </div>

                  {/* Submission and PDF */}
                  <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveStep('finance')}
                      className="px-6 py-3 rounded-full border border-stone-300 text-slate-700 font-bold text-xs hover:bg-stone-100 transition cursor-pointer flex items-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Volver al Paso 2</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleDownloadPDF}
                        className="px-6 py-3 rounded-full bg-white hover:bg-pink-50 text-pink-800 border border-pink-300 text-xs font-bold flex items-center gap-2 transition shadow-sm cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-pink-600" />
                        <span>Descargar Dossier PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!termsAccepted}
                        className={`px-8 py-3.5 rounded-full text-white font-bold text-xs sm:text-sm flex items-center gap-2.5 transition-all shadow-lg ${
                          termsAccepted
                            ? 'bg-gradient-to-r from-[#e11d48] via-[#db2777] to-[#be185d] shadow-pink-600/35 hover:scale-105 active:scale-95 cursor-pointer'
                            : 'bg-stone-300 cursor-not-allowed text-stone-500'
                        }`}
                      >
                        <DiamondIcon className="w-4 h-4" />
                        <span>Registrar Proyecto Oficialmente</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                </div>
              )}

            </form>

          </div>

        </div>
      )}

      {/* LUXURY FOOTER MATCHING SCREENSHOT */}
      <div className="mt-14 pt-8 border-t border-amber-300/50 flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
        <div className="flex-1 flex flex-col items-center">
          <div className="flex items-center gap-4 text-amber-900/90 text-xs font-black tracking-[0.35em] uppercase font-serif">
            <span className="w-12 sm:w-20 h-px bg-amber-400"></span>
            <span>FASHION FINANCES</span>
            <span className="w-12 sm:w-20 h-px bg-amber-400"></span>
          </div>
          <span className="text-[10px] text-slate-600 font-bold tracking-[0.25em] uppercase mt-1.5 font-sans">
            DONDE LA MODA SE ENCUENTRA CON EL FUTURO
          </span>
        </div>

        <div className="text-center sm:text-right shrink-0">
          <span className="font-['Alex_Brush',cursive] text-3xl sm:text-4xl text-[#db2777] block leading-tight drop-shadow-xs">
            Dream Invest Grow ♡
          </span>
        </div>
      </div>

      {/* LIGHTBOX PREVIEW MODAL FOR MEDIA HOVER */}
      <AnimatePresence>
        {hoveredMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.92, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 10 }}
              transition={{ type: 'spring', damping: 24, stiffness: 230 }}
              className="relative bg-transparent p-0 rounded-3xl shadow-[0_25px_80px_rgba(15,23,42,0.45)] border-2 border-white/80 max-w-[90vw] sm:max-w-[78vw] md:max-w-[760px] lg:max-w-[860px] max-h-[82vh] flex flex-col items-center justify-center z-10 overflow-hidden pointer-events-none"
            >
              {hoveredMedia.type === 'image' ? (
                <img
                  src={hoveredMedia.url}
                  alt="Vista Previa"
                  className="w-auto h-auto min-h-[360px] sm:min-h-[500px] max-w-full max-h-[80vh] object-contain rounded-3xl shadow-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <video
                  src={hoveredMedia.url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-auto h-auto min-h-[360px] sm:min-h-[500px] max-w-full max-h-[80vh] object-contain rounded-3xl shadow-2xl"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WELCOME VIDEO POPUP MODAL ON PAGE OPEN */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showIntroVideoPopup && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setShowIntroVideoPopup(false)}
                className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
                role="dialog"
                aria-modal="true"
                aria-label="Vídeo de bienvenida - Registrar Proyecto"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ type: 'spring', damping: 24, stiffness: 260 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-3xl rounded-3xl overflow-hidden bg-white border-2 border-pink-200/90 shadow-[0_28px_80px_rgba(15,23,42,0.55)] flex flex-col"
                >
                  {/* Top Bar */}
                  <div className="px-5 py-3.5 bg-gradient-to-r from-[#fff5f9] via-white to-[#fff0f6] border-b border-pink-200/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FashionsFinanceLogo mode="light" className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <span className="block text-xs sm:text-sm font-serif font-extrabold text-slate-900 truncate">
                          Fashion Finances · Presentación Oficial
                        </span>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#d91463] truncate">
                          Tu idea, tu siguiente nivel
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const nextMuted = !isIntroVideoMuted;
                          setIsIntroVideoMuted(nextMuted);
                          if (introVideoRef.current) {
                            introVideoRef.current.muted = nextMuted;
                            if (!nextMuted) {
                              introVideoRef.current.volume = 1.0;
                              introVideoRef.current.play().catch(() => {});
                            }
                          }
                        }}
                        className="custom-bg w-9 h-9 rounded-full bg-pink-50 hover:bg-pink-100 text-[#b80c57] border border-pink-200/90 flex items-center justify-center transition cursor-pointer"
                        title={isIntroVideoMuted ? 'Activar sonido' : 'Silenciar'}
                        aria-label={isIntroVideoMuted ? 'Activar sonido' : 'Silenciar'}
                      >
                        {isIntroVideoMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowIntroVideoPopup(false)}
                        className="custom-bg w-9 h-9 rounded-full bg-slate-900 hover:bg-[#b80c57] text-white border border-slate-800 flex items-center justify-center transition cursor-pointer shadow-xs"
                        title="Cerrar ventana"
                        aria-label="Cerrar ventana"
                      >
                        <X className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* Video Player */}
                  <div className="relative w-full aspect-video bg-black overflow-hidden">
                    <video
                      ref={introVideoRef}
                      src="/assets/aistudio/Woman_walking_in_futuristic_boar__202608302337_fa4e2a30.mp4"
                      autoPlay
                      controls
                      playsInline
                      muted={isIntroVideoMuted}
                      onVolumeChange={(e) => {
                        setIsIntroVideoMuted(e.currentTarget.muted || e.currentTarget.volume === 0);
                      }}
                      className="w-full h-full object-cover"
                    />

                    {isIntroVideoMuted && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsIntroVideoMuted(false);
                          if (introVideoRef.current) {
                            introVideoRef.current.muted = false;
                            introVideoRef.current.volume = 1.0;
                            introVideoRef.current.play().catch(() => {});
                          }
                        }}
                        className="custom-bg absolute top-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/80 hover:bg-[#d91463] text-white text-[11px] font-bold border border-white/25 backdrop-blur-sm shadow-lg transition cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Activar sonido</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

    </div>
  );
}
