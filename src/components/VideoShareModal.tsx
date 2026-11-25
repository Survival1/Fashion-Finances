import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Link2, Check, Share2 } from 'lucide-react';

export interface ShareableVideoInfo {
  id?: string;
  title?: string;
  description?: string;
  username?: string;
  name?: string;
  videoUrl?: string;
  thumbnail?: string;
  poster?: string;
}

interface VideoShareModalProps {
  isOpen: boolean;
  video: ShareableVideoInfo | null;
  onClose: () => void;
  onShared?: (platform: 'instagram' | 'facebook' | 'tiktok' | 'whatsapp' | 'copy') => void;
  embedded?: boolean;
}

const getSafeShareUrl = (video: ShareableVideoInfo | null): string => {
  const rawUrl = video?.videoUrl?.trim() || '';
  if (rawUrl.startsWith('https://') || rawUrl.startsWith('http://')) {
    return rawUrl;
  }
  if (typeof window !== 'undefined') {
    const base = `${window.location.origin}${window.location.pathname}`;
    return video?.id ? `${base}?video=${encodeURIComponent(video.id)}` : window.location.href;
  }
  return '';
};

const getShareText = (video: ShareableVideoInfo | null): string => {
  const creator = video?.username
    ? `@${video.username.replace(/^@+/, '')}`
    : video?.name || 'Fashion Finances';
  const title = video?.title || video?.description || `Mira este vídeo de ${creator}`;
  return `${title} — ${creator}`;
};

const VideoShareModal: React.FC<VideoShareModalProps> = ({
  isOpen,
  video,
  onClose,
  onShared,
  embedded = false,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStatusMessage(null);
      setCopiedLink(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !video || typeof document === 'undefined') return null;

  const shareUrl = getSafeShareUrl(video);
  const shareText = getShareText(video);
  const fullSharePayload = `${shareText}\n${shareUrl}`;

  const copyToClipboard = (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    } catch (_) {}
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
  const instagramHref = 'https://www.instagram.com/';
  const tiktokHref = 'https://www.tiktok.com/';

  const handlePlatformClick = (
    platform: 'instagram' | 'facebook' | 'tiktok' | 'whatsapp',
    label: string,
    autoCopy: boolean
  ) => {
    if (autoCopy) {
      copyToClipboard(fullSharePayload);
      setStatusMessage(`Enlace copiado al portapapeles. Abriendo ${label} para compartir el vídeo...`);
    } else {
      setStatusMessage(`Abriendo ${label} para compartir el vídeo...`);
    }
    onShared?.(platform);
  };

  const handleCopyOnly = () => {
    copyToClipboard(shareUrl);
    setCopiedLink(true);
    setStatusMessage('Enlace del vídeo copiado al portapapeles.');
    onShared?.('copy');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const creatorHandle = video.username
    ? `@${video.username.replace(/^@+/, '')}`
    : video.name || 'Creador';

  const modalContent = (
    <div
      className={
        embedded
          ? 'absolute inset-0 z-[220] flex items-center justify-center bg-slate-950/65 backdrop-blur-[3px] p-3 animate-fade-in pointer-events-auto select-none'
          : 'fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-fade-in'
      }
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        className={`w-full rounded-3xl bg-white border border-pink-100 shadow-2xl overflow-hidden text-slate-900 ${
          embedded ? 'max-w-[310px] max-h-[92%] overflow-y-auto' : 'max-w-sm'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#fff5f9] via-white to-[#fff5f9] ${embedded ? 'px-4 py-3' : 'px-5 py-4'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`${embedded ? 'w-8 h-8' : 'w-9 h-9'} rounded-full bg-gradient-to-br from-[#ff2d85] to-[#e11d74] text-white flex items-center justify-center shadow-sm shrink-0`}>
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-left">
              <h3 className={`${embedded ? 'text-xs' : 'text-sm'} font-black text-slate-900 leading-tight truncate`}>
                Compartir vídeo
              </h3>
              <p className="text-[10.5px] font-medium text-slate-500 truncate">
                {video.title || creatorHandle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Cerrar ventana de compartir"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Social platforms grid */}
        <div className={embedded ? 'p-3.5 space-y-3' : 'p-5 space-y-4'}>
          <div className="grid grid-cols-2 gap-2.5">
            {/* Instagram */}
            <a
              href={instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handlePlatformClick('instagram', 'Instagram', true)}
              className={`group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-pink-100 bg-gradient-to-br from-rose-50/70 via-white to-amber-50/60 hover:border-pink-300 hover:shadow-md transition-all active:scale-95 cursor-pointer no-underline ${embedded ? 'p-3' : 'p-4'}`}
            >
              <div className={`${embedded ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                <svg className={embedded ? 'w-5 h-5' : 'w-6 h-6'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">Instagram</span>
            </a>

            {/* Facebook */}
            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handlePlatformClick('facebook', 'Facebook', false)}
              className={`group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-white to-sky-50/60 hover:border-blue-300 hover:shadow-md transition-all active:scale-95 cursor-pointer no-underline ${embedded ? 'p-3' : 'p-4'}`}
            >
              <div className={`${embedded ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-[#1877F2] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                <svg className={embedded ? 'w-5 h-5' : 'w-6 h-6'} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                </svg>
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">Facebook</span>
            </a>

            {/* TikTok */}
            <a
              href={tiktokHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handlePlatformClick('tiktok', 'TikTok', true)}
              className={`group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-pink-50/50 hover:border-slate-400 hover:shadow-md transition-all active:scale-95 cursor-pointer no-underline ${embedded ? 'p-3' : 'p-4'}`}
            >
              <div className={`${embedded ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-slate-950 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform relative overflow-hidden`}>
                <svg className={embedded ? 'w-5 h-5' : 'w-6 h-6'} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">TikTok</span>
            </a>

            {/* WhatsApp */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handlePlatformClick('whatsapp', 'WhatsApp', false)}
              className={`group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/70 via-white to-green-50/60 hover:border-emerald-300 hover:shadow-md transition-all active:scale-95 cursor-pointer no-underline ${embedded ? 'p-3' : 'p-4'}`}
            >
              <div className={`${embedded ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-[#25D366] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                <svg className={embedded ? 'w-5 h-5' : 'w-6 h-6'} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.031 2C6.498 2 2 6.497 2 12.031c0 1.766.462 3.49 1.339 5.008L2 22l5.095-1.336a9.985 9.985 0 0 0 4.936 1.298h.004c5.532 0 10.03-4.498 10.03-10.031A9.978 9.978 0 0 0 19.124 4.94 9.968 9.968 0 0 0 12.031 2zm5.825 14.186c-.246.693-1.43 1.326-1.988 1.41-.51.076-1.17.108-1.889-.12-.436-.139-.997-.324-1.716-.635-3.018-1.303-4.989-4.346-5.14-4.547-.15-.201-1.227-1.633-1.227-3.115 0-1.482.776-2.21 1.052-2.512.276-.301.602-.377.803-.377.2 0 .401.002.577.011.185.009.434-.07.679.518.251.603.854 2.085.929 2.236.075.151.125.327.025.528-.1.201-.151.327-.301.503-.151.176-.317.393-.452.528-.151.151-.308.314-.132.616.176.301.782 1.29 1.679 2.09 1.154 1.029 2.126 1.348 2.428 1.499.301.151.477.126.653-.075.176-.201.753-.879.954-1.181.201-.301.402-.251.678-.151.276.101 1.758.829 2.059.98.301.151.502.226.577.352.076.125.076.728-.17 1.421z" />
                </svg>
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">WhatsApp</span>
            </a>
          </div>

          {/* Copy link bar */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 truncate flex-1 pl-2 select-all text-left">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyOnly}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[10.5px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 active:scale-95"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>

          {statusMessage && (
            <div className="text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 text-center animate-fade-in">
              {statusMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return embedded ? modalContent : createPortal(modalContent, document.body);
};

export default VideoShareModal;
