import React from 'react';
import { ModelProfile } from '../types';
import { 
  ArrowLeft, 
  UserPlus2, 
  Instagram, 
  Crown, 
  Sparkles,
  Award,
  Users,
  Camera
} from 'lucide-react';

interface ModelFullscreenExpandedViewProps {
  model: ModelProfile;
  onClose: () => void;
  onSelectSponsor: (model: ModelProfile) => void;
  sliderComponent: React.ReactNode;
}

export const ModelFullscreenExpandedView: React.FC<ModelFullscreenExpandedViewProps> = ({
  model,
  onClose,
  onSelectSponsor,
  sliderComponent
}) => {
  const welcomes: Record<string, string> = {
    'valentinarossi0': '¡Hola! Es un placer saludarte. Formar parte de mi red en Fashion Finances significa sumergirse en lo mejor de la alta costura sostenible. Te acompañará paso a paso para que logremos consolidar tus proyectos de moda más ambiciosos. ¡Trabajemos en equipo!',
    'alexandervance1': '¡Hola! Bienvenido. Soy Alexander y me apasiona la fusión del diseño urbano creativo y las finanzas descentralizadas. Al elegirme como tu patrocinador, contarás con toda mi experiencia de marca y el apoyo de mi comunidad para impulsar tus proyectos en las mesas. ¡Hagamos historia juntos!',
  };

  const isAdriana = model.id === 'topf-1' || model.username?.toLowerCase().includes('adriana');

  const customSavedWelcome = typeof window !== 'undefined' ? (
    localStorage.getItem(`custom_welcome_message_${model.id}`) ||
    localStorage.getItem(`custom_welcome_message_${model.username?.toLowerCase()}`) ||
    (isAdriana ? localStorage.getItem('custom_welcome_message_adrianalima_w1') || localStorage.getItem('custom_welcome_message_adrianalima') : null) ||
    localStorage.getItem('custom_model_welcome_message')
  ) : null;

  const welcomeMessage = customSavedWelcome || welcomes[model.username?.toLowerCase() || ''] || 
    `¡Hola! Bienvenido a mi espacio oficial en Fashion Finances. Como tu patrocinadora de moda, mi objetivo es empoderar tu creatividad, ayudándote a financiar y difundir tus propuestas en el ecosistema. ¡Únete hoy a mi equipo de referidos y alcancemos el éxito juntos!`;

  const customSavedBio = typeof window !== 'undefined' ? (
    localStorage.getItem(`custom_model_bio_${model.id}`) ||
    localStorage.getItem(`custom_model_bio_${model.username?.toLowerCase()}`) ||
    (isAdriana ? localStorage.getItem('custom_model_bio_adrianalima_w1') || localStorage.getItem('custom_model_bio_adrianalima') : null) ||
    localStorage.getItem('custom_model_bio')
  ) : null;

  const customSavedInstagram = typeof window !== 'undefined' ? (
    localStorage.getItem(`custom_instagram_${model.id}`) ||
    localStorage.getItem(`custom_instagram_${model.username?.toLowerCase()}`) ||
    (isAdriana ? localStorage.getItem('custom_instagram_adrianalima_w1') || localStorage.getItem('custom_instagram_adrianalima') : null) ||
    localStorage.getItem('custom_model_instagram')
  ) : null;

  const customSavedTikTok = typeof window !== 'undefined' ? (
    localStorage.getItem(`custom_tiktok_${model.id}`) ||
    localStorage.getItem(`custom_tiktok_${model.username?.toLowerCase()}`) ||
    (isAdriana ? localStorage.getItem('custom_tiktok_adrianalima_w1') || localStorage.getItem('custom_tiktok_adrianalima') : null) ||
    localStorage.getItem('custom_model_tiktok')
  ) : null;

  const [customGalleryImages, setCustomGalleryImages] = React.useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = 
          localStorage.getItem(`custom_presentation_gallery_${model.id}`) ||
          localStorage.getItem(`custom_presentation_gallery_${model.username?.toLowerCase()}`) ||
          (isAdriana ? localStorage.getItem('custom_presentation_gallery_adrianalima_w1') || localStorage.getItem('custom_presentation_gallery_adrianalima') : null) ||
          localStorage.getItem('custom_presentation_gallery_default');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 10);
        }
      } catch (e) {}
    }
    return [];
  });

  React.useEffect(() => {
    const handleUpdate = () => {
      if (typeof window !== 'undefined') {
        try {
          const saved = 
            localStorage.getItem(`custom_presentation_gallery_${model.id}`) ||
            localStorage.getItem(`custom_presentation_gallery_${model.username?.toLowerCase()}`) ||
            (isAdriana ? localStorage.getItem('custom_presentation_gallery_adrianalima_w1') || localStorage.getItem('custom_presentation_gallery_adrianalima') : null) ||
            localStorage.getItem('custom_presentation_gallery_default');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) setCustomGalleryImages(parsed.slice(0, 10));
          }
        } catch (e) {}
      }
    };
    window.addEventListener('custom_gallery_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('custom_gallery_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [model.id, model.username, isAdriana]);

  const instagramFollowers = (model.socials?.instagramFollowers) || Math.floor(model.followersCount * 0.58 + 450);
  const tiktokFollowers = (model.socials?.tiktokFollowers) || Math.floor(model.followersCount * 0.72 + 820);

  return (
    <div 
      id="model-expanded-fullscreen-modal"
      className="fixed inset-0 z-[250] w-screen h-screen bg-slate-50 text-slate-900 flex flex-col animate-fade-in select-none overflow-hidden"
    >
      {/* 🌟 BARRA SUPERIOR EN PANTALLA COMPLETA */}
      <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-2 flex items-center justify-between gap-2.5 text-slate-900 shrink-0 z-30 shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="custom-bg px-3 sm:px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 hover:text-slate-900 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition border border-slate-300 cursor-pointer shrink-0 shadow-2xs"
            title="Cerrar y volver a la página"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span className="hidden sm:inline">Volver</span>
          </button>
        </div>

        {/* Acciones derecha: Elegir como Patrocinador */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelectSponsor(model)}
            className="custom-bg px-3.5 sm:px-5 py-2 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-600 hover:from-rose-500 hover:to-pink-500 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition flex items-center gap-1.5 sm:gap-2 cursor-pointer border border-rose-400"
          >
            <UserPlus2 className="w-4 h-4 text-white shrink-0" />
            <span className="hidden md:inline">Elegir como Patrocinador</span>
            <span className="md:hidden">Elegir</span>
          </button>
        </div>
      </header>

      {/* 🌟 CUERPO PRINCIPAL EN PANTALLA COMPLETA SIN SCROLL EN ESCRITORIO */}
      <div className="flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-slate-50">
        
        {/* COLUMNA IZQUIERDA: Galería Fotográfica */}
        <div className="lg:w-[38%] xl:w-[36%] lg:h-full flex flex-col justify-center items-center p-3 sm:p-4 lg:p-5 bg-slate-50 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0">
          <div className="w-full h-full flex-1 flex flex-col justify-center items-center min-h-[320px] sm:min-h-[380px] lg:min-h-0">
            {sliderComponent}
          </div>
        </div>

        {/* COLUMNA DERECHA AMPLIADA: Toda la ficha visible de un vistazo sin desplazarse */}
        <div className="lg:w-[62%] xl:w-[64%] lg:h-full bg-white flex flex-col lg:overflow-hidden">
          <div className="flex-1 min-h-0 p-4 sm:p-5 lg:px-7 lg:py-5 flex flex-col justify-between gap-3.5 xl:gap-4 text-left">
            
            {/* FILA 1: Cabecera del Perfil + Métricas de Patrocinio y Popularidad */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
              <div className="xl:col-span-7 flex items-center gap-3.5 px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl shadow-2xs">
                <img 
                  src={model.avatar} 
                  alt={model.name} 
                  referrerPolicy="no-referrer"
                  className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-rose-500 shadow-md shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-black text-slate-900 text-lg sm:text-xl leading-tight truncate">
                      {model.name}
                    </h3>
                    <Crown className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                  </div>
                  <span className="text-xs text-slate-500 font-mono block truncate">
                    @{model.username}
                  </span>
                  <span className="text-[10.5px] font-bold text-rose-600 uppercase tracking-wider block mt-0.5">
                    {model.gender === 'male' || model.username?.toLowerCase().includes('alexander') ? 'Patrocinador Oficial Masc.' : 'Patrocinador Oficial'}
                  </span>
                </div>
              </div>

              {/* Métricas e Indicadores de Patrocinio integrados en la fila superior */}
              <div className="xl:col-span-5 grid grid-cols-2 gap-2.5">
                <div className="bg-slate-50 border border-slate-200/80 px-3 py-2.5 rounded-2xl text-center shadow-2xs flex flex-col justify-center">
                  <div className="flex items-center justify-center gap-1 text-slate-400 mb-0.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[9px] uppercase tracking-wider font-bold font-sans">Patrocinios</span>
                  </div>
                  <span className="block text-sm sm:text-base font-black text-slate-900 font-mono leading-tight">
                    {model.referidosCount} activos
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 px-3 py-2.5 rounded-2xl text-center shadow-2xs flex flex-col justify-center">
                  <div className="flex items-center justify-center gap-1 text-slate-400 mb-0.5">
                    <Award className="w-3.5 h-3.5 text-rose-400" />
                    <span className="text-[9px] uppercase tracking-wider font-bold font-sans">Popularidad</span>
                  </div>
                  <span className="block text-sm sm:text-base font-black text-rose-600 font-mono leading-tight">
                    {(model.totalLikes).toLocaleString()} votos
                  </span>
                </div>
              </div>
            </div>

            {/* FILA 2: Redes Sociales Oficiales */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-sans">
                  Redes Sociales Oficiales
                </span>
                <span className="text-[9.5px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Cuentas Verificadas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Botón Instagram */}
                <a
                  href={`https://instagram.com/${(customSavedInstagram || model.socials?.instagram || model.username || '').replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-50 hover:bg-rose-50/70 border border-slate-200 hover:border-rose-300 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 shadow-2xs transition-all duration-200 group cursor-pointer"
                  title={`Abrir Instagram de ${model.name}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-2 rounded-xl text-white shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      <Instagram className="w-4 h-4 text-white" />
                    </div>
                    <div className="text-left min-w-0">
                      <span className="block text-xs sm:text-sm font-black text-slate-900 leading-tight group-hover:text-rose-600 transition-colors">Instagram</span>
                      <span className="block text-[10px] text-slate-500 font-mono leading-tight truncate">
                        {customSavedInstagram || model.socials?.instagram || `@${model.username}`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-sm sm:text-base font-black text-rose-600 font-mono leading-tight">
                      {instagramFollowers.toLocaleString()}
                    </span>
                    <span className="block text-[8px] font-bold uppercase text-slate-500 tracking-wider">Amigos</span>
                  </div>
                </a>

                {/* Botón TikTok */}
                <a
                  href={`https://tiktok.com/@${(customSavedTikTok || model.socials?.tiktok || model.username || '').replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-50 hover:bg-cyan-50/70 border border-slate-200 hover:border-cyan-300 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 shadow-2xs transition-all duration-200 group cursor-pointer"
                  title={`Abrir TikTok de ${model.name}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="bg-slate-900 p-2 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      <svg className="w-4 h-4 text-cyan-400 fill-current" viewBox="0 0 24 24">
                        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.01 1.62 4.14.94 1.07 2.22 1.81 3.59 2.15v3.91c-1.34-.07-2.65-.58-3.72-1.39-.77-.58-1.38-1.38-1.78-2.29-.01 1.94-.01 3.88-.01 5.8 0 1.02-.19 2.05-.59 3.01-.76 1.83-2.39 3.23-4.32 3.69-1.51.37-3.14.21-4.54-.46-2.02-.95-3.35-3.08-3.41-5.33-.08-2.56 1.76-4.95 4.25-5.51.68-.16 1.38-.21 2.08-.14v3.9c-.89-.15-1.84.13-2.48.78-.65.65-.89 1.63-.6 2.5.34.93 1.25 1.57 2.24 1.56 1.15.02 2.12-.91 2.14-2.06.01-4.22.01-8.44.01-12.66-.02-.32-.01-.65-.01-.97z" />
                      </svg>
                    </div>
                    <div className="text-left min-w-0">
                      <span className="block text-xs sm:text-sm font-black text-slate-900 leading-tight group-hover:text-cyan-600 transition-colors">TikTok</span>
                      <span className="block text-[10px] text-slate-500 font-mono leading-tight truncate">
                        {customSavedTikTok || model.socials?.tiktok || `@${model.username}_tok`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-sm sm:text-base font-black text-cyan-600 font-mono leading-tight">
                      {tiktokFollowers.toLocaleString()}
                    </span>
                    <span className="block text-[8px] font-bold uppercase text-slate-500 tracking-wider">Amigos</span>
                  </div>
                </a>
              </div>
            </div>

            {/* FILA 3: Mensaje de Bienvenida y Sobre Mí en paralelo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
              {/* Mensaje de Bienvenida */}
              <div className="flex flex-col space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">
                    Mensaje de Bienvenida
                  </span>
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                    Espacio Oficial
                  </span>
                </div>
                <div className="flex-1 bg-indigo-50/60 border border-indigo-100/80 rounded-2xl px-4 py-3.5 relative font-sans shadow-2xs flex items-center">
                  <span className="absolute top-2 right-3 text-indigo-200 font-serif text-3xl select-none leading-none">“</span>
                  <p className="text-slate-700 text-xs sm:text-[13.5px] font-medium leading-relaxed font-sans italic pr-4 line-clamp-4">
                    {welcomeMessage}
                  </p>
                </div>
              </div>

              {/* Sobre Mí */}
              <div className="flex flex-col space-y-1.5">
                <span className="text-[10px] font-bold text-pink-600 uppercase tracking-widest block font-sans">
                  Sobre mí
                </span>
                <div className="flex-1 bg-slate-50/80 px-4 py-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center">
                  <p className="text-slate-700 text-xs sm:text-[13.5px] leading-relaxed font-sans font-medium line-clamp-4">
                    {customSavedBio || model.bio || 'Top 1 Modelo Femenina Global. Creadora oficial registrada, enfocada en conectar inversores con proyectos potentes.'}
                  </p>
                </div>
              </div>
            </div>

            {/* FILA 4: Book Oficial y Fotos (Hasta 10 imágenes en una sola banda compacta) */}
            {customGalleryImages.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#e11d48] uppercase tracking-widest font-sans flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-rose-500" />
                    Book Oficial y Fotos ({customGalleryImages.length}/10)
                  </span>
                  <span className="text-[9px] font-semibold text-slate-400 font-mono">
                    Hasta 10 imágenes
                  </span>
                </div>
                <div
                  className={`grid gap-2 p-2.5 bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs ${
                    customGalleryImages.length <= 5
                      ? 'grid-cols-4 sm:grid-cols-5'
                      : 'grid-cols-5 sm:grid-cols-10'
                  }`}
                >
                  {customGalleryImages.map((imgUrl, i) => (
                    <div 
                      key={i} 
                      className={`rounded-xl overflow-hidden bg-slate-900 border border-slate-200 relative group cursor-pointer shadow-2xs hover:shadow-md transition-all duration-200 ${
                        customGalleryImages.length <= 5
                          ? 'h-28 sm:h-32 xl:h-36'
                          : 'h-24 sm:h-28 xl:h-32'
                      }`}
                      title={`Foto #${i + 1} del Book de ${model.name}`}
                    >
                      <img 
                        src={imgUrl} 
                        alt={`Book ${model.name} - Foto ${i + 1}`} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                      />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] text-white font-mono font-bold leading-none">
                        #{i + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FILA 5: Tarjeta Destacada Informativa: Vincúlate con el Patrocinador */}
            <div className="px-4 py-3.5 sm:px-5 sm:py-4 bg-gradient-to-br from-rose-50 via-white to-pink-50 border-2 border-rose-200 rounded-2xl space-y-1 shadow-xs">
              <div className="flex items-center gap-2 text-rose-600 font-black text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Vincúlate con {model.name}</span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-snug">
                Al seleccionar a <strong>{model.name}</strong> desde el botón superior, su código de patrocinador quedará pre-asignado automáticamente en tu registro para respaldar y financiar tus propuestas en las mesas de inversión.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
