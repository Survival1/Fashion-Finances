import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Share2, 
  MoreHorizontal, 
  Mic, 
  Square, 
  Camera, 
  Users, 
  Sparkles,
  ArrowLeft,
  Monitor,
  X,
  Volume2,
  VolumeX,
  Minimize2,
  CameraOff,
  Send,
  Smile,
  MicOff,
  Database,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Film,
  Music,
  Check,
  CheckCircle2,
  Video,
  Globe,
  Trash2,
  CornerDownRight,
  Reply,
  Gift,
  Plus,
  Trophy,
  RefreshCw
} from 'lucide-react';
import { useLiveRoomBroadcast, RemoteLivePeer } from '../utils/liveRoomClient';
import {
  buildParaTiVoteEntry,
  upsertSyncedCastingVotes,
  fetchSyncedCastingVotesFromServer,
  CASTING_VOTES_SYNC_EVENT,
  SyncedCastingVoteEntry
} from '../utils/castingVotesSync';
import { 
  TRABAJADORES_USERS, 
  FINANZAS_USERS, 
  EMPRESARIOS_USERS, 
  TOPMODELS_USERS, 
  INVERSORES_USERS, 
  MILLONARIOS_USERS,
  getParticipantLiveCameraVideo
} from './CastingLiveSection';
import { SoundTrackSheetModal, SoundVideoReference } from './SoundTrackSheetModal';
import VideoShareModal, { ShareableVideoInfo } from './VideoShareModal';
import { clearAllContestParticipationStorage } from '../utils/roundsDatabase';

const CHANNELS_LIST = [
  { id: 'Todos', label: 'Todos 🌍' },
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
];

export const FITNES_USERS = [
  { id: 'fit-1', name: 'Carlos Fit', username: 'carlos_fit_coach', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Entrenador Personal Pro' },
  { id: 'fit-2', name: 'Sofia Wellness', username: 'sofia_yoga_pilates', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Instructora Yoga & Pilates' },
  { id: 'fit-3', name: 'David Cross', username: 'david_cross_fit', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Coach Alta Intensidad' },
  { id: 'fit-4', name: 'Laura Runner', username: 'laura_nutricion_run', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Nutricionista Deportiva' },
  { id: 'fit-5', name: 'Elena Core', username: 'elena_biomecanica', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Especialista Biomecánica' },
  { id: 'fit-6', name: 'Marcos Gym', username: 'marcos_preparador', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Preparador Físico' },
  { id: 'fit-7', name: 'Valeria Power', username: 'valeria_crossfit', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Atleta Crossfit' },
  { id: 'fit-8', name: 'Alex Kettle', username: 'alex_funcional', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650', role: 'Entrenador Funcional' },
  { id: 'fit-9', name: 'Carmen Zen', username: 'carmen_mindfulness', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=650', role: 'Instructora Mindfulness' },
  { id: 'fit-10', name: 'Roberto Force', username: 'roberto_fuerza', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', role: 'Coach Fuerza' }
];

export const BEAUTY_USERS = [
  { id: 'bty-1', name: 'Chloe Glam', username: 'chloe_makeup_artist', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Maquilladora Internacional' },
  { id: 'bty-2', name: 'Mateo Glow', username: 'mateo_color_image', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Estilista de Imagen & Color' },
  { id: 'bty-3', name: 'Valentina Skin', username: 'valentina_dermatologia', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Especialista Skincare' },
  { id: 'bty-4', name: 'Sergio Barber', username: 'sergio_estilista_capilar', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Estilista Capilar VIP' },
  { id: 'bty-5', name: 'Natalia Brow', username: 'natalia_microblading', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Especialista Microblading' },
  { id: 'bty-6', name: 'Lucas Perfum', username: 'lucas_alta_perfumeria', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650', role: 'Diseñador Perfumes Alta Gama' },
  { id: 'bty-7', name: 'Camilla Blush', username: 'camilla_runway_makeup', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Make-up Artist Pasarela' },
  { id: 'bty-8', name: 'Hugo Lashes', username: 'hugo_pestañas_cejas', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', role: 'Técnico Pestañas & Cejas' },
  { id: 'bty-9', name: 'Paula Spa', username: 'paula_facial_wellness', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Terapeuta Facial' },
  { id: 'bty-10', name: 'Andrés Cosmet', username: 'andres_cosmetica_pro', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650', role: 'Formador Cosmética Premium' }
];

export const INFLUENCER_USERS = [
  { id: 'inf-1', name: 'Leo Viral', username: 'leo_viral_creator', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Creador Contenido & Tendencias' },
  { id: 'inf-2', name: 'Mia Trend', username: 'mia_trend_lifestyle', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Tiktoker Lifestyle & Moda' },
  { id: 'inf-3', name: 'Santi Stream', username: 'santi_live_streamer', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Streamer Top Tendencias' },
  { id: 'inf-4', name: 'Zoe Vlogs', username: 'zoe_vlogs_reels', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Creadora YouTube & Reels' },
  { id: 'inf-5', name: 'Daniel Buzz', username: 'daniel_buzz_growth', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650', role: 'Estratega Crecimiento Digital' },
  { id: 'inf-6', name: 'Claudia Reels', username: 'claudia_digital_reels', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Diseñadora Digital & Reels' },
  { id: 'inf-7', name: 'Nico Stories', username: 'nico_stories_visual', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', role: 'Fotógrafo Móvil Creativo' },
  { id: 'inf-8', name: 'Emma Challenge', username: 'emma_viral_challenges', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Creadora Retos Virales' },
  { id: 'inf-9', name: 'Pablo Community', username: 'pablo_community_lead', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650', role: 'Gestor Comunidades Digitales' },
  { id: 'inf-10', name: 'Sara Pop', username: 'sara_pop_podcast', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Podcaster & Entrevistadora' }
];

export const FASHION_USERS = [
  { id: 'fsh-1', name: 'Kendall Jenner', username: 'kendall_jenner_vip', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Internacional' },
  { id: 'fsh-2', name: 'Gigi Hadid', username: 'gigi_hadid_official', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Embajadora Global' },
  { id: 'fsh-3', name: 'Bella Hadid', username: 'bella_hadid_runway', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Icono Pasarela' },
  { id: 'fsh-4', name: 'Alexander Wright', username: 'alex_wright_ceo', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'CEO Haute Couture' },
  { id: 'fsh-5', name: 'Victoria Sterling', username: 'victoria_sterling', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Dir. Expansión Global' },
  { id: 'fsh-6', name: 'Bruno Rossi', username: 'bruno_rossi_milan', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Presidente Textil Milano' },
  { id: 'fsh-7', name: 'Isabella Fontana', username: 'isabella_creative', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Directora Creativa' },
  { id: 'fsh-8', name: 'Clara Vega', username: 'clara_patronaje', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Patronista Textil' },
  { id: 'fsh-9', name: 'Cara Delevingne', username: 'cara_delevingne_live', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Actriz & Top Model' },
  { id: 'fsh-10', name: 'Irina Shayk', username: 'irina_shayk_couture', avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=650', role: 'Alta Costura Model' }
];

export const MODELOS_USERS = [
  { id: 'mod-1', name: 'Bella Hadid', username: 'bella_hadid_runway', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Icono Pasarela' },
  { id: 'mod-2', name: 'Kendall Jenner', username: 'kendall_jenner_vip', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Internacional' },
  { id: 'mod-3', name: 'Gigi Hadid', username: 'gigi_hadid_official', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Embajadora Global' },
  { id: 'mod-4', name: 'Irina Shayk', username: 'irina_shayk_couture', avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=650', role: 'Alta Costura Model' },
  { id: 'mod-5', name: 'Cara Delevingne', username: 'cara_delevingne_live', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Actriz & Top Model' },
  { id: 'mod-6', name: 'Naomi Campbell', username: 'naomi_campbell_mentor', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Supermodelo & Mentora' },
  { id: 'mod-7', name: 'Candice Swanepoel', username: 'candice_swim', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=650', role: 'Directora de Marca' },
  { id: 'mod-8', name: 'Karlie Kloss', username: 'karlie_kloss_tech', avatar: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=650', role: 'Empresaria & Modelo' },
  { id: 'mod-9', name: 'Joan Smalls', username: 'joan_smalls_runway', avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=650', role: 'Líder de Pasarelas' },
  { id: 'mod-10', name: 'Alessandra Ambrosio', username: 'alessandra_ambrosio', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Ejecutiva' }
];

export const CATWALK_USERS = [
  { id: 'cat-1', name: 'Naomi Campbell', username: 'naomi_campbell_mentor', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Supermodelo & Mentora' },
  { id: 'cat-2', name: 'Cara Delevingne', username: 'cara_delevingne_live', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650', role: 'Actriz & Top Model' },
  { id: 'cat-3', name: 'Irina Shayk', username: 'irina_shayk_couture', avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=650', role: 'Alta Costura Model' },
  { id: 'cat-4', name: 'Candice Swanepoel', username: 'candice_swim', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=650', role: 'Directora de Marca' },
  { id: 'cat-5', name: 'Karlie Kloss', username: 'karlie_kloss_tech', avatar: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=650', role: 'Empresaria & Modelo' },
  { id: 'cat-6', name: 'Joan Smalls', username: 'joan_smalls_runway', avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=650', role: 'Líder de Pasarelas' },
  { id: 'cat-7', name: 'Alessandra Ambrosio', username: 'alessandra_ambrosio', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Ejecutiva' },
  { id: 'cat-8', name: 'Kendall Jenner', username: 'kendall_jenner_vip', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Internacional' },
  { id: 'cat-9', name: 'Gigi Hadid', username: 'gigi_hadid_official', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Embajadora Global' },
  { id: 'cat-10', name: 'Bella Hadid', username: 'bella_hadid_runway', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Icono Pasarela' }
];

export const CASTING_USERS = CATWALK_USERS;

export const LUXURY_USERS = [
  { id: 'lux-1', name: 'Victoria Swarovski', username: 'victoria_swarovski_vip', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Heredera & Joyería Luxury' },
  { id: 'lux-2', name: 'François Pinault', username: 'pinault_kering_lux', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Presidente Grupo Kering Luxury' },
  { id: 'lux-3', name: 'Delphine Arnault', username: 'arnault_dior_haute', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650', role: 'Directora Ejecutiva Dior' },
  { id: 'lux-4', name: 'Laurent Martinez', username: 'laurent_watches_geneva', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Maestro Relojero Ginebra' },
  { id: 'lux-5', name: 'Helena Rothschild', username: 'helena_high_society', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Coleccionista Alta Joyería' },
  { id: 'lux-6', name: 'Matteo Bulgari', username: 'matteo_bulgari_diamonds', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650', role: 'Diseñador Gemas & Diamantes' },
  { id: 'lux-7', name: 'Sophia Cartier', username: 'sophia_cartier_paris', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Embajadora Cartier Vendôme' },
  { id: 'lux-8', name: 'Alexander Sterling', username: 'sterling_yachts_monaco', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', role: 'Broker Superyates Mónaco' },
  { id: 'lux-9', name: 'Camilla Valmont', username: 'camilla_private_concierge', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650', role: 'Luxury Lifestyle Concierge' },
  { id: 'lux-10', name: 'Charles Vane', username: 'charles_mayfair_club', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650', role: 'Director Club Mayfair Privé' }
];

export const INTERVIEW_USERS = [
  { id: 'int-1', name: 'Derek Blasberg', username: 'derek_talks_fashion', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Entrevistador VIP & Editor' },
  { id: 'int-2', name: 'Alexa Chung', username: 'alexa_chung_interviews', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Presentadora & Host TV' },
  { id: 'int-3', name: 'Zane Lowe', username: 'zane_exclusive_sessions', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650', role: 'Host Entrevistas Exclusivas' },
  { id: 'int-4', name: 'Amelia Dimoldenberg', username: 'amelia_chicken_date', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Entrevistadora de Celebridades' },
  { id: 'int-5', name: 'Graham Norton', username: 'graham_live_couch', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650', role: 'Talk Show Host Legendario' },
  { id: 'int-6', name: 'Loic Prigent', username: 'loic_prigent_podium', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', role: 'Periodista Detrás de Pasarela' },
  { id: 'int-7', name: 'Oprah Winfrey', username: 'oprah_master_interviews', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650', role: 'Icono de las Entrevistas' },
  { id: 'int-8', name: 'Jimmy Fallon', username: 'jimmy_fallon_backstage', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650', role: 'Host Televisión & Comedia' },
  { id: 'int-9', name: 'Eva Chen', username: 'eva_chen_chats', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Directora Contenido & Moda' },
  { id: 'int-10', name: 'Tim Blanks', username: 'tim_blanks_critique', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=650', role: 'Crítico & Periodista Pasarela' }
];

export const TODOS_USERS = [
  { id: 'tod-1', name: 'Lucas Torres', username: 'lucas_torres_design', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=650', role: 'Diseñador Gráfico' },
  { id: 'tod-2', name: 'Kendall Jenner', username: 'kendall_jenner_vip', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Top Model Internacional' },
  { id: 'tod-3', name: 'Warren Buffett', username: 'warren_berkshire', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Pres. Fondo Berkshire' },
  { id: 'tod-4', name: 'Alessia Vance', username: 'alessia_vance_w1', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650', role: 'Modelo Directora' },
  { id: 'tod-5', name: 'Carlos Fit', username: 'carlos_fit_coach', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Entrenador Personal Pro' },
  { id: 'tod-6', name: 'Chloe Glam', username: 'chloe_makeup_artist', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650', role: 'Maquilladora Internacional' },
  { id: 'tod-7', name: 'Leo Viral', username: 'leo_viral_creator', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'Creador Contenido & Tendencias' },
  { id: 'tod-8', name: 'Naomi Campbell', username: 'naomi_campbell_mentor', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650', role: 'Supermodelo & Mentora' },
  { id: 'tod-9', name: 'Alexander Wright', username: 'alex_wright_ceo', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650', role: 'CEO Haute Couture' },
  { id: 'tod-10', name: 'Gisele Bündchen', username: 'gisele_invest', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650', role: 'Inversora Principal' }
];

// Componente memoizado para renderizar de forma segura el stream de cámara en vivo sin bucles de re-render
const LiveUserStreamVideo = React.memo(({ 
  stream, 
  facingMode = 'user', 
  className = '' 
}: { 
  stream: MediaStream | null; 
  facingMode?: string; 
  className?: string; 
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (el && stream) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
        el.play().catch(() => {});
      }
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <video
      ref={videoRef}
      data-is-self-camera="true"
      autoPlay
      playsInline
      muted
      className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${className}`}
    />
  );
});

const RemoteLiveStreamVideo = React.memo(({
  stream,
  fallbackFrame,
  facingMode = 'user',
  muted = true,
  alt = 'Participante en vivo',
  className = '',
}: {
  stream: MediaStream | null;
  fallbackFrame?: string | null;
  facingMode?: 'user' | 'environment';
  muted?: boolean;
  alt?: string;
  className?: string;
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (el && stream) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      el.muted = muted;
      el.play().catch(() => {});
    }
  }, [stream, muted]);

  if (stream) {
    return (
      <video
        ref={videoRef}
        data-is-self-camera="true"
        autoPlay
        playsInline
        muted={muted}
        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${className}`}
      />
    );
  }

  if (fallbackFrame) {
    return (
      <img
        src={fallbackFrame}
        alt={alt}
        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${className}`}
      />
    );
  }

  return null;
});

interface TikTokFinanzasFeedProps {
  isActiveTab?: boolean;
  activeSubTab?: 'para-ti' | 'explorar' | 'siguiendo' | 'amigos' | 'live';
  activeSessionsOnly: any[];
  activeFinanzasSessionIndex: number;
  setActiveFinanzasSessionIndex: (index: number) => void;
  userPaidSessions: Record<string, boolean>;
  finanzasTimers: Record<string, number>;
  isSpeakingPresenterIntro: boolean;
  isVotingPhaseActive: boolean;
  votingPhaseTimer: number;
  formattedVotingTimer: string;
  triggerScrutinyAndRecount: () => void;
  setVotingPhaseTimer: (val: number | ((prev: number) => number)) => void;
  setSystemVoiceNotification: (notif: { show: boolean; message: string }) => void;
  getFinanzasRoundRef: (session?: any, index?: number) => string;
  handleFinishRetransmissionAndPassToNextParticipant: () => void;
  isBroadcastMicOn: boolean;
  isMuted: boolean;
  toggleBroadcastMic?: () => void;
  isUserLiveStreamingWithCamera: boolean;
  isUserRetransmitting?: boolean;
  onStopLiveRetransmission?: () => void;
  userLiveMediaStream?: MediaStream | null;
  onSyncUserLiveMediaStream?: (stream: MediaStream | null, active: boolean) => void;
  liveStreamTimerSeconds?: number;
  formatLiveStreamDuration?: (secs: number) => string;
  liveCameraFacingMode?: 'user' | 'environment';
  isWatchingPresenterCamera: boolean;
  handleToggleUserCameraLiveBroadcast: () => void;
  setIsWatchingPresenterCamera: React.Dispatch<React.SetStateAction<boolean>>;
  isPresenterCameraFullscreen?: boolean;
  setIsPresenterCameraFullscreen: (val: boolean) => void;
  isPresenterCameraAudioMuted?: boolean;
  setIsPresenterCameraAudioMuted?: (val: boolean) => void;
  userProfile: any;
  selectedFinanzasUser?: any;
  setSelectedFinanzasUser?: (user: any) => void;
  setShowFinanzasInscriptionInChannel: (show: boolean) => void;
  showVotingProjectsModal?: boolean;
  renderVotingProjectsContent?: () => React.ReactNode;
  setShowVotingProjectsModal: (show: boolean) => void;
  setVotingProjectSlideIndex?: (idx: number) => void;
  showParticipantsGatheringModal?: boolean;
  setShowParticipantsGatheringModal?: (show: boolean) => void;
  onExecutePaymentAndJoinSession?: (session: any) => void;
  setDetailProjectUser: (user: any) => void;
  setActiveFinanzasPopupUser: (user: any) => void;
  setShowProjectDetailsInPopup: (show: boolean) => void;
  detailProjectUser?: any;
  showProjectDetailsInPopup?: boolean;
  renderProjectDetailsContent?: () => React.ReactNode;
  completedSessionToDisplay?: any;
  showFinanzasRecount?: boolean;
  renderFinanzasRecountContent?: () => React.ReactNode;
  showFinanzasResults?: boolean;
  renderFinanzasResultsContent?: () => React.ReactNode;
  setShowFinanzasResults?: (show: boolean) => void;
  setShowFinanzasRecount?: (show: boolean) => void;
  onOpenComments?: () => void;
  onShare?: () => void;
  activePresenterUser?: any;
  onCategoryFilterChange?: (cat: any) => void;
  onSelectLiveChannel?: (liveChannelId: string, channelLabel?: string) => void;
  selectedCategoryFilter?: string;
  isBroadcastCamOn?: boolean;
  toggleBroadcastCam?: () => void;
  onToggleScreenShare?: () => void;
  isScreenSharingActive?: boolean;
  broadcastGuestsCount?: number;
  onOpenGuestsModal?: () => void;
  showScreenShareMenu?: boolean;
  setShowScreenShareMenu?: (show: boolean) => void;
  renderScreenShareContent?: () => React.ReactNode;
  enlargedWindowUser?: any;
  setEnlargedWindowUser?: (user: any) => void;
  renderEnlargedParticipantWindow?: () => React.ReactNode;
  onOpenRoundDatabaseModal?: (roundId?: string) => void;
  onNavigateTo10WindowsLive?: () => void;
  screenSplitLayout?: 'single' | '50-50' | 'pip' | 'grid-3' | 'grid-4' | 'presentation' | 'grid' | 'grid-10';
  invitedUsersMap?: Record<string, boolean>;
  onNavigateToTab?: (tab: string) => void;
  onOpenHashtag?: (tag: string) => void;
  onOpenRanking?: () => void;
  onOpenGifts?: () => void;
  onOpenStreamOptions?: () => void;
  onOpenCreationModal?: () => void;
  onGoToModelProfile?: (modelId: string, modelObj?: any) => void;
  showStreamOptionsModal?: boolean;
  setShowStreamOptionsModal?: (show: boolean) => void;
  renderStreamOptionsContent?: () => React.ReactNode;
}

// Helper to format captions with clickable hashtags and mentions
const renderCaptionWithHashtags = (
  text: string,
  onHashtagClick?: (tag: string) => void
) => {
  if (!text) return null;
  // If the caption is from the Fashion Sponsors Network capture and doesn't explicitly have #fashion, ensure it is added
  let normalizedText = text;
  if (normalizedText.includes('Fashion Sponsors Network') && !normalizedText.toLowerCase().includes('#fashion')) {
    normalizedText = `${normalizedText} #fashion`;
  }

  const parts = normalizedText.split(/(\s+)/);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('#') && part.length > 1) {
          const cleanTag = part.slice(1).replace(/[^a-zA-Z0-9_\u00C0-\u017F]/g, '');
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onHashtagClick) {
                  onHashtagClick(cleanTag);
                } else {
                  window.dispatchEvent(new CustomEvent('open_hashtag', { detail: { tag: cleanTag } }));
                }
              }}
              title={`Explorar tema #${cleanTag}`}
              className="text-[#fe2c55] hover:text-rose-300 font-extrabold cursor-pointer transition inline-block mr-1 drop-shadow-xs hover:underline bg-transparent border-0 p-0 text-inherit text-left"
            >
              {part}
            </button>
          );
        } else if (part.startsWith('@') && part.length > 1) {
          return (
            <span key={i} className="text-pink-300 font-bold inline-block mr-1">
              {part}
            </span>
          );
        }
        return part;
      })}
    </>
  );
};

export const TikTokFinanzasFeed: React.FC<TikTokFinanzasFeedProps> = ({
  isActiveTab = true,
  activeSubTab = 'para-ti',
  activeSessionsOnly,
  activeFinanzasSessionIndex,
  setActiveFinanzasSessionIndex,
  userPaidSessions,
  finanzasTimers,
  isSpeakingPresenterIntro,
  isVotingPhaseActive,
  votingPhaseTimer,
  formattedVotingTimer,
  triggerScrutinyAndRecount,
  setVotingPhaseTimer,
  setSystemVoiceNotification,
  getFinanzasRoundRef,
  onOpenRoundDatabaseModal,
  onNavigateTo10WindowsLive,
  onNavigateToTab,
  onOpenHashtag,
  onOpenRanking,
  onOpenGifts,
  onOpenStreamOptions,
  onOpenCreationModal,
  onGoToModelProfile,
  handleFinishRetransmissionAndPassToNextParticipant,
  isBroadcastMicOn,
  isMuted,
  toggleBroadcastMic,
  isUserLiveStreamingWithCamera,
  isUserRetransmitting = false,
  onStopLiveRetransmission,
  userLiveMediaStream = null,
  onSyncUserLiveMediaStream,
  liveStreamTimerSeconds = 14,
  formatLiveStreamDuration = (sec: number) => `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`,
  liveCameraFacingMode = 'user',
  isWatchingPresenterCamera,
  handleToggleUserCameraLiveBroadcast,
  setIsWatchingPresenterCamera,
  isPresenterCameraFullscreen = false,
  setIsPresenterCameraFullscreen,
  isPresenterCameraAudioMuted = false,
  setIsPresenterCameraAudioMuted,
  userProfile,
  selectedFinanzasUser,
  setSelectedFinanzasUser,
  setShowFinanzasInscriptionInChannel,
  showVotingProjectsModal = false,
  renderVotingProjectsContent,
  setShowVotingProjectsModal,
  setVotingProjectSlideIndex,
  showParticipantsGatheringModal = false,
  setShowParticipantsGatheringModal,
  onExecutePaymentAndJoinSession,
  setDetailProjectUser,
  setActiveFinanzasPopupUser,
  setShowProjectDetailsInPopup,
  detailProjectUser = null,
  showProjectDetailsInPopup = false,
  renderProjectDetailsContent,
  completedSessionToDisplay = null,
  showFinanzasRecount = false,
  renderFinanzasRecountContent,
  showFinanzasResults = false,
  renderFinanzasResultsContent,
  setShowFinanzasResults,
  setShowFinanzasRecount,
  onOpenComments,
  onShare,
  activePresenterUser,
  onCategoryFilterChange,
  onSelectLiveChannel,
  selectedCategoryFilter = 'Finanzas',
  isBroadcastCamOn = true,
  toggleBroadcastCam,
  onToggleScreenShare,
  isScreenSharingActive = false,
  broadcastGuestsCount = 3,
  onOpenGuestsModal,
  showScreenShareMenu = false,
  setShowScreenShareMenu,
  renderScreenShareContent,
  showStreamOptionsModal = false,
  setShowStreamOptionsModal,
  renderStreamOptionsContent,
  enlargedWindowUser,
  setEnlargedWindowUser,
  renderEnlargedParticipantWindow,
  screenSplitLayout = 'single',
  invitedUsersMap = {}
}) => {
  const feedContainerRef = useRef<HTMLDivElement>(null);
  // 🎛️ Channels menu hover & toggle state
  const [activeChannelsMenuSessionId, setActiveChannelsMenuSessionId] = useState<string | null>(null);
  const channelsMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [hoveredBottomPanelSessionId, setHoveredBottomPanelSessionId] = useState<string | null>(null);
  const bottomPanelHoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleBottomParticipantsEnter = (sessionId: string) => {
    if (bottomPanelHoverTimeoutRef.current) {
      clearTimeout(bottomPanelHoverTimeoutRef.current);
      bottomPanelHoverTimeoutRef.current = null;
    }
    setHoveredBottomPanelSessionId(sessionId);
  };

  const handleBottomParticipantsLeave = (sessionId: string) => {
    if (bottomPanelHoverTimeoutRef.current) {
      clearTimeout(bottomPanelHoverTimeoutRef.current);
    }
    bottomPanelHoverTimeoutRef.current = setTimeout(() => {
      setHoveredBottomPanelSessionId(prev => (prev === sessionId ? null : prev));
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (bottomPanelHoverTimeoutRef.current) {
        clearTimeout(bottomPanelHoverTimeoutRef.current);
      }
    };
  }, []);

  const liveChannelsSliderRef = useRef<HTMLDivElement | null>(null);
  const [showCameraParticipantsGrid, setShowCameraParticipantsGrid] = useState<Record<string, boolean>>({});
  const [isContestPendingClose, setIsContestPendingClose] = useState<boolean>(() => {
    try {
      const isUnlockedByVote = localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true';
      const isPending = localStorage.getItem('finanzas_contest_pending_close') === 'true';
      if (isPending && !isUnlockedByVote) {
        localStorage.removeItem('finanzas_contest_pending_close');
        return false;
      }
      return isUnlockedByVote && (isPending || Boolean(showFinanzasResults));
    } catch (e) {
      return false;
    }
  });

  const [, setContestClosedTick] = useState<number>(0);

  useEffect(() => {
    const handleContestClosed = () => {
      clearAllContestParticipationStorage(userProfile);
      try {
        localStorage.removeItem('finanzas_results_unlocked_by_vote_v1');
      } catch (e) {}
      setIsContestPendingClose(false);
      if (setShowFinanzasResults) setShowFinanzasResults(false);
      setContestClosedTick(prev => prev + 1);
    };
    const handleStorageChange = () => {
      try {
        const isPending = localStorage.getItem('finanzas_contest_pending_close') === 'true';
        const isUnlockedByVote = localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true';
        if (isPending && isUnlockedByVote) {
          setIsContestPendingClose(true);
          if (setShowFinanzasResults) setShowFinanzasResults(true);
        } else {
          setIsContestPendingClose(false);
        }
        setContestClosedTick(prev => prev + 1);
      } catch (e) {}
    };
    window.addEventListener('finanzas-contest-closed', handleContestClosed);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('finanzas-contest-closed', handleContestClosed);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [setShowFinanzasResults, userProfile]);

  useEffect(() => {
    if (showFinanzasRecount) {
      setIsContestPendingClose(false);
      setShowTenWindowsVotingLive(false);
      setLocalCameraFullscreenOverride(false);
      try {
        localStorage.removeItem('finanzas_contest_pending_close');
      } catch (e) {}
      return;
    }
    if (showFinanzasResults && localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true') {
      setIsContestPendingClose(true);
      setShowTenWindowsVotingLive(false);
      setLocalCameraFullscreenOverride(false);
      try {
        localStorage.setItem('finanzas_contest_pending_close', 'true');
      } catch (e) {}
    }
  }, [showFinanzasRecount, showFinanzasResults]);

  // 📺 Canal seleccionado internamente para conmutar al instante dentro de esta misma pantalla
  const [currentChannel, setCurrentChannel] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('last_selected_multimedia_channel');
      if (saved) return saved;
    } catch (_) {}
    return selectedCategoryFilter || 'Todos';
  });
  // 🌐 Traductor de descripciones a Inglés (solicitado sobre captura z.png)
  const [translatedVideosMap, setTranslatedVideosMap] = useState<Record<string, boolean>>({});
  const [soundSheetVideo, setSoundSheetVideo] = useState<ChannelUploadedVideoItem | null>(null);

  const toggleVideoTranslation = (videoId: string) => {
    setTranslatedVideosMap(prev => ({
      ...prev,
      [videoId]: !prev[videoId]
    }));
  };

  const renderUserLiveCameraStage = () => (
    <div 
      className="absolute inset-0 z-[200] w-full h-full bg-[#0a0d16] overflow-hidden flex flex-col justify-start select-none font-sans text-white p-4 sm:p-5 pt-3 animate-fade-in rounded-none"
      id="user-live-camera-stage-channel"
    >
      {/* Smartphone Speaker / Notch Indicator at top center */}
      <div className="w-20 h-1 bg-slate-700/60 rounded-full mx-auto mb-3 shrink-0" />

      {/* Top Floating Camera Controls (Detener) */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 bg-black/60 backdrop-blur-md p-1 rounded-2xl border border-white/15">
        <button
          type="button"
          onClick={() => {
            if (onStopLiveRetransmission) onStopLiveRetransmission();
          }}
          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-[10px] font-black rounded-xl transition cursor-pointer uppercase tracking-wider shadow-md active:scale-95"
          title="Detener retransmisión"
        >
          Detener
        </button>
      </div>

      {/* Badge 1: 🔴 Directo */}
      <div className="flex items-center self-start mb-2">
        <div className="inline-flex items-center gap-2 bg-[#e60023] text-white text-[10.5px] sm:text-[11px] font-black tracking-wider px-4 py-1.5 rounded-full shadow-lg border border-red-500/80">
          <span className="w-2.5 h-2.5 rounded-full bg-white shadow-xs"></span>
          <span>Directo</span>
        </div>
      </div>

      {/* Badge 2: 👁️ 19.856 espectadores */}
      <div className="flex items-center self-start mb-3">
        <div className="inline-flex items-center gap-1.5 bg-[#0f172a]/90 text-white/95 text-[11px] font-bold px-3 py-1 rounded-full border border-slate-700/60 shadow-sm max-w-max">
          <span className="text-white/80 text-xs">👁</span>
          <span>19.856 espectadores</span>
        </div>
      </div>

      {/* Profile Header Row */}
      <div className="flex items-center gap-3 self-start mb-2.5 text-left">
        <div className="relative shrink-0">
          <img
            src={userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200'}
            alt="Adriana Lima"
            className="w-13 h-13 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-[#ff2a6d] shadow-[0_0_12px_rgba(255,42,109,0.7)]"
          />
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-white font-extrabold text-[15px] sm:text-base leading-tight">
              Adriana Lima (TÚ)
            </span>
            <span className="w-4 h-4 rounded-full bg-[#00b4d8] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
              ✓
            </span>
          </div>
          <span className="text-slate-400 font-semibold text-xs tracking-tight">
            @adrianalima_w1
          </span>
        </div>
      </div>

      {/* Live Stream Title Row */}
      <div className="flex items-start gap-2 self-start mb-4 text-left">
        <span className="w-3.5 h-3.5 rounded-full bg-red-600 shrink-0 mt-0.5 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.85)]" />
        <h2 className="text-white font-extrabold text-sm sm:text-[15px] leading-snug">
          En Directo: Mi Cámara Ocupando Todo el Canal (Todos en Directo)
        </h2>
      </div>

      {/* Central Stage Area */}
      <div className="flex-1 w-full flex items-center justify-center relative overflow-hidden my-auto min-h-[320px]">
        {userLiveMediaStream ? (
          <video
            autoPlay
            playsInline
            muted={true}
            ref={(el) => {
              if (el && el.srcObject !== userLiveMediaStream) {
                el.srcObject = userLiveMediaStream;
              }
            }}
            className={`w-full h-full object-cover rounded-2xl transition-transform ${liveCameraFacingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full select-none">
            <svg
              viewBox="0 0 280 240"
              className="w-56 h-48 sm:w-64 sm:h-56 text-[#64748b] drop-shadow-xl"
              fill="none"
              stroke="currentColor"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 98 48 L 118 24 L 162 24 L 182 48" />
              <rect x="36" y="48" width="208" height="156" rx="26" />
              <circle cx="140" cy="126" r="42" />
              <line x1="38" y1="22" x2="242" y2="218" strokeWidth="20" />
            </svg>
          </div>
        )}
      </div>

      {/* Bottom Handle matching image.png */}
      <div className="flex items-center gap-1.5 self-start mt-auto pt-3 pb-2 text-white font-black text-sm select-none">
        <span>@adrianalima_w1</span>
        <span className="w-4 h-4 rounded-full border border-[#00b4d8] text-[#00b4d8] flex items-center justify-center text-[10px] font-bold">
          ✓
        </span>
      </div>
    </div>
  );

  const getEnglishTranslation = (text: string, videoId?: string) => {
    if (!text && !videoId) return '';
    const trimmed = (text || '').trim();

    // Direct mappings by video ID and exact key phrases
    if (videoId === 'vid-4' || trimmed.includes('Gran Vía') || trimmed.includes('Paseando por') || trimmed.includes('madrileña')) {
      return "Walking along Madrid's Gran Vía. Genuine smile and golden sunset light 🌇 #madridoutfit #casualmodel #streetstyle";
    }
    if (videoId === 'vid-5' || trimmed.includes('estroboscopios') || trimmed.includes('retiniana')) {
      return "Studio and strobe lights. Playing with retinal persistence in post-production 📽️ #flashstudio #studiography #retroaesthetic";
    }
    if (videoId === 'vid-1' || trimmed.includes('alta costura futurista') || trimmed.includes('Glitter Makeup')) {
      return 'Futuristic haute couture session. Presenting Glitter Makeup for the Barcelona show! ✨ #highfashion #mexicanfashion #futuristic';
    }
    if (videoId === 'vid-2' || trimmed.includes('CapCut') || trimmed.includes('luces de neón')) {
      return 'CapCut - An easier edit 🎬 Under the neon lights on a humid night in Madrid. #retro #neonvibes #photomodel';
    }
    if (videoId === 'vid-3' || trimmed.includes('Finanzas para creadores') || trimmed.includes('optimizar tus ganancias')) {
      return 'Finances for fashion creators: How to optimize your sponsorship earnings and reinvest ROI into stable sessions. 📈💰 #finances #fashioninvest #growth';
    }
    if (videoId === 'vid-6' || (trimmed.includes('Catwalk & Studio') && trimmed.includes('Luces estroboscópicas'))) {
      return 'Catwalk & Studio flash moments 📸 Strobe lights and haute couture in Paris. #haute_couture #flash #runway';
    }
    if (videoId === 'vid-7' || trimmed.includes('Cyberpunk rain fashion')) {
      return 'Cyberpunk rain fashion in Madrid nights 🌧️💜 Neon lights and futuristic aesthetic. #cyberpunk #neon #fashion';
    }
    if (videoId === 'vid-8' || trimmed.includes('Nueva temporada Streetwear')) {
      return 'New season Streetwear & Haute Couture 🗼✨ Glitter makeup and contemporary silhouettes walking exclusively. #fashion #streetwear #parisfashion #castinglive';
    }
    if (videoId === 'vid-9' || trimmed.includes('Red Lights Studio')) {
      return 'Red Lights Studio editorial session 🔴⚡ Avant-garde urban trends. #streetwear #fashionweek #lighting';
    }
    if (videoId === 'vid-10' || trimmed.includes('Casting y entrevistas') || (trimmed.includes('Casting') && trimmed.includes('noveles'))) {
      return 'Casting and interviews with aspiring models for international agencies 🌟 #casting';
    }
    if (videoId === 'vid-11' || trimmed.includes('Pasarela exclusiva') || trimmed.includes('Colección de Primavera')) {
      return 'Exclusive haute couture runway in Paris - Spring Collection 👗 #runway #fashionweek';
    }
    if (videoId === 'vid-12' || trimmed.includes('Backstage') || trimmed.includes('desfilar')) {
      return 'Backstage and model preparation before stepping onto the runway ✨ #backstage #models';
    }
    if (videoId === 'vid-13' || trimmed.includes('Colección Urbana Streetwear')) {
      return 'Urban Streetwear Collection 2026 - Outdoor photoshoot 🛹 #streetwear';
    }

    let translated = text
      .replace(/Paseando por la Gran Vía madrileña/gi, "Walking along Madrid's Gran Vía")
      .replace(/Paseando por la Gran Vía/gi, "Walking along Gran Vía")
      .replace(/Paseando por/gi, "Walking along")
      .replace(/Sonrisa sincera y luz de atardecer dorada/gi, "Genuine smile and golden sunset light")
      .replace(/Sonrisa sincera/gi, "Genuine smile")
      .replace(/luz de atardecer dorada/gi, "golden sunset light")
      .replace(/luz de atardecer/gi, "sunset light")
      .replace(/atardecer dorado/gi, "golden sunset")
      .replace(/atardecer/gi, "sunset")
      .replace(/Sesión de alta costura futurista/gi, 'Futuristic haute couture session')
      .replace(/Sesión de alta costura/gi, 'Haute couture session')
      .replace(/alta costura/gi, 'haute couture')
      .replace(/Presentando Glitter Makeup para el show de Barcelona/gi, 'Presenting Glitter Makeup for the Barcelona show')
      .replace(/Presentando/gi, 'Presenting')
      .replace(/para el show de/gi, 'for the show in')
      .replace(/Colección Urbana Streetwear/gi, 'Urban Streetwear Collection')
      .replace(/Colección de Primavera/gi, 'Spring Collection')
      .replace(/Pasarela exclusiva/gi, 'Exclusive runway')
      .replace(/Pasarela/gi, 'Runway')
      .replace(/desfile de moda/gi, 'fashion show')
      .replace(/desfile/gi, 'runway show')
      .replace(/desfilar/gi, 'walk the runway')
      .replace(/preparación de modelos antes de salir a desfilar/gi, 'model preparation before stepping onto the runway')
      .replace(/Sesión fotográfica en exteriores/gi, 'Outdoor photoshoot')
      .replace(/Sesión fotográfica/gi, 'Photoshoot')
      .replace(/Casting y entrevistas con modelos noveles/gi, 'Casting and interviews with aspiring models')
      .replace(/para agencias internacionales/gi, 'for international agencies')
      .replace(/bajo las luces de neón/gi, 'under the neon lights')
      .replace(/luces de neón/gi, 'neon lights')
      .replace(/en una noche húmeda/gi, 'on a humid night')
      .replace(/en las noches de/gi, 'in the nights of')
      .replace(/estética futurista/gi, 'futuristic aesthetic')
      .replace(/siluetas contemporáneas/gi, 'contemporary silhouettes')
      .replace(/en exclusiva/gi, 'exclusively')
      .replace(/#modamexicana/gi, '#mexicanfashion')
      .replace(/#modaespanola/gi, '#spanishfashion')
      .replace(/#estilo/gi, '#style');

    if (translated === text) {
      translated = text
        .replace(/hola/gi, 'hello')
        .replace(/nuevo/gi, 'new')
        .replace(/nueva/gi, 'new')
        .replace(/modelo/gi, 'model')
        .replace(/vídeo/gi, 'video')
        .replace(/foto/gi, 'photo')
        .replace(/increíble/gi, 'incredible')
        .replace(/hermosa/gi, 'beautiful')
        .replace(/gracias/gi, 'thank you');
    }

    return translated;
  };

  useEffect(() => {
    if (selectedCategoryFilter) {
      setCurrentChannel(selectedCategoryFilter);
      setSessionSelectedPresenterMap({});
    }
  }, [selectedCategoryFilter]);

  const getChannelCleanName = (channelId?: string) => {
    if (channelId === 'Modelos') return 'Runway';
    if (channelId === 'Investors') return 'Jewellery';
    if (channelId === 'Catwalk' || channelId === 'Casting') return 'Casting';
    return channelId || 'Finanzas';
  };

  // 🎥 Interface for channel multimedia videos (uploaded from z.png)
  interface ChannelUploadedVideoItem {
    id: string;
    username: string;
    name: string;
    avatar: string;
    videoUrl: string;
    likes: number;
    comments: { id: string; user: string; text: string; date: string; avatar: string }[];
    shares: number;
    favorites: number;
    description: string;
    music: string;
    videoCategory?: string;
    uploaderId?: string;
    isLiked?: boolean;
    isFavorited?: boolean;
    isUserUploaded?: boolean;
  }

  // Preset videos for Fashion channel & other categories so the channel is always gorgeous
  const DEFAULT_FASHION_PRESETS: ChannelUploadedVideoItem[] = [
    {
      id: 'fsh-preset-sofia',
      username: 'sofia_sensations',
      name: 'Sofía Sensations',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4',
      likes: 24500,
      comments: [
        { id: 'c-fsh-0-1', user: 'Vogue_Runway', text: '¡Increíble look de alta costura futurista! ✨👠', date: 'Hace 5m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fsh-0-2', user: 'MarcJacobs_Pro', text: 'Look futurista impecable para la semana de la moda de París 🗼', date: 'Hace 18m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1120,
      favorites: 3420,
      description: 'Sesión de alta costura futurista. Presentando Glitter Makeup para el show de Barcelona! ✨ #highfashion #modamexicana #futuristic',
      music: 'Aesthetic Synthwave - LoFi Collective',
      videoCategory: 'Fashion',
      isUserUploaded: true
    },
    {
      id: 'fsh-preset-1',
      username: 'kendall_jenner_vip',
      name: 'Kendall Jenner',
      avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-with-a-red-light-40158-large.mp4',
      likes: 12450,
      comments: [
        { id: 'c-fsh-1', user: 'Vogue_Runway', text: '¡Increíble look de alta costura! ✨👠', date: 'Hace 5m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fsh-2', user: 'MarcJacobs_Pro', text: 'Look futurista impecable para la semana de la moda de París 🗼', date: 'Hace 18m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 820,
      favorites: 1940,
      description: 'Nueva temporada Streetwear & Haute Couture 🗼✨ Siluetas contemporáneas desfilando en exclusiva. #fashion #streetwear #parisfashion #castinglive',
      music: 'Fashion Runway Anthem - Electronic Vibes',
      videoCategory: 'Fashion'
    },
    {
      id: 'fsh-preset-2',
      username: 'gigi_hadid_official',
      name: 'Gigi Hadid',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-woman-posing-with-a-red-light-40486-large.mp4',
      likes: 18920,
      comments: [
        { id: 'c-fsh-3', user: 'Bella', text: '¡Esa luz roja en estudio resalta la colección brutalmente! ❤️🔥', date: 'Hace 1h', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1450,
      favorites: 3100,
      description: 'Sesión editorial Red Lights Studio 🔴⚡ Tendencias urbanas de vanguardia. #streetwear #fashionweek #lighting',
      music: 'Urban Synthwave Beats - LoFi Collective',
      videoCategory: 'Fashion'
    },
    {
      id: 'fsh-preset-3',
      username: 'bella_hadid_runway',
      name: 'Bella Hadid',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-in-a-studio-with-flashing-lights-40485-large.mp4',
      likes: 15300,
      comments: [
        { id: 'c-fsh-4', user: 'Alexander', text: 'Elegancia y porte internacional total.', date: 'Hace 2h', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 980,
      favorites: 2400,
      description: 'Catwalk & Studio flash moments 📸 Luces estroboscópicas y alta moda en París. #haute_couture #flash #runway',
      music: 'Catwalk Bass Experience - Studio 9',
      videoCategory: 'Fashion'
    },
    {
      id: 'fsh-preset-4',
      username: 'mia_kincaid',
      name: 'Mia Kincaid',
      avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-light-in-a-rainy-night-40539-large.mp4',
      likes: 9840,
      comments: [
        { id: 'c-fsh-5', user: 'Charlie', text: 'El ambiente nocturno con neón es espectacular 🌧️💜', date: 'Hace 3h', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 610,
      favorites: 1520,
      description: 'Cyberpunk rain fashion en las noches de Madrid 🌧️💜 Luces de neón y estética futurista. #cyberpunk #neon #fashion',
      music: 'Street Lights (Slowed) - Lofi Beats',
      videoCategory: 'Fashion'
    }
  ];

  // 👥 Vídeos de los Amigos Recíprocos de la página de la captura z.png (Círculo Íntimo - 5)
  // 1. Candice Swanepoel (@candiceswanepoel_w3)
  // 2. Alessandra Ambrosio (@alessandraambrosio_w2)
  // 3. Alexander Vance (@alexandervance_m1)
  // 4. Jasmine Tookes (@jasminetookes_w4)
  // 5. Miranda Kerr (@mirandakerr_w5)
  // y Adriana Lima (@adrianalima_w1)
  const DEFAULT_FRIENDS_PRESETS: ChannelUploadedVideoItem[] = [
    {
      id: 'fr-vid-candice-1',
      username: 'candiceswanepoel_w3',
      name: 'Candice Swanepoel',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4',
      likes: 28450,
      comments: [
        { id: 'c-fr-c1', user: 'adrianalima_w1', text: '¡Increíble pasarela amiga! Te veo luego en el hotel ✨👠', date: 'Hace 10m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fr-c2', user: 'alessandraambrosio_w2', text: 'Puro orgullo verte brillar con la colección sustentable 🌿💚', date: 'Hace 30m', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1340,
      favorites: 4250,
      description: '✨ Sesión exclusiva de Alta Costura & Colección Sustentable en París. ¡Un abrazo enorme a todos mis amigos de Fashion Finances! 🌿👗 #amigos #sustainable #pfw2026 #candiceswanepoel',
      music: 'Sustainable Fashion Beats - Paris Mix',
      videoCategory: 'Fashion',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-candice-2',
      username: 'candiceswanepoel_w3',
      name: 'Candice Swanepoel',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-in-a-studio-with-flashing-lights-40485-large.mp4',
      likes: 19800,
      comments: [
        { id: 'c-fr-c3', user: 'jasminetookes_w4', text: '¡Esa luz estroboscópica y el caminado son de otro nivel amiga! ⚡🖤', date: 'Hace 1h', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 890,
      favorites: 2950,
      description: '🌿 Backstage en Milán: preparativos de pasarela y presentación de nuevos talentos creativos. ¡Gracias amigos por el cariño! ✨👠 #amigos #backstage #candiceswanepoel #fashion',
      music: 'Strobe Runway Catwalk - Studio 9',
      videoCategory: 'Fashion',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-alessandra-1',
      username: 'alessandraambrosio_w2',
      name: 'Alessandra Ambrosio',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-posing-with-a-red-light-40158-large.mp4',
      likes: 35100,
      comments: [
        { id: 'c-fr-a1', user: 'candiceswanepoel_w3', text: '¡Qué elegancia en la alfombra roja amiga querida! ❤️🔥', date: 'Hace 15m', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fr-a2', user: 'alexandervance_m1', text: 'Top 1 indiscutible en Cannes, éxito total con los patrocinadores 📈🍾', date: 'Hace 45m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1812,
      favorites: 5190,
      description: '👑 Glamour en Cannes 2026. Conectando marcas de lujo con el mundo de las finanzas y el arte junto a mi círculo de amigos. ✨👠 #amigos #cannes #hautecouture #alessandra',
      music: 'Cannes Sunset Gold - Red Carpet Session',
      videoCategory: 'Modelos',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-alessandra-2',
      username: 'alessandraambrosio_w2',
      name: 'Alessandra Ambrosio',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-light-in-a-rainy-night-40539-large.mp4',
      likes: 27400,
      comments: [
        { id: 'c-fr-a3', user: 'mirandakerr_w5', text: 'Radiante bajo las luces de la ciudad, te quiero amiga 🌸✨', date: 'Hace 2h', avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1210,
      favorites: 3820,
      description: '💎 Desfile de Clausura: Celebrando con mi círculo íntimo de Fashion Finances. ¡Nuevos contratos VIP en camino! 🥂✨ #amigos #runway #alessandraambrosio #luxury',
      music: 'Street Lights (Slowed) - Lofi Beats',
      videoCategory: 'Modelos',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-alexander-1',
      username: 'alexandervance_m1',
      name: 'Alexander Vance',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-stylish-young-man-walking-in-a-urban-setting-41712-large.mp4',
      likes: 26800,
      comments: [
        { id: 'c-fr-al1', user: 'adrianalima_w1', text: '¡Esa sastrería italiana es impecable Alexander! 👏', date: 'Hace 20m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fr-al2', user: 'jasminetookes_w4', text: 'El mejor estilo masculino de la semana de Milán ⭐', date: 'Hace 1h', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1420,
      favorites: 4140,
      description: '💼 Milán Runway & Sastrería a Medida. Para mis amigos y socios inversores: estrategias de retorno en alta costura masculina. 📈🍸 #amigos #milano #mensfashion #alexandervance',
      music: 'Milan Executive Club - High Fashion LoFi',
      videoCategory: 'Finanzas',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-alexander-2',
      username: 'alexandervance_m1',
      name: 'Alexander Vance',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-talking-in-a-studio-interview-41720-large.mp4',
      likes: 21900,
      comments: [
        { id: 'c-fr-al3', user: 'alessandraambrosio_w2', text: 'Magnífica entrevista sobre patrocinios y modelos globales 🎙️🎩', date: 'Hace 3h', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 980,
      favorites: 3120,
      description: '⌚ Masterclass de Estilo & Alta Relojería: Elegancia atemporal y claves de inversión para amigos y creadores VIP. 👔💎 #amigos #mensstyle #luxuryinvestor #alexandervance',
      music: 'Studio Talk Sessions - Interview Beats',
      videoCategory: 'Finanzas',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-jasmine-1',
      username: 'jasminetookes_w4',
      name: 'Jasmine Tookes',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-with-luxury-jewelry-posing-in-a-studio-41718-large.mp4',
      likes: 29750,
      comments: [
        { id: 'c-fr-j1', user: 'mirandakerr_w5', text: '¡Deslumbrante Jasmine! Esos diamantes combinan perfecto con tu aura ✨💖', date: 'Hace 5m', avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1280,
      favorites: 4430,
      description: '💎 Desfile de Alta Joyería y Vestidos de Noche en Nueva York. Un saludo muy especial a todo mi círculo íntimo de amigos. ✨🤍 #amigos #jasminetookes #luxury #highfashion',
      music: 'Diamond Glow Symphony - NY Studio Beat',
      videoCategory: 'Fashion',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-jasmine-2',
      username: 'jasminetookes_w4',
      name: 'Jasmine Tookes',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-dancing-under-studio-light-40157-large.mp4',
      likes: 23400,
      comments: [
        { id: 'c-fr-j2', user: 'candiceswanepoel_w3', text: 'Bailando antes de salir a desfilar, ¡así se hace amiga! 💃🎉', date: 'Hace 40m', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1150,
      favorites: 3600,
      description: '✨ Ensayos finales antes del show de invierno en Manhattan. ¡La energía con mis amigos de la plataforma es increíble! 👠❄️ #amigos #jasminetookes #runway #fashion',
      music: 'Warmup Groove - Backstage Sound',
      videoCategory: 'Fashion',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-miranda-1',
      username: 'mirandakerr_w5',
      name: 'Miranda Kerr',
      avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-applying-lip-gloss-with-glitter-makeup-40480-large.mp4',
      likes: 31900,
      comments: [
        { id: 'c-fr-m1', user: 'candiceswanepoel_w3', text: 'Amiga ese look natural y glow orgánico es insuperable 🌸✨', date: 'Hace 12m', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1510,
      favorites: 4920,
      description: '🌸 Rutina de bienestar y belleza previa al show internacional. Compartido con mucho cariño para mis amigos recíprocos. 🌿💄 #amigos #wellness #mirandakerr #organicglow',
      music: 'Organic Glow Morning - Zen Chill Beats',
      videoCategory: 'Beauty',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-miranda-2',
      username: 'mirandakerr_w5',
      name: 'Miranda Kerr',
      avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-doing-warm-up-exercises-in-a-gym-42999-large.mp4',
      likes: 24600,
      comments: [
        { id: 'c-fr-m2', user: 'alessandraambrosio_w2', text: 'Diosa total de la salud y el bienestar ✨💪', date: 'Hace 1h', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 1040,
      favorites: 3710,
      description: '✨ Secretos de belleza orgánica y pasarela limpia. Para mis amigos de Fashion Finances: el verdadero lujo es el cuidado personal. 🌸🤍 #amigos #organicskincare #mirandakerr #glow',
      music: 'Glow & Velvet Dreams - Beauty Lounge',
      videoCategory: 'Beauty',
      isUserUploaded: true
    },
    {
      id: 'fr-vid-adriana-1',
      username: 'adrianalima_w1',
      name: 'Adriana Lima',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4',
      likes: 42100,
      comments: [
        { id: 'c-fr-ad1', user: 'alessandraambrosio_w2', text: '¡Reina total como siempre amiga! 👑🔥', date: 'Hace 8m', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150' },
        { id: 'c-fr-ad2', user: 'candiceswanepoel_w3', text: '¡Ese maquillaje plateado te queda sensacional! 💖✨', date: 'Hace 25m', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150' }
      ],
      shares: 2890,
      favorites: 7400,
      description: '🔥 Sesión Victoria\'s Secret & Casting Live exclusivo. ¡Hola a todos mis amigos! Preparando el gran desfile de temporada. 👑✨ #amigos #victoriassecret #adrianalima #angels',
      music: 'Angels Runway Anthem - Miami Live',
      videoCategory: 'Fashion',
      isUserUploaded: true
    }
  ];

  // Helper para verificar si un vídeo pertenece a un amigo de la página z.png
  const isVideoFromFriendsPage = (v: ChannelUploadedVideoItem): boolean => {
    if (!v) return false;

    // Los 5 amigos del Círculo Íntimo en z.png:
    // Candice Swanepoel (@candiceswanepoel_w3), Alessandra Ambrosio (@alessandraambrosio_w2),
    // Alexander Vance (@alexandervance_m1), Jasmine Tookes (@jasminetookes_w4), Miranda Kerr (@mirandakerr_w5)
    const friendUsernames = [
      'candiceswanepoel_w3', 'candiceswanepoel', 'candice_swim',
      'alessandraambrosio_w2', 'alessandraambrosio', 'alessandra_ambrosio',
      'alexandervance_m1', 'alexandervance', 'alexandervance1',
      'jasminetookes_w4', 'jasminetookes',
      'mirandakerr_w5', 'mirandakerr'
    ];

    const isCurrentAdriana = userProfile && (
      (userProfile.username && userProfile.username.toLowerCase().includes('adrianalima')) ||
      (userProfile.name && userProfile.name.toLowerCase().includes('adriana')) ||
      userProfile.id === 'topf-1'
    );
    if (!isCurrentAdriana) {
      friendUsernames.push('adrianalima_w1', 'adrianalima');
    }

    const friendNames = [
      'candice swanepoel',
      'alessandra ambrosio',
      'alexander vance',
      'jasmine tookes',
      'miranda kerr'
    ];
    if (!isCurrentAdriana) {
      friendNames.push('adriana lima');
    }

    const u = (v.username || '').toLowerCase().trim().replace(/^@/, '');
    const n = (v.name || '').toLowerCase().trim();
    const desc = (v.description || '').toLowerCase();

    if (friendUsernames.some(fu => u === fu || u.includes(fu) || fu.includes(u))) return true;
    if (friendNames.some(fn => n === fn || n.includes(fn) || fn.includes(n))) return true;
    if (v.id && v.id.startsWith('fr-vid-')) return true;
    if (desc.includes('#amigos')) return true;

    // También comprobar amigos dinámicos de coll_friends en localStorage
    try {
      const rawFriends = localStorage.getItem('coll_friends');
      if (rawFriends) {
        const parsed = JSON.parse(rawFriends);
        if (Array.isArray(parsed)) {
          const match = parsed.some((f: any) => {
            const fU = (f.username || '').toLowerCase().trim().replace(/^@/, '');
            const fN = (f.name || '').toLowerCase().trim();
            return (fU && u && (u === fU || u.includes(fU))) ||
                   (fN && n && (n === fN || n.includes(fN)));
          });
          if (match) return true;
        }
      }
    } catch (_) {}

    return false;
  };

  // Helper para verificar correspondencia estricta entre categoría de vídeo y canal
  const isVideoCategoryMatchingChannel = (channelName: string, videoCategory?: string): boolean => {
    const chan = (channelName || '').toLowerCase().trim();
    const cat = (videoCategory || '').toLowerCase().trim();
    
    // El canal 'Todos' muestra los vídeos de todas las categorías
    if (chan === 'todos') {
      return true;
    }
    if (!cat) return false;
    
    if (chan === 'modelos' || chan === 'runway') {
      return cat === 'modelos' || cat === 'runway';
    }
    if (chan === 'fashion') {
      return cat === 'fashion' || cat === 'moda';
    }
    if (chan === 'backstage') {
      return cat === 'backstage';
    }
    if (chan === 'investors' || chan === 'jewellery') {
      return cat === 'investors' || cat === 'jewellery';
    }
    if (chan === 'catwalk' || chan === 'casting') {
      return cat === 'catwalk' || cat === 'casting';
    }
    if (chan === 'fitnes' || chan === 'fitness') {
      return cat === 'fitnes' || cat === 'fitness';
    }
    if (chan === 'beauty') {
      return cat === 'beauty';
    }
    if (chan === 'influencer') {
      return cat === 'influencer';
    }
    if (chan === 'luxury') {
      return cat === 'luxury';
    }
    if (chan === 'interview') {
      return cat === 'interview';
    }
    if (chan === 'finanzas') {
      return cat === 'finanzas';
    }
    return cat === chan;
  };

  // Helper to load videos from localStorage coll_casting_live_videos (from page z.png)
  const loadChannelVideosFromStorage = (channelName: string): ChannelUploadedVideoItem[] => {
    let stored: any[] = [];
    try {
      const raw = localStorage.getItem('coll_casting_live_videos');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          stored = parsed;
        }
      }
    } catch (e) {}

    const chanLower = (channelName || 'Fashion').toLowerCase();

    // Coincidencia ESTRICTA: el vídeo subido solo se visualiza en 'Todos' y en el canal elegido por el usuario (marcado en naranja)
    const matched = stored.filter(v => {
      if (!v) return false;
      const cat = (v.videoCategory || v.category || '').toLowerCase();
      return isVideoCategoryMatchingChannel(chanLower, cat);
    }).map(v => ({
      ...v,
      isUserUploaded: true
    }));

    const CHANNEL_SPECIFIC_PRESETS: Record<string, ChannelUploadedVideoItem[]> = {
      BackStage: [
        {
          id: 'bs-preset-1',
          username: 'elena_rostova_live',
          name: 'Elena Rostova',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-dancing-under-studio-light-40157-large.mp4',
          likes: 18420,
          comments: [
            { id: 'c-bs-p1', user: 'camerino_pro', text: '¡La energía en backstage antes del desfile es increíble! 🎬✨', date: 'Hace 12m', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 740,
          favorites: 2150,
          description: 'Detrás de cámaras en el backstage de Madrid Fashion Week. Preparativos finales de pasarela y estilismo. 🎬✨ #backstage #fashionweek #camerino',
          music: 'Backstage Vibe - Chill Beat LoFi',
          videoCategory: 'BackStage'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Modelos: [
        {
          id: 'rw-preset-1',
          username: 'candiceswanepoel_vip',
          name: 'Candice Swanepoel',
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-model-walking-on-a-runway-41715-large.mp4',
          likes: 31200,
          comments: [
            { id: 'c-rw-p1', user: 'vogue_paris', text: '¡Paso firme y elegante en la pasarela de París! 👑👠', date: 'Hace 8m', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 1620,
          favorites: 4210,
          description: 'Desfile Runway oficial París Haute Couture 2026 👑👠 Siluetas de temporada en vivo. #runway #catwalk #parisfashion',
          music: 'Runway Paris Beats - Couture Club',
          videoCategory: 'Modelos'
        },
        ...DEFAULT_FASHION_PRESETS.slice(0, 3)
      ],
      Investors: [
        {
          id: 'jw-preset-1',
          username: 'victoria_swarovski_vip',
          name: 'Victoria Swarovski',
          avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-with-luxury-jewelry-posing-in-a-studio-41718-large.mp4',
          likes: 26800,
          comments: [
            { id: 'c-jw-p1', user: 'cartier_vendome', text: '¡Colección de alta joyería y diamantes espectaculares! 💎✨', date: 'Hace 15m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 1190,
          favorites: 3890,
          description: 'Exhibición privada de Alta Joyería y Diamantes VIP 💎✨ Piezas únicas de colección y patrocinio. #jewellery #diamonds #luxury',
          music: 'Diamond Glow Symphony - VIP Lounge',
          videoCategory: 'Investors'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Casting: [
        {
          id: 'cs-preset-1',
          username: 'naomi_campbell_mentor',
          name: 'Naomi Campbell',
          avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-in-a-photo-shoot-41724-large.mp4',
          likes: 22400,
          comments: [
            { id: 'c-cs-p1', user: 'elite_casting', text: '¡Excelente proyección y presencia frente a cámara! 👠📸', date: 'Hace 10m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 940,
          favorites: 2780,
          description: 'Audiciones y Casting Oficial para agencias internacionales de pasarela 👠🌟 #casting #models #audition',
          music: 'Studio Casting Groove - Runway Sessions',
          videoCategory: 'Casting'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Fitnes: [
        {
          id: 'ft-preset-1',
          username: 'carlos_fit_coach',
          name: 'Taylor Wellness',
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-doing-warm-up-exercises-in-a-gym-42999-large.mp4',
          likes: 19600,
          comments: [
            { id: 'c-ft-p1', user: 'wellness_pro', text: '¡Rutina perfecta antes de salir a pasarela! 💪🔥', date: 'Hace 20m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 810,
          favorites: 2430,
          description: 'Rutina de tonificación, postura y preparación física de modelos antes del desfile 💪✨ #fitnes #wellness #training',
          music: 'Cardio Runway Pulse - Gym Mix',
          videoCategory: 'Fitnes'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Beauty: [
        {
          id: 'bt-preset-1',
          username: 'chloe_makeup_artist',
          name: 'Miranda Glow',
          avatar: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-applying-lip-gloss-with-glitter-makeup-40480-large.mp4',
          likes: 28900,
          comments: [
            { id: 'c-bt-p1', user: 'glam_studio', text: '¡Ese acabado satinado con brillo es pura perfección! 💄🌸', date: 'Hace 7m', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 1320,
          favorites: 4100,
          description: 'Tutorial de maquillaje editorial, brillo labial y skincare luminoso pre-show 💄✨ #beauty #makeup #skincare',
          music: 'Glow & Velvet Dreams - Beauty Lounge',
          videoCategory: 'Beauty'
        },
        ...DEFAULT_FASHION_PRESETS.slice(0, 3)
      ],
      Influencer: [
        {
          id: 'in-preset-1',
          username: 'leo_viral_creator',
          name: 'Leo Viral',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-stylish-young-man-walking-in-a-urban-setting-41712-large.mp4',
          likes: 21500,
          comments: [
            { id: 'c-in-p1', user: 'trend_hub', text: '¡Tendencia total esta temporada! 📱⚡', date: 'Hace 14m', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 1050,
          favorites: 2940,
          description: 'Tendencias digitales, colaboraciones con firmas de moda y vlogs en vivo 📱✨ #influencer #lifestyle #trends',
          music: 'Viral Lifestyle Mix - Digital Beats',
          videoCategory: 'Influencer'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Luxury: [
        {
          id: 'lx-preset-1',
          username: 'helena_high_society',
          name: 'Helena Rothschild',
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-woman-posing-with-red-dress-41719-large.mp4',
          likes: 34500,
          comments: [
            { id: 'c-lx-p1', user: 'monaco_vip', text: '¡Lujo absoluto y alta costura impecable! 🍸👑', date: 'Hace 9m', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 1780,
          favorites: 5120,
          description: 'Gala Privada VIP & Alta Costura en Mónaco 🍸✨ Experiencias de lujo y moda exclusiva. #luxury #vipgala #hautecouture',
          music: 'Monaco Gala Gold - Luxury Lounge',
          videoCategory: 'Luxury'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ],
      Interview: [
        {
          id: 'iv-preset-1',
          username: 'alexa_chung_interviews',
          name: 'Alexa Chung',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-talking-in-a-studio-interview-41720-large.mp4',
          likes: 17900,
          comments: [
            { id: 'c-iv-p1', user: 'derek_fashion', text: '¡Excelente entrevista con las protagonistas de la semana de la moda! 🎙️✨', date: 'Hace 11m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' }
          ],
          shares: 680,
          favorites: 2100,
          description: 'Entrevista exclusiva en estudio sobre diseño sostenible, patrocinio y pasarelas globales 🎙️✨ #interview #fashiontalk #backstage',
          music: 'Studio Talk Sessions - Interview Beats',
          videoCategory: 'Interview'
        },
        ...DEFAULT_FASHION_PRESETS.slice(1)
      ]
    };

    const channelPresetsBase =
      CHANNEL_SPECIFIC_PRESETS[channelName] ||
      (chanLower === 'todos'
        ? [
            DEFAULT_FASHION_PRESETS[0],
            CHANNEL_SPECIFIC_PRESETS.Modelos[0],
            CHANNEL_SPECIFIC_PRESETS.Luxury[0],
            CHANNEL_SPECIFIC_PRESETS.Beauty[0],
            CHANNEL_SPECIFIC_PRESETS.Interview[0]
          ]
        : DEFAULT_FASHION_PRESETS);

    const presets = channelPresetsBase.map(p => ({
      ...p,
      videoCategory: p.videoCategory || channelName
    }));

    // Priorizar vídeos subidos por el usuario estrictamente en su categoría o en 'Todos'
    const combined = matched.length > 0 ? [...matched, ...presets] : presets;
    const unique: ChannelUploadedVideoItem[] = [];
    const seen = new Set<string>();

    for (const item of combined) {
      if (!item || !item.videoUrl) continue;
      const key = item.id || item.videoUrl;
      if (!seen.has(key) && !seen.has(item.videoUrl)) {
        seen.add(key);
        seen.add(item.videoUrl);
        unique.push(item);
      }
    }

    // Asegurar que el último vídeo publicado se vea SOLO en el canal 'Todos' y en el canal elegido por el usuario (marcado de naranja)
    try {
      const lastPubRaw = localStorage.getItem('last_published_video');
      if (lastPubRaw) {
        const lastPub = JSON.parse(lastPubRaw);
        if (lastPub && lastPub.id) {
          const isAllowedInThisChannel = isVideoCategoryMatchingChannel(chanLower, lastPub.videoCategory || lastPub.category);
          if (isAllowedInThisChannel) {
            const foundIdx = unique.findIndex(u => u.id === lastPub.id || (u.videoUrl === lastPub.videoUrl && u.description === lastPub.description));
            if (foundIdx > 0) {
              const [item] = unique.splice(foundIdx, 1);
              unique.unshift(item);
            } else if (foundIdx === -1) {
              unique.unshift({ ...lastPub, isUserUploaded: true });
            }
          } else {
            // Estrictamente prohibido en otros canales no seleccionados
            const foundIdx = unique.findIndex(u => u.id === lastPub.id || (u.videoUrl === lastPub.videoUrl && u.description === lastPub.description));
            if (foundIdx !== -1) {
              unique.splice(foundIdx, 1);
            }
          }
        }
      }
    } catch (_) {}

    return unique.length > 0 ? unique : presets;
  };

  // State for multimedia channel video player (Fashion, Runway, BackStage, etc.)
  const [channelUploadedVideos, setChannelUploadedVideos] = useState<ChannelUploadedVideoItem[]>(() => {
    return loadChannelVideosFromStorage(currentChannel);
  });
  const [activeChannelVideoIdx, setActiveChannelVideoIdx] = useState<number>(0);
  const [isChannelVideoPlaying, setIsChannelVideoPlaying] = useState<boolean>(true);
  const [isUserPaused, setIsUserPaused] = useState<boolean>(false);
  const [isChannelVideoAudioMuted, setIsChannelVideoAudioMuted] = useState<boolean>(false);
  const [channelVideoVolume, setChannelVideoVolume] = useState<number>(88);
  const [prevChannelVideoVolume, setPrevChannelVideoVolume] = useState<number>(88);
  const [isDraggingChannelVolume, setIsDraggingChannelVolume] = useState<boolean>(false);
  const [isChannelVolumeHovered, setIsChannelVolumeHovered] = useState<boolean>(false);
  const [isChannelActionsHovered, setIsChannelActionsHovered] = useState<boolean>(false);
  const channelVolumeTrackRef = useRef<HTMLDivElement | null>(null);
  const [channelVideoProgress, setChannelVideoProgress] = useState<number>(0);
  const [channelVideoLikesMap, setChannelVideoLikesMap] = useState<Record<string, { count: number; userLiked: boolean }>>(() => {
    try {
      const raw = localStorage.getItem('coll_casting_live_likes_map');
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {};
  });

  // Synchronize Para Ti (Fashion Feed) video votes with Registro de Votos
  useEffect(() => {
    if (!Array.isArray(channelUploadedVideos) || channelUploadedVideos.length === 0) return;
    const entries = channelUploadedVideos.map((vid) => {
      const mapped = channelVideoLikesMap[vid.id];
      const count = mapped ? mapped.count : (vid.likes || 0);
      return buildParaTiVoteEntry(vid, count);
    });
    upsertSyncedCastingVotes(entries);
  }, [channelUploadedVideos, channelVideoLikesMap]);

  useEffect(() => {
    const applySyncedEntries = (entries: SyncedCastingVoteEntry[]) => {
      if (!Array.isArray(entries) || entries.length === 0) return;
      setChannelVideoLikesMap((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const item of entries) {
          if (item.source !== 'para_ti' || !item.id.startsWith('para-ti-')) continue;
          const vidId = item.id.slice('para-ti-'.length);
          const existing = next[vidId];
          if (existing && existing.count !== item.votesObtained) {
            next[vidId] = { ...existing, count: item.votesObtained };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    };

    fetchSyncedCastingVotesFromServer().then(applySyncedEntries).catch(() => {});

    const onSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (Array.isArray(detail)) applySyncedEntries(detail);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === 'coll_casting_live_likes_map' && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue);
          if (parsed && typeof parsed === 'object') setChannelVideoLikesMap(parsed);
        } catch (_) {}
      }
    };
    window.addEventListener(CASTING_VOTES_SYNC_EVENT, onSyncEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CASTING_VOTES_SYNC_EVENT, onSyncEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const [channelVideoCommentsOpen, setChannelVideoCommentsOpen] = useState<boolean>(false);
  const [channelVideoNewComment, setChannelVideoNewComment] = useState<string>('');
  const [channelVideoReplyingTo, setChannelVideoReplyingTo] = useState<{ id: string; user: string } | null>(null);
  const [showChannelVideoEmojiPicker, setShowChannelVideoEmojiPicker] = useState<boolean>(false);
  const [channelVideoCommentsMap, setChannelVideoCommentsMap] = useState<Record<string, any[]>>(() => {
    try {
      const raw = localStorage.getItem('ff_channel_video_comments_map');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  });
  const channelVideoCommentInputRef = useRef<HTMLInputElement | null>(null);
  const channelVideoCommentsListRef = useRef<HTMLDivElement | null>(null);
  const [channelFollowedCreatorsMap, setChannelFollowedCreatorsMap] = useState<Record<string, boolean>>({});
  const [channelVideoShareToast, setChannelVideoShareToast] = useState<string | null>(null);
  const [channelVideoFavoritesMap, setChannelVideoFavoritesMap] = useState<Record<string, { count: number; userFavorited: boolean }>>(() => {
    try {
      const raw = localStorage.getItem('channel_video_favorites_map');
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {};
  });

  const channelVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoRefsMap = useRef<Record<string, HTMLVideoElement | null>>({});
  const [activeCommentsVideoId, setActiveCommentsVideoId] = useState<string | null>(null);
  const [hoveredVolumeVideoId, setHoveredVolumeVideoId] = useState<string | null>(null);
  const [hoveredActionsVideoId, setHoveredActionsVideoId] = useState<string | null>(null);
  const [hoveredHeartVideoId, setHoveredHeartVideoId] = useState<string | null>(null);
  const [channelVideosProgressMap, setChannelVideosProgressMap] = useState<Record<string, number>>({});
  const channelVideoCardRef = useRef<HTMLDivElement | null>(null);
  const lastChannelWheelTimeRef = useRef<number>(0);

  useEffect(() => {
    if (channelVideoCommentsOpen) {
      const timer = setTimeout(() => {
        channelVideoCommentInputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [channelVideoCommentsOpen, activeCommentsVideoId]);

  // Auto-sync uploaded videos from z.png via event and storage & reproducción directa al publicar
  useEffect(() => {
    const handleSyncChannelVideos = (e?: any) => {
      const targetChan = e?.detail?.targetCategory || e?.detail?.channel || e?.detail?.newVideo?.videoCategory;
      const channelToLoad = targetChan || currentChannel || 'Todos';
      if (targetChan) {
        setCurrentChannel(targetChan);
      }
      setActiveChannelVideoIdx(0);

      let vids = loadChannelVideosFromStorage(channelToLoad);
      const incomingVid = e?.detail?.newVideo;
      if (incomingVid) {
        const isAllowed = isVideoCategoryMatchingChannel(channelToLoad, incomingVid.videoCategory || incomingVid.category);
        if (isAllowed) {
          const mappedIncoming: ChannelUploadedVideoItem = {
            ...incomingVid,
            isUserUploaded: true
          };
          vids = [
            mappedIncoming,
            ...vids.filter(v => v.id !== mappedIncoming.id && (v.videoUrl !== mappedIncoming.videoUrl || v.description !== mappedIncoming.description))
          ];
        } else {
          vids = vids.filter(v => v.id !== incomingVid.id && (v.videoUrl !== incomingVid.videoUrl || v.description !== incomingVid.description));
        }
      }
      setChannelUploadedVideos(vids);

      // Al publicar un vídeo o cambiar de canal con autoPlay, reiniciar pausas y reproducir directamente
      if (e?.detail?.targetCategory || e?.detail?.channel || e?.detail?.autoPlay || e?.detail?.newVideo) {
        setIsUserPaused(false);
        setIsChannelVideoPlaying(true);
        setUserPausedVideosMap({});

        if (feedContainerRef.current) {
          feedContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
        }

        const triggerPlay = (attempt = 0) => {
          if (feedContainerRef.current) {
            feedContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
          }
          const firstVidId = incomingVid?.id || vids[0]?.id;
          if (firstVidId) {
            const firstCard = document.getElementById(`tiktok-round-card-multimedia-${firstVidId}`);
            if (firstCard && feedContainerRef.current) {
              firstCard.scrollIntoView({ behavior: 'instant', block: 'start' });
            }
          }

          const firstVid = vids[0];
          if (!firstVid) return;
          const el = videoRefsMap.current[firstVid.id] || channelVideoRef.current;
          if (el) {
            el.currentTime = 0;
            const p = el.play();
            if (p !== undefined) {
              p.then(() => {
                setIsChannelVideoPlaying(true);
                setIsUserPaused(false);
              }).catch(() => {
                el.muted = true;
                el.play().then(() => {
                  setIsChannelVideoPlaying(true);
                  setIsUserPaused(false);
                }).catch(() => {});
              });
            }
          } else if (attempt < 15) {
            setTimeout(() => triggerPlay(attempt + 1), 40);
          }
        };
        setTimeout(() => triggerPlay(0), 30);
      }
    };

    handleSyncChannelVideos();

    window.addEventListener('coll_casting_live_videos_updated', handleSyncChannelVideos);
    window.addEventListener('change_multimedia_channel', handleSyncChannelVideos);
    window.addEventListener('resume-channel-video', handleSyncChannelVideos);
    window.addEventListener('play-published-video', handleSyncChannelVideos);
    window.addEventListener('storage', handleSyncChannelVideos);
    window.addEventListener('saved_videos_updated', handleSyncChannelVideos);

    return () => {
      window.removeEventListener('coll_casting_live_videos_updated', handleSyncChannelVideos);
      window.removeEventListener('change_multimedia_channel', handleSyncChannelVideos);
      window.removeEventListener('resume-channel-video', handleSyncChannelVideos);
      window.removeEventListener('play-published-video', handleSyncChannelVideos);
      window.removeEventListener('storage', handleSyncChannelVideos);
      window.removeEventListener('saved_videos_updated', handleSyncChannelVideos);
    };
  }, [currentChannel]);

  // 👥 Al cambiar al subtab 'amigos', reiniciar al primer vídeo de amigos y reproducirlo de inmediato
  useEffect(() => {
    if (activeSubTab === 'amigos') {
      setActiveChannelVideoIdx(0);
      setChannelVideoProgress(0);
      setIsChannelVideoPlaying(true);
      setIsUserPaused(false);
      setUserPausedVideosMap({});
      if (feedContainerRef.current) {
        feedContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [activeSubTab]);

  const [userPausedVideosMap, setUserPausedVideosMap] = useState<Record<string, boolean>>({});

  // ⏸️ Detener y parar el vídeo y audio automáticamente al cambiar de página
  useEffect(() => {
    const handleStopFeedVideo = () => {
      (Object.values(videoRefsMap.current) as Array<HTMLVideoElement | null>).forEach(v => {
        if (v) try { v.pause(); } catch {}
      });
      if (channelVideoRef.current) {
        try { channelVideoRef.current.pause(); } catch {}
      }
      if (liveVideoRef.current) {
        try { liveVideoRef.current.pause(); } catch {}
      }
      setIsChannelVideoPlaying(false);
      setIsUserPaused(true);
      stopLucasTorresSpeech();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };

    if (isActiveTab === false) {
      handleStopFeedVideo();
    }

    window.addEventListener('pause-all-media-playback', handleStopFeedVideo);
    window.addEventListener('pause-channel-video', handleStopFeedVideo);
    return () => {
      window.removeEventListener('pause-all-media-playback', handleStopFeedVideo);
      window.removeEventListener('pause-channel-video', handleStopFeedVideo);
    };
  }, [isActiveTab]);

  // Video playback sync on active index or channel change - volumen activo por defecto si está en la pestaña activa
  useEffect(() => {
    if (!isActiveTab) {
      (Object.values(videoRefsMap.current) as Array<HTMLVideoElement | null>).forEach(v => {
        if (v) try { v.pause(); } catch {}
      });
      setIsChannelVideoPlaying(false);
      setIsUserPaused(true);
      return;
    }

    const vids = channelUploadedVideos.length > 0 ? channelUploadedVideos : DEFAULT_FASHION_PRESETS;
    vids.forEach((vid, idx) => {
      const el = videoRefsMap.current[vid.id];
      if (el) {
        if (idx === activeChannelVideoIdx) {
          channelVideoRef.current = el;
          if (!isUserPaused) {
            el.muted = isChannelVideoAudioMuted || channelVideoVolume === 0;
            const vol = channelVideoVolume > 0 ? channelVideoVolume / 100 : 0.88;
            el.volume = isChannelVideoAudioMuted ? 0 : vol;
            const p = el.play();
            if (p !== undefined) {
              p.catch(() => {
                el.muted = true;
                el.play().catch(() => {});
              });
            }
            setIsChannelVideoPlaying(true);
          }
        } else {
          try { el.pause(); } catch {}
        }
      }
    });
  }, [activeChannelVideoIdx, currentChannel, isActiveTab, isUserPaused, channelUploadedVideos, isChannelVideoAudioMuted, channelVideoVolume]);

  // Asegurar que el volumen suene por defecto en cuanto haya interacción en la pantalla (solo en la pestaña activa)
  useEffect(() => {
    const handleFirstUserInteraction = () => {
      if (!isActiveTab) return;
      if (channelVideoRef.current && !isUserPaused) {
        channelVideoRef.current.muted = false;
        channelVideoRef.current.volume = Math.max(0.1, (channelVideoVolume || 88) / 100);
      }
      setIsChannelVideoAudioMuted(false);
    };

    window.addEventListener('click', handleFirstUserInteraction, { passive: true });
    window.addEventListener('pointerdown', handleFirstUserInteraction, { passive: true });
    window.addEventListener('touchstart', handleFirstUserInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstUserInteraction, { passive: true });

    return () => {
      window.removeEventListener('click', handleFirstUserInteraction);
      window.removeEventListener('pointerdown', handleFirstUserInteraction);
      window.removeEventListener('touchstart', handleFirstUserInteraction);
      window.removeEventListener('keydown', handleFirstUserInteraction);
    };
  }, [channelVideoVolume, isActiveTab, isUserPaused]);

  // Synchronize master video element volume when channelVideoVolume or mute changes
  useEffect(() => {
    if (channelVideoRef.current) {
      channelVideoRef.current.muted = isChannelVideoAudioMuted || channelVideoVolume === 0;
      channelVideoRef.current.volume = isChannelVideoAudioMuted ? 0 : Math.max(0, Math.min(1, channelVideoVolume / 100));
    }
  }, [channelVideoVolume, isChannelVideoAudioMuted]);

  const updateChannelVolumeFromClientY = (clientY: number, trackEl?: HTMLElement | null) => {
    const el = trackEl || channelVolumeTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const height = rect.height;
    if (height <= 0) return;
    const offsetY = rect.bottom - clientY;
    const percentage = Math.round(Math.max(0, Math.min(100, (offsetY / height) * 100)));
    setChannelVideoVolume(percentage);
    if (percentage > 0) {
      setIsChannelVideoAudioMuted(false);
      setPrevChannelVideoVolume(percentage);
    } else {
      setIsChannelVideoAudioMuted(true);
    }
    if (channelVideoRef.current) {
      channelVideoRef.current.muted = percentage === 0;
      channelVideoRef.current.volume = percentage / 100;
    }
  };

  const handleChannelVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const trackEl = (e.currentTarget.querySelector('[data-channel-volume-track]') as HTMLElement) || e.currentTarget;
    channelVolumeTrackRef.current = trackEl as HTMLDivElement;
    setIsDraggingChannelVolume(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    updateChannelVolumeFromClientY(e.clientY, trackEl);
  };

  const handleChannelVolumePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingChannelVolume || e.buttons === 1) {
      e.stopPropagation();
      updateChannelVolumeFromClientY(e.clientY);
    }
  };

  const handleChannelVolumePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingChannelVolume) {
      e.stopPropagation();
      setIsDraggingChannelVolume(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      } catch (_) {}
      playVolumeBeep(channelVideoVolume);
    }
  };

  const handleChannelVolumeWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 5 : -5;
    setChannelVideoVolume(prev => {
      const next = Math.max(0, Math.min(100, prev + delta));
      if (next > 0) {
        setIsChannelVideoAudioMuted(false);
        setPrevChannelVideoVolume(next);
      } else {
        setIsChannelVideoAudioMuted(true);
      }
      if (channelVideoRef.current) {
        channelVideoRef.current.muted = next === 0;
        channelVideoRef.current.volume = next / 100;
      }
      playVolumeBeep(next);
      return next;
    });
  };

  const handleToggleChannelVideoMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isChannelVideoAudioMuted || channelVideoVolume === 0) {
      const restore = prevChannelVideoVolume > 0 ? prevChannelVideoVolume : 88;
      setIsChannelVideoAudioMuted(false);
      setChannelVideoVolume(restore);
      if (channelVideoRef.current) {
        channelVideoRef.current.muted = false;
        channelVideoRef.current.volume = restore / 100;
      }
      playVolumeBeep(restore);
    } else {
      setPrevChannelVideoVolume(channelVideoVolume);
      setIsChannelVideoAudioMuted(true);
      setChannelVideoVolume(0);
      if (channelVideoRef.current) {
        channelVideoRef.current.muted = true;
        channelVideoRef.current.volume = 0;
      }
    }
  };

  const handleToggleChannelVideoLike = (video: ChannelUploadedVideoItem) => {
    const cur = channelVideoLikesMap[video.id] || { count: video.likes || 120, userLiked: Boolean(video.isLiked) };
    const nextLiked = !cur.userLiked;
    const nextCount = nextLiked ? cur.count + 1 : Math.max(0, cur.count - 1);
    const updatedMap = { ...channelVideoLikesMap, [video.id]: { count: nextCount, userLiked: nextLiked } };

    try {
      localStorage.setItem('coll_casting_live_likes_map', JSON.stringify(updatedMap));
      const prevExtra = Number(localStorage.getItem('coll_casting_live_likes_extra') || '0') || 0;
      const nextExtra = Math.max(0, prevExtra + (nextLiked ? 1 : -1));
      localStorage.setItem('coll_casting_live_likes_extra', String(nextExtra));
    } catch (_) {}

    setChannelVideoLikesMap(updatedMap);
    upsertSyncedCastingVotes([buildParaTiVoteEntry(video, nextCount)]);
    window.dispatchEvent(new Event('ranking_likes_updated'));

    if (nextLiked) {
      window.dispatchEvent(new CustomEvent('trigger-hearts-shower'));
    }
  };

  const handleAddChannelVideoComment = (video: ChannelUploadedVideoItem, directEmoji?: string) => {
    const textToSend = (directEmoji !== undefined ? directEmoji : channelVideoNewComment).trim();
    if (!textToSend) return;
    const newCommentObj = {
      id: `comm-${Date.now()}`,
      user: userProfile?.username || userProfile?.name || 'Usuario Fashion',
      text: textToSend,
      date: 'Ahora mismo',
      avatar: userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      replyTo: channelVideoReplyingTo ? channelVideoReplyingTo.user : undefined,
      replyToId: channelVideoReplyingTo ? channelVideoReplyingTo.id : undefined
    };

    const existingComments = channelVideoCommentsMap[video.id] || video.comments || [];
    const updated = [newCommentObj, ...existingComments];
    setChannelVideoCommentsMap(prev => {
      const nextMap = { ...prev, [video.id]: updated };
      try {
        localStorage.setItem('ff_channel_video_comments_map', JSON.stringify(nextMap));
      } catch (_) {}
      return nextMap;
    });
    if (directEmoji === undefined) {
      setChannelVideoNewComment('');
      setChannelVideoReplyingTo(null);
    }
    setShowChannelVideoEmojiPicker(false);

    requestAnimationFrame(() => {
      if (channelVideoCommentsListRef.current) {
        channelVideoCommentsListRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      channelVideoCommentInputRef.current?.focus();
    });

    try {
      const raw = localStorage.getItem('coll_casting_live_videos');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const vIdx = parsed.findIndex(v => v.id === video.id);
          if (vIdx !== -1) {
            parsed[vIdx].comments = updated;
            localStorage.setItem('coll_casting_live_videos', JSON.stringify(parsed));
          }
        }
      }
    } catch (e) {}
  };

  const handleDeleteChannelVideoComment = (videoId: string, commentId: string, fallbackComments?: any[]) => {
    const existing = channelVideoCommentsMap[videoId] || fallbackComments || [];
    const updated = existing.filter((c: any) => c.id !== commentId);
    setChannelVideoCommentsMap(prev => {
      const nextMap = { ...prev, [videoId]: updated };
      try {
        localStorage.setItem('ff_channel_video_comments_map', JSON.stringify(nextMap));
      } catch (_) {}
      return nextMap;
    });
    if (channelVideoReplyingTo?.id === commentId) {
      setChannelVideoReplyingTo(null);
    }

    try {
      const raw = localStorage.getItem('coll_casting_live_videos');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const vIdx = parsed.findIndex(v => v.id === videoId);
          if (vIdx !== -1) {
            parsed[vIdx].comments = updated;
            localStorage.setItem('coll_casting_live_videos', JSON.stringify(parsed));
          }
        }
      }
    } catch (e) {}
  };

  const handleNextChannelVideo = () => {
    const vids = channelUploadedVideos.length > 0 ? channelUploadedVideos : DEFAULT_FASHION_PRESETS;
    if (activeChannelVideoIdx < vids.length - 1) {
      const nextIdx = activeChannelVideoIdx + 1;
      setActiveChannelVideoIdx(nextIdx);
      setChannelVideoProgress(0);
      setIsChannelVideoPlaying(true);
      setIsUserPaused(false);
      const targetVid = vids[nextIdx];
      if (targetVid) {
        const el = document.getElementById(`tiktok-round-card-multimedia-${targetVid.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const handlePrevChannelVideo = () => {
    const vids = channelUploadedVideos.length > 0 ? channelUploadedVideos : DEFAULT_FASHION_PRESETS;
    if (activeChannelVideoIdx > 0) {
      const prevIdx = activeChannelVideoIdx - 1;
      setActiveChannelVideoIdx(prevIdx);
      setChannelVideoProgress(0);
      setIsChannelVideoPlaying(true);
      setIsUserPaused(false);
      const targetVid = vids[prevIdx];
      if (targetVid) {
        const el = document.getElementById(`tiktok-round-card-multimedia-${targetVid.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const channelVideoLastClickTimeRef = useRef<number>(0);

  const handleChannelVideoTogglePlayPause = (forcePlay?: boolean) => {
    if (!channelVideoRef.current) return;
    if (forcePlay === true) {
      channelVideoRef.current.play().catch(() => {});
      setIsChannelVideoPlaying(true);
      setIsUserPaused(false);
      return;
    }
    if (isUserPaused || !isChannelVideoPlaying) {
      channelVideoRef.current.play().catch(() => {});
      setIsChannelVideoPlaying(true);
      setIsUserPaused(false);
    } else {
      channelVideoRef.current.pause();
      setIsChannelVideoPlaying(false);
      setIsUserPaused(true);
    }
  };

  // Manejar clic o doble clic / doble toque en el centro del vídeo
  const handleChannelVideoAreaClick = (e: React.MouseEvent) => {
    const now = Date.now();
    const diff = now - channelVideoLastClickTimeRef.current;
    if (diff < 350) {
      // Doble clic detectado -> pausar o reanudar
      e.stopPropagation();
      channelVideoLastClickTimeRef.current = 0;
      handleChannelVideoTogglePlayPause();
    } else {
      channelVideoLastClickTimeRef.current = now;
    }
  };

  const handleChannelVideoAreaDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    channelVideoLastClickTimeRef.current = 0;
    handleChannelVideoTogglePlayPause();
  };

  const [shareModalVideo, setShareModalVideo] = useState<ShareableVideoInfo | null>(null);
  const [channelVideoSharesMap, setChannelVideoSharesMap] = useState<Record<string, number>>({});

  const handleShareChannelVideo = (video: ChannelUploadedVideoItem) => {
    const v = video as any;
    setShareModalVideo({
      id: v.id || `shared-${Date.now()}`,
      title: v.title || `Vídeo de @${v.username || 'sofia_sensations'}`,
      description: v.description || 'Vídeo de Fashion Finances',
      videoUrl: v.videoUrl || 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-in-neon-light-40018-large.mp4',
      thumbnail: v.thumbnail || v.avatar,
      poster: v.thumbnail || v.avatar,
      username: v.username || 'sofia_sensations',
      name: v.name || v.username || 'Sofía Sensations',
    });
  };

  const handleConfirmShareChannelVideo = (
    videoInfo: ShareableVideoInfo,
    platform: 'instagram' | 'facebook' | 'tiktok' | 'whatsapp' | 'copy'
  ) => {
    const vidId = videoInfo.id || '';
    if (vidId) {
      setChannelVideoSharesMap((prev) => {
        const matched = channelUploadedVideos.find((item) => item.id === vidId) as any;
        const base = prev[vidId] ?? (matched?.shares || 48);
        return { ...prev, [vidId]: base + 1 };
      });
      setChannelUploadedVideos((prev) =>
        prev.map((item) =>
          item.id === vidId ? { ...item, shares: (item.shares || 48) + 1 } : item
        )
      );
    }

    const platformNames: Record<string, string> = {
      instagram: 'Instagram',
      facebook: 'Facebook',
      tiktok: 'TikTok',
      whatsapp: 'WhatsApp',
      copy: 'el portapapeles',
    };
    setChannelVideoShareToast(`Vídeo compartido en ${platformNames[platform] || platform}`);
    setTimeout(() => setChannelVideoShareToast(null), 3200);
  };

  // 🏷️ Helper para normalizar la categoría del vídeo con las categorías exactas de la captura z.png
  const normalizeChannelVideoCategory = (cat: string) => {
    const c = (cat || '').toLowerCase().trim();
    if (c.includes('finanz')) return 'Finanzas';
    if (c.includes('fash')) return 'Fashion';
    if (c.includes('reel')) return 'Reels';
    if (c.includes('runway') || c.includes('model')) return 'Modelos';
    if (c.includes('backstage')) return 'BackStage';
    if (c.includes('jewel') || c.includes('invest')) return 'Investors';
    if (c.includes('catwalk') || c.includes('casting')) return 'Casting';
    if (c.includes('luxur') || c.includes('lujo')) return 'Luxury';
    if (c.includes('interview') || c.includes('entrevist')) return 'Interview';
    if (c.includes('fitn')) return 'Fitnes';
    if (c.includes('beauty') || c.includes('belleza')) return 'Beauty';
    if (c.includes('influenc')) return 'Influencer';
    return 'Fashion';
  };

  // 🔖 Guardar vídeo de la captura imagen.png para que quede guardado en la página z.png en su categoría
  const handleToggleBookmarkChannelVideo = (video: ChannelUploadedVideoItem) => {
    const curFav = channelVideoFavoritesMap[video.id] || {
      count: video.favorites || 112,
      userFavorited: Boolean(video.isFavorited)
    };
    const nextFavorited = !curFav.userFavorited;
    const nextCount = nextFavorited ? curFav.count + 1 : Math.max(0, curFav.count - 1);

    const updatedMap = {
      ...channelVideoFavoritesMap,
      [video.id]: { count: nextCount, userFavorited: nextFavorited }
    };
    setChannelVideoFavoritesMap(updatedMap);
    try {
      localStorage.setItem('channel_video_favorites_map', JSON.stringify(updatedMap));
    } catch (_) {}

    // Categoría clasificada del vídeo
    const rawCat = video.videoCategory || (video as any).category || currentChannel || 'Fashion';
    const category = normalizeChannelVideoCategory(rawCat);

    try {
      // 1. Guardar en profile_saved_bookmarks para la pestaña Guardado de la captura z.png
      const rawBookmarks = localStorage.getItem('profile_saved_bookmarks');
      let bookmarks: any[] = rawBookmarks ? JSON.parse(rawBookmarks) : [];

      if (nextFavorited) {
        const savedItem = {
          id: video.id || `saved-vid-${Date.now()}`,
          type: 'video',
          title: video.name || (video as any).title || `Vídeo de @${video.username || 'canal'}`,
          description: video.description || 'Vídeo guardado desde el canal en directo',
          videoUrl: video.videoUrl,
          poster: video.avatar || (video as any).thumbnail || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          thumbnail: video.avatar || (video as any).thumbnail,
          avatar: video.avatar,
          username: video.username || 'creador',
          name: video.name || video.username,
          videoCategory: category,
          category: category,
          likes: video.likes || 18920,
          favorites: nextCount,
          shares: video.shares || 48,
          savedAt: new Date().toISOString()
        };
        bookmarks = [savedItem, ...bookmarks.filter(b => b.videoUrl !== video.videoUrl && b.id !== video.id)];
      } else {
        bookmarks = bookmarks.filter(b => b.videoUrl !== video.videoUrl && b.id !== video.id);
      }
      localStorage.setItem('profile_saved_bookmarks', JSON.stringify(bookmarks));

      // 2. Sincronizar también con saved_videos_
      const currentUserId = userProfile?.id || 'anonymous';
      const rawSavedVids = localStorage.getItem(`saved_videos_${currentUserId}`);
      let savedVids: any[] = rawSavedVids ? JSON.parse(rawSavedVids) : [];
      if (nextFavorited) {
        const svItem = {
          id: `sv-${Date.now()}-${video.id}`,
          title: video.name || (video as any).title || 'Vídeo Guardado',
          description: video.description || 'Vídeo guardado desde el canal',
          videoUrl: video.videoUrl,
          music: video.music || 'Música original',
          likes: video.likes || 18920,
          avatar: video.avatar,
          name: video.username || 'anonymous',
          videoCategory: category,
          category: category
        };
        savedVids = [svItem, ...savedVids.filter(v => v.videoUrl !== video.videoUrl)];
      } else {
        savedVids = savedVids.filter(v => v.videoUrl !== video.videoUrl);
      }
      localStorage.setItem(`saved_videos_${currentUserId}`, JSON.stringify(savedVids));

      // 3. Notificar a toda la app mediante eventos
      window.dispatchEvent(new CustomEvent('video-saved-bookmark', {
        detail: { video, category, isFavorited: nextFavorited }
      }));
      window.dispatchEvent(new Event('saved_videos_updated'));
    } catch (err) {
      console.error('Error al guardar vídeo en marcadores:', err);
    }

    setChannelVideoShareToast(
      nextFavorited
        ? `🔖 Guardado en la página de la captura z.png en la categoría ${category}`
        : 'Eliminado de vídeos guardados'
    );
    setTimeout(() => {
      setChannelVideoShareToast(null);
    }, 2800);
  };

  const lastWheelTimeRef = useRef<number>(0);
  // ⚠️ Aviso cuando el usuario intenta inscribirse en otra ronda estando ya participando en una
  const [alreadyParticipatingNotice, setAlreadyParticipatingNotice] = useState<{
    show: boolean;
    currentRoundTitle: string;
    attemptedRoundTitle: string;
    enrolledIndex: number;
    targetSessionId?: string;
  } | null>(null);

  const isProgrammaticScrollRef = useRef<boolean>(false);
  const isMouseDownRef = useRef<boolean>(false);
  const mouseStartYRef = useRef<number | null>(null);

  // Mouse drag support for desktop/trackpad (Swipe like on mobile/TikTok)
  const handleMouseDownFeed = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (
      showVotingProjectsModal ||
      showFinanzasResults ||
      showFinanzasRecount ||
      target.closest('button, input, textarea, a, select, [role="button"], form') ||
      target.closest('.overflow-y-auto:not(#tiktok-rounds-vertical-feed)') ||
      target.closest('#voting-projects-scrollable-container') ||
      target.closest('[id^="voting-projects-in-channel"]') ||
      target.closest('[id^="finanzas-results-in-channel"]') ||
      target.closest('#podium-scrollable-content-wrapper') ||
      target.closest('#podium-results-screen') ||
      target.closest('#ten-windows-live-modal') ||
      target.closest('#participants-round-table-panel') ||
      target.closest('#in-channel-comments-window') ||
      target.closest('[id^="channel-video-comments-drawer-"]') ||
      target.closest('[id^="live-exposition-comments-"]') ||
      target.closest('[id^="normal-card-comments-"]')
    ) {
      return;
    }
    isMouseDownRef.current = true;
    mouseStartYRef.current = e.clientY;
  };

  const handleMouseMoveFeed = (e: React.MouseEvent) => {
    if (!isMouseDownRef.current || mouseStartYRef.current === null) return;
    const diff = mouseStartYRef.current - e.clientY;
    if (Math.abs(diff) > 50) {
      isMouseDownRef.current = false;
      mouseStartYRef.current = null;
      if (diff > 0) {
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else {
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    }
  };

  const handleMouseUpFeed = () => {
    isMouseDownRef.current = false;
    mouseStartYRef.current = null;
  };

  const handleWheelFeed = (e: React.WheelEvent) => {
    const target = e.target as HTMLElement;

    // 🛑 Si estamos dentro del contenedor del podio de resultados finales o escrutinio:
    // La página permanece FIJA en pantalla. NO salir de la pantalla ni cambiar de ronda por scroll.
    // Permitir desplazarse cómodamente con el ratón hasta abajo del todo.
    if (showFinanzasResults || isContestPendingClose || (typeof window !== 'undefined' && localStorage.getItem('finanzas_contest_pending_close') === 'true') || showFinanzasRecount || target.closest('#podium-scrollable-content-wrapper') || target.closest('#podium-results-screen') || target.closest('#finanzas-results-in-channel') || target.closest('[id^="finanzas-results-in-channel"]') || target.closest('#finanzas-results-locked-screen')) {
      const wrapper = document.getElementById('podium-scrollable-content-wrapper');
      if (wrapper && !target.closest('#podium-scrollable-content-wrapper')) {
        wrapper.scrollBy({ top: e.deltaY, behavior: 'auto' });
      }
      return;
    }

    if (
      showVotingProjectsModal ||
      target.closest('.overflow-y-auto:not(#tiktok-rounds-vertical-feed)') ||
      target.closest('#voting-projects-scrollable-container') ||
      target.closest('[id^="voting-projects-in-channel"]') ||
      target.closest('#ten-windows-live-modal') ||
      target.closest('#in-channel-comments-window') ||
      target.closest('[id^="channel-video-comments-drawer-"]') ||
      target.closest('[id^="live-exposition-comments-"]') ||
      target.closest('[id^="normal-card-comments-"]')
    ) {
      return;
    }

    const now = Date.now();
    if (now - lastWheelTimeRef.current < 300) return;
    if (Math.abs(e.deltaY) > 15) {
      lastWheelTimeRef.current = now;
      // 🛑 Al hacer scroll con el ratón por las rondas (z1.png):
      // NO deben salir las páginas de Escrutinio (image.png) ni Resultados Finales (z.png).
      // Solo deben salir rondas.
      if (setShowFinanzasResults) setShowFinanzasResults(false);
      if (setShowFinanzasRecount) setShowFinanzasRecount(false);
      if (e.deltaY > 0) {
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else {
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    }
  };

  // Touch swipe support for mobile and trackpad gestures (Matching image.png snap scrolling)
  const touchStartYRef = useRef<number | null>(null);
  const handleTouchStartFeed = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (
      showVotingProjectsModal ||
      showFinanzasResults ||
      isContestPendingClose ||
      (typeof window !== 'undefined' && localStorage.getItem('finanzas_contest_pending_close') === 'true') ||
      showFinanzasRecount ||
      target.closest('.overflow-y-auto:not(#tiktok-rounds-vertical-feed)') ||
      target.closest('#voting-projects-scrollable-container') ||
      target.closest('[id^="voting-projects-in-channel"]') ||
      target.closest('[id^="finanzas-results-in-channel"]') ||
      target.closest('#finanzas-results-locked-screen') ||
      target.closest('#podium-scrollable-content-wrapper') ||
      target.closest('#podium-results-screen') ||
      target.closest('#ten-windows-live-modal') ||
      target.closest('#in-channel-comments-window') ||
      target.closest('[id^="channel-video-comments-drawer-"]') ||
      target.closest('[id^="live-exposition-comments-"]') ||
      target.closest('[id^="normal-card-comments-"]') ||
      target.closest('input, textarea, button, form')
    ) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = e.touches[0].clientY;
  };
  const handleTouchEndFeed = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    if (isContestPendingClose || (typeof window !== 'undefined' && localStorage.getItem('finanzas_contest_pending_close') === 'true') || showFinanzasResults) {
      touchStartYRef.current = null;
      return;
    }
    const diff = touchStartYRef.current - e.changedTouches[0].clientY;
    touchStartYRef.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else {
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    }
  };

  // Comfortable keyboard arrow navigation between rounds
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;
      if (showVotingProjectsModal || showFinanzasResults || showFinanzasRecount || isContestPendingClose || (typeof window !== 'undefined' && localStorage.getItem('finanzas_contest_pending_close') === 'true')) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFinanzasSessionIndex, showVotingProjectsModal, showFinanzasResults, showFinanzasRecount, activeSessionsOnly.length]);

  // Listen to global feed scroll events from child views (such as z.png results screen)
  useEffect(() => {
    const handleCustomFeedScroll = (e: any) => {
      // 🛡️ Si estamos en la pantalla de resultados finales (z.png), permanecer fija en pantalla
      if (showFinanzasResults) return;
      const now = Date.now();
      if (now - lastWheelTimeRef.current < 300) return;
      lastWheelTimeRef.current = now;
      if (e.detail?.direction === 'next') {
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else if (e.detail?.direction === 'prev') {
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    };
    window.addEventListener('tiktok-feed-scroll-round', handleCustomFeedScroll);
    return () => window.removeEventListener('tiktok-feed-scroll-round', handleCustomFeedScroll);
  }, [activeFinanzasSessionIndex, activeSessionsOnly.length, showFinanzasResults]);

  // 🎯 Redirigir directamente a la página de la captura image.png (donde los participantes están en la cuenta atrás de los 10 minutos para votar en Casual & Lifestyle) al pulsar X
  useEffect(() => {
    const handleExitVotingToImagePage = (e: any) => {
      setShowVotingProjectsModal(false);
      setShowProjectDetailsInPopup(false);
      setDetailProjectUser(null);
      setActiveFinanzasPopupUser(null);
      setShowFinanzasInscriptionInChannel(false);
      if (setShowFinanzasResults) setShowFinanzasResults(false);
      if (setShowFinanzasRecount) setShowFinanzasRecount(false);

      // Encontrar la ronda de la captura image.png (Round Casual & Lifestyle de 100€)
      const casualIndex = activeSessionsOnly.findIndex(s => 
        s.entryFee === 100 || 
        s.id === 'sess-emprendedores-1' || 
        s.title?.toUpperCase().includes('CASUAL') ||
        s.category?.toUpperCase().includes('CASUAL')
      );
      const targetSessionId = e.detail?.sessionId || (casualIndex !== -1 ? activeSessionsOnly[casualIndex]?.id : 'sess-emprendedores-1');
      const resolvedIndex = e.detail?.sessionIndex !== undefined ? e.detail.sessionIndex : (casualIndex !== -1 ? casualIndex : 0);

      setActiveFinanzasSessionIndex(resolvedIndex);
      scrollToRound(resolvedIndex);

      // Volver a la ventana de la captura image.png: fase de votación activa (con cuenta atrás de 10 min y "TIENEN 10 MINUTOS PARA VOTAR.")
      setSessionVotingPhaseMap(prev => {
        const next = { ...prev, [targetSessionId]: true, 'sess-emprendedores-1': true };
        try {
          localStorage.setItem('finanzas_session_voting_phase_map', JSON.stringify(next));
          localStorage.setItem(`finanzas_is_voting_phase_active_${targetSessionId}`, 'true');
          localStorage.setItem('finanzas_is_voting_phase_active', 'true');
        } catch (err) {}
        return next;
      });

      setSessionVotingTimerMap(prev => {
        const curr = prev[targetSessionId];
        if (curr === undefined || curr <= 0) {
          return { ...prev, [targetSessionId]: 584 };
        }
        return prev;
      });
      if (setVotingPhaseTimer) {
        setVotingPhaseTimer(584);
      }
    };

    window.addEventListener('exit-voting-to-image-page', handleExitVotingToImagePage);
    window.addEventListener('exit-voting-to-z-page', handleExitVotingToImagePage);
    window.addEventListener('exit-voting-to-exposition', handleExitVotingToImagePage);
    return () => {
      window.removeEventListener('exit-voting-to-image-page', handleExitVotingToImagePage);
      window.removeEventListener('exit-voting-to-z-page', handleExitVotingToImagePage);
      window.removeEventListener('exit-voting-to-exposition', handleExitVotingToImagePage);
    };
  }, [activeSessionsOnly, activeFinanzasSessionIndex]);

  // 🛑 Al pulsar "Cerrar Concurso": resetear la ronda que terminó a la fase de exposición de 5 minutos, manteniendo la independencia de las demás
  useEffect(() => {
    const handleCloseContestReset = (e: any) => {
      const closedId = e.detail?.closedSessionId;
      const nextId = e.detail?.nextRoundId;
      setSessionVotingPhaseMap(prev => {
        const next = { ...prev };
        if (closedId) next[closedId] = false;
        if (nextId) next[nextId] = false;
        try {
          localStorage.setItem('finanzas_session_voting_phase_map', JSON.stringify(next));
        } catch (err) {}
        return next;
      });

      if (closedId) {
        setSessionVotingTimerMap(prev => ({ ...prev, [closedId]: 600 }));
        setSessionExpositionTimerMap(prev => ({ ...prev, [closedId]: 300 }));
        const sess = activeSessionsOnly.find(s => s.id === closedId);
        if (sess) {
          const parts = getSessionParticipants(sess);
          if (parts.length > 0) {
            setSessionSelectedPresenterMap(prev => ({ ...prev, [closedId]: parts[0] }));
          }
        }
      }
      if (nextId) {
        setSessionVotingTimerMap(prev => ({ ...prev, [nextId]: 600 }));
        setSessionExpositionTimerMap(prev => ({ ...prev, [nextId]: 300 }));
      }
    };

    window.addEventListener('finanzas-close-contest-reset-round', handleCloseContestReset);
    return () => {
      window.removeEventListener('finanzas-close-contest-reset-round', handleCloseContestReset);
    };
  }, [activeSessionsOnly]);

  // Sync feed scroll position whenever activeFinanzasSessionIndex changes from outside
  useEffect(() => {
    if (isProgrammaticScrollRef.current) return;
    if (activeSessionsOnly[activeFinanzasSessionIndex]) {
      const targetSession = activeSessionsOnly[activeFinanzasSessionIndex];
      const container = feedContainerRef.current;
      const el = document.getElementById(`tiktok-round-card-${targetSession.id}`);
      if (container && el) {
        const targetTop = el.offsetTop - (container.clientHeight - el.clientHeight) / 2;
        if (Math.abs(container.scrollTop - targetTop) > 60) {
          isProgrammaticScrollRef.current = true;
          container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 550);
        }
      }
    }
  }, [activeFinanzasSessionIndex, activeSessionsOnly.length]);

  useEffect(() => {
    return () => {
      if (channelsMenuTimeoutRef.current) {
        clearTimeout(channelsMenuTimeoutRef.current);
      }
    };
  }, []);
  const [likesMap, setLikesMap] = useState<Record<string, { count: number; userLiked: boolean }>>({
    'sess-trabajadores-1': { count: 43200, userLiked: false },
    'sess-emprendedores-1': { count: 89400, userLiked: false },
    'sess-empresarios-1': { count: 156800, userLiked: false },
    'sess-topmodels-1': { count: 245100, userLiked: false },
    'sess-inversores-1': { count: 412000, userLiked: false },
    'sess-millonarios-1': { count: 890500, userLiked: false }
  });

  const [savesMap, setSavesMap] = useState<Record<string, { count: number; userSaved: boolean }>>({
    'sess-trabajadores-1': { count: 592, userSaved: false },
    'sess-emprendedores-1': { count: 1420, userSaved: false },
    'sess-empresarios-1': { count: 4210, userSaved: false },
    'sess-topmodels-1': { count: 6850, userSaved: false },
    'sess-inversores-1': { count: 11500, userSaved: false },
    'sess-millonarios-1': { count: 24300, userSaved: false }
  });

  const commentsCountMap: Record<string, number> = {
    'sess-trabajadores-1': 17,
    'sess-emprendedores-1': 124,
    'sess-empresarios-1': 382,
    'sess-topmodels-1': 518,
    'sess-inversores-1': 890,
    'sess-millonarios-1': 1840
  };

  const INITIAL_COMMENTS_MAP: Record<string, Array<{
    id: string;
    userName: string;
    userAvatar: string;
    text: string;
    timeAgo: string;
    likes: number;
    userLiked?: boolean;
  }>> = {
    'sess-trabajadores-1': [
      {
        id: 'c1',
        userName: 'Elena Ramos',
        userAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
        text: '¡Excelente propuesta de diseño para la identidad de marca! Muy limpia.',
        timeAgo: 'hace 1 min',
        likes: 12
      },
      {
        id: 'c2',
        userName: 'Carlos Mendoza',
        userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        text: 'La viabilidad del proyecto está muy bien fundamentada. Tienes mi voto 🙌',
        timeAgo: 'hace 2 min',
        likes: 8
      },
      {
        id: 'c3',
        userName: 'Sofía Valdés',
        userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        text: 'El timing de exposición va perfecto, muy claro todo 👏',
        timeAgo: 'hace 3 min',
        likes: 19
      },
      {
        id: 'c4',
        userName: 'Mateo Silva',
        userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        text: 'Gran trabajo Lucas, la maqueta y los colores destacan muchísimo.',
        timeAgo: 'hace 4 min',
        likes: 5
      }
    ]
  };

  const EMOJI_LIST = ['❤️', '🔥', '👏', '🚀', '💯', '😂', '😍', '🙌', '💡', '💰', '🏆', '✨', '👍', '🌟', '🤩', '💎', '📈', '🎯', '💪', '🎉', '😎', '🥳', '👑', '💸'];

  // 💖 Glosario de 72 emojis (6 columnas, desplazable con ratón para ver más)
  const TIKTOK_HEART_HOVER_EMOJIS = [
    '❤️', '💖', '🔥', '👏', '🤩', '🎉',
    '👍', '⭐', '🥰', '😘', '💕', '💘',
    '💗', '💓', '💞', '😍', '🥳', '😎',
    '🤣', '😂', '😜', '🤤', '🤯', '🥵',
    '😻', '🙌', '🙏', '💪', '👀', '✨',
    '👑', '💎', '👠', '👗', '💄', '💋',
    '🌹', '🌸', '🌺', '🦋', '🥂', '🍾',
    '💯', '🚀', '⚡', '🌟', '🌈', '🪩',
    '🫶', '🫰', '🤍', '🩷', '💜', '💝',
    '😇', '🥹', '🤗', '🤭', '😏', '😈',
    '💃', '🕺', '📸', '🎬', '🏆', '🥇',
    '💸', '💰', '🎀', '🛍️', '👜', '🕶️'
  ];

  const [isChannelHeartHovered, setIsChannelHeartHovered] = useState<boolean>(false);
  const channelHeartHoverTimeoutRef = useRef<any>(null);

  const handleChannelHeartMouseEnter = () => {
    if (channelHeartHoverTimeoutRef.current) {
      clearTimeout(channelHeartHoverTimeoutRef.current);
      channelHeartHoverTimeoutRef.current = null;
    }
    setIsChannelHeartHovered(true);
  };

  const handleChannelHeartMouseLeave = () => {
    channelHeartHoverTimeoutRef.current = setTimeout(() => {
      setIsChannelHeartHovered(false);
    }, 280);
  };

  const EMOJI_GLOSSARY: Array<{ category: string; icon: string; emojis: string[] }> = [
    {
      category: 'Populares',
      icon: '🔥',
      emojis: ['❤️', '🔥', '👏', '🚀', '💯', '✨', '💎', '👑', '🏆', '⚡', '🍿', '🤩', '🥂', '🌟', '💥', '🔝', '🎯', '🦾', '🥳', '🙌', '😍', '😂']
    },
    {
      category: 'Caras y Emociones',
      icon: '😀',
      emojis: [
        '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥲', '🥹', '😊', '😇',
        '🙂', '😉', '😌', '😍', '🥰', '😘', '😋', '😛', '😜', '🤪', '😝', '🤑',
        '🤗', '🤫', '🤔', '🫡', '🤐', '🤨', '😐', '😏', '😒', '🙄', '😬', '🤥',
        '😴', '😷', '🤒', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '😎', '🤓', '🧐'
      ]
    },
    {
      category: 'Finanzas y Negocios',
      icon: '💰',
      emojis: [
        '💰', '💵', '💶', '💷', '🪙', '💸', '💳', '📈', '📉', '📊', '🏦', '🏢',
        '💼', '📁', '🤝', '💡', '⚖️', '🎯', '📱', '💻', '🖥️', '📞', '🏷️', '📌',
        '🔑', '🔒', '🗂️', '🧾', '📦', '🛒', '🛍️', '🎁'
      ]
    },
    {
      category: 'Gestos y Manos',
      icon: '🙌',
      emojis: [
        '👍', '👎', '👏', '🙌', '👐', '🤲', '🤝', '🤜', '🤛', '✊', '👊', '🖐️',
        '✋', '🤚', '👋', '🤙', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '👈',
        '👉', '👆', '👇', '☝️', '✍️', '🙏', '🫶', '💪'
      ]
    },
    {
      category: 'Amor y Corazones',
      icon: '❤️',
      emojis: [
        '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹',
        '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝'
      ]
    },
    {
      category: 'Celebración',
      icon: '🎉',
      emojis: [
        '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '👑', '🥳',
        '🍾', '🥂', '🍻', '🎂', '🍰', '🎆', '🎇', '🔔', '📣', '📢'
      ]
    }
  ];

  const [sessionCommentsMap, setSessionCommentsMap] = useState(INITIAL_COMMENTS_MAP);
  const [activeCommentsSessionId, setActiveCommentsSessionId] = useState<string | null>(null);
  const [isEnlargedCommentsVisible, setIsEnlargedCommentsVisible] = useState<boolean>(true);

  useEffect(() => {
    const handleToggle = () => setIsEnlargedCommentsVisible(prev => !prev);
    const handleHide = () => setIsEnlargedCommentsVisible(false);
    const handleShow = () => setIsEnlargedCommentsVisible(true);
    window.addEventListener('toggle-live-comments', handleToggle);
    window.addEventListener('hide-live-comments', handleHide);
    window.addEventListener('show-live-comments', handleShow);
    return () => {
      window.removeEventListener('toggle-live-comments', handleToggle);
      window.removeEventListener('hide-live-comments', handleHide);
      window.removeEventListener('show-live-comments', handleShow);
    };
  }, []);
  const [commentInputMap, setCommentInputMap] = useState<Record<string, string>>({});
  const [sessionReplyingToMap, setSessionReplyingToMap] = useState<Record<string, { id: string; userName: string } | null>>({});
  const [showEmojiPickerSessionId, setShowEmojiPickerSessionId] = useState<string | null>(null);
  const [glossaryCategory, setGlossaryCategory] = useState<string>('Populares');

  const handleAddSessionComment = (sessionId: string, customText?: string) => {
    const text = (customText !== undefined ? customText : (commentInputMap[sessionId] || '')).trim();
    if (!text) return;
    const replying = sessionReplyingToMap[sessionId];
    const newComment = {
      id: `comm-${Date.now()}`,
      userName: userProfile?.name || 'Adriana Lima',
      userAvatar: userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      text,
      timeAgo: 'Ahora mismo',
      likes: 0,
      replyTo: replying ? replying.userName : undefined,
      replyToId: replying ? replying.id : undefined
    };
    setSessionCommentsMap(prev => ({
      ...prev,
      [sessionId]: [newComment, ...(prev[sessionId] || INITIAL_COMMENTS_MAP['sess-trabajadores-1'] || [])]
    }));
    if (customText === undefined) {
      setCommentInputMap(prev => ({ ...prev, [sessionId]: '' }));
      setSessionReplyingToMap(prev => ({ ...prev, [sessionId]: null }));
    }
    setShowEmojiPickerSessionId(null);
  };

  const handleDeleteSessionComment = (sessionId: string, commentId: string) => {
    setSessionCommentsMap(prev => ({
      ...prev,
      [sessionId]: (prev[sessionId] || INITIAL_COMMENTS_MAP['sess-trabajadores-1'] || []).filter(c => c.id !== commentId)
    }));
    if (sessionReplyingToMap[sessionId]?.id === commentId) {
      setSessionReplyingToMap(prev => ({ ...prev, [sessionId]: null }));
    }
  };

  const handleInsertEmoji = (sessionId: string, emoji: string) => {
    setCommentInputMap(prev => ({
      ...prev,
      [sessionId]: (prev[sessionId] || '') + emoji
    }));
  };

  // 📚 Glosario de Emojis que se abre al pulsar en el emoji del bloque para escribir comentarios
  const renderEmojiGlossary = (sessionId: string) => {
    if (showEmojiPickerSessionId !== sessionId) return null;
    const activeCatObj = EMOJI_GLOSSARY.find(c => c.category === glossaryCategory) || EMOJI_GLOSSARY[0];
    return (
      <div 
        className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 bg-[#070b14]/98 backdrop-blur-2xl border-2 border-rose-500/70 rounded-2xl p-2.5 sm:p-3 shadow-[0_-16px_50px_rgba(0,0,0,0.98)] animate-slide-up text-left select-none pointer-events-auto"
        id={`emoji-glossary-popover-${sessionId}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header con título y botón de cierre */}
        <div className="flex items-center justify-between pb-1.5 border-b border-white/10 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="text-sm">📚</span>
            <span className="text-[10px] sm:text-[11px] font-black uppercase text-white tracking-wider">
              Glosario de Emojis
            </span>
            <span className="text-[8px] text-amber-300 font-bold bg-amber-400/10 px-1.5 py-0.5 rounded-full border border-amber-400/20">
              Toca para añadir
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowEmojiPickerSessionId(null)}
            className="text-slate-400 hover:text-white p-1 rounded-full text-xs font-bold transition hover:bg-slate-800 cursor-pointer"
            title="Cerrar glosario"
          >
            ✕
          </button>
        </div>

        {/* Pestañas de categorías del glosario */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1.5 mb-1.5 border-b border-white/5">
          {EMOJI_GLOSSARY.map(cat => (
            <button
              key={cat.category}
              type="button"
              onClick={() => setGlossaryCategory(cat.category)}
              className={`px-2 py-0.5 rounded-full text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap transition cursor-pointer shrink-0 flex items-center gap-1 ${
                glossaryCategory === cat.category
                  ? 'bg-rose-600 text-white shadow-sm ring-1 ring-rose-400'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.category}</span>
            </button>
          ))}
        </div>

        {/* Cuadrícula de emojis interactiva */}
        <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5 max-h-36 sm:max-h-44 overflow-y-auto custom-scrollbar p-1">
          {activeCatObj.emojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={(e) => {
                handleInsertEmoji(sessionId, emoji);
                window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                  detail: { emoji, icon: emoji, pureEmoji: true, x: e.clientX, y: e.clientY }
                }));
              }}
              className="w-8 h-8 sm:w-8.5 sm:h-8.5 flex items-center justify-center text-lg sm:text-xl rounded-xl hover:bg-white/15 active:scale-130 hover:scale-115 transition cursor-pointer select-none border-0 bg-transparent"
              title={`Añadir ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Barra inferior: instrucción y botón para enviar */}
        <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-white/10 text-[8.5px] text-slate-400">
          <span>Toca emojis para añadirlos</span>
          <button
            type="button"
            onClick={() => {
              handleAddSessionComment(sessionId);
            }}
            disabled={!(commentInputMap[sessionId] || '').trim()}
            className="text-emerald-400 font-bold hover:underline disabled:opacity-30 cursor-pointer bg-transparent border-0"
          >
            Enviar ahora ↵
          </button>
        </div>
      </div>
    );
  };

  const handleToggleCommentLike = (sessionId: string, commentId: string) => {
    setSessionCommentsMap(prev => {
      const list = prev[sessionId] || INITIAL_COMMENTS_MAP['sess-trabajadores-1'] || [];
      return {
        ...prev,
        [sessionId]: list.map(c => {
          if (c.id === commentId) {
            const wasLiked = c.userLiked;
            return {
              ...c,
              likes: wasLiked ? c.likes - 1 : c.likes + 1,
              userLiked: !wasLiked
            };
          }
          return c;
        })
      };
    });
  };

  // 🔊 Channel volume control state & handlers
  const [channelVolume, setChannelVolume] = useState<number>(80);
  const [prevVolume, setPrevVolume] = useState<number>(80);
  const [isDraggingVolume, setIsDraggingVolume] = useState<boolean>(false);
  const [isVolumeHovered, setIsVolumeHovered] = useState<boolean>(false);
  const [hoveredActionsSessionId, setHoveredActionsSessionId] = useState<string | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const activeVolumeTrackRef = useRef<HTMLElement | null>(null);

  // Audio chirp feedback when adjusting volume
  const playVolumeBeep = (volPct: number) => {
    try {
      if (volPct <= 0 || isPresenterCameraAudioMuted) return;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400 + (volPct * 3.5), ctx.currentTime);
      const volumeGain = Math.max(0.005, (volPct / 100) * 0.08);
      gain.gain.setValueAtTime(volumeGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {}
  };

  const updateVolumeFromClientY = (clientY: number, trackEl?: HTMLElement | null) => {
    const el = trackEl || activeVolumeTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const height = rect.height;
    if (height <= 0) return;
    const offsetY = rect.bottom - clientY;
    const rawPct = (offsetY / height) * 100;
    const percentage = Math.round(Math.max(0, Math.min(100, rawPct)));
    
    setChannelVolume(percentage);
    if (percentage === 0) {
      if (setIsPresenterCameraAudioMuted) setIsPresenterCameraAudioMuted(true);
    } else {
      if (setIsPresenterCameraAudioMuted && isPresenterCameraAudioMuted) {
        setIsPresenterCameraAudioMuted(false);
      }
      setPrevVolume(percentage);
    }
  };

  const handleVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const trackEl = (e.currentTarget.querySelector('[data-volume-track]') as HTMLElement) || e.currentTarget;
    activeVolumeTrackRef.current = trackEl;
    setIsDraggingVolume(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    updateVolumeFromClientY(e.clientY, trackEl);
  };

  const handleVolumePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingVolume || e.buttons === 1) {
      e.preventDefault();
      e.stopPropagation();
      updateVolumeFromClientY(e.clientY);
    }
  };

  const handleVolumePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingVolume) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingVolume(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      playVolumeBeep(channelVolume);
    }
  };

  // 🎥 Asegurar que el vídeo de la cámara del escenario principal cargue y reproduzca con volumen por defecto (captura z.png) si está activa la pestaña
  useEffect(() => {
    if (!isActiveTab) {
      if (liveVideoRef.current) {
        try { liveVideoRef.current.pause(); } catch {}
      }
      return;
    }

    if (liveVideoRef.current) {
      try {
        liveVideoRef.current.load();
        const shouldMute = Boolean(isPresenterCameraAudioMuted || channelVolume === 0);
        liveVideoRef.current.muted = shouldMute;
        liveVideoRef.current.volume = shouldMute ? 0 : Math.max(0.2, (channelVolume || 80) / 100);
        const p = liveVideoRef.current.play();
        if (p !== undefined) {
          p.catch(() => {
            // Si el navegador bloquea autoplay con sonido hasta el primer clic, iniciamos silenciado y se desmuteará al interactuar
            if (liveVideoRef.current) {
              liveVideoRef.current.muted = true;
              liveVideoRef.current.play().catch(() => {});
            }
          });
        }
      } catch (e) {}
    }

    // Desmutear automáticamente al primer clic/interacción del usuario si el navegador lo bloqueó (solo en pestaña activa)
    const handleFirstGestureUnmute = () => {
      if (!isActiveTab) return;
      if (liveVideoRef.current && !isPresenterCameraAudioMuted && channelVolume > 0) {
        liveVideoRef.current.muted = false;
        liveVideoRef.current.volume = Math.max(0.2, (channelVolume || 80) / 100);
        liveVideoRef.current.play().catch(() => {});
      }
    };
    window.addEventListener('click', handleFirstGestureUnmute, { once: true });
    window.addEventListener('touchstart', handleFirstGestureUnmute, { once: true });
    return () => {
      window.removeEventListener('click', handleFirstGestureUnmute);
      window.removeEventListener('touchstart', handleFirstGestureUnmute);
    };
  }, [currentChannel, activeFinanzasSessionIndex, isActiveTab]);

  const handleVolumeWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 5 : -5;
    setChannelVolume(prev => {
      const next = Math.max(0, Math.min(100, prev + delta));
      if (next === 0) {
        if (setIsPresenterCameraAudioMuted) setIsPresenterCameraAudioMuted(true);
      } else {
        if (setIsPresenterCameraAudioMuted && isPresenterCameraAudioMuted) {
          setIsPresenterCameraAudioMuted(false);
        }
        setPrevVolume(next);
      }
      playVolumeBeep(next);
      return next;
    });
  };

  const handleToggleMute = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isPresenterCameraAudioMuted || channelVolume === 0) {
      const restore = prevVolume > 0 ? prevVolume : 80;
      setChannelVolume(restore);
      if (setIsPresenterCameraAudioMuted) setIsPresenterCameraAudioMuted(false);
      playVolumeBeep(restore);
    } else {
      setPrevVolume(channelVolume);
      setChannelVolume(0);
      if (setIsPresenterCameraAudioMuted) setIsPresenterCameraAudioMuted(true);
    }
  };

  // Synchronize master video audio & element volumes
  useEffect(() => {
    const isMuted = Boolean(isPresenterCameraAudioMuted || channelVolume === 0);
    const vol = isMuted ? 0 : Math.max(0, Math.min(1, channelVolume / 100));

    if (liveVideoRef.current) {
      liveVideoRef.current.muted = isMuted;
      liveVideoRef.current.volume = vol;
    }

    try {
      const cur = activeSessionsOnly[activeFinanzasSessionIndex];
      if (cur) {
        const container = document.getElementById(`round-container-box-${cur.id}`);
        if (container) {
          const videos = container.querySelectorAll('video');
          videos.forEach((v) => {
            if (v.getAttribute('data-is-self-camera') === 'true') return;
            v.muted = isMuted;
            v.volume = vol;
          });
        }
      }
    } catch {}
  }, [channelVolume, isPresenterCameraAudioMuted, activeSessionsOnly, activeFinanzasSessionIndex]);

  const sharesCountMap: Record<string, number> = {
    'sess-trabajadores-1': 726,
    'sess-emprendedores-1': 982,
    'sess-empresarios-1': 2140,
    'sess-topmodels-1': 3420,
    'sess-inversores-1': 5710,
    'sess-millonarios-1': 12600
  };

  // 🎙️ GUION DE EXPOSICIÓN EN VIVO DE ALESSIA VANCE (MODELO DIRECTORA • CASUAL & LIFESTYLE)
  const ALESSIA_VANCE_SPEECH_SEGMENTS = [
    "Hola a todos los inversores y compañeros de la mesa de Fashion Finances. Soy Alessia Vance, Modelo Directora del proyecto Casual Chic Essentials.",
    "Durante estos cinco minutos de retransmisión en directo, os presento nuestra propuesta de moda contemporánea sostenible y de confección europea ética.",
    "Hemos validado una fuerte demanda en el mercado casual de alta gama, alcanzando una tasa de recurrencia del setenta y cinco por ciento.",
    "Nuestro modelo combina catálogo interactivo digital con colaboraciones exclusivas de modelos y embajadoras verificadas.",
    "Con la financiación de esta ronda, ampliaremos la red de distribución logística y optimizaremos la producción de la nueva temporada.",
    "Agradezco enormemente vuestra presencia y apoyo en estos 5 minutos. Quedo a vuestra disposición para responder a todas vuestras preguntas."
  ];

  // 🎙️ GUION DE EXPOSICIÓN EN VIVO DE LUCAS TORRES (DISEÑADOR GRÁFICO • STREETWEAR & URBAN)
  const LUCAS_TORRES_SPEECH_SEGMENTS = [
    "Hola a todos los presentes y a los miembros e inversores de la sala. Soy Lucas Torres, diseñador gráfico y director creativo del proyecto KORVEX Urban Studio.",
    "En estos cinco minutos de exposición en directo quiero compartir con vosotros nuestra propuesta: una colección cápsula de streetwear técnico sostenible producida con algodón orgánico de alta densidad.",
    "Hemos desarrollado una identidad visual única con patrones oversize y tipografías de autor, pensadas específicamente para la cultura urbana actual.",
    "Nuestro modelo de venta directa al consumidor a través de drops exclusivos nos permite operar con un margen de beneficio superior al sesenta por ciento sin intermediarios.",
    "Con la financiación de esta primera ronda, pondremos en marcha la primera tirada de producción en talleres locales de Barcelona y la tienda online interactiva.",
    "Quedan pocos minutos de mi exposición y os invito a conocer las piezas. ¡Agradezco vuestro apoyo y cuento con vuestro voto al finalizar la ronda!"
  ];

  const speechSegmentIndexRef = useRef(0);
  const isSpeechActiveRef = useRef(true);
  const speechTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isLucasTorresSpeaking, setIsLucasTorresSpeaking] = useState(false);

  const stopLucasTorresSpeech = () => {
    isSpeechActiveRef.current = false;
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setIsLucasTorresSpeaking(false);
  };

  const speakLucasTorresSegment = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    // El participante sólo se escucha si el micrófono está encendido
    const isMicOn = Boolean(
      isPresenterLiveMicActive &&
      isBroadcastMicOn &&
      !isMuted &&
      !isPresenterCameraAudioMuted &&
      channelVolume > 0
    );
    if (!isMicOn) {
      stopLucasTorresSpeech();
      return;
    }

    const curSession = activeSessionsOnly[activeFinanzasSessionIndex];
    if (!curSession) return;
    const isVoting = Boolean(sessionVotingPhaseMap[curSession.id]);
    if (isVoting || showFinanzasResults || showFinanzasRecount) {
      stopLucasTorresSpeech();
      return;
    }

    const currentPresenter = getSessionPresenter(curSession, activeFinanzasSessionIndex);
    const isAlessia = currentPresenter?.name?.includes('Alessia') || currentPresenter?.id === 'f-1';
    const isLucas = currentPresenter?.name?.includes('Lucas') || currentPresenter?.id === 'trab-1';
    if (!isAlessia && !isLucas) {
      stopLucasTorresSpeech();
      return;
    }

    isSpeechActiveRef.current = true;

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const segments = isAlessia ? ALESSIA_VANCE_SPEECH_SEGMENTS : LUCAS_TORRES_SPEECH_SEGMENTS;
      const text = segments[speechSegmentIndexRef.current % segments.length];
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 1.0;
      utterance.pitch = isAlessia ? 1.05 : 1.0;
      // Volumen pleno cuando el micro está encendido
      utterance.volume = Math.max(0.7, (channelVolume || 80) / 100);

      const voices = window.speechSynthesis.getVoices();
      const spanishVoice = isAlessia
        ? (voices.find(v => v.lang.startsWith('es') && (v.name.includes('Monica') || v.name.includes('Laura') || v.name.includes('Helena') || v.name.includes('Lucia') || v.name.includes('Paulina') || v.name.includes('Female') || v.name.includes('Google español') || v.name.includes('Natural'))) || voices.find(v => v.lang.startsWith('es')) || voices[0])
        : (voices.find(v => v.lang.startsWith('es') && (v.name.includes('Jorge') || v.name.includes('Pablo') || v.name.includes('Diego') || v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Spain') || v.name.includes('Castilian') || v.name.includes('Monica') || v.name.includes('Carlos'))) || voices.find(v => v.lang.startsWith('es')) || voices[0]);
      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onstart = () => {
        setIsLucasTorresSpeaking(true);
      };

      utterance.onend = () => {
        speechSegmentIndexRef.current = (speechSegmentIndexRef.current + 1) % segments.length;
        const stillMicOn = Boolean(
          isPresenterLiveMicActive &&
          isBroadcastMicOn &&
          !isMuted &&
          !isPresenterCameraAudioMuted &&
          channelVolume > 0
        );
        if (isSpeechActiveRef.current && stillMicOn) {
          speechTimeoutRef.current = setTimeout(() => {
            const currentMicOn = Boolean(
              isPresenterLiveMicActive &&
              isBroadcastMicOn &&
              !isMuted &&
              !isPresenterCameraAudioMuted &&
              channelVolume > 0
            );
            if (isSpeechActiveRef.current && currentMicOn) {
              speakLucasTorresSegment();
            } else {
              stopLucasTorresSpeech();
            }
          }, 1200);
        } else {
          stopLucasTorresSpeech();
        }
      };

      utterance.onerror = (e) => {
        console.warn("Speech synthesis notice:", e);
        const stillMicOn = Boolean(
          isPresenterLiveMicActive &&
          isBroadcastMicOn &&
          !isMuted &&
          !isPresenterCameraAudioMuted &&
          channelVolume > 0
        );
        if (isSpeechActiveRef.current && stillMicOn) {
          speechSegmentIndexRef.current = (speechSegmentIndexRef.current + 1) % segments.length;
          speechTimeoutRef.current = setTimeout(() => {
            const currentMicOn = Boolean(
              isPresenterLiveMicActive &&
              isBroadcastMicOn &&
              !isMuted &&
              !isPresenterCameraAudioMuted &&
              channelVolume > 0
            );
            if (isSpeechActiveRef.current && currentMicOn) {
              speakLucasTorresSegment();
            } else {
              stopLucasTorresSpeech();
            }
          }, 1400);
        } else {
          stopLucasTorresSpeech();
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  };

  const resumeOrStartLucasSpeech = () => {
    const isMicOn = Boolean(
      isPresenterLiveMicActive &&
      isBroadcastMicOn &&
      !isMuted &&
      !isPresenterCameraAudioMuted &&
      channelVolume > 0
    );
    if (!isMicOn) {
      stopLucasTorresSpeech();
      return;
    }
    isSpeechActiveRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      speakLucasTorresSegment();
    }
  };

  // 🎙️ Estado y manejador del micrófono en directo para la vista de cámara del presentador
  const [isPresenterLiveMicActive, setIsPresenterLiveMicActive] = useState<boolean>(true);

  useEffect(() => {
    const isMutedEffective = Boolean(isPresenterCameraAudioMuted || isMuted || !isBroadcastMicOn);
    setIsPresenterLiveMicActive(!isMutedEffective);
    if (isMutedEffective) {
      stopLucasTorresSpeech();
    }
    if (liveVideoRef.current) {
      const isVidMuted = Boolean(isPresenterCameraAudioMuted || channelVolume === 0);
      liveVideoRef.current.muted = isVidMuted;
      liveVideoRef.current.volume = isVidMuted ? 0 : Math.max(0.2, (channelVolume || 80) / 100);
    }
  }, [isPresenterCameraAudioMuted, isMuted, isBroadcastMicOn, channelVolume]);

  const handleTogglePresenterLiveMic = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const nextState = !isPresenterLiveMicActive;
    setIsPresenterLiveMicActive(nextState);

    if (nextState) {
      // Activar audio, vídeo y síntesis de voz (MICRO ON)
      if (setIsPresenterCameraAudioMuted) {
        setIsPresenterCameraAudioMuted(false);
      }
      if (toggleBroadcastMic && (!isBroadcastMicOn || isMuted)) {
        toggleBroadcastMic();
      }
      if (channelVolume === 0) {
        setChannelVolume(80);
        setPrevVolume(80);
      }
      if (liveVideoRef.current) {
        liveVideoRef.current.muted = false;
        liveVideoRef.current.volume = Math.max(0.2, (channelVolume || 80) / 100);
        liveVideoRef.current.play().catch(() => {});
      }
      resumeOrStartLucasSpeech();

      if (userLiveMediaStream) {
        userLiveMediaStream.getAudioTracks().forEach(t => {
          t.enabled = true;
        });
      }

      if (setSystemVoiceNotification) {
        setSystemVoiceNotification({
          show: true,
          message: '🎙️ Micrófono activado: audio en directo conectado'
        });
      }
    } else {
      // Silenciar audio, vídeo y cancelar voz POR COMPLETO (MICRO OFF)
      stopLucasTorresSpeech();
      if (setIsPresenterCameraAudioMuted) {
        setIsPresenterCameraAudioMuted(true);
      }
      if (toggleBroadcastMic && (isBroadcastMicOn && !isMuted)) {
        toggleBroadcastMic();
      }
      if (liveVideoRef.current) {
        liveVideoRef.current.muted = true;
        liveVideoRef.current.volume = 0;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      if (userLiveMediaStream) {
        userLiveMediaStream.getAudioTracks().forEach(t => {
          t.enabled = false;
        });
      }

      if (setSystemVoiceNotification) {
        setSystemVoiceNotification({
          show: true,
          message: '🔇 Micrófono en OFF: participante silenciado'
        });
      }
    }
  };

  // 🎥 Control local del modo pantalla completa de la cámara del presentador (z.png)
  const [localCameraFullscreenOverride, setLocalCameraFullscreenOverride] = useState<boolean | null>(null);

  useEffect(() => {
    setLocalCameraFullscreenOverride(isPresenterCameraFullscreen);
  }, [isPresenterCameraFullscreen]);

  // Si la pantalla compartida se activa con 1 o 2 usuarios, asegurar que la vista en directo completa se abra
  useEffect(() => {
    if (isScreenSharingActive && (screenSplitLayout === '50-50' || screenSplitLayout === 'grid-3')) {
      setLocalCameraFullscreenOverride(true);
    }
  }, [isScreenSharingActive, screenSplitLayout]);

  useEffect(() => {
    const handleOpenSharedScreen = () => {
      setLocalCameraFullscreenOverride(true);
    };
    window.addEventListener('open-shared-screen-live', handleOpenSharedScreen);
    return () => window.removeEventListener('open-shared-screen-live', handleOpenSharedScreen);
  }, []);

  useEffect(() => {
    const handleCloseLiveCamera = () => {
      setLocalCameraFullscreenOverride(false);
      if (setIsPresenterCameraFullscreen) setIsPresenterCameraFullscreen(false);
      if (setIsWatchingPresenterCamera) setIsWatchingPresenterCamera(false);
    };
    window.addEventListener('close-presenter-live-camera', handleCloseLiveCamera);
    return () => window.removeEventListener('close-presenter-live-camera', handleCloseLiveCamera);
  }, [setIsPresenterCameraFullscreen, setIsWatchingPresenterCamera]);

  const prevEnlargedUserRef = useRef(enlargedWindowUser);
  useEffect(() => {
    if (prevEnlargedUserRef.current && !enlargedWindowUser) {
      setLocalCameraFullscreenOverride(false);
      if (setIsPresenterCameraFullscreen) setIsPresenterCameraFullscreen(false);
      if (setIsWatchingPresenterCamera) setIsWatchingPresenterCamera(false);
    }
    prevEnlargedUserRef.current = enlargedWindowUser;
  }, [enlargedWindowUser, setIsPresenterCameraFullscreen, setIsWatchingPresenterCamera]);

  const effectiveCameraFullscreen = (isScreenSharingActive && (screenSplitLayout === '50-50' || screenSplitLayout === 'grid-3'))
    ? (localCameraFullscreenOverride !== false)
    : (localCameraFullscreenOverride !== null ? localCameraFullscreenOverride : Boolean(isPresenterCameraFullscreen));

  // 🎯 Cerrar la cámara en directo (z.png) y redirigir inmediatamente a la página de exposición (image.png)
  const handleStopPresenterLiveCam = () => {
    setLocalCameraFullscreenOverride(false);
    if (setIsPresenterCameraFullscreen) {
      setIsPresenterCameraFullscreen(false);
    }
    if (setIsWatchingPresenterCamera) {
      setIsWatchingPresenterCamera(false);
    }
    window.dispatchEvent(new CustomEvent('close-presenter-live-camera'));
  };

  // 👥 Vista de 10 ventanas de participantes en vivo durante la fase de votación (captura z.png)
  const [showTenWindowsVotingLive, setShowTenWindowsVotingLive] = useState<boolean>(false);

  // 📹 Cámara activa real y retransmisión online multi-usuario para las 10 ventanas en vivo
  const [tenWinLocalStream, setTenWinLocalStream] = useState<MediaStream | null>(null);
  const [tenWinCameraLoading, setTenWinCameraLoading] = useState<boolean>(false);
  const [tenWinCameraError, setTenWinCameraError] = useState<string | null>(null);
  const [tenWinCameraManualOff, setTenWinCameraManualOff] = useState<boolean>(false);
  const [tenWinMicEnabled, setTenWinMicEnabled] = useState<boolean>(true);
  const [tenWinFacingMode, setTenWinFacingMode] = useState<'user' | 'environment'>(liveCameraFacingMode || 'user');
  const [unmutedRemotePeerIds, setUnmutedRemotePeerIds] = useState<Record<string, boolean>>({});
  const tenWinStreamRef = useRef<MediaStream | null>(null);
  const tenWinCameraStartingRef = useRef<boolean>(false);

  tenWinStreamRef.current = tenWinLocalStream;
  const activeSelfLiveStream = tenWinLocalStream || userLiveMediaStream || null;

  const activeTenWindowsSession = activeSessionsOnly[activeFinanzasSessionIndex] || activeSessionsOnly[0];
  const isEnrolledInActiveTenWinRound = (() => {
    const sessId = activeTenWindowsSession?.id;
    if (!sessId || sessId === 'sess-streetwear-ref-2') return false;
    if (typeof window !== 'undefined') {
      const rawTarget = localStorage.getItem('finanzas_target_session_id');
      const normalizedTarget = rawTarget === 'sess-streetwear-ref-2' ? 'sess-trabajadores-1' : rawTarget;
      const isParticipatingFlag =
        localStorage.getItem('finanzas_user_participating') === 'true' ||
        localStorage.getItem('user_paid_finanzas_session') === 'true';
      if (normalizedTarget) {
        return (
          sessId === normalizedTarget &&
          Boolean(
            userPaidSessions[sessId] ||
            localStorage.getItem(`user_paid_session_${sessId}`) === 'true' ||
            isParticipatingFlag
          )
        );
      }
      if (userPaidSessions[sessId] || localStorage.getItem(`user_paid_session_${sessId}`) === 'true') {
        return true;
      }
      return Boolean(
        sessId === 'sess-trabajadores-1' &&
        (localStorage.getItem('user_paid_session_sess-trabajadores-1') === 'true' ||
          localStorage.getItem('user_paid_session_sess-workers') === 'true' ||
          isParticipatingFlag)
      );
    }
    return Boolean(userPaidSessions[sessId]);
  })();

  const stopTenWindowsSelfCamera = (isManual = false) => {
    if (isManual) setTenWinCameraManualOff(true);
    if (tenWinStreamRef.current) {
      tenWinStreamRef.current.getTracks().forEach((track) => {
        try { track.stop(); } catch {}
      });
      tenWinStreamRef.current = null;
    }
    if (isManual && userLiveMediaStream && userLiveMediaStream !== tenWinStreamRef.current) {
      userLiveMediaStream.getTracks().forEach((track) => {
        try { track.stop(); } catch {}
      });
    }
    setTenWinLocalStream(null);
    setTenWinCameraError(null);
    if (onSyncUserLiveMediaStream) {
      onSyncUserLiveMediaStream(null, false);
    }
  };

  const startTenWindowsSelfCamera = async (facingOverride?: 'user' | 'environment') => {
    if (tenWinCameraStartingRef.current) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setTenWinCameraError('Tu navegador no permite acceso directo a la cámara.');
      return;
    }

    const targetFacing = facingOverride || tenWinFacingMode || 'user';
    tenWinCameraStartingRef.current = true;
    setTenWinCameraManualOff(false);
    setTenWinCameraLoading(true);
    setTenWinCameraError(null);

    // Stop previous local stream if switching cameras
    if (tenWinStreamRef.current) {
      tenWinStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      tenWinStreamRef.current = null;
    }

    let acquired: MediaStream | null = null;
    try {
      acquired = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: targetFacing,
          width: { ideal: 720 },
          height: { ideal: 1280 },
        },
        audio: true,
      });
    } catch {
      try {
        acquired = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: targetFacing },
          audio: false,
        });
      } catch {
        try {
          acquired = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch (err: any) {
          const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
          setTenWinCameraError(
            isDenied
              ? 'Permiso de cámara bloqueado. Pulsa para activar.'
              : 'No se detectó cámara disponible.'
          );
        }
      }
    } finally {
      tenWinCameraStartingRef.current = false;
      setTenWinCameraLoading(false);
    }

    if (acquired) {
      acquired.getAudioTracks().forEach((track) => {
        track.enabled = tenWinMicEnabled;
      });
      tenWinStreamRef.current = acquired;
      setTenWinLocalStream(acquired);
      setTenWinFacingMode(targetFacing);
      if (onSyncUserLiveMediaStream) {
        onSyncUserLiveMediaStream(acquired, true);
      }
    }
  };

  const toggleTenWindowsSelfMic = () => {
    const nextMic = !tenWinMicEnabled;
    setTenWinMicEnabled(nextMic);
    const stream = tenWinStreamRef.current || userLiveMediaStream;
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = nextMic;
      });
    }
  };

  const switchTenWindowsSelfCamera = () => {
    const nextFacing = tenWinFacingMode === 'user' ? 'environment' : 'user';
    setTenWinFacingMode(nextFacing);
    void startTenWindowsSelfCamera(nextFacing);
  };

  // Auto-activar la cámara del usuario al abrir las 10 ventanas en vivo
  useEffect(() => {
    if (showTenWindowsVotingLive && isEnrolledInActiveTenWinRound) {
      if (!tenWinCameraManualOff && !activeSelfLiveStream && !tenWinCameraStartingRef.current) {
        void startTenWindowsSelfCamera(tenWinFacingMode);
      }
    } else if (!showTenWindowsVotingLive && !enlargedWindowUser) {
      // Liberar cámara propia creada para la vista de 10 ventanas al salir
      if (tenWinStreamRef.current) {
        stopTenWindowsSelfCamera(false);
      }
      setTenWinCameraManualOff(false);
    }
  }, [showTenWindowsVotingLive, isEnrolledInActiveTenWinRound, enlargedWindowUser]);

  // Limpiar tracks de cámara al desmontar el componente
  useEffect(() => {
    return () => {
      if (tenWinStreamRef.current) {
        tenWinStreamRef.current.getTracks().forEach((t) => {
          try { t.stop(); } catch {}
        });
        tenWinStreamRef.current = null;
      }
    };
  }, []);

  // Conexión en tiempo real a la sala online (WebSocket + WebRTC + fallback) para que otros usuarios vean tu cámara en directo
  const isSelfCameraLive = Boolean(
    activeSelfLiveStream &&
    activeSelfLiveStream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );
  const isSelfMicLive = Boolean(
    tenWinMicEnabled &&
    activeSelfLiveStream &&
    activeSelfLiveStream.getAudioTracks().some((t) => t.readyState === 'live' && t.enabled)
  );

  const {
    remotePeers: liveRoomRemotePeers,
    onlineCount: liveRoomOnlineCount,
  } = useLiveRoomBroadcast({
    enabled: Boolean((showTenWindowsVotingLive || enlargedWindowUser) && activeTenWindowsSession?.id),
    roomId: activeTenWindowsSession?.id ? `round_${activeTenWindowsSession.id}` : 'round_default',
    userId: String(userProfile?.id || 'f-adriana-lima'),
    name: String(userProfile?.name || 'Adriana Lima'),
    username: String(userProfile?.username || 'adrianalima'),
    avatar: String(userProfile?.avatar || ''),
    localStream: activeSelfLiveStream,
    cameraActive: isSelfCameraLive,
    micActive: isSelfMicLive,
    facingMode: tenWinFacingMode,
  });

  // Sincronizar stream remoto si el usuario tiene abierta la ventana ampliada de un participante online
  useEffect(() => {
    if (!enlargedWindowUser?.remoteClientId || !setEnlargedWindowUser) return;
    const matched = liveRoomRemotePeers.find((p) => p.clientId === enlargedWindowUser.remoteClientId);
    if (!matched) return;
    if (
      matched.stream !== enlargedWindowUser.remoteLiveStream ||
      matched.fallbackFrame !== enlargedWindowUser.remoteFallbackFrame
    ) {
      setEnlargedWindowUser({
        ...enlargedWindowUser,
        remoteLiveStream: matched.stream,
        remoteFallbackFrame: matched.fallbackFrame,
        remoteFacingMode: matched.facingMode,
      });
    }
  }, [liveRoomRemotePeers, enlargedWindowUser?.remoteClientId]);

  // Silenciar completamente cualquier sonido y cancelar síntesis de voz al estar en las 10 ventanas
  useEffect(() => {
    if (showTenWindowsVotingLive) {
      isSpeechActiveRef.current = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
      stopLucasTorresSpeech();
    }
  }, [showTenWindowsVotingLive]);

  // 💖 LLUVIA DE CORAZONES EN TODA LA PANTALLA
  const [showerHearts, setShowerHearts] = useState<Array<{
    id: number;
    left: number;
    size: number;
    duration: number;
    delay: number;
    drift1: number;
    drift2: number;
    drift3: number;
    drift4: number;
    rot1: number;
    rot2: number;
    rot3: number;
    rot4: number;
    emoji: string;
    type: 'rain' | 'rise';
  }>>([]);

  const playHeartSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const freqs = [659.25, 880, 1174.66, 1318.51];
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(0.08 / (idx + 1), now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.32);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.35);
      });
    } catch (e) {}
  };

  const continuousRainIntervalRef = useRef<any>(null);

  const triggerContinuousRain = (customEmoji?: string) => {
    playHeartSound();
    if (continuousRainIntervalRef.current) {
      clearInterval(continuousRainIntervalRef.current);
      continuousRainIntervalRef.current = null;
    }

    const selectedEmoji = customEmoji || '❤️';
    // 80% selected emoji, 20% sparkling star ✨ for subtle shine
    const emojiPool = [selectedEmoji, selectedEmoji, selectedEmoji, selectedEmoji, '✨'];

    const spawnContinuousWave = (waveIdx: number) => {
      // Menos corazones por oleada para una lluvia limpia y elegante
      const count = 6;
      const baseTime = Date.now();
      const waveHearts: typeof showerHearts = [];

      for (let i = 0; i < count; i++) {
        const size = Math.floor(Math.random() * 16) + 32; // 32px - 48px
        const duration = +(1.25 + Math.random() * 0.35).toFixed(2); // Caída rápida y continua (1.25s - 1.6s)
        const delay = +(Math.random() * 0.15).toFixed(2);
        const left = Math.floor(Math.random() * 90) + 5; // 5% a 95% del ancho

        waveHearts.push({
          id: baseTime + waveIdx * 10000 + i + Math.floor(Math.random() * 100000),
          left,
          size,
          duration,
          delay,
          drift1: Math.floor(Math.random() * 20) - 10,
          drift2: Math.floor(Math.random() * 30) - 15,
          drift3: Math.floor(Math.random() * 24) - 12,
          drift4: Math.floor(Math.random() * 30) - 15,
          rot1: Math.floor(Math.random() * 20) - 10,
          rot2: Math.floor(Math.random() * 24) - 12,
          rot3: Math.floor(Math.random() * 24) - 12,
          rot4: Math.floor(Math.random() * 30) - 15,
          emoji: emojiPool[Math.floor(Math.random() * emojiPool.length)],
          type: 'rain' // Caída 100% descendente continua sin paradas
        });
      }

      setShowerHearts(prev => [...prev.slice(-30), ...waveHearts]);

      // Duración corta: se limpia rápidamente en ~1.9s
      setTimeout(() => {
        setShowerHearts(prev => prev.filter(h => !waveHearts.some(nh => nh.id === h.id)));
      }, 1900);
    };

    // Ráfaga inicial ligera (6 corazones)
    spawnContinuousWave(0);

    // Segunda y última pequeña ráfaga a los 220ms (total ~12 corazones, duración inferior a 2 segundos)
    let wave = 1;
    continuousRainIntervalRef.current = setInterval(() => {
      spawnContinuousWave(wave);
      wave++;
      if (wave >= 2) {
        clearInterval(continuousRainIntervalRef.current);
        continuousRainIntervalRef.current = null;
      }
    }, 220);
  };

  const triggerHeartsShower = (customEmoji?: string) => {
    triggerContinuousRain(customEmoji);
  };

  useEffect(() => {
    const handleTriggerShower = () => {
      triggerHeartsShower();
    };
    window.addEventListener('trigger-hearts-shower', handleTriggerShower);
    return () => {
      window.removeEventListener('trigger-hearts-shower', handleTriggerShower);
    };
  }, []);

  const [activeHoveredParticipantsSession, setActiveHoveredParticipantsSession] = useState<string | null>(null);
  const [sessionSelectedPresenterMap, setSessionSelectedPresenterMap] = useState<Record<string, any>>(() => {
    return {
      'sess-trabajadores-1': { id: 'f-7', name: 'David K.', role: 'PATROCINADOR PREMIUM', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650', username: 'david_growth_ff' },
      'sess-empresarios-1': { id: 'f-1', name: 'Alessia Vance', role: 'MODELO DIRECTORA', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650', username: 'alessia_vance_w1' }
    };
  });

  // 🗳️ State for 10-minute voting phase per session (matching zq.png)
  // 🛑 CADA RONDA ES ESTRICTAMENTE INDEPENDIENTE DE LA OTRA: guardado por sessionId
  const [sessionVotingPhaseMap, setSessionVotingPhaseMap] = useState<Record<string, boolean>>(() => {
    // Configuración independiente por Ronda:
    // Cada ronda tiene su propia fase: o bien fase de exposición de 5 minutos, o bien fase de descuento final de 10 minutos para votar.
    const defaultPhaseMap: Record<string, boolean> = {
      'sess-trabajadores-1': false, // Ronda 1 (10€): 5 min exposición de proyectos (Lucas Torres)
      'sess-emprendedores-1': true,  // Ronda 2 (100€): 10 min de cuenta atrás / descuento final para votar
      'sess-empresarios-1': false,   // Ronda 3 (1.000€): 5 min exposición de proyectos
      'sess-topmodels-1': true,      // Ronda 4 (10.000€): 10 min de cuenta atrás / descuento final para votar
      'sess-inversores-1': false,    // Ronda 5 (100.000€): 5 min exposición de proyectos
      'sess-millonarios-1': false,   // Ronda 6 (1.000.000€): 5 min exposición de proyectos
    };

    try {
      localStorage.removeItem('finanzas_is_voting_phase_active');
      const saved = localStorage.getItem('finanzas_session_voting_phase_map');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed === 'object' && parsed !== null) {
          const result = { ...defaultPhaseMap };
          Object.keys(parsed).forEach(k => {
            const lsVal = localStorage.getItem(`finanzas_is_voting_phase_active_${k}`);
            if (lsVal === 'true') {
              result[k] = true;
            } else if (lsVal === 'false') {
              result[k] = false;
            } else if (typeof parsed[k] === 'boolean') {
              result[k] = parsed[k];
            }
          });
          return result;
        }
      }
    } catch (e) {}
    return defaultPhaseMap;
  });

  // 🛑 Cada ronda es estrictamente independiente de la otra: comprobación por sessionId
  const isSessionInVotingPhase = (sessionId: string) => {
    return Boolean(sessionVotingPhaseMap[sessionId]);
  };

  const handleMouseEnterRonda = (sessionId: string) => {
    // 🚫 Solo en la ventana en grande del participante o durante el tiempo de votación final de 10 minutos (captura z.png), NO abrir la ventana de los canales (captura image.png)
    if (enlargedWindowUser || isSessionInVotingPhase(sessionId)) return;
    if (channelsMenuTimeoutRef.current) {
      clearTimeout(channelsMenuTimeoutRef.current);
      channelsMenuTimeoutRef.current = null;
    }
    setActiveChannelsMenuSessionId(sessionId);
  };

  const handleMouseLeaveRonda = () => {
    if (channelsMenuTimeoutRef.current) {
      clearTimeout(channelsMenuTimeoutRef.current);
    }
    channelsMenuTimeoutRef.current = setTimeout(() => {
      setActiveChannelsMenuSessionId(null);
    }, 450);
  };

  // 🛡️ Al abrir la ventana en grande o durante la fase de votación de 10 minutos de la ronda actual, cerrar inmediatamente el menú de canales
  useEffect(() => {
    const curSession = activeSessionsOnly[activeFinanzasSessionIndex];
    if (enlargedWindowUser || (curSession && isSessionInVotingPhase(curSession.id))) {
      setActiveChannelsMenuSessionId(null);
    }
  }, [enlargedWindowUser, activeFinanzasSessionIndex, sessionVotingPhaseMap]);

  const toggleChannelsMenu = (sessionId: string) => {
    // 🚫 Durante el tiempo de votación final de 10 minutos, no permitir abrir el menú de canales
    if (isSessionInVotingPhase(sessionId)) {
      setActiveChannelsMenuSessionId(null);
      return;
    }
    if (activeChannelsMenuSessionId === sessionId) {
      setActiveChannelsMenuSessionId(null);
    } else {
      setActiveChannelsMenuSessionId(sessionId);
    }
  };
  useEffect(() => {
    try {
      localStorage.removeItem('finanzas_is_voting_phase_active');
      const allKeys = Object.keys(localStorage);
      allKeys.forEach(k => {
        if (k.startsWith('finanzas_active_session_start_')) {
          const sessId = k.replace('finanzas_active_session_start_', '');
          const isVotingForThisSess = localStorage.getItem(`finanzas_is_voting_phase_active_${sessId}`) === 'true';
          const startTimeVal = parseInt(localStorage.getItem(k) || '0', 10);
          const elapsed = Math.floor((Date.now() - startTimeVal) / 1000);
          if (!isVotingForThisSess && elapsed >= 3000) {
            localStorage.setItem(k, String(Date.now() - 50 * 1000));
          }
        }
      });
    } catch (e) {}
  }, []);

  // ⏱️ Exposition 5-minute timer (300s = 5:00 minutes each participant)
  const [sessionExpositionTimerMap, setSessionExpositionTimerMap] = useState<Record<string, number>>(() => ({
    'sess-trabajadores-1': 300,
    'sess-emprendedores-1': 300,
    'sess-empresarios-1': 300,
    'sess-topmodels-1': 300,
    'sess-inversores-1': 300,
    'sess-millonarios-1': 300,
  }));

  const sessionExpositionTimerMapRef = useRef(sessionExpositionTimerMap);
  useEffect(() => {
    sessionExpositionTimerMapRef.current = sessionExpositionTimerMap;
  }, [sessionExpositionTimerMap]);

  const votingPhaseTimerRef = useRef(votingPhaseTimer);
  useEffect(() => {
    votingPhaseTimerRef.current = votingPhaseTimer;
  }, [votingPhaseTimer]);

  // 🗳️ Función robusta para calcular los segundos restantes persistentes de la cuenta atrás según timestamps reales
  const getPersistentVotingRemainingSeconds = (sessionId: string): number => {
    try {
      const endKey = `finanzas_voting_end_time_${sessionId}`;
      const endVal = localStorage.getItem(endKey);
      if (endVal) {
        const endMs = parseInt(endVal, 10);
        if (!isNaN(endMs) && endMs > Date.now() && endMs <= Date.now() + 660 * 1000) {
          return Math.max(1, Math.floor((endMs - Date.now()) / 1000));
        }
      }

      const savedTimer = localStorage.getItem(`finanzas_voting_phase_timer_${sessionId}`);
      if (savedTimer) {
        const s = parseInt(savedTimer, 10);
        if (!isNaN(s) && s > 0 && s <= 600) {
          localStorage.setItem(endKey, String(Date.now() + s * 1000));
          return s;
        }
      }

      // Default fresh 10-minute countdown (600s)
      const defaultSecs = 600;
      localStorage.setItem(endKey, String(Date.now() + defaultSecs * 1000));
      localStorage.setItem(`finanzas_voting_phase_timer_${sessionId}`, String(defaultSecs));
      return defaultSecs;
    } catch (e) {}
    return 600;
  };

  // 🗳️ Voting phase 10-minute countdown (persistente a través de cambios de página y recargas)
  const [sessionVotingTimerMap, setSessionVotingTimerMap] = useState<Record<string, number>>(() => {
    const sessionIds = [
      'sess-trabajadores-1',
      'sess-emprendedores-1',
      'sess-empresarios-1',
      'sess-topmodels-1',
      'sess-inversores-1',
      'sess-millonarios-1',
    ];
    const initialMap: Record<string, number> = {};
    sessionIds.forEach(id => {
      initialMap[id] = getPersistentVotingRemainingSeconds(id);
    });
    return initialMap;
  });

  // Play transition chime when 5m ends and 10m voting begins
  const playVotingPhaseChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.3); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.45); // C6
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.start(now);
      osc.stop(now + 0.7);
    } catch (e) {}
  };

  // Transition to 10-minute voting phase (z.png) - strictly after the 10th/last participant finishes
  const handleStartVotingPhase = (sessionId: string) => {
    // Asegurar que NO se abra la mesa de votación de proyectos (image.png) de forma automática
    setShowVotingProjectsModal(false);
    setSessionVotingPhaseMap(prev => {
      const next = { ...prev, [sessionId]: true };
      try {
        localStorage.setItem('finanzas_session_voting_phase_map', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
    setSessionVotingTimerMap(prev => ({ ...prev, [sessionId]: 600 }));
    if (setVotingPhaseTimer) setVotingPhaseTimer(600);
    try {
      const now = Date.now();
      localStorage.setItem(`finanzas_is_voting_phase_active_${sessionId}`, 'true');
      localStorage.removeItem('finanzas_is_voting_phase_active');
      localStorage.setItem(`finanzas_voting_end_time_${sessionId}`, String(now + 600 * 1000));
      localStorage.setItem(`finanzas_active_session_start_${sessionId}`, String(now - (3000 * 1000)));
      localStorage.setItem(`finanzas_voting_phase_timer_${sessionId}`, '600');
    } catch (e) {}
    playVotingPhaseChime();
    if (setSystemVoiceNotification) {
      setSystemVoiceNotification({
        show: true,
        message: '🗳️ Exposición del último participante concluida. Comienzan los 10 minutos de cuenta atrás para votar.'
      });
    }
  };

  // Handler for FINALIZAR button in 5-minute exposition phase (Strictly respects user intent)
  const handlePresenterFinalize = (session: any, index: number) => {
    stopLucasTorresSpeech();
    const participants = getSessionParticipants(session);
    const presenter = getSessionPresenter(session, index);
    const presenterIdx = participants.findIndex(p =>
      p.id === presenter.id ||
      p.name === presenter.name ||
      (presenter.name?.includes('Adriana') && (p.name?.includes('Adriana') || p.id === 'user-adriana' || p.isSelf))
    );
    const currentIdx = presenterIdx !== -1 ? presenterIdx : 0;
    const isLast = currentIdx >= 9 || currentIdx >= participants.length - 1;

    if (isLast) {
      // 🛑 Tras la exposición del ÚLTIMO PARTICIPANTE (Turno 10 de 10):
      // NO abrir la página de proyectos (image.png).
      // Solo mostrar la ventana de la cuenta atrás de 10 min de votación (captura z.png).
      setShowVotingProjectsModal(false);
      handleStartVotingPhase(session.id);
    } else {
      // ➡️ Si NO es el último participante (turnos 1 al 9, p. ej. Álvaro Díaz en Turno 7 de 10):
      // Pasa al siguiente participante (Turno 8 de 10: Lucía Navarro).
      // NO abrir image.png ni mostrar z.png.
      setShowVotingProjectsModal(false);
      const nextIdx = currentIdx + 1;
      const nextPresenter = participants[nextIdx];
      if (nextPresenter) {
        setSessionSelectedPresenterMap(prev => ({ ...prev, [session.id]: nextPresenter }));
        setSessionExpositionTimerMap(prev => ({ ...prev, [session.id]: 300 }));
        if (setSelectedFinanzasUser) setSelectedFinanzasUser(nextPresenter);

        // Chime sonoro de cambio de turno
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.frequency.setValueAtTime(659.25, audioCtx.currentTime);
          gain.gain.setValueAtTime(0.16, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.35);
        } catch (e) {}

        if (setSystemVoiceNotification) {
          setSystemVoiceNotification({
            show: true,
            message: `⏱️ Turno ${nextIdx + 1} de 10: ${nextPresenter.name} (5 min de exposición en directo)`
          });
          setTimeout(() => {
            setSystemVoiceNotification({ show: false, message: '' });
          }, 4000);
        }
      }
      handleFinishRetransmissionAndPassToNextParticipant();
    }
  };

  const showVotingProjectsModalRef = useRef<boolean>(showVotingProjectsModal);
  showVotingProjectsModalRef.current = showVotingProjectsModal;

  // Reset exposition timer cleanly to 5:00 (300s) right when all 10 participants complete the waiting room
  useEffect(() => {
    const handleRoundStarted = (e: any) => {
      const sId = e?.detail?.sessionId || activeSessionsOnly[activeFinanzasSessionIndex]?.id;
      if (sId) {
        setSessionExpositionTimerMap(prev => ({ ...prev, [sId]: 300 }));
      }
    };
    window.addEventListener('finanzas-round-started', handleRoundStarted);
    return () => window.removeEventListener('finanzas-round-started', handleRoundStarted);
  }, [activeSessionsOnly, activeFinanzasSessionIndex]);

  // Active 1-second timer interval (paused while waiting for all 10 participants in Sala de Espera)
  useEffect(() => {
    if (showParticipantsGatheringModal) return;

    const interval = setInterval(() => {
      const currentSession = activeSessionsOnly[activeFinanzasSessionIndex];
      if (!currentSession) return;
      const sId = currentSession.id;

      const isVoting = Boolean(sessionVotingPhaseMap[sId]);

      if (isVoting) {
        // Keep voting countdown ticking in real-time based on persistent wall-clock timestamp
        const nextSecs = getPersistentVotingRemainingSeconds(sId);
        setSessionVotingTimerMap(prev => ({ ...prev, [sId]: nextSecs }));
        
        try {
          localStorage.setItem(`finanzas_voting_phase_timer_${sId}`, String(nextSecs));
        } catch (e) {}

        if (setVotingPhaseTimer && votingPhaseTimerRef.current !== nextSecs) {
          votingPhaseTimerRef.current = nextSecs;
          setVotingPhaseTimer(nextSecs);
        }

        // 🛑 Do NOT auto-redirect to scrutiny/results when voting timer hits 0; user must vote for a project.
      } else {
        // In 5-minute exposition phase:
        const currentSecs = sessionExpositionTimerMapRef.current[sId] !== undefined ? sessionExpositionTimerMapRef.current[sId] : 300;
        const nextSecs = Math.max(0, currentSecs - 1);
        setSessionExpositionTimerMap(prev => ({ ...prev, [sId]: nextSecs }));

        if (nextSecs === 0 && currentSecs > 0) {
          // 5 minutes ended:
          const participants = getSessionParticipants(currentSession);
          const presenter = getSessionPresenter(currentSession, activeFinanzasSessionIndex);
          const presenterIdx = participants.findIndex(p =>
            p.id === presenter.id ||
            p.name === presenter.name ||
            (presenter.name?.includes('Adriana') && (p.name?.includes('Adriana') || p.id === 'user-adriana' || p.isSelf))
          );
          const currentIdx = presenterIdx !== -1 ? presenterIdx : 0;
          const isLast = currentIdx >= participants.length - 1 || currentIdx >= 9;

          if (isLast) {
            // ⏰ Only transition to 10-minute voting window after the LAST participant!
            stopLucasTorresSpeech();
            handleStartVotingPhase(sId);
          } else {
            // Advance to next participant automatically!
            stopLucasTorresSpeech();
            const nextIdx = currentIdx + 1;
            const nextPresenter = participants[nextIdx];
            if (nextPresenter) {
              setSessionSelectedPresenterMap(p => ({ ...p, [sId]: nextPresenter }));
              if (setSelectedFinanzasUser) setSelectedFinanzasUser(nextPresenter);
            }
            setSessionExpositionTimerMap(prev => ({ ...prev, [sId]: 300 }));
          }
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSessionsOnly, activeFinanzasSessionIndex, sessionVotingPhaseMap, isVotingPhaseActive, showParticipantsGatheringModal]);

  // 🎙️ Effect to start presenter (Alessia Vance / Lucas Torres) live exposition speech ONLY once all 10 participants are in the room (not during waiting room)
  useEffect(() => {
    const curSession = activeSessionsOnly[activeFinanzasSessionIndex];
    const isVoting = Boolean(curSession && sessionVotingPhaseMap[curSession.id]);
    const currentPresenter = curSession ? getSessionPresenter(curSession, activeFinanzasSessionIndex) : null;
    const isLucas = currentPresenter?.name?.includes('Lucas') || currentPresenter?.id === 'trab-1';
    const isAlessia = currentPresenter?.name?.includes('Alessia') || currentPresenter?.id === 'f-1';
    const isMicOn = Boolean(
      isPresenterLiveMicActive &&
      isBroadcastMicOn &&
      !isMuted &&
      !isPresenterCameraAudioMuted &&
      channelVolume > 0
    );

    if (!showParticipantsGatheringModal && !isVoting && !showTenWindowsVotingLive && !enlargedWindowUser && !showFinanzasResults && !showFinanzasRecount && (isLucas || isAlessia) && isMicOn) {
      isSpeechActiveRef.current = true;
      speakLucasTorresSegment();

      // In case browser requires a gesture to unlock speech synthesis on cold start:
      const handleUserGesture = () => {
        if (!showParticipantsGatheringModal && !showTenWindowsVotingLive && !enlargedWindowUser) {
          resumeOrStartLucasSpeech();
        }
      };

      window.addEventListener('click', handleUserGesture, { once: true });
      window.addEventListener('pointerdown', handleUserGesture, { once: true });
      window.addEventListener('touchstart', handleUserGesture, { once: true });
      window.addEventListener('keydown', handleUserGesture, { once: true });

      return () => {
        window.removeEventListener('click', handleUserGesture);
        window.removeEventListener('pointerdown', handleUserGesture);
        window.removeEventListener('touchstart', handleUserGesture);
        window.removeEventListener('keydown', handleUserGesture);
      };
    } else {
      stopLucasTorresSpeech();
    }

    return () => {
      stopLucasTorresSpeech();
    };
  }, [activeFinanzasSessionIndex, isVotingPhaseActive, showFinanzasResults, showFinanzasRecount, showParticipantsGatheringModal, sessionVotingPhaseMap, activeSessionsOnly, isBroadcastMicOn, isMuted, isPresenterLiveMicActive, isPresenterCameraAudioMuted, channelVolume]);

  // Synchronize speech synthesis volume when channelVolume or microphone changes
  useEffect(() => {
    const isMicOn = Boolean(
      isPresenterLiveMicActive &&
      isBroadcastMicOn &&
      !isMuted &&
      !isPresenterCameraAudioMuted &&
      channelVolume > 0
    );
    if (!isMicOn) {
      stopLucasTorresSpeech();
    } else {
      if (isSpeechActiveRef.current && !window.speechSynthesis?.speaking) {
        speakLucasTorresSegment();
      }
    }
  }, [channelVolume, isBroadcastMicOn, isMuted, isPresenterLiveMicActive, isPresenterCameraAudioMuted]);

  // Helper for formatting numbers like TikTok (e.g. 43.2K)
  const formatCount = (n: number) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  };

  // Toggle like: queda marcado y lanza una lluvia de corazones en toda la pantalla cada vez que se hace clic
  const handleToggleLike = (sessionId: string) => {
    setLikesMap(prev => {
      const current = prev[sessionId] || { count: 43200, userLiked: false };
      return {
        ...prev,
        [sessionId]: {
          count: current.count + 1,
          userLiked: true // Queda marcado siempre
        }
      };
    });

    try {
      const prevExtra = Number(localStorage.getItem('coll_casting_live_likes_extra') || '0') || 0;
      localStorage.setItem('coll_casting_live_likes_extra', String(prevExtra + 1));
      window.dispatchEvent(new Event('ranking_likes_updated'));
    } catch (_) {}

    // Abre o conmuta la ventana de reacciones por delante de cualquier ventana
    setShowEmojiPickerSessionId(prev => (prev === sessionId ? null : sessionId));

    // Lluvia de corazones en toda la pantalla cada vez que se pulsa
    triggerHeartsShower();
  };

  // Toggle save / bookmark
  const handleToggleSave = (sessionId: string) => {
    setSavesMap(prev => {
      const current = prev[sessionId] || { count: 50, userSaved: false };
      const nextSaved = !current.userSaved;
      return {
        ...prev,
        [sessionId]: {
          count: nextSaved ? current.count + 1 : Math.max(0, current.count - 1),
          userSaved: nextSaved
        }
      };
    });
  };

  // Helper to determine title of each round
  const getRoundTitle = (session: any, index: number) => {
    const fee = session?.entryFee;
    const cat = (session?.category || session?.title || '').toUpperCase();
    const activeChan = currentChannel || selectedCategoryFilter || 'Finanzas';

    if (activeChan === 'Fashion') {
      if (fee === 10) return 'ROUND FASHION STREETWEAR ✨';
      if (fee === 100) return 'ROUND CASUAL & COUTURE ✨';
      if (fee === 1000) return 'ROUND HAUTE COUTURE LUXE ✨';
      if (fee === 10000) return 'ROUND PARIS FASHION WEEK 🗼';
      return 'ROUND FASHION & LIFESTYLE ✨';
    }
    if (activeChan === 'Modelos') {
      if (fee === 10) return 'ROUND RUNWAY NEW FACES 👑';
      if (fee === 100) return 'ROUND RUNWAY EDITORIAL 👑';
      if (fee === 1000) return 'ROUND TOP MODELS RUNWAY 👑';
      if (fee === 10000) return 'ROUND SUPERMODELS VIP 👑';
      return 'ROUND RUNWAY & TOP MODELS 👑';
    }
    if (activeChan === 'BackStage') {
      if (fee === 10) return 'ROUND BACKSTAGE CREW 🎬';
      if (fee === 100) return 'ROUND STYLING & MAKEUP 🎬';
      if (fee === 1000) return 'ROUND PRODUCTION MASTER 🎬';
      return 'ROUND BACKSTAGE & PRODUCCIÓN 🎬';
    }
    if (activeChan === 'Investors') {
      if (fee === 10) return 'ROUND JEWELLERY STARTER 💎';
      if (fee === 100) return 'ROUND LUXURY GEMSTONES 💎';
      if (fee === 1000) return 'ROUND HIGH JEWELLERY CLUB 💎';
      if (fee === 10000) return 'ROUND PRIVATE EQUITY JEWELS 💎';
      return 'ROUND JEWELLERY & LUXURY ASSETS 💎';
    }
    if (activeChan === 'Catwalk' || activeChan === 'Casting') {
      if (fee === 10) return 'ROUND CASTING PASARELA 👠';
      if (fee === 100) return 'ROUND MILAN CASTING 👠';
      if (fee === 1000) return 'ROUND HAUTE CASTING 👠';
      return 'ROUND CASTING & AUDICIONES 👠';
    }
    if (activeChan === 'Luxury') {
      if (fee === 10) return 'ROUND LUXURY LIFESTYLE 🍸';
      if (fee === 100) return 'ROUND HIGH LUXURY CLUB 🍸';
      if (fee === 1000) return 'ROUND VIP PRIVATE LUXURY 🍸';
      return 'ROUND LUXURY & EXCELLENCE 🍸';
    }
    if (activeChan === 'Interview') {
      if (fee === 10) return 'ROUND INTERVIEW & CHAT 🎙️';
      if (fee === 100) return 'ROUND CELEBRITY INTERVIEW 🎙️';
      if (fee === 1000) return 'ROUND EXCLUSIVE TALK SHOW 🎙️';
      return 'ROUND INTERVIEW & PRENSA 🎙️';
    }
    if (activeChan === 'Fitnes') {
      return 'ROUND FITNES & ACTIVEWEAR 💪';
    }
    if (activeChan === 'Beauty') {
      return 'ROUND BEAUTY & COSMETICS 💄';
    }
    if (activeChan === 'Influencer') {
      return 'ROUND INFLUENCER & VIRAL 📱';
    }
    if (activeChan === 'Todos') {
      return 'ROUND GLOBAL MULTI-CANAL 🌍';
    }

    if (cat.includes('STREETWEAR') || cat.includes('TRABAJADORES') || fee === 10) return 'ROUND STREETWEAR & URBAN';
    if (cat.includes('CASUAL') || cat.includes('EMPRENDEDOR') || fee === 100) return 'ROUND CASUAL & LIFESTYLE';
    if (cat.includes('GLAMOUR') || cat.includes('EMPRESARIOS') || fee === 1000) return 'RONDA GLAMOUR ✨';
    if (cat.includes('ELEGANT') || cat.includes('CLASSIC') || cat.includes('MODELS') || fee === 10000) return 'RONDA ELEGANT & CLASSIC 🤍';
    if (cat.includes('HIGH FASHION') || cat.includes('INVERSI') || fee === 100000) return 'RONDA HIGH FASHION 👠';
    if (cat.includes('MILLONAR') || fee === 1000000) return 'RONDA HIGH FASHION 👠';
    return (session?.title || 'ROUND STREETWEAR & URBAN').toUpperCase();
  };

  // Helper to get fee descriptions
  const getSessionFeeInfo = (session: any) => {
    const fee = session?.entryFee || 10;
    if (fee === 10) return { feeShort: '10€', feeInWords: '10 euros' };
    if (fee === 100) return { feeShort: '100€', feeInWords: '100 euros' };
    if (fee === 1000) return { feeShort: '1.000€', feeInWords: '1.000 euros' };
    if (fee === 10000) return { feeShort: '10.000€', feeInWords: '10.000 euros' };
    if (fee === 100000) return { feeShort: '100.000€', feeInWords: '100.000 euros' };
    if (fee === 1000000) return { feeShort: '1.000.000€', feeInWords: '1.000.000 euros' };
    return { feeShort: `${fee}€`, feeInWords: `${fee} euros` };
  };

  // Helper to get participants for each session
  const getSessionParticipants = (session: any) => {
    const sId = session?.id || '';
    const fee = session?.entryFee;
    const activeChan = currentChannel || selectedCategoryFilter || 'Finanzas';
    let list: any[] = [];

    if (activeChan === 'Fashion') {
      list = [...FASHION_USERS];
    } else if (activeChan === 'Modelos') {
      list = [...MODELOS_USERS];
    } else if (activeChan === 'Catwalk' || activeChan === 'Casting') {
      list = [...CATWALK_USERS];
    } else if (activeChan === 'Luxury') {
      list = [...LUXURY_USERS];
    } else if (activeChan === 'Interview') {
      list = [...INTERVIEW_USERS];
    } else if (activeChan === 'Investors') {
      list = [...INVERSORES_USERS.slice(0, 10)];
    } else if (activeChan === 'BackStage') {
      list = [...TRABAJADORES_USERS.slice(0, 10)];
    } else if (activeChan === 'Fitnes') {
      list = [...FITNES_USERS];
    } else if (activeChan === 'Beauty') {
      list = [...BEAUTY_USERS];
    } else if (activeChan === 'Influencer') {
      list = [...INFLUENCER_USERS];
    } else if (activeChan === 'Todos') {
      list = [...TODOS_USERS];
    } else if (activeChan === 'Finanzas') {
      list = [...FINANZAS_USERS.slice(0, 10)];
    } else if (Array.isArray(session?.participants) && session.participants.length >= 10) {
      list = [...session.participants.slice(0, 10)];
    } else if (sId.includes('trabajadores') || fee === 10) list = [...FINANZAS_USERS.slice(0, 10)];
    else if (sId.includes('emprendedores') || fee === 100) list = [...FINANZAS_USERS.slice(0, 10)];
    else if (sId.includes('empresarios') || fee === 1000) list = [...FINANZAS_USERS.slice(0, 10)];
    else if (sId.includes('topmodels') || fee === 10000) list = [...TOPMODELS_USERS.slice(0, 10)];
    else if (sId.includes('inversores') || fee === 100000) list = [...INVERSORES_USERS.slice(0, 10)];
    else if (sId.includes('millonarios') || fee === 1000000) list = [...MILLONARIOS_USERS.slice(0, 10)];
    else list = [...FINANZAS_USERS.slice(0, 10)];

    const isEnrolled = (() => {
      if (!session?.id || session.id === 'sess-streetwear-ref-2') return false;
      if (typeof window !== 'undefined') {
        const rawTarget = localStorage.getItem('finanzas_target_session_id');
        const normalizedTarget = rawTarget === 'sess-streetwear-ref-2' ? 'sess-trabajadores-1' : rawTarget;
        const isParticipatingFlag =
          localStorage.getItem('finanzas_user_participating') === 'true' ||
          localStorage.getItem('user_paid_finanzas_session') === 'true';
        if (normalizedTarget) {
          return (
            session.id === normalizedTarget &&
            Boolean(
              userPaidSessions[session.id] ||
              localStorage.getItem(`user_paid_session_${session.id}`) === 'true' ||
              isParticipatingFlag
            )
          );
        }
        if (userPaidSessions[session.id] || localStorage.getItem(`user_paid_session_${session.id}`) === 'true') {
          return true;
        }
        return Boolean(
          session.id === 'sess-trabajadores-1' &&
          (localStorage.getItem('user_paid_session_sess-trabajadores-1') === 'true' ||
            localStorage.getItem('user_paid_session_sess-workers') === 'true' ||
            isParticipatingFlag)
        );
      }
      return Boolean(userPaidSessions[session.id]);
    })();

    // If NOT enrolled in this round: Adriana Lima must NEVER appear in the list!
    if (!isEnrolled) {
      return list.map((p, idx) => {
        if (p.name?.toLowerCase().includes('adriana') || p.id === 'user-adriana' || p.id === userProfile?.id || p.isSelf || p.role?.includes('(Tú)')) {
          return {
            id: `trab-alt-${idx}`,
            name: 'Marina Serrano',
            username: 'marina_serrano_mod',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
            role: 'Patronista Sostenible'
          };
        }
        return p;
      });
    }

    // ONLY IF ENROLLED: Adriana Lima replaces slot 10
    const hasAdriana = list.some(p => p.name?.includes('Adriana') || p.id === 'user-adriana');
    if (!hasAdriana) {
      list[9] = {
        id: userProfile?.id || 'user-adriana',
        name: `${userProfile?.name || 'Adriana Lima'} (Tú)`,
        username: userProfile?.username || 'adrianalima',
        avatar: userProfile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        role: 'Participante Activa (Tú)',
        isSelf: true
      };
    } else {
      list = list.map(p => {
        if (p.name?.includes('Adriana') || p.id === 'user-adriana') {
          return {
            ...p,
            name: `${userProfile?.name || 'Adriana Lima'} (Tú)`,
            avatar: userProfile?.avatar || p.avatar,
            role: 'Participante Activa (Tú)',
            isSelf: true
          };
        }
        return p;
      });
    }

    return list;
  };

  // 👥 Función para obtener la lista de 10 participantes para la vista de 10 ventanas en vivo (captura z.png)
  const getTenVotingLiveParticipants = (currentSess: any) => {
    const isEnrolled = Boolean(
      (currentSess?.id && userPaidSessions[currentSess.id]) ||
      (typeof window !== 'undefined' && currentSess?.id && (
        localStorage.getItem(`user_paid_session_${currentSess.id}`) === 'true'
      ))
    );

    // 🚫 Si el usuario todavía NO está inscrito en la ronda:
    // NO participa en la página de 10 ventanas (captura z.png).
    // Se muestran estrictamente los 10 participantes del canal/ronda (Alessia, Gisele, Marcus, etc.) sin Adriana Lima (Tú).
    if (!isEnrolled) {
      return [
        {
          id: 'f-1',
          name: 'Alessia Vance',
          role: 'Modelo Directora',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-2',
          name: 'Gisele Bündchen',
          role: 'Inversora Principal',
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-3',
          name: 'Marcus Vance',
          role: 'Asesor Fintech',
          avatar: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-4',
          name: 'Sienna Cole',
          role: 'Diseñadora Streetwear',
          avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-5',
          name: 'Liam Cooper',
          role: 'Socio Inversor',
          avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-6',
          name: 'Elena Rostova',
          role: 'Emprendedora Textil',
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-7',
          name: 'David Gandy',
          role: 'Inversor de Moda',
          avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-8',
          name: 'Sofia Vergara',
          role: 'Productora Ejecutiva',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-9',
          name: 'Yasmine Bleeth',
          role: 'Directora Creativa',
          avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        },
        {
          id: 'f-10',
          name: 'Carlos Sainz',
          role: 'Piloto & Mecenas',
          avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=650',
          isSelf: false
        }
      ];
    }

    // ✅ Si el usuario SÍ está inscrito en la ronda, aparece como participante activo
    return [
      {
        id: userProfile?.id || 'f-adriana-lima',
        name: `${userProfile?.name || 'Adriana Lima'} (Tú)`,
        role: 'Participante Activa (Tú)',
        avatar: (userProfile?.avatar && userProfile.avatar.startsWith('http'))
          ? userProfile.avatar
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        isSelf: true
      },
      {
        id: 'f-1',
        name: 'Alessia Vance',
        role: 'Modelo Directora',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-2',
        name: 'Gisele Bündchen',
        role: 'Inversora Principal',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-3',
        name: 'Marcus Vance',
        role: 'Asesor Fintech',
        avatar: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-4',
        name: 'Sienna Cole',
        role: 'Diseñadora Streetwear',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-5',
        name: 'Liam Cooper',
        role: 'Socio Inversor',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-6',
        name: 'Elena Rostova',
        role: 'Emprendedora Textil',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-7',
        name: 'David Gandy',
        role: 'Inversor de Moda',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-8',
        name: 'Sofia Vergara',
        role: 'Productora Ejecutiva',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      },
      {
        id: 'f-9',
        name: 'Yasmine Bleeth',
        role: 'Directora Creativa',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=650',
        isSelf: false
      }
    ];
  };

  // Helper to get presenter for each session
  const getSessionPresenter = (session: any, index: number) => {
    const participants = getSessionParticipants(session);

    // 1. If user explicitly clicked a participant for this session:
    if (sessionSelectedPresenterMap[session.id]) {
      const selected = sessionSelectedPresenterMap[session.id];
      const matched = participants.find(p => p.id === selected.id || p.name === selected.name);
      if (matched) return matched;
    }

    // 2. If parent has selectedFinanzasUser that belongs to this session's participants:
    if (selectedFinanzasUser) {
      const matched = participants.find(p => p.id === selectedFinanzasUser.id || p.name === selectedFinanzasUser.name);
      if (matched) return matched;
    }

    // 3. If currently focused session and activePresenterUser is provided:
    if (index === activeFinanzasSessionIndex && activePresenterUser) {
      const matched = participants.find(p => p.id === activePresenterUser.id || p.name === activePresenterUser.name);
      if (matched) return matched;
    }

    // Default to the first participant in the round (Turn 1 of 10, e.g. Lucas Torres in Round 1)
    return participants[0] || TRABAJADORES_USERS[0];
  };

  // Detect which container is in center view during scroll
  const handleScroll = () => {
    if (!feedContainerRef.current) return;
    const container = feedContainerRef.current;
    const containerCenter = container.scrollTop + container.clientHeight / 2;

    if (currentChannel === 'Finanzas') {
      activeSessionsOnly.forEach((sess, idx) => {
        const cardEl = document.getElementById(`tiktok-round-card-${sess.id}`);
        if (cardEl) {
          const top = cardEl.offsetTop;
          const bottom = top + cardEl.offsetHeight;
          if (containerCenter >= top && containerCenter <= bottom) {
            if (activeFinanzasSessionIndex !== idx) {
              setActiveFinanzasSessionIndex(idx);
            }
          }
        }
      });
    } else {
      const vids = channelUploadedVideos.length > 0 ? channelUploadedVideos : DEFAULT_FASHION_PRESETS;
      vids.forEach((vid, idx) => {
        const cardEl = document.getElementById(`tiktok-round-card-multimedia-${vid.id}`);
        if (cardEl) {
          const top = cardEl.offsetTop;
          const bottom = top + cardEl.offsetHeight;
          if (containerCenter >= top && containerCenter <= bottom) {
            if (activeChannelVideoIdx !== idx) {
              setActiveChannelVideoIdx(idx);
            }
          }
        }
      });
    }
  };

  // Programmatic scroll to next / prev round
  const scrollToRound = (targetIndex: number) => {
    setActiveChannelsMenuSessionId(null);
    if (isContestPendingClose || (typeof window !== 'undefined' && localStorage.getItem('finanzas_contest_pending_close') === 'true') || showFinanzasResults) {
      return;
    }
    if (targetIndex < 0 || targetIndex >= activeSessionsOnly.length) return;
    const targetSession = activeSessionsOnly[targetIndex];
    if (!targetSession) return;
    const container = feedContainerRef.current;
    const el = document.getElementById(`tiktok-round-card-${targetSession.id}`);
    setActiveFinanzasSessionIndex(targetIndex);
    if (container && el) {
      isProgrammaticScrollRef.current = true;
      // 🎯 Scroll preciso para que la siguiente pantalla quede fija y perfectamente centrada
      const targetTop = el.offsetTop - Math.max(0, (container.clientHeight - el.clientHeight) / 2);
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (err) {}
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
        if (container && el) {
          const finalTop = el.offsetTop - Math.max(0, (container.clientHeight - el.clientHeight) / 2);
          container.scrollTo({ top: Math.max(0, finalTop), behavior: 'auto' });
        }
      }, 550);
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Keyboard navigation up / down
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || (activeEl as HTMLElement).isContentEditable)) {
        return;
      }
      if (e.key === 'Escape' && effectiveCameraFullscreen) {
        handleStopPresenterLiveCam();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToRound(activeFinanzasSessionIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToRound(activeFinanzasSessionIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFinanzasSessionIndex, activeSessionsOnly, effectiveCameraFullscreen]);

  // 🎛️ Helper to render the channels & broadcast controls menu window (strictly matching z.png & image.png)
  const renderChannelsOverlay = (session?: any) => {
    const sId = session?.id || 'fashion-overlay';
    // 🚫 Durante el tiempo de votación final de 10 minutos (captura z.png), NO abrir la ventana de menú de canales (captura image.png)
    if (session?.id && isSessionInVotingPhase(session.id)) return null;
    // 🚫 Solo en la ventana en grande del participante (image.png), NO abrir la ventana de canales (z.png)
    if (enlargedWindowUser) return null;
    const isTargetOverlay = (
      activeChannelsMenuSessionId === sId ||
      (session?.id && activeChannelsMenuSessionId === session.id) ||
      activeChannelsMenuSessionId === 'fashion-menu' ||
      activeChannelsMenuSessionId === 'fashion-overlay' ||
      activeChannelsMenuSessionId === 'multimedia-channel-menu'
    );
    if (!isTargetOverlay) return null;
    const presenter = session ? getSessionPresenter(session, activeFinanzasSessionIndex) : { id: 'user-fashion', name: 'Canal ' + getChannelCleanName(currentChannel), avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' };
    const overlayRoundRef = (session && getFinanzasRoundRef) ? getFinanzasRoundRef(session) : (session?.reference || 'REF: 1');
    return (
      <div 
        className="absolute top-0 inset-x-0 z-[170] p-2.5 sm:p-3 pointer-events-auto animate-slide-down-tiktok"
        onMouseEnter={() => {
          handleMouseEnterRonda(session?.id || 'fashion-overlay');
        }}
        onMouseLeave={handleMouseLeaveRonda}
        onClick={(e) => e.stopPropagation()}
        id={`embedded-channels-menu-overlay-${sId}`}
      >
        {/* Subtle top indicator bar */}
        <div className="w-14 h-1 bg-[#dfb8c8] rounded-full mx-auto mb-1.5 opacity-90" />

        <div 
          className="w-full bg-[#fdf8fa]/98 backdrop-blur-xl text-[#1a1216] p-3.5 sm:p-4 rounded-[28px] border-[1.5px] border-[#e6c3d0] shadow-[0_20px_55px_rgba(190,115,148,0.28)] flex flex-col gap-3 select-none"
          onMouseEnter={() => handleMouseEnterRonda(session?.id || 'fashion-overlay')}
          onMouseLeave={handleMouseLeaveRonda}
        >
          {/* Top Row: Volver and centered current channel badge */}
          <div className="relative flex items-center justify-center w-full min-h-[32px]">
            <button
              type="button"
              onClick={() => {
                setActiveChannelsMenuSessionId(null);
                if (onNavigateToTab) {
                  onNavigateToTab('menu');
                }
                window.dispatchEvent(new CustomEvent('navigate-to-tab', { detail: 'menu' }));
              }}
              className="custom-bg absolute left-0 flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-b from-[#f4e1e9] to-[#e9ced9] hover:brightness-105 text-[#b80c57] text-xs font-extrabold rounded-full transition cursor-pointer border border-[#c9a3b2] active:scale-95 shadow-2xs shrink-0"
              title="Volver"
              id="btn-channels-menu-volver"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#c8105f] stroke-[2.75]" />
              <span className="font-extrabold">Volver</span>
            </button>

            <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#fcf7f9] border border-[#d6b7c3] text-[11px] font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#e91e78] animate-pulse" />
              <span className="text-[#1a1216] font-semibold">Canal:</span>
              <span className="text-[#d81b60] font-extrabold">{getChannelCleanName(currentChannel)}</span>
            </div>
          </div>

          {/* Controls Row: Regalos (Izquierda), + En Grande (Centro), Ranking (Derecha) */}
          <div className="flex items-center justify-between gap-3 sm:gap-4 pt-1 pb-0.5 text-center w-full max-w-md mx-auto min-w-0">
            {/* Botón Izquierda: Regalos */}
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('open-ranking-tab', { detail: { tab: 'regalos' } }));
                if (onOpenRanking) {
                  (onOpenRanking as any)('regalos');
                }
              }}
              className="custom-bg flex-1 py-2.5 px-2 bg-[#fcf7f9] hover:bg-[#f7eaf0] text-[#1a1216] border-[1.2px] border-[#cbb0ba] hover:border-[#e91e78]/60 rounded-[22px] flex flex-col items-center justify-center gap-1 transition cursor-pointer font-bold min-w-0 h-[62px] sm:h-[68px] active:scale-95 shadow-2xs group"
              title="Centro de Regalos · Fashion Finances"
              id="btn-live-regalos-feed"
            >
              <Gift className="w-5 h-5 sm:w-6 sm:h-6 text-[#e91e78] group-hover:scale-110 transition-transform shrink-0" />
              <span className="truncate w-full text-[11px] sm:text-xs font-extrabold tracking-tight text-[#1a1216]">Regalos</span>
            </button>

            {/* Botón Centro: + En Grande */}
            <button
              type="button"
              onClick={() => {
                setActiveChannelsMenuSessionId(null);
                if (onOpenCreationModal) {
                  onOpenCreationModal();
                } else if (onOpenStreamOptions) {
                  onOpenStreamOptions();
                } else {
                  window.dispatchEvent(new CustomEvent('open-creation-type-modal'));
                }
              }}
              className="custom-bg w-14 h-14 sm:w-16 sm:h-16 rounded-[22px] bg-gradient-to-br from-[#ff3b93] via-[#e91e78] to-[#d01368] hover:brightness-110 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(233,30,120,0.42)] active:scale-95 border-2 border-white/95 hover:scale-105 transition-all shrink-0 cursor-pointer group"
              title="Nuevo contenido: Historia, Reel o Directo (+)"
              id="btn-live-center-plus-feed"
            >
              <Plus className="w-8 h-8 sm:w-9 sm:h-9 text-white stroke-[3] group-hover:rotate-90 transition-transform duration-300" />
            </button>

            {/* Botón Derecha: Ranking */}
            <button
              type="button"
              onClick={() => {
                if (onOpenRanking) {
                  onOpenRanking();
                } else if (onNavigateToTab) {
                  onNavigateToTab('home');
                }
              }}
              className="custom-bg flex-1 py-2.5 px-2 bg-[#fcf7f9] hover:bg-[#f7eaf0] text-[#1a1216] border-[1.2px] border-[#cbb0ba] hover:border-[#eab308]/70 rounded-[22px] flex flex-col items-center justify-center gap-1 transition cursor-pointer font-bold min-w-0 h-[62px] sm:h-[68px] active:scale-95 shadow-2xs group"
              title="Ranking"
              id="btn-live-ranking-feed"
            >
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#eab308] group-hover:scale-110 transition-transform shrink-0" />
              <span className="truncate w-full text-[11px] sm:text-xs font-extrabold tracking-tight text-[#1a1216]">Ranking</span>
            </button>
          </div>

          {/* Bottom Row: Live Channels */}
          <div className="pt-2.5 border-t border-[#e8ced9] w-full">
            <div className="flex items-center justify-between px-1 mb-2.5">
              <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#1a1216] flex items-center gap-1.5">
                <span>📺</span> CANALES EN DIRECTO
              </span>
              <span className="text-[10px] sm:text-[11px] bg-[#e91e78] text-white font-bold px-3.5 py-0.5 rounded-full shadow-xs">
                {getChannelCleanName(currentChannel)}
              </span>
            </div>

            {/* Slider horizontal de canales en directo con flechas */}
            <div className="flex items-center gap-1.5 w-full pb-2.5 mb-1.5 select-none">
              <button
                type="button"
                onClick={() => {
                  liveChannelsSliderRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
                }}
                aria-label="Desplazar canales a la izquierda"
                className="custom-bg shrink-0 w-8 h-8 rounded-full bg-[#fcf8fa] hover:bg-[#f5e6ed] text-[#d81b60] border border-[#d6b7c3] shadow-xs flex items-center justify-center transition-all active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.75]" />
              </button>

              <div
                ref={liveChannelsSliderRef}
                className="flex-1 min-w-0 overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-2 px-0.5 py-0.5"
              >
                {[
                  { id: 'Atelier', label: 'Atelier', liveId: 'atelier' },
                  { id: 'Haute Couture', label: 'Haute Couture', liveId: 'haute_couture' },
                  { id: 'Streetwear & Urban', label: 'Streetwear & Urban', liveId: 'streetwear' },
                  { id: 'Fashion Model', label: 'Fashion Model', liveId: 'fashion_model' },
                  { id: 'Runway Model', label: 'Runway Model', liveId: 'runway_model' },
                  { id: 'Catalog Model', label: 'Catalog Model', liveId: 'catalog_model' },
                  { id: 'Commercial Model', label: 'Commercial Model', liveId: 'commercial_model' },
                  { id: 'Plus Size Model', label: 'Plus Size Model', liveId: 'plus_size_model' },
                  { id: 'Petite Model', label: 'Petite Model', liveId: 'petite_model' },
                  { id: 'Lingerie Model', label: 'Lingerie Model', liveId: 'lingerie_model' },
                  { id: 'Swimsuit Model', label: 'Swimsuit Model', liveId: 'swimsuit_model' },
                  { id: 'Fitness Model', label: 'Fitness Model', liveId: 'fitness_model' },
                  { id: 'Parts Model', label: 'Parts Model', liveId: 'parts_model' },
                  { id: 'Mature Model', label: 'Mature Model', liveId: 'mature_model' },
                  { id: 'Real People Model', label: 'Real People Model', liveId: 'real_people_models' }
                ].map(cat => {
                  const isActive = (currentChannel || 'Finanzas') === cat.id;
                  return (
                    <button
                      key={`pill-cat-${cat.id}`}
                      type="button"
                      onClick={() => {
                        setActiveChannelsMenuSessionId(null);
                        if (onSelectLiveChannel) {
                          onSelectLiveChannel(cat.liveId, cat.label);
                          return;
                        }
                        setCurrentChannel(cat.id);
                        setSessionSelectedPresenterMap({});
                        setSessionExpositionTimerMap(prev => ({ ...prev, [session?.id || 'default']: 300 }));
                        if (onCategoryFilterChange) {
                          onCategoryFilterChange(cat.id);
                        }
                      }}
                      className={`custom-bg shrink-0 px-4 py-1.5 rounded-full text-[11.5px] sm:text-xs font-extrabold tracking-tight whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                        isActive
                          ? 'bg-[#ecd0dc] text-[#6b143b] border-[2px] border-[#e91e78] shadow-xs'
                          : 'bg-[#f7eef2] hover:bg-[#f2e2ea] text-[#1a1216] border border-[#cbb0ba] shadow-2xs'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  liveChannelsSliderRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
                }}
                aria-label="Desplazar canales a la derecha"
                className="custom-bg shrink-0 w-8 h-8 rounded-full bg-[#fcf8fa] hover:bg-[#f5e6ed] text-[#d81b60] border border-[#d6b7c3] shadow-xs flex items-center justify-center transition-all active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.75]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 w-full max-h-[40vh] overflow-y-auto p-2.5 rounded-[24px] bg-[#fbf7f9] border border-[#dfc3ce] shadow-2xs scrollbar-none">
              {CHANNELS_LIST.map(cat => {
                const isActive = (currentChannel || 'Finanzas') === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      try {
                        localStorage.setItem('last_selected_multimedia_channel', cat.id);
                      } catch (_) {}
                      setCurrentChannel(cat.id);
                      setActiveChannelVideoIdx(0);
                      setSessionSelectedPresenterMap({});
                      setSessionExpositionTimerMap(prev => ({ ...prev, [session?.id || 'default']: 300 }));
                      setActiveChannelsMenuSessionId(null);
                      if (feedContainerRef.current) {
                        feedContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                      if (onCategoryFilterChange) {
                        onCategoryFilterChange(cat.id);
                      }
                      if (cat.id !== 'Finanzas') {
                        window.dispatchEvent(new CustomEvent('change_multimedia_channel', {
                          detail: { channel: cat.id, autoPlay: true }
                        }));
                      }
                    }}
                    className={`custom-bg py-2.5 px-3 rounded-full text-[11.5px] sm:text-xs transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 ${
                      isActive 
                        ? 'bg-gradient-to-r from-[#edd0dc] to-[#e4bccd] text-[#6b143b] font-black border-[2px] border-[#e91e78] shadow-[0_2px_10px_rgba(233,30,120,0.2)]' 
                        : 'bg-[#fdfafd] hover:bg-[#f7eaf0] text-[#1a1216] font-extrabold border border-[#cbb0ba] shadow-2xs'
                    }`}
                    id={`finanzas-feed-channel-btn-${cat.id}`}
                  >
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 🎬 Renderizador de Pantalla Individual para cada Vídeo de Canal (Fashion, Runway, BackStage, etc.)
  // Cada vídeo se visualiza en una pantalla independiente (separadas por 3cm idéntico a las rondas de image.png)
  const renderSingleMultimediaVideoScreen = (
    currentVid: ChannelUploadedVideoItem,
    vidIdx: number,
    videos: ChannelUploadedVideoItem[]
  ) => {
    const isCardActive = vidIdx === activeChannelVideoIdx;
    const likesData = channelVideoLikesMap[currentVid.id] || { count: currentVid.likes || 120, userLiked: Boolean(currentVid.isLiked) };
    const commentsList = channelVideoCommentsMap[currentVid.id] || currentVid.comments || [];
    const isFollowed = channelFollowedCreatorsMap[currentVid.username] || currentVid.isLiked;
    const isCardCommentsOpen = channelVideoCommentsOpen && (activeCommentsVideoId === currentVid.id || (!activeCommentsVideoId && isCardActive));
    const isCardHeartHovered = hoveredHeartVideoId === currentVid.id;
    const isCardActionsHovered = hoveredActionsVideoId === currentVid.id || (isChannelActionsHovered && isCardActive);
    const isCardVolumeHovered = hoveredVolumeVideoId === currentVid.id || (isChannelVolumeHovered && isCardActive);
    const cardProgress = channelVideosProgressMap[currentVid.id] ?? (isCardActive ? channelVideoProgress : 0);
    const isCardPaused = userPausedVideosMap[currentVid.id] ?? (isCardActive ? isUserPaused : false);
    const overlayId = `fashion-overlay-${currentVid.id}`;

    return (
      <div
        key={`multimedia-feed-card-${currentVid.id}`}
        id={`tiktok-round-card-multimedia-${currentVid.id}`}
        className="snap-center snap-always shrink-0 flex items-center justify-center w-full max-w-full sm:max-w-[500px] my-0 py-1 sm:py-2 relative px-0 sm:px-2 overflow-x-hidden min-h-[calc(660px+4cm)] max-h-[calc(680px+4cm)]"
        style={{ minHeight: 'calc(660px + 4cm)', maxHeight: 'calc(680px + 4cm)' }}
      >
        {/* 📦 Relative anchor for the channel card and its external navigator - 4cm más larga */}
        <div 
          className="relative flex items-center justify-center w-full max-w-[440px] sm:max-w-[450px] md:max-w-[460px] overflow-x-hidden lg:overflow-x-visible h-[calc(660px+4cm)] sm:h-[calc(680px+4cm)] max-h-[calc(680px+4cm)]"
          style={{ height: 'calc(680px + 4cm)', maxHeight: 'calc(680px + 4cm)', minHeight: 'calc(660px + 4cm)' }}
        >
          {/* 📱 Smartphone video frame container styled matching z.png & image.png - 4cm más larga sin tocar ancho */}
          <div
            ref={(el) => {
              if (isCardActive) {
                channelVideoCardRef.current = el;
              }
            }}
            onMouseEnter={() => {
              const el = videoRefsMap.current[currentVid.id];
              if (el && el.muted && isCardActive) {
                el.muted = false;
                el.volume = Math.max(0.1, (channelVideoVolume || 88) / 100);
                setIsChannelVideoAudioMuted(false);
              }
            }}
            onClick={() => {
              if (activeChannelVideoIdx !== vidIdx) {
                setActiveChannelVideoIdx(vidIdx);
              }
              const el = videoRefsMap.current[currentVid.id];
              if (el && el.muted) {
                el.muted = false;
                el.volume = Math.max(0.1, (channelVideoVolume || 88) / 100);
                setIsChannelVideoAudioMuted(false);
              }
            }}
            onWheel={(e) => {
              const target = e.target as HTMLElement | null;
              if (target?.closest('[id^="channel-video-comments-drawer-"]')) return;
              const now = Date.now();
              if (now - lastChannelWheelTimeRef.current < 280) return;
              if (Math.abs(e.deltaY) > 15) {
                lastChannelWheelTimeRef.current = now;
                if (e.deltaY > 0) {
                  handleNextChannelVideo();
                } else {
                  handlePrevChannelVideo();
                }
              }
            }}
            className="w-full max-w-[440px] sm:max-w-[450px] md:max-w-[460px] h-[calc(660px+4cm)] sm:h-[calc(680px+4cm)] max-h-[calc(680px+4cm)] bg-[#070b14] border-0 rounded-none shadow-xl overflow-hidden relative flex flex-col justify-between box-border select-none"
            style={{ height: 'calc(680px + 4cm)', maxHeight: 'calc(680px + 4cm)', minHeight: 'calc(660px + 4cm)' }}
            id={`multimedia-video-feed-card-${currentVid.id}`}
          >
            {/* 📱 Subtle top speaker notch */}
            <div className="w-16 h-1 bg-white/30 rounded-full mx-auto mt-1.5 mb-0.5 opacity-70 shrink-0 pointer-events-none z-40" />

            {/* 🎛️ SENSOR DEL MARGEN SUPERIOR DEL CANAL (Despliega las opciones de los canales de la captura z.png al pasar el puntero) */}
            <div 
              className="absolute top-0 inset-x-0 h-24 sm:h-28 z-40 pointer-events-auto cursor-pointer flex justify-center items-start pt-2 group/top-margin-sensor select-none"
              id={`multimedia-top-margin-hover-sensor-${currentVid.id}`}
              onMouseEnter={() => handleMouseEnterRonda(overlayId)}
              onMouseLeave={handleMouseLeaveRonda}
              onClick={(e) => {
                e.stopPropagation();
                setActiveChannelsMenuSessionId(prev => prev === overlayId ? null : overlayId);
              }}
              title="Pasa el puntero por la parte superior para desplegar las opciones de los canales"
            >
              {/* Subtle top indicator bar */}
              <div className="w-16 sm:w-20 h-1.5 bg-white/40 group-hover/top-margin-sensor:bg-white/80 group-hover/top-margin-sensor:scale-105 rounded-full transition-all duration-300 pointer-events-none opacity-80" />
            </div>

            {/* 🎛️ EMBEDDED BROADCAST CONTROL & CHANNELS OVERLAY MENU (Strictly matching image.png & z.png) */}
            {renderChannelsOverlay({ id: overlayId })}

            {/* 📡 MODAL OPCIONES DE STREAM DENTRO DE LA PANTALLA DEL TELÉFONO */}
            {showStreamOptionsModal && isCardActive && renderStreamOptionsContent && (
              <div 
                className="absolute inset-0 z-[250] w-full h-full pointer-events-auto rounded-none overflow-hidden bg-white text-slate-900 flex flex-col shadow-2xl animate-fade-in"
                onClick={(e) => e.stopPropagation()}
                id={`phone-stream-options-multimedia-${currentVid.id}`}
              >
                {renderStreamOptionsContent()}
              </div>
            )}

            {/* 🔴 PANTALLA EN DIRECTO: MI CÁMARA OCUPANDO TODO EL CANAL (captura image.png) */}
            {(isUserRetransmitting || isUserLiveStreamingWithCamera) && isCardActive && (
              renderUserLiveCameraStage()
            )}

            {/* 📹 Main Fullscreen Vertical Video Element */}
            <div
              className="absolute inset-0 w-full h-full cursor-pointer overflow-hidden bg-black flex items-center justify-center select-none"
              onClick={(e) => {
                e.stopPropagation();
                if (activeChannelVideoIdx !== vidIdx) {
                  setActiveChannelVideoIdx(vidIdx);
                }
                const el = videoRefsMap.current[currentVid.id] || channelVideoRef.current;
                if (el) {
                  if (el.paused || isCardPaused) {
                    el.muted = isChannelVideoAudioMuted || channelVideoVolume === 0;
                    el.volume = isChannelVideoAudioMuted ? 0 : Math.max(0.1, (channelVideoVolume || 88) / 100);
                    el.play().catch(() => {});
                    setUserPausedVideosMap(prev => ({ ...prev, [currentVid.id]: false }));
                    setIsUserPaused(false);
                    if (isCardActive) setIsChannelVideoPlaying(true);
                  } else {
                    el.pause();
                    setUserPausedVideosMap(prev => ({ ...prev, [currentVid.id]: true }));
                    setIsUserPaused(true);
                    if (isCardActive) setIsChannelVideoPlaying(false);
                  }
                }
              }}
              title="Haz clic encima del vídeo para pausar o reproducir"
              id={`multimedia-channel-video-container-${currentVid.id}`}
            >
              <video
                ref={(el) => {
                  if (el) {
                    videoRefsMap.current[currentVid.id] = el;
                    if (isCardActive) {
                      channelVideoRef.current = el;
                    }
                  }
                }}
                src={currentVid.videoUrl}
                autoPlay={isCardActive}
                loop
                playsInline
                muted={isChannelVideoAudioMuted || !isCardActive}
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeChannelVideoIdx !== vidIdx) {
                    setActiveChannelVideoIdx(vidIdx);
                  }
                  const el = videoRefsMap.current[currentVid.id] || channelVideoRef.current;
                  if (el) {
                    if (el.paused || isCardPaused) {
                      el.muted = isChannelVideoAudioMuted || channelVideoVolume === 0;
                      el.volume = isChannelVideoAudioMuted ? 0 : Math.max(0.1, (channelVideoVolume || 88) / 100);
                      el.play().catch(() => {});
                      setUserPausedVideosMap(prev => ({ ...prev, [currentVid.id]: false }));
                      setIsUserPaused(false);
                      if (isCardActive) setIsChannelVideoPlaying(true);
                    } else {
                      el.pause();
                      setUserPausedVideosMap(prev => ({ ...prev, [currentVid.id]: true }));
                      setIsUserPaused(true);
                      if (isCardActive) setIsChannelVideoPlaying(false);
                    }
                  }
                }}
                onPlay={() => {
                  if (isCardActive) setIsChannelVideoPlaying(true);
                }}
                onTimeUpdate={() => {
                  const el = videoRefsMap.current[currentVid.id];
                  if (el) {
                    const cur = el.currentTime;
                    const dur = el.duration || 1;
                    const prog = (cur / dur) * 100;
                    setChannelVideosProgressMap(prev => ({ ...prev, [currentVid.id]: prog }));
                    if (isCardActive) {
                      setChannelVideoProgress(prog);
                    }
                  }
                }}
                className="w-full h-full object-cover select-none cursor-pointer"
              />

              {/* ⏸️ ICONO DE PLAY EN EL CENTRO DE LA PANTALLA CUANDO ESTÁ EN PAUSA */}
              {isCardPaused && (
                <div 
                  className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px] z-30 transition-all duration-300 animate-fade-in cursor-pointer select-none"
                  onClick={(e) => {
                    e.stopPropagation();
                    const el = videoRefsMap.current[currentVid.id] || channelVideoRef.current;
                    if (el) {
                      el.muted = isChannelVideoAudioMuted || channelVideoVolume === 0;
                      el.volume = isChannelVideoAudioMuted ? 0 : Math.max(0.1, (channelVideoVolume || 88) / 100);
                      el.play().catch(() => {});
                      setUserPausedVideosMap(prev => ({ ...prev, [currentVid.id]: false }));
                      setIsUserPaused(false);
                      if (isCardActive) setIsChannelVideoPlaying(true);
                    }
                  }}
                  title="Haz clic para reanudar el vídeo"
                  id={`multimedia-channel-paused-play-overlay-${currentVid.id}`}
                >
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black/65 backdrop-blur-md flex items-center justify-center border-2 border-white/90 shadow-[0_0_35px_rgba(255,255,255,0.4),0_15px_35px_rgba(0,0,0,0.85)] hover:scale-110 active:scale-95 transition-all duration-200 group">
                    <Play className="w-10 h-10 sm:w-12 sm:h-12 fill-white text-white translate-x-1 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] group-hover:scale-105 transition-transform" />
                  </div>
                </div>
              )}

              {/* Top & Bottom dark subtle gradients for readability */}
              <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none z-10" />
              <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none z-10" />
            </div>

            {/* 🔝 CABECERA SUPERIOR: CANAL Y BOTONES DE ACCIÓN (Matching image.png - Hover abre opciones de canales z.png) */}
            <div 
              className="relative z-30 w-full pt-2 pb-1.5 px-3 flex items-center justify-between gap-1.5 select-none pointer-events-auto"
              onMouseEnter={() => handleMouseEnterRonda(overlayId)}
              onMouseLeave={handleMouseLeaveRonda}
            >
              {/* Channel Selector Pill Button (Clicking opens channels menu overlay from image.png) */}
              <button
                type="button"
                onMouseEnter={() => handleMouseEnterRonda(overlayId)}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveChannelsMenuSessionId(overlayId);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0B0F19]/90 hover:bg-[#181d2a] border border-rose-500/70 text-white shadow-lg active:scale-95 transition cursor-pointer backdrop-blur-md"
                title="Cambiar de canal en directo (captura image.png y z.png)"
                id={`btn-open-channels-menu-multimedia-${currentVid.id}`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                <span className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                  {activeSubTab === 'amigos' ? 'Canal: Amigos 👥' : `Canal: ${getChannelCleanName(currentChannel)}`}
                </span>
                <span className="text-[9px] text-rose-400">▼</span>
              </button>

              {/* Badge de número de pantalla / vídeo */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white font-mono text-[9px] font-bold">
                <span className="text-rose-400">PANTALLA</span>
                <span className="text-white font-black">{vidIdx + 1}/{videos.length}</span>
              </div>
            </div>

            {/* 🔊 ZONA SENSIBLE AL RATÓN EN LA PARTE IZQUIERDA DEL CANAL Y BARRA DE VOLUMEN (MÁS FINA Y LARGA) */}
            <div 
              className="absolute left-0 top-1/2 -translate-y-1/2 h-[380px] sm:h-[460px] w-28 sm:w-36 z-30 flex items-center pl-2 sm:pl-3 group/channelvolzone pointer-events-auto select-none"
              id={`multimedia-channel-volume-zone-${currentVid.id}`}
              onMouseEnter={() => {
                setHoveredVolumeVideoId(currentVid.id);
                setIsChannelVolumeHovered(true);
              }}
              onMouseLeave={() => {
                setHoveredVolumeVideoId(null);
                if (!isDraggingChannelVolume) setIsChannelVolumeHovered(false);
              }}
              onWheel={handleChannelVolumeWheel}
            >
              {/* Cápsula de volumen vertical más fina y larga - Aparece al pasar el puntero por la izquierda */}
              <div 
                className={`flex flex-col items-center bg-[#070b14]/95 backdrop-blur-2xl border-[1.5px] border-[#00f2fe]/80 rounded-full py-2.5 px-1 sm:px-1.5 shadow-[0_0_20px_rgba(0,242,254,0.4),0_15px_40px_rgba(0,0,0,0.92)] hover:border-[#00f2fe] hover:shadow-[0_0_25px_rgba(0,242,254,0.65)] transition-all duration-300 transform select-none cursor-pointer ${
                  (isDraggingChannelVolume && isCardActive) || isCardVolumeHovered
                    ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto ring-1 ring-[#00f2fe]/40'
                    : 'opacity-0 -translate-x-3 scale-95 pointer-events-none group-hover/channelvolzone:opacity-100 group-hover/channelvolzone:translate-x-0 group-hover/channelvolzone:scale-100 group-hover/channelvolzone:pointer-events-auto'
                }`}
                onPointerDown={handleChannelVolumePointerDown}
                onPointerMove={handleChannelVolumePointerMove}
                onPointerUp={handleChannelVolumePointerUp}
                title={`Volumen: ${isChannelVideoAudioMuted ? 0 : channelVideoVolume}% (Arrastra o usa la rueda del ratón)`}
                id={`multimedia-channel-volume-bar-${currentVid.id}`}
              >
                {/* Altavoz Cian / Mute */}
                <button
                  type="button"
                  onClick={handleToggleChannelVideoMute}
                  className="p-0.5 text-[#00f2fe] hover:scale-110 active:scale-90 transition cursor-pointer"
                  title={isChannelVideoAudioMuted || channelVideoVolume === 0 ? "Activar audio" : "Silenciar audio"}
                >
                  {isChannelVideoAudioMuted || channelVideoVolume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.7)]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#00f2fe] drop-shadow-[0_0_6px_rgba(0,242,254,0.8)]" />
                  )}
                </button>

                {/* Barra vertical de volumen (Track) - Más fina (w-1.5 sm:w-2) y más larga (h-36 sm:h-44) */}
                <div 
                  data-channel-volume-track="true"
                  ref={channelVolumeTrackRef}
                  className="relative w-1.5 sm:w-2 h-36 sm:h-44 bg-[#0a1526]/95 border border-slate-700/80 rounded-full cursor-pointer overflow-hidden my-1.5 flex flex-col justify-end shadow-inner touch-none select-none"
                  title={`Volumen: ${isChannelVideoAudioMuted ? 0 : channelVideoVolume}%`}
                >
                  {/* Relleno cian/turquesa brillante desde abajo */}
                  <div 
                    className={`w-full rounded-full transition-all duration-75 ${
                      isChannelVideoAudioMuted || channelVideoVolume === 0
                        ? 'bg-rose-500/40'
                        : 'bg-gradient-to-t from-emerald-400 via-teal-300 to-[#00f2fe] shadow-[0_0_12px_rgba(0,242,254,0.9)]'
                    }`}
                    style={{ height: `${isChannelVideoAudioMuted ? 0 : channelVideoVolume}%` }}
                  />
                </div>

                {/* Porcentaje en texto: 88%, etc. */}
                <span className="text-[7.5px] sm:text-[8px] font-mono font-black text-white tracking-tighter drop-shadow-md select-none mt-0.5">
                  {isChannelVideoAudioMuted ? '0%' : `${channelVideoVolume}%`}
                </span>
              </div>
            </div>

            {/* 📱 ZONA SENSIBLE AL RATÓN EN EL LADO DERECHO DEL CANAL Y BARRA DE ACCIÓN TIKTOK (CAPTURA IMAGEN.PNG) */}
            <div 
              className="absolute right-0 top-1/2 -translate-y-1/2 h-[420px] sm:h-[500px] w-24 sm:w-32 z-30 flex items-center justify-end pr-2 sm:pr-3 group/channelactionszone pointer-events-auto select-none"
              id={`multimedia-channel-actions-zone-${currentVid.id}`}
              onMouseEnter={() => {
                setHoveredActionsVideoId(currentVid.id);
                setIsChannelActionsHovered(true);
              }}
              onMouseLeave={() => {
                setHoveredActionsVideoId(null);
                setIsChannelActionsHovered(false);
              }}
            >
              {/* Barra lateral derecha estilo TikTok - Aparece solo al pasar el puntero por el lado derecho */}
              <div 
                className={`flex flex-col items-center gap-3 transition-all duration-300 transform select-none ${
                  isCardActionsHovered || isCardHeartHovered || isCardCommentsOpen
                    ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto'
                    : 'opacity-0 translate-x-4 scale-95 pointer-events-none group-hover/channelactionszone:opacity-100 group-hover/channelactionszone:translate-x-0 group-hover/channelactionszone:scale-100 group-hover/channelactionszone:pointer-events-auto'
                }`}
                id={`multimedia-channel-actions-bar-${currentVid.id}`}
              >
                {/* Creator Avatar with follow (+) badge */}
                <div className="relative group cursor-pointer mb-1">
                  <img
                    src={currentVid.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                    alt={currentVid.name}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-white shadow-xl transition-transform group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChannelFollowedCreatorsMap(prev => ({ ...prev, [currentVid.username]: !isFollowed }));
                    }}
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full flex items-center justify-center text-white text-[10px] font-black border border-slate-900 shadow-md transition-all ${
                      isFollowed ? 'bg-emerald-500 scale-90' : 'bg-[#fe2c55] hover:scale-110 active:scale-90'
                    }`}
                    title={isFollowed ? "Siguiendo" : "Seguir a este creador"}
                  >
                    {isFollowed ? '✓' : '+'}
                  </button>
                </div>

                {/* Like / Corazón con Glosario de Emojis al pasar el puntero (captura image.png sobre z.png) */}
                <div 
                  className="flex flex-col items-center relative group/channel-heart-zone"
                  onMouseEnter={() => {
                    setHoveredHeartVideoId(currentVid.id);
                    handleChannelHeartMouseEnter();
                  }}
                  onMouseLeave={() => {
                    setHoveredHeartVideoId(null);
                    handleChannelHeartMouseLeave();
                  }}
                >
                  {/* 💖 Glosario de Emojis desplazable con el ratón al pasar el puntero por encima del corazón */}
                  <div 
                    className={`absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-[500] w-[284px] min-w-[284px] max-w-[284px] box-border bg-[#090d16]/98 backdrop-blur-2xl border border-slate-700/80 p-2.5 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.98)] ring-1 ring-white/10 select-none after:content-[''] after:absolute after:-right-4 after:inset-y-0 after:w-5 transition-all duration-200 pointer-events-auto ${
                      isCardHeartHovered
                        ? 'opacity-100 scale-100 pointer-events-auto flex flex-col'
                        : 'opacity-0 scale-95 pointer-events-none hidden group-hover/channel-heart-zone:flex group-hover/channel-heart-zone:flex-col group-hover/channel-heart-zone:opacity-100 group-hover/channel-heart-zone:scale-100 group-hover/channel-heart-zone:pointer-events-auto'
                    }`}
                    id={`tiktok-heart-hover-emoji-glossary-${currentVid.id}`}
                    onClick={(e) => e.stopPropagation()}
                    onWheel={(e) => e.stopPropagation()}
                  >
                    {/* Rejilla de emojis con desplazamiento vertical mediante rueda del ratón */}
                    <div className="grid grid-cols-6 gap-1 w-full justify-items-center max-h-[210px] overflow-y-auto overscroll-contain pr-0.5 py-0.5 scrollbar-thin">
                      {TIKTOK_HEART_HOVER_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            currentVid.isLiked = true;
                            const cur = channelVideoLikesMap[currentVid.id] || { count: currentVid.likes || 120, userLiked: false };
                            const wasLiked = cur.userLiked;
                            const updatedMap = {
                              ...channelVideoLikesMap,
                              [currentVid.id]: {
                                count: wasLiked ? cur.count : cur.count + 1,
                                userLiked: true
                              }
                            };
                            try {
                              localStorage.setItem('coll_casting_live_likes_map', JSON.stringify(updatedMap));
                              if (!wasLiked) {
                                const prevExtra = Number(localStorage.getItem('coll_casting_live_likes_extra') || '0') || 0;
                                localStorage.setItem('coll_casting_live_likes_extra', String(prevExtra + 1));
                              }
                            } catch (_) {}
                            setChannelVideoLikesMap(updatedMap);
                            upsertSyncedCastingVotes([buildParaTiVoteEntry(currentVid, wasLiked ? cur.count : cur.count + 1)]);
                            window.dispatchEvent(new Event('ranking_likes_updated'));
                            window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                              detail: { emoji, icon: emoji, pureEmoji: true, x: e.clientX, y: e.clientY }
                            }));
                            triggerContinuousRain(emoji);
                            setIsChannelHeartHovered(false);
                            setHoveredHeartVideoId(null);
                          }}
                          className="w-9 h-9 min-w-9 min-h-9 text-[22px] sm:text-[24px] flex items-center justify-center hover:scale-125 active:scale-90 hover:bg-white/15 rounded-xl transition-all transform cursor-pointer bg-transparent border-0 select-none shrink-0"
                          title={`Reaccionar con ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {/* Pie informativo de desplazamiento */}
                    <div className="mt-1.5 pt-1.5 border-t border-white/10 px-1 flex items-center justify-between text-[9px] text-slate-400 font-mono">
                      <span>Desplaza para ver más ↕</span>
                      <span className="text-[8px] text-slate-400 uppercase font-black">{TIKTOK_HEART_HOVER_EMOJIS.length} Emojis</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleChannelVideoLike(currentVid);
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 active:scale-75 cursor-pointer backdrop-blur-md ${
                      likesData.userLiked
                        ? 'bg-[#0b101d]/90 ring-2 ring-[#fe2c55] border-2 border-rose-500 shadow-[0_0_20px_rgba(254,44,85,0.85)] scale-105'
                        : 'bg-black/50 hover:bg-black/70 text-white border border-white/20'
                    }`}
                    title={likesData.userLiked ? "¡Marcado con Me Gusta!" : "Me gusta"}
                  >
                    <Heart className={`w-5 h-5 ${likesData.userLiked ? 'fill-white text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.9)] animate-heart-beat' : 'text-white'}`} />
                  </button>
                  <span className={`text-[10.5px] sm:text-xs font-black mt-1 drop-shadow-md ${likesData.userLiked ? 'text-[#fe2c55] font-black' : 'text-white'}`}>
                    {likesData.count > 999 ? `${(likesData.count / 1000).toFixed(1)}K` : likesData.count}
                  </span>
                </div>

                {/* Comentarios */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveCommentsVideoId(prev => (prev === currentVid.id && channelVideoCommentsOpen) ? null : currentVid.id);
                      setChannelVideoCommentsOpen(prev => (activeCommentsVideoId === currentVid.id ? !prev : true));
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md ${
                      isCardCommentsOpen
                        ? 'bg-rose-600 text-white ring-2 ring-rose-400'
                        : 'bg-black/50 hover:bg-black/70 text-white border border-white/20'
                    }`}
                    title="Comentarios"
                  >
                    <MessageCircle className="w-5 h-5 text-white" />
                  </button>
                  <span className="text-[10px] font-black text-white mt-1 drop-shadow-md">
                    {commentsList.length}
                  </span>
                </div>

                {/* Compartir */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShareChannelVideo(currentVid);
                    }}
                    className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 border border-white/20 text-white flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md"
                    title="Compartir enlace de vídeo"
                  >
                    <Share2 className="w-4 h-4 text-white" />
                  </button>
                  <span className="text-[10px] font-bold text-white mt-1 drop-shadow-md">
                    {channelVideoSharesMap[currentVid.id] ?? (currentVid.shares || 48)}
                  </span>
                </div>

                {/* Guardar / Bookmark */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleBookmarkChannelVideo(currentVid);
                    }}
                    className={`w-10 h-10 rounded-full border text-white flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer backdrop-blur-md ${
                      (channelVideoFavoritesMap[currentVid.id]?.userFavorited ?? Boolean(currentVid.isFavorited))
                        ? 'bg-amber-500/30 border-amber-400 text-amber-400 shadow-amber-500/30'
                        : 'bg-black/50 hover:bg-black/70 border-white/20'
                    }`}
                    title="Guardar vídeo"
                    id={`btn-bookmark-channel-video-${currentVid.id}`}
                  >
                    <Bookmark className={`w-4 h-4 ${(channelVideoFavoritesMap[currentVid.id]?.userFavorited ?? Boolean(currentVid.isFavorited)) ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
                  </button>
                  <span className="text-[10px] font-bold text-white mt-1 drop-shadow-md">
                    {channelVideoFavoritesMap[currentVid.id]?.count ?? (currentVid.favorites || 112)}
                  </span>
                </div>

                {/* Spinning Music Disc -> Ficha del Sonido */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSoundSheetVideo(currentVid);
                  }}
                  className="custom-bg w-9 h-9 rounded-full bg-black/80 hover:bg-black border-2 border-slate-700/80 hover:border-[#fe2c55] p-1 flex items-center justify-center shadow-xl animate-spin duration-[4000ms] pointer-events-auto cursor-pointer transition hover:scale-110 active:scale-95 mt-1"
                  title="Ver ficha del sonido y otros vídeos con esta música"
                  aria-label="Ver ficha del sonido"
                  id={`btn-sound-sheet-${currentVid.id}`}
                >
                  <Music className="w-4 h-4 text-[#fe2c55]" />
                </button>
              </div>
            </div>

            {/* 📝 PANEL DE INFORMACIÓN INFERIOR DEL VÍDEO (Datos del Creador y Descripción - Oculto si la ventana de comentarios está abierta) */}
            <div className={`relative z-20 w-full mt-auto p-3 sm:p-4 text-white select-none pointer-events-auto pr-16 ${isCardCommentsOpen ? 'hidden' : ''}`}>
              {/* Creator username & verification badge - clickable to open profile */}
              <div className="flex items-center gap-1.5 mb-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const lookupKey = currentVid.username || currentVid.name || 'adrianalima_w1';
                    if (onGoToModelProfile) {
                      onGoToModelProfile(lookupKey);
                    }
                    try {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } catch {}
                  }}
                  title={`Ver perfil de ${currentVid.name || `@${currentVid.username}`}`}
                  className="text-xs sm:text-[13px] font-black text-white hover:text-pink-300 tracking-tight drop-shadow-md flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-left hover:underline transition"
                >
                  <span>@{currentVid.username}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#20d5ec] fill-[#20d5ec]/20 shrink-0" />
                </button>
              </div>

              {/* Video Caption & Hashtags */}
              <p className="text-[11px] sm:text-xs text-slate-100 font-medium leading-relaxed drop-shadow-md line-clamp-3 mb-1 text-left">
                {renderCaptionWithHashtags(
                  translatedVideosMap[currentVid.id] 
                    ? getEnglishTranslation(currentVid.description, currentVid.id) 
                    : currentVid.description,
                  (tag) => {
                    if (onOpenHashtag) {
                      onOpenHashtag(tag);
                    } else {
                      window.dispatchEvent(new CustomEvent('open_hashtag', { detail: { tag } }));
                    }
                  }
                )}
              </p>

              {/* 🌐 Traductor a Inglés (solicitado sobre captura z.png) */}
              <div className="flex items-center gap-2 mb-1 select-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleVideoTranslation(currentVid.id);
                  }}
                  className={`inline-flex items-center gap-1.5 text-[9.5px] sm:text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm transition-all active:scale-95 cursor-pointer backdrop-blur-md ${
                    translatedVideosMap[currentVid.id]
                      ? 'text-white bg-rose-600/70 border-rose-400 hover:bg-rose-600/90'
                      : 'text-rose-300 hover:text-white bg-black/50 hover:bg-black/70 border-rose-500/40 hover:border-rose-400'
                  }`}
                  title={translatedVideosMap[currentVid.id] ? "Ver texto original (Español)" : "Traducir descripción a inglés"}
                  id={`btn-translate-caption-${currentVid.id}`}
                >
                  <Globe className="w-3 h-3 text-rose-400" />
                  <span>{translatedVideosMap[currentVid.id] ? 'Ver original (Español)' : 'Traducir a Inglés'}</span>
                </button>
              </div>
            </div>

            {/* 🔴 Horizontal Progress scrubber line at bottom */}
            <div className="w-full bg-white/20 h-1 overflow-hidden relative z-30 shrink-0 cursor-pointer">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-[#fe2c55] transition-all duration-150"
                style={{ width: `${Math.min(100, Math.max(0, cardProgress))}%` }}
              />
            </div>

            {/* 🔗 Ventana Compartir Vídeo dentro de la pantalla del teléfono */}
            <VideoShareModal
              embedded={true}
              isOpen={Boolean(shareModalVideo && shareModalVideo.id === currentVid.id)}
              video={shareModalVideo}
              onClose={() => setShareModalVideo(null)}
              onShared={(platform) => {
                if (shareModalVideo) {
                  handleConfirmShareChannelVideo(shareModalVideo, platform);
                }
              }}
            />

            {/* 💬 Slide-up Comments Drawer */}
            {isCardCommentsOpen && (
              <div
                className={`absolute inset-x-0 bottom-0 z-[180] bg-white/98 backdrop-blur-md rounded-t-3xl border-t-2 border-pink-200/90 shadow-[0_-18px_48px_rgba(15,23,42,0.38)] flex flex-col p-3.5 sm:p-4 text-slate-900 animate-slide-up-tiktok pointer-events-auto select-text cursor-auto transition-all duration-300 ${
                  showChannelVideoEmojiPicker
                    ? 'min-h-[370px] max-h-[78%]'
                    : commentsList.length === 0
                    ? 'min-h-[240px] max-h-[38%] sm:max-h-[260px]'
                    : commentsList.length === 1
                    ? 'min-h-[270px] max-h-[44%] sm:max-h-[300px]'
                    : commentsList.length === 2
                    ? 'min-h-[310px] max-h-[54%] sm:max-h-[360px]'
                    : commentsList.length === 3
                    ? 'min-h-[350px] max-h-[62%] sm:max-h-[420px]'
                    : 'top-1/3 max-h-[70%]'
                }`}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                id={`channel-video-comments-drawer-${currentVid.id}`}
              >
                {/* Header con título COMENTARIOS y botón cerrar */}
                <div className="flex items-center justify-between pb-2 border-b border-pink-100 shrink-0">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#ff2d85]" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                      COMENTARIOS ({commentsList.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChannelVideoCommentsOpen(false);
                      setActiveCommentsVideoId(null);
                      setChannelVideoReplyingTo(null);
                      setShowChannelVideoEmojiPicker(false);
                    }}
                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-pink-50 text-slate-600 hover:text-[#ff2d85] flex items-center justify-center transition cursor-pointer active:scale-95"
                    title="Cerrar comentarios"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                {/* List of comments - Ocupa solo el espacio necesario */}
                <div
                  ref={channelVideoCommentsListRef}
                  className="flex-1 overflow-y-auto py-2.5 scrollbar-thin scrollbar-thumb-slate-300 pr-1 flex flex-col select-text min-h-0"
                >
                  {commentsList.length === 0 ? (
                    <div className="text-center py-4 text-slate-400 text-xs my-auto">
                      Sé el primero en comentar este vídeo de {getChannelCleanName(currentChannel)}.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {commentsList.map((c: any) => (
                        <div key={c.id} className="flex items-start gap-2.5 text-left group/comment-item">
                          <img
                            src={c.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100'}
                            alt={c.user}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-pink-200 shadow-2xs mt-0.5"
                          />
                          <div className="flex-1 min-w-0 bg-[#fff9fb] hover:bg-[#fff2f7] p-2.5 rounded-2xl border border-pink-100/90 shadow-3xs transition">
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <span className="text-[11px] font-black text-[#ff2d85] truncate">{c.user}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[9px] text-slate-400 font-mono">{c.date}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteChannelVideoComment(currentVid.id, c.id, commentsList);
                                  }}
                                  className="text-slate-400 hover:text-[#ff2d85] p-0.5 rounded transition cursor-pointer"
                                  title="Eliminar comentario"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            {c.replyTo && (
                              <div className="text-[9.5px] text-slate-500 font-semibold mb-0.5 flex items-center gap-1">
                                <span>↩️</span>
                                <span>En respuesta a <span className="text-[#ff2d85] font-bold">@{c.replyTo}</span></span>
                              </div>
                            )}
                            <p className="text-[11.5px] text-slate-800 break-words leading-snug font-medium">{c.text}</p>
                            
                            <div className="mt-1 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setChannelVideoReplyingTo({ id: c.id, user: c.user });
                                  requestAnimationFrame(() => channelVideoCommentInputRef.current?.focus());
                                }}
                                className="text-[10px] text-slate-500 hover:text-[#ff2d85] font-bold flex items-center gap-1 transition cursor-pointer"
                                title={`Responder a @${c.user}`}
                              >
                                <span>↩ Responder</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {channelVideoReplyingTo && (
                  <div className="flex items-center justify-between bg-[#fff0f6] px-3 py-1.5 rounded-xl border border-pink-200 text-[10.5px] text-[#be185d] font-semibold mb-2 shrink-0">
                    <span className="truncate">Respondiendo a <strong>@{channelVideoReplyingTo.user}</strong></span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setChannelVideoReplyingTo(null);
                        channelVideoCommentInputRef.current?.focus();
                      }}
                      className="text-[#ff2d85] hover:text-[#9d174d] text-xs font-bold p-0.5 cursor-pointer"
                      title="Cancelar respuesta"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleAddChannelVideoComment(currentVid);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="pt-2.5 border-t border-pink-100/90 flex items-center gap-2 shrink-0 relative"
                >
                  {/* Contenedor principal unificado para introducir texto con diseño elegante en rosa */}
                  <div
                    onClick={() => channelVideoCommentInputRef.current?.focus()}
                    className="flex-1 flex items-center gap-2 bg-[#fff5f9] hover:bg-white focus-within:bg-white rounded-full pl-1.5 pr-1.5 py-1.5 border-[1.5px] border-pink-300/90 focus-within:border-[#ff2d85] focus-within:ring-4 focus-within:ring-[#ff2d85]/15 shadow-[0_2px_12px_rgba(255,45,133,0.1)] transition-all min-w-0 cursor-text"
                  >
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowChannelVideoEmojiPicker(!showChannelVideoEmojiPicker);
                        }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition active:scale-95 cursor-pointer text-base ${
                          showChannelVideoEmojiPicker
                            ? 'bg-[#ff2d85]/15 text-[#ff2d85] ring-2 ring-[#ff2d85]/60'
                            : 'bg-white hover:bg-pink-50 border border-pink-200/80 shadow-2xs'
                        }`}
                        title={showChannelVideoEmojiPicker ? "Cerrar emojis" : "Insertar emoji"}
                      >
                        😊
                      </button>

                      {showChannelVideoEmojiPicker && (
                        <div 
                          className="absolute bottom-12 left-0 bg-white/98 backdrop-blur-xl border border-pink-200/90 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.22)] p-3 w-[275px] sm:w-[295px] z-[200] animate-scale-in text-left select-none ring-1 ring-black/5"
                          onClick={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          {/* Cabecera del contenedor de emojis */}
                          <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-pink-100">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm">✨</span>
                              <span className="text-[11px] font-black uppercase text-slate-800 tracking-wider font-sans">
                                Emojis rápidos
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowChannelVideoEmojiPicker(false)}
                              className="w-5 h-5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer text-xs font-bold"
                              title="Cerrar menú de emojis"
                            >
                              ✕
                            </button>
                          </div>

                          {/* Rejilla espaciosa y bien visible */}
                          <div className="grid grid-cols-6 gap-1.5">
                            {['❤️', '🔥', '👏', '😍', '✨', '💎', '👗', '👠', '👑', '💯', '🙌', '🎉', '🥂', '🌟', '💖', '🤩', '💃', '👍'].map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  setChannelVideoNewComment(prev => prev ? `${prev} ${em}` : em);
                                  requestAnimationFrame(() => channelVideoCommentInputRef.current?.focus());
                                }}
                                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-lg sm:text-xl rounded-xl hover:bg-pink-50 hover:scale-120 active:scale-95 transition-all cursor-pointer bg-slate-50/70 border border-slate-100 hover:border-pink-200 shadow-3xs"
                                title={`Añadir ${em} al comentario`}
                              >
                                {em}
                              </button>
                            ))}
                          </div>

                          {/* Pie con sugerencia y botón de envío directo */}
                          <div className="pt-2 mt-2 border-t border-pink-100 flex items-center justify-between gap-1">
                            <span className="text-[9.5px] text-slate-400 font-medium truncate">
                              Toca para añadir al texto
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                handleAddChannelVideoComment(currentVid, '❤️');
                                setShowChannelVideoEmojiPicker(false);
                              }}
                              className="px-2 py-0.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#ff2d85] font-bold text-[9.5px] flex items-center gap-1 transition cursor-pointer border border-pink-200/80 active:scale-95 shadow-3xs shrink-0"
                              title="Publicar ❤️ inmediatamente"
                            >
                              <span>⚡ Enviar ❤️</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <input
                      ref={channelVideoCommentInputRef}
                      type="text"
                      autoComplete="off"
                      placeholder={
                        channelVideoReplyingTo
                          ? `Responder a @${channelVideoReplyingTo.user}...`
                          : 'Escribe tu comentario...'
                      }
                      value={channelVideoNewComment}
                      onChange={(e) => setChannelVideoNewComment(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleAddChannelVideoComment(currentVid);
                        }
                      }}
                      className="flex-1 bg-transparent text-slate-900 text-xs sm:text-[13px] font-medium px-1.5 py-1 focus:outline-none placeholder:text-slate-400 min-w-0 select-text cursor-text"
                    />

                    <button
                      type="submit"
                      disabled={!channelVideoNewComment.trim()}
                      className="custom-bg w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[#e11470] via-[#ff2d85] to-[#ff5c9f] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold transition-all active:scale-95 cursor-pointer shadow-[0_4px_12px_rgba(255,45,133,0.35)] shrink-0 flex items-center justify-center"
                      title="Publicar comentario"
                    >
                      <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 translate-x-[0.5px] text-white" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {channelVideoShareToast && (
              <div className="absolute top-16 inset-x-4 z-50 bg-[#0d121f]/95 text-white px-3 py-2 rounded-xl border border-rose-500/80 shadow-2xl flex items-center justify-center gap-2 animate-fade-in text-xs font-bold pointer-events-none">
                <span>{channelVideoShareToast}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 🎬 Renderizador del Feed de Vídeos del Canal (Fashion, Runway, BackStage, etc. y Amigos)
  // Cuando activeSubTab === 'amigos', muestra exclusivamente los vídeos de los amigos de la captura z.png
  const renderMultimediaChannelVideoFeed = () => {
    let videos: ChannelUploadedVideoItem[];
    if (activeSubTab === 'amigos') {
      const allVideosPool = [
        ...channelUploadedVideos,
        ...DEFAULT_FRIENDS_PRESETS
      ];
      const seen = new Set<string>();
      const friendsList: ChannelUploadedVideoItem[] = [];
      for (const item of allVideosPool) {
        if (!item || !item.videoUrl) continue;
        const key = item.id || item.videoUrl;
        if (seen.has(key)) continue;
        if (isVideoFromFriendsPage(item)) {
          seen.add(key);
          friendsList.push(item);
        }
      }
      videos = friendsList.length > 0 ? friendsList : DEFAULT_FRIENDS_PRESETS;
    } else {
      videos = channelUploadedVideos.length > 0 ? channelUploadedVideos : DEFAULT_FASHION_PRESETS;
    }
    return videos.map((currentVid, vidIdx) => renderSingleMultimediaVideoScreen(currentVid, vidIdx, videos));
  };




  return (
    <div className="relative w-full flex flex-col items-center justify-center">
      {/* 💖 LLUVIA DE CORAZONES EN TODA LA PANTALLA */}
      {showerHearts.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden select-none">
          {showerHearts.map((heart) => (
            <div
              key={heart.id}
              className={`absolute select-none will-change-transform ${
                heart.type === 'rain' ? 'animate-heart-rain-fall' : 'animate-heart-rain-rise'
              }`}
              style={{
                left: `${heart.left}%`,
                top: heart.type === 'rain' ? '-50px' : 'auto',
                bottom: heart.type === 'rise' ? '-50px' : 'auto',
                fontSize: `${heart.size}px`,
                lineHeight: 1,
                animationDelay: `${heart.delay}s`,
                ['--dur' as any]: `${heart.duration}s`,
                ['--drift-1' as any]: `${heart.drift1}px`,
                ['--drift-2' as any]: `${heart.drift2}px`,
                ['--drift-3' as any]: `${heart.drift3}px`,
                ['--drift-4' as any]: `${heart.drift4}px`,
                ['--rot-1' as any]: `${heart.rot1}deg`,
                ['--rot-2' as any]: `${heart.rot2}deg`,
                ['--rot-3' as any]: `${heart.rot3}deg`,
                ['--rot-4' as any]: `${heart.rot4}deg`,
                filter: 'drop-shadow(0 0 16px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 28px rgba(254, 44, 85, 0.9)) brightness(1.25) contrast(1.15)',
                textShadow: '0 0 18px rgba(255, 255, 255, 0.9), 0 0 32px rgba(254, 44, 85, 0.85)',
                WebkitFontSmoothing: 'antialiased',
                transform: 'translateZ(0)',
              }}
            >
              {heart.emoji}
            </div>
          ))}
        </div>
      )}

      {/* 📱 TIKTOK VERTICAL SNAP SCROLL FEED (Desplazamiento vertical entre Rondas de Financiación como en z.png) */}
      <div
        ref={feedContainerRef}
        onScroll={handleScroll}
        onWheel={handleWheelFeed}
        onTouchStart={handleTouchStartFeed}
        onTouchEnd={handleTouchEndFeed}
        onMouseDown={handleMouseDownFeed}
        onMouseMove={handleMouseMoveFeed}
        onMouseUp={handleMouseUpFeed}
        onMouseLeave={handleMouseUpFeed}
        id="tiktok-rounds-vertical-feed"
        className="w-full max-w-full h-full max-md:min-h-[calc(100dvh-20px)] sm:h-[calc(100dvh-20px)] overflow-x-hidden overflow-y-auto md:snap-y md:snap-mandatory scroll-smooth py-0 sm:py-0.5 flex flex-col items-center select-none overscroll-contain touch-pan-y cursor-grab active:cursor-grabbing scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative gap-[3cm]"
        style={{ rowGap: '3cm' }}
      >
        {currentChannel !== 'Finanzas' || activeSubTab === 'amigos' ? (
          renderMultimediaChannelVideoFeed()
        ) : showFinanzasRecount ? (
          /* 📊 ESTADO: ESCRUTINIO Y RECUENTO DE VOTACIONES -> PERMANECE ACTIVO HASTA QUE VOTEN LOS 10/10 PARTICIPANTES */
          <div
            className="w-full max-w-[480px] h-[calc(100dvh-50px)] min-h-[580px] bg-[#fdf2f8] rounded-none sm:rounded-3xl overflow-hidden shadow-2xl relative flex flex-col z-[300] pointer-events-auto border border-pink-200"
            id="finanzas-recount-locked-screen"
            onWheel={(e) => {
              e.stopPropagation();
              const container = document.getElementById('finanzas-recount-container');
              if (container && !(e.target as HTMLElement | null)?.closest('#finanzas-recount-container')) {
                container.scrollBy({ top: e.deltaY, behavior: 'auto' });
              }
            }}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {renderFinanzasRecountContent ? (
              renderFinanzasRecountContent()
            ) : null}
          </div>
        ) : (!showFinanzasRecount && (typeof window !== 'undefined' && localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true') && (isContestPendingClose || localStorage.getItem('finanzas_contest_pending_close') === 'true' || showFinanzasResults)) ? (
          /* 🏆 ESTADO: PENDIENTE DE CERRAR CONCURSO -> MOSTRAR PÁGINA IMAGE.PNG BLOQUEADA HASTA PULSAR CERRAR CONCURSO */
          <div 
            className="w-full max-w-[480px] h-[calc(100dvh-50px)] min-h-[580px] bg-[#fff0f3] rounded-none sm:rounded-3xl overflow-hidden shadow-2xl relative flex flex-col z-[300] pointer-events-auto border border-pink-200"
            id="finanzas-results-locked-screen"
            onWheel={(e) => {
              e.stopPropagation();
              const targetEl = e.target as HTMLElement | null;
              if (targetEl?.closest('#full-project-dossier-modal')) return;
              const wrapper = document.getElementById('podium-scrollable-content-wrapper');
              if (wrapper && !targetEl?.closest('#podium-scrollable-content-wrapper')) {
                wrapper.scrollBy({ top: e.deltaY, behavior: 'auto' });
              }
            }}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {renderFinanzasResultsContent ? (
              renderFinanzasResultsContent()
            ) : null}
          </div>
        ) : (
          activeSessionsOnly
            .filter((session, idx, arr) =>
              session?.id !== 'sess-streetwear-ref-2' &&
              arr.findIndex(s => s.id === session.id || s.entryFee === session.entryFee) === idx
            )
            .map((session, index) => {
          const roundRef = getFinanzasRoundRef(session, index);
          const roundTitle = getRoundTitle(session, index);
          const feeInfo = getSessionFeeInfo(session);
          const presenter = getSessionPresenter(session, index);
          const participants = getSessionParticipants(session);
          const isUserEnrolledInThisRound = (() => {
            if (!session?.id || session.id === 'sess-streetwear-ref-2') return false;
            if (typeof window !== 'undefined') {
              const rawTarget = localStorage.getItem('finanzas_target_session_id');
              const normalizedTarget = rawTarget === 'sess-streetwear-ref-2' ? 'sess-trabajadores-1' : rawTarget;
              const isParticipatingFlag =
                localStorage.getItem('finanzas_user_participating') === 'true' ||
                localStorage.getItem('user_paid_finanzas_session') === 'true';
              if (normalizedTarget) {
                return (
                  session.id === normalizedTarget &&
                  Boolean(
                    userPaidSessions[session.id] ||
                    localStorage.getItem(`user_paid_session_${session.id}`) === 'true' ||
                    isParticipatingFlag
                  )
                );
              }
              if (userPaidSessions[session.id] || localStorage.getItem(`user_paid_session_${session.id}`) === 'true') {
                return true;
              }
              return Boolean(
                session.id === 'sess-trabajadores-1' &&
                (localStorage.getItem('user_paid_session_sess-trabajadores-1') === 'true' ||
                  localStorage.getItem('user_paid_session_sess-workers') === 'true' ||
                  isParticipatingFlag)
              );
            }
            return Boolean(userPaidSessions[session.id]);
          })();
          // Comprobar si el usuario está participando en esta ronda estrictamente (solo en la que pagó)
          const isUserParticipating = isUserEnrolledInThisRound;
          const isCurrentlyActiveRound = index === activeFinanzasSessionIndex;
          const likesData = likesMap[session.id] || { count: 43200, userLiked: false };
          const savesData = savesMap[session.id] || { count: 592, userSaved: false };
          const isCommentsOpenForThisSession = activeCommentsSessionId === session.id;
          const sessionComments = sessionCommentsMap[session.id] || INITIAL_COMMENTS_MAP['sess-trabajadores-1'] || [];
          const commentsCount = Math.max(1, (commentsCountMap[session.id] || 17) + (sessionComments.length - (INITIAL_COMMENTS_MAP[session.id]?.length || 4)));
          const sharesCount = sharesCountMap[session.id] || 726;

          // Timer calculation (5 min exposition vs 10 min voting)
          // 🛑 CADA RONDA ES ESTRICTAMENTE INDEPENDIENTE DE LA OTRA
          const isSessionInVoting = isSessionInVotingPhase(session.id);
          const currentVotingSecs = isSessionInVoting
            ? (sessionVotingTimerMap[session.id] !== undefined
                ? sessionVotingTimerMap[session.id]
                : getPersistentVotingRemainingSeconds(session.id))
            : (sessionVotingTimerMap[session.id] ?? 600);
          const vMin = Math.floor(Math.max(0, currentVotingSecs) / 60).toString().padStart(2, '0');
          const vSec = (Math.max(0, currentVotingSecs) % 60).toString().padStart(2, '0');
          const displayVotingTimer = `${vMin}:${vSec}`;

          const timerVal = showParticipantsGatheringModal
            ? 300
            : isCurrentlyActiveRound
              ? (isSpeakingPresenterIntro 
                  ? 300 
                  : (sessionExpositionTimerMap[session.id] !== undefined 
                      ? sessionExpositionTimerMap[session.id] 
                      : (finanzasTimers[presenter.id] !== undefined ? finanzasTimers[presenter.id] : 297)))
              : 297;
          const timerMinutes = Math.floor(timerVal / 60);
          const timerSeconds = (timerVal % 60).toString().padStart(2, '0');
          const formattedTimer = `${timerMinutes}:${timerSeconds}`;

          // Calculate turn number strictly from presenter's position among participants (1-based index)
          const presenterIdx = participants.findIndex(p => 
            p.id === presenter.id || 
            p.name === presenter.name ||
            (presenter.name?.includes('Adriana') && (p.name?.includes('Adriana') || p.id === 'user-adriana' || p.isSelf))
          );
          const turnNumber = presenterIdx !== -1 ? (presenterIdx + 1) : 10;
          const isPresenterAdriana = Boolean(
            presenter.id === 'user-adriana' ||
            presenter.id === userProfile?.id ||
            presenter.name?.includes('Adriana') ||
            presenter.isSelf
          );
          const isPresenter = presenter.id === userProfile?.id || presenter.name?.includes('Adriana');
          const isLiveActive = isCurrentlyActiveRound && Boolean(isPresenter ? isUserLiveStreamingWithCamera : isWatchingPresenterCamera);

          return (
            <div
              key={session.id}
              id={`tiktok-round-card-${session.id}`}
              className="snap-center snap-always shrink-0 flex items-center justify-center w-full max-w-full sm:max-w-[500px] my-0 py-1 sm:py-2 relative px-0 sm:px-2 overflow-x-hidden min-h-[calc(660px+4cm)] max-h-[calc(680px+4cm)]"
              style={{ minHeight: 'calc(660px + 4cm)', maxHeight: 'calc(680px + 4cm)' }}
            >
              {/* 📦 Relative anchor for the channel card and its external right-side navigator - 4cm más larga */}
              <div 
                className="relative flex items-center justify-center w-full max-w-[440px] sm:max-w-[450px] md:max-w-[460px] overflow-x-hidden lg:overflow-x-visible h-[calc(660px+4cm)] sm:h-[calc(680px+4cm)] max-h-[calc(680px+4cm)]"
                style={{ height: 'calc(680px + 4cm)', maxHeight: 'calc(680px + 4cm)', minHeight: 'calc(660px + 4cm)' }}
              >
                {/* 🎴 THE MAIN ROUND CONTAINER CARD (Luxury Pearl Pink & White design matching image.png) */}
                <div 
                  className="w-full max-w-[440px] sm:max-w-[450px] md:max-w-[460px] h-[calc(660px+4cm)] sm:h-[calc(680px+4cm)] max-h-[calc(680px+4cm)] bg-[#faf0f3] border border-[#ebd7dc] rounded-none shadow-xl overflow-hidden relative flex flex-col justify-between px-2 xs:px-2.5 sm:px-3.5 pt-1.5 sm:pt-2 pb-2 sm:pb-2.5 box-border select-none"
                  style={{ height: 'calc(680px + 4cm)', maxHeight: 'calc(680px + 4cm)', minHeight: 'calc(660px + 4cm)' }}
                  id={`round-container-box-${session.id}`}
                >
                {/* 🌸 Sparkling Pink Runway Boots Editorial Backdrop */}
                {!isLiveActive && (
                  <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
                    <img
                      src="/assets/aistudio/Botas_rosas_brillantes_en_la_pasarela_92e4bf89.webp"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-cover object-center opacity-100"
                    />
                    <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#faf0f3]/85 via-[#faf0f3]/40 to-transparent" />
                  </div>
                )}

                {/* 📱 Subtle top speaker notch matching image.png */}
                <div className="w-16 h-1 bg-[#c5b3b8]/70 rounded-full mx-auto mb-0.5 shrink-0 pointer-events-none relative z-10" />
                {/* 🎯 ZONA SUPERIOR DE ACTIVACIÓN POR HOVER (Por arriba del todo de esta página y por encima de Ronda en Curso) - DESACTIVADA DURANTE LA VOTACIÓN FINAL */}
                {!isSessionInVoting && (
                  <div 
                    className="absolute top-0 inset-x-0 h-24 sm:h-28 z-40 pointer-events-auto cursor-pointer flex justify-center items-start pt-2 group/top-margin-sensor select-none"
                    onMouseEnter={() => handleMouseEnterRonda(session.id)}
                    onMouseLeave={handleMouseLeaveRonda}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveChannelsMenuSessionId(prev => prev === session.id ? null : session.id);
                    }}
                    id={`top-hover-trigger-zone-${session.id}`}
                    title="Pasa el puntero por la parte superior para desplegar las opciones de los canales"
                  >
                    <div className="w-16 sm:w-20 h-1.5 bg-[#b89fa6]/50 group-hover/top-margin-sensor:bg-[#e11d74]/70 group-hover/top-margin-sensor:scale-105 rounded-full transition-all duration-300 pointer-events-none opacity-80" />
                  </div>
                )}
                {/* 🗳️ VENTANA DE VOTACIÓN DENTRO DEL CANAL EN PANTALLA COMPLETA (captura image.png) */}
                {showVotingProjectsModal && isCurrentlyActiveRound && (
                  <div 
                    className="absolute inset-0 z-[200] bg-white w-full h-full rounded-none overflow-hidden flex flex-col shadow-2xl animate-fade-in text-slate-800 font-sans pointer-events-auto"
                    id={`voting-projects-in-channel-fullscreen-${session.id}`}
                    onWheel={(e) => {
                      e.stopPropagation();
                      const container = document.getElementById('voting-projects-scrollable-container');
                      if (container) {
                        container.scrollTop += e.deltaY;
                      }
                    }}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                  >
                    {renderVotingProjectsContent ? (
                      renderVotingProjectsContent()
                    ) : null}
                  </div>
                )}

                {/* 📁 VENTANA: PROYECTO COMPLETO DE LUCAS TORRES DENTRO DE LA PANTALLA DEL TELÉFONO */}
                {showProjectDetailsInPopup && isCurrentlyActiveRound && (
                  <div 
                    className="absolute inset-0 z-[280] bg-white w-full h-full rounded-none overflow-hidden flex flex-col shadow-2xl animate-fade-in text-slate-800 font-sans pointer-events-auto"
                    id={`project-details-in-channel-fullscreen-${session.id}`}
                    onWheel={(e) => {
                      e.stopPropagation();
                    }}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                  >
                    {renderProjectDetailsContent ? (
                      renderProjectDetailsContent()
                    ) : null}
                  </div>
                )}

                {/* 📊 ESCRUTINIO DESCENTRALIZADO (captura imagen.png) EN EL MISMO DISEÑO Y FORMATO DE Gemini_Generated */}
                {showFinanzasRecount && isCurrentlyActiveRound && (!completedSessionToDisplay?.id || completedSessionToDisplay.id === session.id) && (
                  <div 
                    className="absolute inset-0 z-[130] bg-[#fdf2f8] w-full h-full rounded-none overflow-hidden flex flex-col shadow-2xl animate-fade-in text-[#9d174d] font-sans pointer-events-auto"
                    style={{ backgroundColor: '#fdf2f8' }}
                    id={`finanzas-recount-in-channel-${session.id}`}
                    onWheel={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    {renderFinanzasRecountContent ? (
                      renderFinanzasRecountContent()
                    ) : null}
                  </div>
                )}

                {/* 🏆 RESULTADOS FINALES (captura zr.png) EN EL MISMO DISEÑO Y FORMATO DE za.png */}
                {showFinanzasResults && (typeof window !== 'undefined' && localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true') && isCurrentlyActiveRound && (!completedSessionToDisplay?.id || completedSessionToDisplay.id === session.id) && (
                  <div 
                    className="absolute inset-0 z-[140] bg-[#070b14] w-full h-full max-h-full rounded-none overflow-hidden flex flex-col min-h-0 shadow-2xl animate-fade-in text-white font-sans pointer-events-auto"
                    id={`finanzas-results-in-channel-${session.id}`}
                    onWheel={(e) => {
                      e.stopPropagation();
                      const targetEl = e.target as HTMLElement | null;
                      if (targetEl?.closest('#full-project-dossier-modal')) return;
                      const wrapper = document.getElementById('podium-scrollable-content-wrapper');
                      if (wrapper && !targetEl?.closest('#podium-scrollable-content-wrapper')) {
                        wrapper.scrollBy({ top: e.deltaY, behavior: 'auto' });
                      }
                    }}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    {renderFinanzasResultsContent ? (
                      renderFinanzasResultsContent()
                    ) : null}
                  </div>
                )}


                {/* 🎛️ EMBEDDED BROADCAST CONTROL & CHANNELS OVERLAY MENU (captura z.png) */}
                {renderChannelsOverlay(session)}

                {/* 📡 MODAL OPCIONES DE STREAM DENTRO DE LA PANTALLA DEL TELÉFONO */}
                {showStreamOptionsModal && isCurrentlyActiveRound && renderStreamOptionsContent && (
                  <div 
                    className="absolute inset-0 z-[250] w-full h-full pointer-events-auto rounded-none overflow-hidden bg-white text-slate-900 flex flex-col shadow-2xl animate-fade-in"
                    onClick={(e) => e.stopPropagation()}
                    id={`phone-stream-options-wrapper-${session.id}`}
                  >
                    {renderStreamOptionsContent()}
                  </div>
                )}

                {/* 🔴 PANTALLA EN DIRECTO: MI CÁMARA OCUPANDO TODO EL CANAL (captura image.png) */}
                {(isUserRetransmitting || isUserLiveStreamingWithCamera) && isCurrentlyActiveRound && (
                  renderUserLiveCameraStage()
                )}

                {/* 🖥️ POPUP MODAL: DISTRIBUCIÓN DE PANTALLA (COMPARTIR PANTALLA) EN TAMAÑO COMPLETO */}
                {showScreenShareMenu && renderScreenShareContent && (
                  <div 
                    className="absolute inset-0 w-full h-full z-[220] pointer-events-auto rounded-none overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                    id="fullscreen-screen-distribution-wrapper"
                  >
                    {renderScreenShareContent()}
                  </div>
                )}

                {/* 👥 10 VENTANAS DE LOS PARTICIPANTES EN VIVO (Strictly matching captura z.png) */}
                {showTenWindowsVotingLive && !showFinanzasResults && !showFinanzasRecount && isCurrentlyActiveRound && (
                  <div 
                    className="absolute inset-0 z-[230] bg-[#070b14] w-full h-full rounded-none overflow-hidden flex flex-col shadow-2xl animate-fade-in text-white font-sans pointer-events-auto select-none"
                    id={`ten-windows-live-modal-${session.id}`}
                  >
                    {/* 🔝 CABECERA SUPERIOR DE 10 VENTANAS (con botón X para volver a image.png) */}
                    <div className="relative z-30 w-full pt-3.5 pb-2.5 px-3 sm:px-4 flex items-center justify-between border-b border-slate-800/90 bg-[#070b14] shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="bg-red-600 text-white text-[9px] sm:text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow-md flex items-center gap-1.5 tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          10 VENTANAS EN VIVO
                        </span>
                        <span className="bg-slate-900 border border-slate-700/80 text-emerald-400 font-mono text-[9.5px] sm:text-[10px] font-black px-2 py-0.5 rounded-lg shadow-inner">
                          ⏱️ {displayVotingTimer}
                        </span>
                        <span
                          className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-inner"
                          title="Usuarios conectados viendo la sala en directo"
                        >
                          <Users className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{liveRoomOnlineCount} online</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowTenWindowsVotingLive(false)}
                        className="w-8 h-8 rounded-full bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-white flex items-center justify-center transition cursor-pointer border border-slate-700 shadow-md shrink-0"
                        title="Cerrar y volver a la página de votación (image.png)"
                        id={`btn-close-ten-windows-${session.id}`}
                      >
                        <X className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>

                    {/* 👥 GRID DE 10 VENTANAS EN 2 COLUMNAS (Aspecto y tamaño mejorados idéntico a z.png) */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-2 sm:p-2.5 grid grid-cols-2 gap-2 sm:gap-2.5 w-full pb-6">
                      {(() => {
                        const baseParticipants = getTenVotingLiveParticipants(session);
                        const activeRemoteBroadcasters: RemoteLivePeer[] = liveRoomRemotePeers.filter(
                          (peer) => peer.cameraActive || Boolean(peer.stream) || Boolean(peer.fallbackFrame)
                        );
                        const assignedRemoteIds = new Set<string>();

                        const mergedTiles = baseParticipants.map((u, idx) => {
                          const isSelfTile = Boolean(
                            isUserEnrolledInThisRound &&
                            (u.isSelf || u.id === userProfile?.id || u.name?.includes('(Tú)'))
                          );

                          if (isSelfTile) {
                            return { ...u, isSelfTile: true, remotePeer: null as RemoteLivePeer | null };
                          }

                          // Buscar primero coincidencia directa por userId o nombre con un usuario online real
                          let matchedPeer = activeRemoteBroadcasters.find(
                            (p) =>
                              !assignedRemoteIds.has(p.clientId) &&
                              (p.userId === u.id ||
                                p.name.toLowerCase().trim() === String(u.name || '').replace(/\s*\(Tú\)\s*/i, '').toLowerCase().trim())
                          );

                          // Si hay un usuario real transmitiendo en vivo en la sala (p. ej. Adriana Lima vista por otro usuario online), mostrarlo en la primera ventana disponible
                          if (!matchedPeer) {
                            matchedPeer = activeRemoteBroadcasters.find((p) => !assignedRemoteIds.has(p.clientId));
                          }

                          if (matchedPeer) {
                            assignedRemoteIds.add(matchedPeer.clientId);
                            return {
                              ...u,
                              id: matchedPeer.userId || u.id,
                              name: matchedPeer.name || u.name,
                              username: matchedPeer.username || (u as any).username,
                              avatar: matchedPeer.avatar || u.avatar,
                              role: 'En Vivo Online',
                              isSelfTile: false,
                              remotePeer: matchedPeer,
                            };
                          }

                          return { ...u, isSelfTile: false, remotePeer: null as RemoteLivePeer | null };
                        });

                        return mergedTiles.map((u, i) => {
                          const isSelfUser = u.isSelfTile;
                          const remotePeer = u.remotePeer;
                          const isRemoteLive = Boolean(remotePeer && (remotePeer.stream || remotePeer.fallbackFrame));
                          const isRemoteUnmuted = Boolean(remotePeer && unmutedRemotePeerIds[remotePeer.clientId]);

                          return (
                            <div
                              key={remotePeer ? `remote-${remotePeer.clientId}` : (u.id || i)}
                              onClick={() => {
                                setActiveFinanzasSessionIndex(index);
                                const clickedUser = {
                                  id: u.id,
                                  name: u.name,
                                  username: (u as any).username || u.name?.toLowerCase().replace(/\s+/g, '_'),
                                  avatar: u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
                                  role: u.role || 'Participante',
                                  isSelf: isSelfUser,
                                  isHost: i === 0 && isUserEnrolledInThisRound,
                                  remoteClientId: remotePeer?.clientId || undefined,
                                  remoteLiveStream: remotePeer?.stream || null,
                                  remoteFallbackFrame: remotePeer?.fallbackFrame || null,
                                  remoteFacingMode: remotePeer?.facingMode || 'user',
                                };
                                if (setEnlargedWindowUser) {
                                  setEnlargedWindowUser(clickedUser);
                                }
                                if (setSelectedFinanzasUser) setSelectedFinanzasUser(clickedUser);
                                if (setActiveFinanzasPopupUser) setActiveFinanzasPopupUser(clickedUser);
                                if (setDetailProjectUser) setDetailProjectUser(clickedUser);

                                // Silenciar completamente la ventana al hacer clic (sin sonido)
                                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                                  try { window.speechSynthesis.cancel(); } catch {}
                                }
                                stopLucasTorresSpeech();
                              }}
                              className={`relative rounded-2xl sm:rounded-3xl overflow-hidden border ${
                                (isSelfUser && isSelfCameraLive) || isRemoteLive
                                  ? 'border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.22)]'
                                  : 'border-white/10'
                              } hover:border-purple-400/80 bg-slate-900 shadow-2xl group transition cursor-pointer aspect-[9/13.5] min-h-[250px] sm:min-h-[285px] flex flex-col justify-between`}
                              id={`voting-user-window-${i + 1}`}
                            >
                              {/* Live Media Content - Cámara real propia, cámara real de usuario online o retrato */}
                              <div className="relative w-full h-full bg-slate-950 overflow-hidden">
                                {isSelfUser && activeSelfLiveStream ? (
                                  <LiveUserStreamVideo
                                    stream={activeSelfLiveStream}
                                    facingMode={tenWinFacingMode}
                                  />
                                ) : isRemoteLive && remotePeer ? (
                                  <RemoteLiveStreamVideo
                                    stream={remotePeer.stream}
                                    fallbackFrame={remotePeer.fallbackFrame}
                                    facingMode={remotePeer.facingMode}
                                    muted={!isRemoteUnmuted}
                                    alt={u.name}
                                  />
                                ) : (
                                  <img
                                    src={u.avatar || (isSelfUser ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650' : 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650')}
                                    alt={u.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      e.currentTarget.src = isSelfUser
                                        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650'
                                        : 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=650';
                                    }}
                                  />
                                )}
                              </div>

                              {/* Badge EN VIVO (Strictly matching z.png) */}
                              <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
                                <span className="bg-[#0b101c]/85 backdrop-blur-md text-[7.5px] sm:text-[8px] font-black text-emerald-400 px-2 py-0.5 rounded-md flex items-center gap-1.5 border border-emerald-500/40 leading-none shadow-md">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                                  EN VIVO
                                </span>
                                {isSelfUser && isSelfCameraLive && liveRoomOnlineCount > 1 && (
                                  <span className="bg-black/75 backdrop-blur-md text-[7.5px] font-bold text-white px-1.5 py-0.5 rounded-md border border-white/15 leading-none shadow-md">
                                    👁 {liveRoomOnlineCount - 1}
                                  </span>
                                )}
                              </div>

                              {/* Controles de cámara y micrófono en vivo para el usuario (Tú) */}
                              {isSelfUser && (
                                <div
                                  className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (activeSelfLiveStream) {
                                        stopTenWindowsSelfCamera(true);
                                      } else {
                                        void startTenWindowsSelfCamera(tenWinFacingMode);
                                      }
                                    }}
                                    className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center border transition active:scale-90 cursor-pointer shadow-md ${
                                      isSelfCameraLive
                                        ? 'bg-emerald-500/85 text-white border-emerald-300/60 hover:bg-emerald-500'
                                        : 'bg-rose-600/90 text-white border-rose-300/60 hover:bg-rose-500'
                                    }`}
                                    title={isSelfCameraLive ? 'Apagar tu cámara' : 'Activar tu cámara en directo'}
                                    id="btn-self-tile-toggle-camera"
                                  >
                                    {isSelfCameraLive ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5" />}
                                  </button>

                                  {isSelfCameraLive && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={toggleTenWindowsSelfMic}
                                        className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center border transition active:scale-90 cursor-pointer shadow-md ${
                                          tenWinMicEnabled
                                            ? 'bg-black/65 text-white border-white/20 hover:bg-black/80'
                                            : 'bg-rose-600/90 text-white border-rose-300/60 hover:bg-rose-500'
                                        }`}
                                        title={tenWinMicEnabled ? 'Silenciar micrófono' : 'Activar micrófono'}
                                        id="btn-self-tile-toggle-mic"
                                      >
                                        {tenWinMicEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={switchTenWindowsSelfCamera}
                                        className="w-7 h-7 rounded-full bg-black/65 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center border border-white/20 transition active:scale-90 cursor-pointer shadow-md"
                                        title="Cambiar cámara frontal / trasera"
                                        id="btn-self-tile-switch-camera"
                                      >
                                        <RefreshCw className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}

                              {/* Control de audio para ver/escuchar a otro usuario transmitiendo online */}
                              {isRemoteLive && remotePeer?.stream && (
                                <div
                                  className="absolute top-2.5 right-2.5 z-30"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUnmutedRemotePeerIds((prev) => ({
                                        ...prev,
                                        [remotePeer.clientId]: !prev[remotePeer.clientId],
                                      }));
                                    }}
                                    className="w-7 h-7 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md flex items-center justify-center border border-white/20 transition active:scale-90 cursor-pointer shadow-md"
                                    title={isRemoteUnmuted ? 'Silenciar audio en directo' : 'Activar audio en directo'}
                                  >
                                    {isRemoteUnmuted ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              )}

                              {/* Estado de carga o botón de activación manual si el navegador bloqueó el permiso */}
                              {isSelfUser && !isSelfCameraLive && (
                                <div
                                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[2px] px-3 text-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {tenWinCameraLoading ? (
                                    <span className="bg-black/75 text-emerald-300 text-[10px] font-bold px-3 py-1.5 rounded-full border border-emerald-500/40 shadow-lg">
                                      Activando cámara...
                                    </span>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => void startTenWindowsSelfCamera(tenWinFacingMode)}
                                        className="bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-[10px] sm:text-[11px] px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg transition cursor-pointer"
                                        id="btn-self-tile-enable-camera"
                                      >
                                        <Camera className="w-3.5 h-3.5" />
                                        <span>Activar Cámara</span>
                                      </button>
                                      {tenWinCameraError && (
                                        <p className="mt-1.5 text-[9px] text-white/90 bg-black/65 px-2 py-0.5 rounded-md max-w-[90%] leading-tight">
                                          {tenWinCameraError}
                                        </p>
                                      )}
                                    </>
                                  )}
                                </div>
                              )}

                              {/* Bottom Info Bar (Strictly matching z.png) */}
                              <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/95 via-black/60 to-transparent pt-10 pb-2.5 px-2.5 sm:px-3 flex flex-col justify-end">
                                <p className="text-xs sm:text-[13px] font-black text-white truncate leading-tight drop-shadow-sm">{u.name}</p>
                                <p className="text-[8.5px] sm:text-[9.5px] text-purple-300 font-semibold truncate leading-none mt-1 flex items-center gap-1.5 drop-shadow-xs">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full inline-block shrink-0 ${
                                      (isSelfUser && isSelfCameraLive) || isRemoteLive
                                        ? 'bg-emerald-400'
                                        : 'bg-purple-400'
                                    }`}
                                  />
                                  <span>
                                    {isSelfUser && isSelfCameraLive
                                      ? `${u.role} • Cámara online`
                                      : u.role}
                                  </span>
                                </p>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* 🪟 VENTANA EN GRANDE DEL PARTICIPANTE CON COMENTARIOS Y REGALOS EN VIVO */}
                {enlargedWindowUser && !showFinanzasResults && !showFinanzasRecount && isCurrentlyActiveRound && renderEnlargedParticipantWindow && (
                  <div 
                    className="absolute inset-0 z-[260] bg-[#070b14] w-full h-full rounded-none overflow-hidden flex flex-col shadow-2xl animate-fade-in text-white font-sans pointer-events-auto"
                    id={`enlarged-window-in-channel-${session.id}`}
                    onClick={(e) => e.stopPropagation()}
                    onMouseEnter={(e) => {
                      e.stopPropagation();
                      setActiveChannelsMenuSessionId(null);
                    }}
                  >
                    {renderEnlargedParticipantWindow()}
                  </div>
                )}

                {/* 🎥 LIVE EXPOSITION OVERLAY DENTRO DEL CANAL (captura image.png) */}
                {effectiveCameraFullscreen && isCurrentlyActiveRound && (
                  <div 
                    className="absolute inset-0 z-[150] bg-black w-full h-full rounded-none overflow-hidden flex flex-col justify-between select-none animate-fade-in pointer-events-auto"
                    id={`live-exposition-in-channel-${session.id}`}
                  >
                    {/* 🎯 ZONA SUPERIOR DE ACTIVACIÓN POR HOVER (Por arriba del todo de esta página) */}
                    {!enlargedWindowUser && (
                      <div 
                        className="absolute top-0 inset-x-0 h-24 sm:h-28 z-40 pointer-events-auto cursor-pointer flex justify-center items-start pt-2 group/top-margin-sensor select-none"
                        onMouseEnter={() => handleMouseEnterRonda(session.id)}
                        onMouseLeave={handleMouseLeaveRonda}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveChannelsMenuSessionId(prev => prev === session.id ? null : session.id);
                        }}
                        title="Pasa el puntero por la parte superior para desplegar las opciones de los canales"
                      >
                        <div className="w-16 sm:w-20 h-1.5 bg-white/40 group-hover/top-margin-sensor:bg-white/80 group-hover/top-margin-sensor:scale-105 rounded-full transition-all duration-300 pointer-events-none opacity-80" />
                      </div>
                    )}

                    {/* Background Live Media: Single vs Split with 1 Guest (50/50) vs Split with 2 Guests (Trío) */}
                    {(() => {
                      const allAvailableGuests = [
                        ...FINANZAS_USERS,
                        ...TRABAJADORES_USERS.filter(tu => !FINANZAS_USERS.some(fu => fu.id === tu.id || fu.name === tu.name))
                      ];
                      const activeInvitedList = allAvailableGuests.filter(u => invitedUsersMap[u.id]);
                      const isSplit3Active = isScreenSharingActive && (screenSplitLayout === 'grid-3' || activeInvitedList.length >= 2);
                      const isSplit2Active = isScreenSharingActive && !isSplit3Active && (screenSplitLayout === '50-50' || activeInvitedList.length === 1);
                      const guest1 = activeInvitedList[0] || FINANZAS_USERS[0];
                      const guest2 = activeInvitedList[1] || FINANZAS_USERS[1];

                      if (isSplit2Active) {
                        return (
                          <div className="absolute inset-0 w-full h-full grid grid-cols-2 gap-2 p-2 pt-16 pb-36 z-0 bg-[#070b14] overflow-hidden animate-fade-in">
                            {/* Stream 1: Presentador / Anfitrión */}
                            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-rose-500/80 bg-slate-950 flex flex-col justify-between p-2 shadow-2xl">
                              <video
                                ref={liveVideoRef}
                                src={getParticipantLiveCameraVideo(presenter)}
                                onError={(e) => { e.currentTarget.src = '/hero_video.mp4'; }}
                                autoPlay
                                loop
                                playsInline
                                muted={isPresenterCameraAudioMuted || channelVolume === 0}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="bg-rose-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>ANFITRIÓN</span>
                                </span>
                                <span className="bg-black/70 backdrop-blur-md text-slate-200 text-[8px] font-mono px-1.5 py-0.5 rounded">
                                  En vivo
                                </span>
                              </div>
                              <div className="relative z-10 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9.5px] sm:text-[10px] font-black text-rose-300 uppercase tracking-wider w-max border border-rose-500/40 truncate max-w-full">
                                👤 {presenter.name}
                              </div>
                            </div>

                            {/* Stream 2: Invitado 1 */}
                            <div 
                              onClick={() => {
                                if (setEnlargedWindowUser) setEnlargedWindowUser({ ...guest1, role: guest1.role || 'Invitado 1' });
                              }}
                              className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-emerald-500/80 bg-slate-950 flex flex-col justify-between p-2 shadow-2xl cursor-pointer group hover:border-emerald-400 transition"
                              title="Clic para ver en grande"
                            >
                              <video
                                src={getParticipantLiveCameraVideo(guest1)}
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                autoPlay
                                loop
                                playsInline
                                muted
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <img
                                src={guest1.avatar}
                                alt={guest1.name}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650';
                                }}
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="bg-emerald-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>🟢 INVITADO 1</span>
                                </span>
                                <span className="bg-black/70 backdrop-blur-md text-emerald-300 text-[8px] font-bold px-1.5 py-0.5 rounded">
                                  Conectado
                                </span>
                              </div>
                              <div className="relative z-10 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9.5px] sm:text-[10px] font-black text-emerald-300 uppercase tracking-wider w-max border border-emerald-500/40 truncate max-w-full">
                                👥 {guest1.name}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (isSplit3Active) {
                        return (
                          <div className="absolute inset-0 w-full h-full grid grid-cols-2 grid-rows-2 gap-2 p-2 pt-16 pb-36 z-0 bg-[#070b14] overflow-hidden animate-fade-in">
                            {/* Stream 1: Presentador / Anfitrión (Arriba, ancho completo) */}
                            <div className="col-span-2 relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-rose-500/80 bg-slate-950 flex flex-col justify-between p-2 shadow-2xl">
                              <video
                                ref={liveVideoRef}
                                src={getParticipantLiveCameraVideo(presenter)}
                                onError={(e) => { e.currentTarget.src = '/hero_video.mp4'; }}
                                autoPlay
                                loop
                                playsInline
                                muted={isPresenterCameraAudioMuted || channelVolume === 0}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="bg-rose-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>ANFITRIÓN</span>
                                </span>
                                <span className="bg-black/70 backdrop-blur-md text-slate-200 text-[8px] font-mono px-1.5 py-0.5 rounded">
                                  En vivo
                                </span>
                              </div>
                              <div className="relative z-10 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9.5px] sm:text-[10px] font-black text-rose-300 uppercase tracking-wider w-max border border-rose-500/40 truncate max-w-full">
                                👤 {presenter.name}
                              </div>
                            </div>

                            {/* Stream 2: Invitado 1 */}
                            <div 
                              onClick={() => {
                                if (setEnlargedWindowUser) setEnlargedWindowUser({ ...guest1, role: guest1.role || 'Invitado 1' });
                              }}
                              className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-emerald-500/80 bg-slate-950 flex flex-col justify-between p-2 shadow-2xl cursor-pointer group hover:border-emerald-400 transition"
                              title="Clic para ver en grande"
                            >
                              <video
                                src={getParticipantLiveCameraVideo(guest1)}
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                autoPlay
                                loop
                                playsInline
                                muted
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <img
                                src={guest1.avatar}
                                alt={guest1.name}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650';
                                }}
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="bg-emerald-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>🟢 INVITADO 1</span>
                                </span>
                              </div>
                              <div className="relative z-10 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9px] sm:text-[9.5px] font-black text-emerald-300 uppercase tracking-wider w-max border border-emerald-500/40 truncate max-w-full">
                                👥 {guest1.name}
                              </div>
                            </div>

                            {/* Stream 3: Invitado 2 */}
                            <div 
                              onClick={() => {
                                if (setEnlargedWindowUser) setEnlargedWindowUser({ ...guest2, role: guest2.role || 'Invitado 2' });
                              }}
                              className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-cyan-500/80 bg-slate-950 flex flex-col justify-between p-2 shadow-2xl cursor-pointer group hover:border-cyan-400 transition"
                              title="Clic para ver en grande"
                            >
                              <video
                                src={getParticipantLiveCameraVideo(guest2)}
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                autoPlay
                                loop
                                playsInline
                                muted
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <img
                                src={guest2.avatar}
                                alt={guest2.name}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=650';
                                }}
                              />
                              <div className="relative z-10 flex items-center justify-between">
                                <span className="bg-cyan-600 text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>🟣 INVITADO 2</span>
                                </span>
                              </div>
                              <div className="relative z-10 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9px] sm:text-[9.5px] font-black text-cyan-300 uppercase tracking-wider w-max border border-cyan-500/40 truncate max-w-full">
                                👥 {guest2.name}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <>
                          {isPresenter && userLiveMediaStream ? (
                            <LiveUserStreamVideo
                              stream={userLiveMediaStream}
                              facingMode={liveCameraFacingMode}
                              className="absolute inset-0 w-full h-full object-cover z-0"
                            />
                          ) : (
                            <video
                              key={`live-stage-video-${currentChannel}-${presenter.id}`}
                              ref={liveVideoRef}
                              src={getParticipantLiveCameraVideo(presenter)}
                              onError={(e) => { e.currentTarget.src = '/hero_video.mp4'; }}
                              autoPlay
                              loop
                              playsInline
                              muted={isPresenterCameraAudioMuted || channelVolume === 0}
                              className="absolute inset-0 w-full h-full object-cover z-0"
                            />
                          )}
                          <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none z-10" />
                          <div className="absolute bottom-0 inset-x-0 h-64 bg-gradient-to-t from-black/95 via-black/50 to-transparent pointer-events-none z-10" />
                        </>
                      );
                    })()}

                    {/* 🔝 CABECERA SUPERIOR DENTRO DEL CANAL (idéntica a captura image.png) */}
                    <div className="relative z-20 w-full pt-3 sm:pt-4 px-2.5 sm:px-3.5 flex items-center justify-between gap-1 sm:gap-1.5 pointer-events-auto">
                      {/* Left: Avatar + Nombre + Rol */}
                      <div className="flex items-center gap-1.5 bg-black/80 backdrop-blur-md border border-slate-700/80 py-1 px-2 rounded-full shadow-lg shrink min-w-0">
                        <div className="relative shrink-0">
                          <img 
                            src={presenter.avatar} 
                            alt={presenter.name} 
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border-2 border-rose-500 shadow-sm"
                            onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'; }}
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-black" />
                        </div>
                        <div className="flex flex-col text-left min-w-0 truncate">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] sm:text-[11px] font-black text-white leading-tight truncate">{presenter.name}</span>
                            <span className="bg-rose-600 text-white text-[6.5px] font-black uppercase px-1 py-0.2 rounded-full tracking-wider animate-pulse shrink-0">EN VIVO</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[7.5px] sm:text-[8px] text-emerald-400 font-bold uppercase tracking-wider truncate">
                              {presenter.role || 'DISEÑADOR GRÁFICO'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[7px] text-emerald-300 bg-emerald-950/80 px-1 py-0.2 rounded font-mono">
                              <span>🎙️</span>
                              <span className="flex items-end gap-0.5 h-2">
                                <span className="w-0.5 h-1.5 bg-emerald-400 animate-pulse" />
                                <span className="w-0.5 h-2.5 bg-emerald-400 animate-pulse delay-75" />
                                <span className="w-0.5 h-1 bg-emerald-400 animate-pulse delay-150" />
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Center: Turn badge pill (captura image.png) */}
                      <div className="inline-flex items-center gap-1 bg-[#421018]/90 border border-rose-500/50 text-white px-2 py-1 rounded-full text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider shadow-md backdrop-blur-md shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                        <span className="truncate">TURNO {turnNumber} DE 10 • EN EXPOSICIÓN</span>
                      </div>

                      {/* Right: Viewers */}
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center gap-0.5 bg-black/80 backdrop-blur-md border border-slate-700/80 text-slate-200 px-1.5 py-1 rounded-full text-[8.5px] sm:text-[9.5px] font-black">
                          <Users className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                          <span>1.4K</span>
                        </div>
                      </div>
                    </div>

                    {/* 🔻 BOTTOM CONTROLS & SYNCHRONIZED COUNTDOWN DENTRO DEL CANAL */}
                    <div className="relative z-20 w-full pb-3.5 sm:pb-4 px-2.5 sm:px-3 flex flex-col items-center gap-2 pointer-events-auto">
{/* ⏱️ SYNCHRONIZED COUNTDOWN CARD & ACTION BUTTONS */}
                      <div className="w-full bg-[#0a0e1a]/95 backdrop-blur-xl border border-emerald-500/60 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 flex flex-col gap-2 shadow-[0_12px_40px_rgba(0,0,0,0.8)]">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="text-left shrink-0">
                            <span className="text-[7px] sm:text-[7.5px] text-slate-400 font-black uppercase tracking-wider block">CUENTA ATRÁS</span>
                            <span className="text-[10px] sm:text-[11px] text-white font-black block leading-none">5 min exposición</span>
                          </div>

                          <div className="bg-white text-slate-950 font-mono text-xl sm:text-2xl font-black px-4 sm:px-5 py-0.5 rounded-xl shadow-xl border-0 select-none tracking-tight">
                            {formattedTimer}
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[7px] sm:text-[7.5px] text-slate-400 block font-black uppercase tracking-wider">RONDA</span>
                            <span className="font-mono text-emerald-400 font-black text-[9px] sm:text-[10px] block leading-tight">
                              {turnNumber}/10 (50m)
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar (emerald -> amber -> rose) */}
                        <div className="w-full bg-slate-900/90 h-1.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
                          <div 
                            className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 rounded-full transition-all duration-1000 ease-linear"
                            style={{ width: `${Math.min(100, Math.max(0, (timerVal / 300) * 100))}%` }}
                          />
                        </div>

                        {/* Action Buttons: Micro y Detener Live (FINALIZAR eliminado de esta página únicamente) */}
                        <div className="grid grid-cols-2 gap-2 mt-1">
                          <button
                            type="button"
                            onClick={handleTogglePresenterLiveMic}
                            className={`py-2 px-2.5 rounded-xl font-black text-[10px] sm:text-[11px] uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border shadow-lg ${
                              isPresenterLiveMicActive
                                ? 'bg-[#00e676] hover:bg-[#00c853] text-slate-950 border-[#00e676] shadow-[0_0_14px_rgba(0,230,118,0.5)]'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                            }`}
                            id={`btn-toggle-presenter-mic-${session.id}`}
                          >
                            {isPresenterLiveMicActive ? (
                              <Mic className="w-3.5 h-3.5 shrink-0 text-slate-950" />
                            ) : (
                              <MicOff className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                            )}
                            <span className="truncate font-black">{isPresenterLiveMicActive ? 'MICRO ON' : 'MICRO OFF'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleStopPresenterLiveCam}
                            className="bg-red-600 hover:bg-red-500 text-white font-black text-[10px] sm:text-[11px] py-2 px-2.5 rounded-xl shadow-lg uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border border-red-400"
                            id={`btn-stop-presenter-cam-${session.id}`}
                            title="Detener Live y volver a la página de exposición"
                          >
                            <CameraOff className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate font-black">DETENER</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  
                    {/* 💬 COMENTARIOS DE USUARIOS EN LA PARTE INFERIOR - OCUPA TODO EL ANCHO DEL CANAL */}
                    {isCommentsOpenForThisSession && (
                      <div 
                        className={`absolute inset-x-0 bottom-0 z-50 w-full bg-white rounded-t-3xl border-t border-slate-200/90 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] flex flex-col gap-1.5 animate-slide-up text-left pointer-events-auto transition-all duration-300 ${
                          sessionComments.length <= 1 ? 'p-2.5 sm:p-3 pb-2.5' : 'p-3 sm:p-3.5 pb-3'
                        }`}
                        id={`live-exposition-comments-${session.id}`}
                      >
                        {/* Header con botón para cerrar */}
                        <div className="flex items-center justify-between pb-1 shrink-0 px-1 border-b border-slate-100">
                          <div className="flex items-center gap-1.5 text-left">
                            <MessageCircle className="w-3.5 h-3.5 text-rose-500" />
                            <span className="text-[10px] sm:text-[11px] font-black uppercase text-slate-900 tracking-wider">
                              COMENTARIOS ({commentsCount})
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveCommentsSessionId(null);
                              setSessionReplyingToMap(prev => ({ ...prev, [session.id]: null }));
                            }}
                            className="w-7 h-7 flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition active:scale-90"
                            title="Cerrar comentarios"
                            aria-label="Cerrar comentarios"
                          >
                            <X className="w-4 h-4 text-slate-700 stroke-[2.5]" />
                          </button>
                        </div>

                        {/* Scrollable Comments List - Altura dinámica compacta cuando hay pocos comentarios */}
                        <div className={`w-full overflow-y-auto pr-1 text-left select-text scrollbar-thin scrollbar-thumb-slate-300 flex flex-col transition-all duration-300 ${
                          sessionComments.length === 0
                            ? 'max-h-[36px]'
                            : sessionComments.length === 1
                            ? 'max-h-[54px]'
                            : sessionComments.length === 2
                            ? 'max-h-[105px]'
                            : 'max-h-[140px] sm:max-h-[160px]'
                        }`}>
                          <div className="mt-auto space-y-1.5">
                            {sessionComments.map((comm) => (
                              <div key={comm.id} className="flex items-start gap-2 bg-slate-50 hover:bg-slate-100/80 p-2 rounded-xl border border-slate-200/80 shadow-xs transition group/session-comm">
                                <img
                                  src={comm.userAvatar}
                                  alt={comm.userName}
                                  className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-300 mt-0.5"
                                  onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'; }}
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] font-black text-rose-600 truncate">{comm.userName}</span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className="text-[8px] text-slate-400 font-mono">{comm.timeAgo}</span>
                                      {/* Botón eliminar comentario */}
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSessionComment(session.id, comm.id)}
                                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition cursor-pointer"
                                        title="Eliminar comentario"
                                      >
                                        <Trash2 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                  {comm.replyTo && (
                                    <div className="text-[8.5px] text-slate-500 font-semibold mb-0.5 flex items-center gap-1">
                                      <span>↩️</span>
                                      <span>En respuesta a <span className="text-rose-600 font-bold">@{comm.replyTo}</span></span>
                                    </div>
                                  )}
                                  <p className="text-[10px] text-slate-800 mt-0.5 leading-snug break-words font-medium">
                                    {comm.text}
                                  </p>
                                  {/* Botón para responder */}
                                  <div className="mt-0.5 flex items-center justify-end">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSessionReplyingToMap(prev => ({ ...prev, [session.id]: { id: comm.id, userName: comm.userName } }));
                                      }}
                                      className="text-[9px] font-bold text-slate-500 hover:text-rose-600 flex items-center gap-0.5 transition cursor-pointer px-1 py-0.2 rounded hover:bg-rose-50"
                                    >
                                      <Reply className="w-2.5 h-2.5" />
                                      <span>Responder</span>
                                    </button>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleToggleCommentLike(session.id, comm.id)}
                                  className={`flex flex-col items-center gap-0.5 p-1 transition cursor-pointer shrink-0 ${
                                    comm.userLiked ? 'text-rose-600 scale-110' : 'text-slate-400 hover:text-rose-500'
                                  }`}
                                  title="Me gusta"
                                >
                                  <Heart className={`w-3 h-3 ${comm.userLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
                                  <span className="text-[8px] font-mono text-slate-500 font-bold">{comm.likes}</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Banner de respuesta si se está respondiendo a un comentario */}
                        {sessionReplyingToMap[session.id] && (
                          <div className="flex items-center justify-between bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-lg text-[9.5px] text-rose-700 shrink-0 animate-fade-in">
                            <div className="flex items-center gap-1 font-bold truncate">
                              <Reply className="w-3 h-3 text-rose-500 shrink-0" />
                              <span className="truncate">Respondiendo a @{sessionReplyingToMap[session.id]?.userName}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSessionReplyingToMap(prev => ({ ...prev, [session.id]: null }))}
                              className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer ml-1 shrink-0"
                              title="Cancelar respuesta"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        )}

                        {/* Quick Emojis strip - Tap to send directly! */}
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 px-1.5 shrink-0 bg-slate-100 rounded-full border border-slate-200/90 shadow-xs">
                          <span className="text-[8px] text-amber-600 font-black uppercase tracking-wider pl-1 pr-0.5 shrink-0 flex items-center gap-1">
                            <span>⚡</span>
                            <span>ENVIAR EMOJI:</span>
                          </span>
                          {['💖', '🔥', '👏', '🚀', '💯', '😂', '🤩', '🙌', '💡', '💰', '✨', '👍', '💎', '🎉', '🥂', '👑'].map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                handleAddSessionComment(session.id, emoji);
                                window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                  detail: { emoji, icon: emoji, pureEmoji: true }
                                }));
                              }}
                              className="p-1 hover:bg-white hover:shadow-xs rounded-lg transition active:scale-130 hover:scale-110 cursor-pointer text-xs shrink-0 select-none text-slate-800"
                              title={`Enviar ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>

                        {/* New comment input & send form */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleAddSessionComment(session.id);
                          }}
                          className="relative flex items-center gap-1.5 pt-0.5 shrink-0 w-full"
                        >
                          {/* 📚 Glosario de Emojis que se abre al pulsar en el emoji del bloque */}
                          {renderEmojiGlossary(session.id)}

                          {/* Bloque para escribir con el emoji dentro */}
                          <div className="flex-1 flex items-center bg-slate-100 border border-slate-300 rounded-full pl-2 pr-2.5 py-1 focus-within:border-rose-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-rose-500/20 transition shadow-inner min-w-0">
                            {/* Emoji en el bloque para escribir: al pinchar sobre él abre el glosario de emojis */}
                            <button
                              type="button"
                              onClick={() => setShowEmojiPickerSessionId(prev => prev === session.id ? null : session.id)}
                              className="p-1 text-base sm:text-lg hover:scale-125 transition active:scale-95 cursor-pointer bg-transparent border-0 shrink-0 leading-none select-none"
                              title="Abrir glosario de emojis"
                              id={`btn-open-emoji-glossary-expo-${session.id}`}
                            >
                              😊
                            </button>

                            <input
                              type="text"
                              value={commentInputMap[session.id] || ''}
                              onChange={(e) => setCommentInputMap(prev => ({ ...prev, [session.id]: e.target.value }))}
                              placeholder={sessionReplyingToMap[session.id] ? `Responder a @${sessionReplyingToMap[session.id]?.userName}...` : "Escribe un comentario o emoji..."}
                              className="flex-1 bg-transparent text-[10px] sm:text-[11px] text-slate-900 placeholder-slate-400 focus:outline-none min-w-0 px-1 py-0.5"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={!(commentInputMap[session.id] || '').trim()}
                            className={`p-2 rounded-full transition cursor-pointer shrink-0 flex items-center justify-center ${
                              (commentInputMap[session.id] || '').trim()
                                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-md active:scale-95'
                                : 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                            }`}
                            title="Publicar comentario"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      </div>
                    )}

                  </div>
                )}
                {/* 🎥 Embedded Live Stream Video Background inside Channel Container */}
                {(() => {
                  const allAvailableGuests = [
                    ...FINANZAS_USERS,
                    ...TRABAJADORES_USERS.filter(tu => !FINANZAS_USERS.some(fu => fu.id === tu.id || fu.name === tu.name))
                  ];
                  const activeInvitedList = allAvailableGuests.filter(u => invitedUsersMap[u.id]);
                  const isSplit3Active = isScreenSharingActive && (screenSplitLayout === 'grid-3' || activeInvitedList.length >= 2);
                  const isSplit2Active = isScreenSharingActive && !isSplit3Active && (screenSplitLayout === '50-50' || activeInvitedList.length === 1);
                  const guest1 = activeInvitedList[0] || FINANZAS_USERS[0];
                  const guest2 = activeInvitedList[1] || FINANZAS_USERS[1];

                  if (isSplit2Active) {
                    return (
                      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none rounded-none grid grid-cols-2 gap-1.5 p-2 pt-14 pb-20 bg-[#070b14] opacity-85">
                        <div className="relative rounded-2xl overflow-hidden border-2 border-rose-500/70 bg-black flex flex-col justify-between p-1.5">
                          <video
                            src={getParticipantLiveCameraVideo(presenter)}
                            onError={(e) => { e.currentTarget.src = '/hero_video.mp4'; }}
                            autoPlay loop playsInline muted
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <span className="relative z-10 bg-rose-600/90 text-white text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded w-max">
                            🔴 Anfitrión
                          </span>
                          <span className="relative z-10 bg-black/80 text-rose-300 text-[8px] font-bold px-1 py-0.2 rounded w-max truncate max-w-full">
                            👤 {presenter.name}
                          </span>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/70 bg-black flex flex-col justify-between p-1.5">
                          <video
                            src={getParticipantLiveCameraVideo(guest1)}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            autoPlay loop playsInline muted
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <img
                            src={guest1.avatar}
                            alt={guest1.name}
                            className="absolute inset-0 w-full h-full object-cover -z-1"
                          />
                          <span className="relative z-10 bg-emerald-600/90 text-white text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded w-max">
                            🟢 Invitado 1
                          </span>
                          <span className="relative z-10 bg-black/80 text-emerald-300 text-[8px] font-bold px-1 py-0.2 rounded w-max truncate max-w-full">
                            👥 {guest1.name}
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-b from-[#070b14]/70 via-transparent to-[#070b14]/85 pointer-events-none" />
                      </div>
                    );
                  }

                  if (isSplit3Active) {
                    return (
                      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none rounded-none grid grid-cols-2 grid-rows-2 gap-1.5 p-2 pt-14 pb-20 bg-[#070b14] opacity-85">
                        <div className="col-span-2 relative rounded-2xl overflow-hidden border-2 border-rose-500/70 bg-black flex flex-col justify-between p-1.5">
                          <video
                            src={getParticipantLiveCameraVideo(presenter)}
                            onError={(e) => { e.currentTarget.src = '/hero_video.mp4'; }}
                            autoPlay loop playsInline muted
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <span className="relative z-10 bg-rose-600/90 text-white text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded w-max">
                            🔴 Anfitrión
                          </span>
                          <span className="relative z-10 bg-black/80 text-rose-300 text-[8px] font-bold px-1 py-0.2 rounded w-max truncate max-w-full">
                            👤 {presenter.name}
                          </span>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/70 bg-black flex flex-col justify-between p-1.5">
                          <video
                            src={getParticipantLiveCameraVideo(guest1)}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            autoPlay loop playsInline muted
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <img
                            src={guest1.avatar}
                            alt={guest1.name}
                            className="absolute inset-0 w-full h-full object-cover -z-1"
                          />
                          <span className="relative z-10 bg-emerald-600/90 text-white text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded w-max">
                            🟢 Invitado 1
                          </span>
                          <span className="relative z-10 bg-black/80 text-emerald-300 text-[8px] font-bold px-1 py-0.2 rounded w-max truncate max-w-full">
                            👥 {guest1.name}
                          </span>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border-2 border-cyan-500/70 bg-black flex flex-col justify-between p-1.5">
                          <video
                            src={getParticipantLiveCameraVideo(guest2)}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            autoPlay loop playsInline muted
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <img
                            src={guest2.avatar}
                            alt={guest2.name}
                            className="absolute inset-0 w-full h-full object-cover -z-1"
                          />
                          <span className="relative z-10 bg-cyan-600/90 text-white text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded w-max">
                            🟣 Invitado 2
                          </span>
                          <span className="relative z-10 bg-black/80 text-cyan-300 text-[8px] font-bold px-1 py-0.2 rounded w-max truncate max-w-full">
                            👥 {guest2.name}
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-b from-[#070b14]/70 via-transparent to-[#070b14]/85 pointer-events-none" />
                      </div>
                    );
                  }

                  return isLiveActive ? (
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none rounded-none">
                      {isPresenter && userLiveMediaStream ? (
                        <LiveUserStreamVideo
                          stream={userLiveMediaStream}
                          facingMode={liveCameraFacingMode}
                          className="w-full h-full object-cover opacity-80"
                        />
                      ) : (
                        <video
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover opacity-50 transition-opacity duration-700"
                          src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-b from-[#070b14]/80 via-[#070b14]/50 to-[#070b14]/90" />
                    </div>
                  ) : null;
                })()}
                {/* 🔴 TOP BANNER (image.png): CANAL FINANZAS • RONDA EN CURSO */}
                <div 
                  className="w-full flex flex-col items-center justify-center text-center pt-0.5 sm:pt-1 relative z-30 pointer-events-auto shrink-0"
                  onMouseEnter={!isSessionInVoting ? () => handleMouseEnterRonda(session.id) : undefined}
                  onMouseLeave={!isSessionInVoting ? handleMouseLeaveRonda : undefined}
                >
                  {/* Solid magenta pink pill badge with pale pink dot */}
                  <button
                    type="button"
                    onMouseEnter={!isSessionInVoting ? () => handleMouseEnterRonda(session.id) : undefined}
                    onMouseLeave={!isSessionInVoting ? handleMouseLeaveRonda : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isSessionInVoting) {
                        toggleChannelsMenu(session.id);
                      }
                    }}
                    className={`custom-bg inline-flex items-center gap-1.5 bg-gradient-to-r from-[#df1773] via-[#e91e78] to-[#d81b70] border border-[#be185d]/30 text-white px-3.5 py-1 rounded-full text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider mb-1 shadow-sm transition-all ${
                      !isSessionInVoting
                        ? 'hover:brightness-110 cursor-pointer hover:scale-[1.03] active:scale-95 group/ronda-pill'
                        : 'cursor-default opacity-95'
                    }`}
                    title={!isSessionInVoting ? "Pasa el ratón o pulsa para abrir el menú de opciones" : undefined}
                    id={`ronda-en-curso-pill-${session.id}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-pink-200 animate-pulse shrink-0" />
                    <span>{isUserEnrolledInThisRound ? 'Ronda en la que estás participando' : `Canal ${getChannelCleanName(currentChannel)} • Ronda en Curso`}</span>
                    {!isSessionInVoting && (
                      <span className="text-[7.5px] text-white/90 transition-transform group-hover/ronda-pill:translate-y-0.5">▼</span>
                    )}
                  </button>

                  {/* Main Round Title (Elegant Dark Serif matching image.png) */}
                  <h3 className="text-sm sm:text-base md:text-lg font-serif font-extrabold text-[#1a1416] drop-shadow-[0_1px_6px_rgba(255,255,255,0.95)] uppercase tracking-wide leading-tight m-0 mt-0.5 flex items-center justify-center gap-1.5 flex-wrap">
                    <span>{roundTitle}</span>
                  </h3>

                  {/* Subtitle with accent lines: 10€ Inscripción • 10 Participantes */}
                  <div className="flex items-center justify-center gap-2 mt-1 mb-1">
                    <span className="h-[1.5px] w-7 sm:w-9 bg-gradient-to-r from-transparent to-[#c8b2b6] rounded-full" />
                    <span className="text-[8.5px] sm:text-[9.5px] font-bold text-[#3f3337] tracking-wider uppercase flex items-center gap-1.5 bg-[#f4e9ec]/95 px-3 py-0.5 rounded-full border border-[#d6c2c6] shadow-2xs">
                      <span>{feeInfo.feeShort} Inscripción</span>
                      <span className="text-[#9e868c]">•</span>
                      <span>10 Participantes</span>
                    </span>
                    <span className="h-[1.5px] w-7 sm:w-9 bg-gradient-to-l from-transparent to-[#c8b2b6] rounded-full" />
                  </div>
                </div>

                {/* 🌸 CENTRAL STAGE CARD (Crisp White Pearl Luxury Card matching image.png) */}
                <div 
                  className="w-full relative z-20 bg-white/95 backdrop-blur-sm border-[1.5px] border-[#cbb1b6] rounded-2xl sm:rounded-3xl p-2 sm:p-3 shadow-[0_12px_32px_rgba(135,90,105,0.14)] flex flex-col items-center text-center mt-1 mb-auto transition-all shrink min-h-0"
                  id={`central-stage-card-${session.id}`}
                >
                  {isSessionInVoting ? (
                    /* 🗳️ 10-MINUTE VOTING STAGE CARD (Pearl Pink & White luxury design) */
                    <div className="w-full flex flex-col items-center animate-fade-in" id={`voting-phase-view-${session.id}`}>
                      {/* Top Pill Badge */}
                      <div
                        className="inline-flex items-center gap-1.5 bg-[#e11d74] border border-[#be185d]/30 text-white px-3.5 py-0.5 rounded-full text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider mb-2 shadow-sm select-none"
                        id={`voting-pill-badge-${session.id}`}
                      >
                        <span className="w-2 h-2 rounded-full bg-pink-200 animate-pulse shrink-0" />
                        <span>🗳️ CUENTA ATRÁS • 10 MINUTOS PARA VOTAR</span>
                      </div>

                      {/* 🌸 PEARL PINK GLOWING CONTAINER BOX */}
                      <div className="w-full bg-[#fdf6f7] border border-[#dfc8cc] shadow-inner rounded-2xl p-2 sm:p-2.5 flex flex-col gap-2 mb-2">
                        {/* Top Row: Left 10 min votación, Center 09:31, Right Ronda 10/10 (10m) */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-left">
                            <span className="text-sm sm:text-base">⏱️</span>
                            <div>
                              <span className="text-[7px] sm:text-[7.5px] text-[#5c4f53] font-black uppercase tracking-wider block">CUENTA ATRÁS</span>
                              <span className="text-[11px] sm:text-[12px] text-[#1a1416] font-black block leading-none">10 min</span>
                              <span className="text-[8px] text-[#6d5c61] block leading-tight">votación</span>
                            </div>
                          </div>

                          {/* White digital pill timer with bold black font */}
                          <button
                            type="button"
                            onClick={() => {
                              const activeSessionId = session.id;
                              const now = Date.now();
                              localStorage.setItem(`finanzas_voting_end_time_${activeSessionId}`, String(now + 3 * 1000));
                              localStorage.setItem(`finanzas_active_session_start_${activeSessionId}`, String(now - (3597 * 1000)));
                              localStorage.setItem(`finanzas_voting_phase_timer_${activeSessionId}`, '3');
                              setSessionVotingTimerMap(prev => ({ ...prev, [session.id]: 3 }));
                              if (setVotingPhaseTimer) setVotingPhaseTimer(3);
                              if (setSystemVoiceNotification) {
                                setSystemVoiceNotification({
                                  show: true,
                                  message: '⚡ Cuenta atrás de votación acelerada a 3s para prueba de escrutinio.'
                                });
                              }
                            }}
                            title="Cuenta atrás de 10 minutos (Clic para acelerar a 3s)"
                            className="custom-bg bg-white hover:bg-[#fff8fa] text-[#1a1416] font-sans text-xl sm:text-2xl font-black px-5 sm:px-6 py-1 rounded-xl sm:rounded-2xl shadow-[0_4px_12px_rgba(0,0,0,0.08)] tracking-wider border border-[#ede2e4] cursor-pointer select-none transition active:scale-95"
                          >
                            {displayVotingTimer}
                          </button>

                          <div className="text-right shrink-0">
                            <span className="text-[7px] sm:text-[7.5px] text-[#5c4f53] block font-black uppercase tracking-wider">RONDA</span>
                            <span className="font-sans text-[#e11d74] font-black text-xs sm:text-sm block leading-tight">10/10</span>
                            <span className="font-sans text-[#e11d74] font-bold text-[8.5px] sm:text-[9px] block leading-tight">(10m)</span>
                          </div>
                        </div>

                        {/* Middle Banner: TIENEN 10 MINUTOS PARA VOTAR. */}
                        <div className="w-full bg-white border border-[#e11d74]/40 rounded-full py-1.5 px-3 text-center shadow-2xs">
                          <span className="text-[#1a1416] font-black text-xs sm:text-[13px] tracking-wider uppercase">
                            TIENEN 10 MINUTOS PARA VOTAR.
                          </span>
                        </div>

                        {/* Subtle rose gradient progress bar */}
                        <div className="w-full bg-[#efdee2] h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-[#d4a5ae] via-[#e879a0] to-[#e11d74] rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min(100, Math.max(3, (currentVotingSecs / 600) * 100))}%` }}
                          />
                        </div>
                      </div>

                      {/* Action Buttons: Magenta "📁 VOTAR PROYECTOS" (only if user paid/enrolled in this round) and White "📷 LIVE" */}
                      <div className="w-full flex flex-col gap-1.5">
                        {isUserEnrolledInThisRound && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFinanzasSessionIndex(index);
                              const lucasIdx = participants.findIndex(p => 
                                p.name?.toLowerCase().includes('lucas') || 
                                p.id === 'trab-1' || 
                                p.id === 'lucas' || 
                                p.username?.toLowerCase().includes('lucas')
                              );
                              const targetIdx = lucasIdx !== -1 ? lucasIdx : 0;
                              if (setVotingProjectSlideIndex) {
                                setVotingProjectSlideIndex(targetIdx);
                              }
                              const lucasUser = participants[targetIdx] || participants[0];
                              if (setSelectedFinanzasUser && lucasUser) {
                                setSelectedFinanzasUser(lucasUser);
                              }
                              setSessionSelectedPresenterMap(prev => ({ ...prev, [session.id]: lucasUser }));
                              setShowVotingProjectsModal(true);
                              if (setSystemVoiceNotification) {
                                setSystemVoiceNotification({
                                  show: true,
                                  message: '🗳️ Abriendo panel de votación: selecciona tu proyecto favorito entre los 10 participantes.'
                                });
                              }
                            }}
                            className="custom-bg w-full bg-gradient-to-r from-[#df1773] to-[#ec167f] hover:brightness-110 text-white font-black text-xs sm:text-[13px] py-2 sm:py-2.5 px-4 rounded-full uppercase tracking-wider transition active:scale-95 shadow-sm border border-[#be185d]/20 flex items-center justify-center gap-2 cursor-pointer font-sans"
                            id={`btn-votar-proyectos-${session.id}`}
                          >
                            <span className="text-sm">📁</span>
                            <span>VOTAR PROYECTOS</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setActiveFinanzasSessionIndex(index);
                            const next = !showTenWindowsVotingLive;
                            setShowTenWindowsVotingLive(next);
                            setLocalCameraFullscreenOverride(false);
                            setIsPresenterCameraFullscreen(false);
                            setIsWatchingPresenterCamera(false);
                            if (setEnlargedWindowUser) setEnlargedWindowUser(null);
                            setShowVotingProjectsModal(false);
                            setShowFinanzasInscriptionInChannel(false);
                            stopLucasTorresSpeech();
                            if (setSystemVoiceNotification) {
                              setSystemVoiceNotification({
                                show: true,
                                message: next
                                  ? '👥 Abriendo las 10 ventanas en vivo de los participantes online.'
                                  : 'Cerrando las 10 ventanas en vivo.'
                              });
                            }
                          }}
                          className="custom-bg w-full font-black text-xs sm:text-[13px] py-2 sm:py-2.5 px-4 rounded-full uppercase tracking-wider transition active:scale-95 shadow-2xs border flex items-center justify-center gap-2 cursor-pointer bg-white hover:bg-[#fdf5f7] text-[#1a1416] border-[#8b4a5e]"
                          id={`btn-live-voting-${session.id}`}
                          title={showTenWindowsVotingLive ? "Cerrar las 10 ventanas en vivo" : "Abrir las 10 ventanas de los participantes online"}
                        >
                          <Camera className="w-3.5 h-3.5 shrink-0 text-[#1a1416]" />
                          <span>{showTenWindowsVotingLive ? 'DETENER LIVE' : 'LIVE'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* 🔴 5-MINUTE EXPOSITION CARD (Matching image.png) */
                    <div className="w-full flex flex-col items-center animate-fade-in" id={`exposition-phase-view-${session.id}`}>
                      {/* Top Badge: TURNO X DE 10 • EN EXPOSICIÓN */}
                      <button
                        type="button"
                        onClick={() => {
                          const nextTurnIdx = (turnNumber % participants.length);
                          const nextPresenter = participants[nextTurnIdx];
                          if (nextPresenter) {
                            setSessionSelectedPresenterMap(prev => ({ ...prev, [session.id]: nextPresenter }));
                            if (setSelectedFinanzasUser) setSelectedFinanzasUser(nextPresenter);
                            if (setSystemVoiceNotification) {
                              setSystemVoiceNotification({
                                show: true,
                                message: `🎤 Turno ${nextTurnIdx + 1} de 10: ${nextPresenter.name} en exposición.`
                              });
                            }
                          }
                        }}
                        title="Haz clic para avanzar al siguiente turno de exposición de la ronda"
                        className="custom-bg inline-flex items-center gap-1.5 bg-gradient-to-r from-[#df1773] via-[#e91e78] to-[#d81b70] hover:brightness-110 active:scale-95 border border-[#be185d]/20 text-white px-3.5 py-0.5 rounded-full text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider mb-1.5 shadow-sm cursor-pointer transition select-none"
                        id={`btn-turno-badge-${session.id}`}
                      >
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <span className="w-2 h-2 rounded-full bg-pink-200 animate-pulse" />
                          <span className="w-2 h-2 rounded-full bg-[#fb7185]" />
                        </span>
                        <span>{showParticipantsGatheringModal ? 'SALA DE ESPERA • ESPERANDO 10 PARTICIPANTES' : `TURNO ${turnNumber} DE 10 • EN EXPOSICIÓN`}</span>
                      </button>

                      {/* Presenter Profile Spotlight */}
                      <div className="flex flex-col items-center gap-0.5 mb-1">
                        <div className="relative mb-1">
                          <img
                            src={presenter.avatar}
                            alt={presenter.name}
                            className="w-11 h-11 sm:w-13 sm:h-13 rounded-full object-cover border-2 border-[#cbb1b6] ring-2 ring-[#f3d9e0] shadow-sm"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-[#e11d74] text-white text-[6.5px] sm:text-[7.5px] font-black px-2 py-0.2 rounded-full uppercase tracking-wider whitespace-nowrap shadow-sm">
                            {showParticipantsGatheringModal ? 'EN ESPERA' : 'EN VIVO'}
                          </span>
                        </div>

                        <h4 className="font-serif font-extrabold text-[#1a1416] text-sm sm:text-base mt-0.5 tracking-tight leading-tight">
                          {presenter.name}
                        </h4>
                        <span className="text-[8.5px] sm:text-[9.5px] text-[#e11d74] font-black uppercase tracking-wider">
                          {presenter.role || 'PATRONISTA TEXTIL'}
                        </span>
                        <span className="text-[7.5px] sm:text-[8.5px] text-[#5e5256] italic">
                          Exposición de 5 minutos en directo
                        </span>
                        {/* Audio exposition live indicator */}
                        {(() => {
                          const isAlessiaVoice = presenter.name?.includes('Alessia') || presenter.id === 'f-1';
                          const voicePresenterName = isAlessiaVoice ? 'Alessia Vance' : (presenter.name?.includes('Lucas') ? 'Lucas Torres' : presenter.name);
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                resumeOrStartLucasSpeech();
                              }}
                              title={`Voz en directo de ${voicePresenterName} activa. Pulsa para escuchar la presentación.`}
                              className={`custom-bg flex items-center gap-1.5 mt-1 px-3 py-0.5 rounded-full border text-[8px] sm:text-[8.5px] font-bold shadow-xs transition active:scale-95 cursor-pointer select-none ${
                                isLucasTorresSpeaking
                                  ? 'bg-[#e11d74] border-[#be185d]/30 text-white shadow-[0_2px_10px_rgba(225,29,116,0.35)]'
                                  : 'bg-[#e11d74]/95 border-[#be185d]/20 text-white hover:bg-[#e11d74]'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full bg-pink-100 shrink-0 ${isLucasTorresSpeaking ? 'animate-ping' : ''}`} />
                              <span className="font-extrabold">{isLucasTorresSpeaking ? `${voicePresenterName} hablando en directo...` : 'Voz en directo conectada'}</span>
                              <span className="flex items-end gap-0.5 h-2 ml-0.5">
                                <span className={`w-0.5 bg-pink-200 transition-all ${isLucasTorresSpeaking ? 'h-2.5 animate-pulse' : 'h-1'}`} />
                                <span className={`w-0.5 bg-pink-200 transition-all ${isLucasTorresSpeaking ? 'h-3 animate-pulse delay-75' : 'h-1.5'}`} />
                                <span className={`w-0.5 bg-pink-200 transition-all ${isLucasTorresSpeaking ? 'h-2 animate-pulse delay-150' : 'h-1'}`} />
                              </span>
                            </button>
                          );
                        })()}
                      </div>

                      {/* ⏱️ COUNTDOWN TIMER WIDGET (Matching image.png: soft blush box, crisp white digital pill timer) */}
                      <div className="w-full bg-[#fdf6f7] border border-[#dfc8cc] rounded-2xl p-2 sm:p-2.5 flex flex-col gap-1.5 shadow-inner my-1.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 text-left">
                            <span className="text-sm">⏱️</span>
                            <div>
                              <span className="text-[7px] sm:text-[7.5px] text-[#5c4f53] font-black uppercase tracking-wider block">CUENTA ATRÁS</span>
                              <span className="text-[10px] sm:text-[11px] text-[#1a1416] font-black block leading-tight">5 min exposición</span>
                            </div>
                          </div>

                          {/* White elevated digital pill timer with bold black font (Strictly matching image.png) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (isCurrentlyActiveRound) {
                                handlePresenterFinalize(session, index);
                              } else {
                                scrollToRound(index);
                              }
                            }}
                            title="Cuenta atrás (5 min de exposición)"
                            className="custom-bg bg-white hover:bg-[#fff9fa] text-[#1a1416] font-sans text-lg sm:text-xl font-black px-4 sm:px-5 py-1 rounded-xl shadow-[0_3px_10px_rgba(0,0,0,0.08)] border border-[#ede2e4] cursor-pointer transition active:scale-95 select-none"
                          >
                            {formattedTimer}
                          </button>

                          <div className="text-right shrink-0">
                            <span className="text-[7px] sm:text-[7.5px] text-[#5c4f53] block font-black uppercase tracking-wider">RONDA</span>
                            <span className="font-sans text-[#e11d74] font-black text-[9.5px] sm:text-[10.5px] block leading-tight">
                              {turnNumber}/10 (50m)
                            </span>
                          </div>
                        </div>

                        {/* Subtle Blush-Rose Progress Bar */}
                        <div className="w-full bg-[#efdee2] h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-[#d4a5ae] via-[#e879a0] to-[#e11d74] rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min(100, Math.max(10, (timerVal / 300) * 100))}%` }}
                          />
                        </div>
                      </div>

                      {/* ACTION BUTTONS (Matching image.png: vibrant magenta MICRO ON & FINALIZAR, clean white LIVE) */}
                      <div className="w-full flex flex-col gap-1.5">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const willBeOn = !isBroadcastMicOn || isMuted;
                              if (toggleBroadcastMic) {
                                toggleBroadcastMic();
                              }
                              if (willBeOn) {
                                resumeOrStartLucasSpeech();
                              } else {
                                stopLucasTorresSpeech();
                              }
                            }}
                            className={`custom-bg w-full py-1.5 sm:py-2 px-3 rounded-full font-black text-[10px] sm:text-[11px] uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border shadow-sm ${
                              isBroadcastMicOn && !isMuted
                                ? 'bg-gradient-to-r from-[#df1773] to-[#ec167f] hover:brightness-110 text-white border-[#be185d]/20'
                                : 'bg-[#f4e9ec] hover:bg-[#ead8dd] text-[#5c4f53] border-[#d6c2c6]'
                            }`}
                            title={isBroadcastMicOn && !isMuted ? "Micrófono encendido: Lucas Torres está hablando. Pulsa para silenciar" : "Micrófono apagado. Pulsa para encender y escuchar a Lucas Torres"}
                          >
                            <Mic className={`w-3.5 h-3.5 shrink-0 ${isBroadcastMicOn && !isMuted ? 'text-white' : 'text-[#5c4f53]'}`} />
                            <span className="truncate">{isBroadcastMicOn && !isMuted ? 'MICRO ON' : 'MICRO OFF'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handlePresenterFinalize(session, index);
                            }}
                            className="custom-bg w-full bg-gradient-to-r from-[#df1773] to-[#ec167f] hover:brightness-110 text-white font-black text-[10px] sm:text-[11px] py-1.5 sm:py-2 px-3 rounded-full shadow-sm uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border border-[#be185d]/20"
                            id={`btn-finalizar-turno-${session.id}`}
                          >
                            <Square className="w-2.5 h-2.5 fill-white text-white shrink-0" />
                            <span className="truncate">FINALIZAR</span>
                          </button>
                        </div>

                        {/* LIVE CAMERA BUTTON */}
                        {(() => {
                          const isLiveActiveBtn = showTenWindowsVotingLive;

                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveFinanzasSessionIndex(index);
                                const next = !showTenWindowsVotingLive;
                                setShowTenWindowsVotingLive(next);
                                setLocalCameraFullscreenOverride(false);
                                setIsPresenterCameraFullscreen(false);
                                setIsWatchingPresenterCamera(false);
                                if (setEnlargedWindowUser) setEnlargedWindowUser(null);
                                setShowVotingProjectsModal(false);
                                setShowFinanzasInscriptionInChannel(false);
                                stopLucasTorresSpeech();
                                if (setSystemVoiceNotification) {
                                  setSystemVoiceNotification({
                                    show: true,
                                    message: next
                                      ? '👥 Abriendo las 10 ventanas en vivo de los participantes online.'
                                      : 'Cerrando las 10 ventanas en vivo.'
                                  });
                                }
                              }}
                              className={`custom-bg w-full py-1.5 sm:py-2 px-3 rounded-full font-black text-[10px] sm:text-[11px] uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border shadow-2xs ${
                                isLiveActiveBtn
                                  ? 'bg-gradient-to-r from-[#df1773] to-[#ec167f] text-white border-[#be185d] shadow-[0_0_14px_rgba(225,29,116,0.45)] animate-pulse'
                                  : 'bg-white hover:bg-[#fdf5f7] text-[#1a1416] border-[#8b4a5e]'
                              }`}
                              id={`btn-live-camera-${session.id}`}
                              title={showTenWindowsVotingLive ? "Cerrar las 10 ventanas en vivo" : "Abrir las 10 ventanas de los participantes online"}
                            >
                              {isLiveActiveBtn ? (
                                <>
                                  <Camera className="w-3.5 h-3.5 shrink-0 text-white" />
                                  <span>Detener Live</span>
                                </>
                              ) : (
                                <>
                                  <Camera className="w-3.5 h-3.5 shrink-0 text-[#1a1416]" />
                                  <span>Live</span>
                                </>
                              )}
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>

                {/* 🎛️ SENSOR INFERIOR DE LA PANTALLA: muestra el panel de participantes y botones solo al pasar el puntero por la parte inferior */}
                <div
                  className="absolute inset-x-0 bottom-0 h-24 z-25 pointer-events-auto cursor-pointer select-none"
                  id={`finanzas-bottom-hover-sensor-${session.id}`}
                  onMouseEnter={() => handleBottomParticipantsEnter(session.id)}
                  onMouseLeave={() => handleBottomParticipantsLeave(session.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredBottomPanelSessionId(prev => (prev === session.id ? null : session.id));
                  }}
                />

                {/* 👥 10 PARTICIPANTES PANEL (Solo visible al pasar el puntero por la parte inferior de la pantalla) */}
                <div 
                  className={`absolute inset-x-2 xs:inset-x-2.5 sm:inset-x-3.5 bottom-2 sm:bottom-2.5 z-30 bg-white/92 backdrop-blur-md border border-[#dfccd0] rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 shadow-[0_10px_32px_rgba(135,90,105,0.18)] flex flex-col gap-1.5 box-border transition-all duration-200 ease-out ${
                    hoveredBottomPanelSessionId === session.id
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                  id={`finanzas-live-participants-panel-${session.id}`}
                  onMouseEnter={() => handleBottomParticipantsEnter(session.id)}
                  onMouseLeave={() => handleBottomParticipantsLeave(session.id)}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header: Magenta pulsing dot + Round Title (left) & 10 ONLINE (right) */}
                  <div className="flex items-center justify-between px-1 w-full gap-2">
                    <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#e11d74] animate-pulse shadow-sm shadow-pink-500/40 shrink-0" />
                      <span className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-[#1a1416] truncate font-sans">
                        {roundTitle}
                      </span>
                    </div>
                    <span className="bg-[#e11d74] text-white text-[8.5px] sm:text-[9.5px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider shadow-xs shrink-0">
                      10 ONLINE
                    </span>
                  </div>

                  {/* 2x5 Grid of 10 participants */}
                  <div className="grid grid-cols-5 gap-1.5 select-none w-full max-w-full mx-auto box-border" id={`finanzas-grid-2x5-${session.id}`}>
                    {participants.slice(0, 10).map((userObj, idx) => {
                      const isChosenInSpotlight = (
                        userObj.id === presenter.id ||
                        userObj.name === presenter.name ||
                        idx === (turnNumber - 1)
                      );

                      const rawName = userObj.name.split(' ')[0];
                      const displayName = rawName.length > 5 ? rawName.slice(0, 4) + '...' : rawName;

                      return (
                        <button
                          key={userObj.id || idx}
                          type="button"
                          onClick={() => {
                            const turnIdx = idx;
                            setSessionSelectedPresenterMap(prev => ({ ...prev, [session.id]: userObj }));
                            setSessionExpositionTimerMap(prev => ({ ...prev, [session.id]: 300 }));
                            if (setSelectedFinanzasUser) setSelectedFinanzasUser(userObj);

                            // Audio chime for turn switch
                            try {
                              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                              if (audioCtx.state === 'suspended') audioCtx.resume();
                              const osc = audioCtx.createOscillator();
                              const gain = audioCtx.createGain();
                              osc.connect(gain);
                              gain.connect(audioCtx.destination);
                              osc.frequency.setValueAtTime(659.25, audioCtx.currentTime);
                              gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
                              gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
                              osc.start();
                              osc.stop(audioCtx.currentTime + 0.35);
                            } catch (e) {}

                            if (setSystemVoiceNotification) {
                              setSystemVoiceNotification({
                                show: true,
                                message: `⏱️ Turno ${turnIdx + 1} de 10: ${userObj.name} (5 min de exposición)`
                              });
                            }
                          }}
                          className={`custom-bg aspect-square min-h-[26px] xs:min-h-[30px] sm:min-h-[44px] rounded-xl sm:rounded-2xl overflow-hidden relative transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-sm flex flex-col justify-start p-0.5 sm:p-1 box-border cursor-pointer ${
                            isChosenInSpotlight
                              ? 'border-2 border-[#e11d74] ring-2 ring-[#e11d74]/40 shadow-[0_0_12px_rgba(225,29,116,0.35)] scale-[1.02]'
                              : 'border border-[#d6c2c6] hover:border-[#e11d74]/70 bg-slate-100'
                          }`}
                          title={`Turno ${idx + 1} de 10: ${userObj.name}`}
                        >
                          <img
                            src={userObj.avatar}
                            alt={userObj.name}
                            className="absolute inset-0 w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full border border-white/80 shadow-xs animate-pulse z-10 bg-[#e11d74]" />

                          <div className="relative z-10 self-center backdrop-blur-xs text-center py-0.5 px-1.5 min-w-0 max-w-[92%] overflow-hidden rounded-md box-border shadow-md bg-[#1a1416]/85 mt-auto">
                            <span className="text-[8px] xs:text-[9px] sm:text-[9.5px] font-black block truncate leading-tight text-white">
                              {displayName}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inscription Button: ✍️ Inscribirse en una ronda de (10 euros) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();

                      const isUnlockedByVote = localStorage.getItem('finanzas_results_unlocked_by_vote_v1') === 'true';
                      const isPendingClose =
                        isUnlockedByVote && (
                          isContestPendingClose ||
                          localStorage.getItem('finanzas_contest_pending_close') === 'true' ||
                          showFinanzasResults
                        );

                      if (isPendingClose) {
                        setIsContestPendingClose(true);
                        if (setShowFinanzasResults) setShowFinanzasResults(true);
                        try {
                          localStorage.setItem('finanzas_contest_pending_close', 'true');
                        } catch (e) {}
                        if (setSystemVoiceNotification) {
                          setSystemVoiceNotification({
                            show: true,
                            message: '⚠️ Debes hacer clic en el botón "Cerrar Concurso" antes de continuar.'
                          });
                        }
                        const resultsElem = document.getElementById('finanzas-results-in-channel') || 
                                            document.getElementById('finanzas-results-locked-screen') ||
                                            document.getElementById(`finanzas-results-in-channel-${session.id}`) ||
                                            document.getElementById('podium-scrollable-content-wrapper') ||
                                            document.getElementById('podium-results-screen');
                        if (resultsElem) {
                          resultsElem.scrollIntoView({ behavior: 'smooth' });
                        }
                        return;
                      }

                      const currentEnrolledSessionId = localStorage.getItem('finanzas_target_session_id');
                      const isAlreadyParticipating = 
                        localStorage.getItem('finanzas_user_participating') === 'true' || 
                        localStorage.getItem('user_paid_finanzas_session') === 'true';

                      if (isAlreadyParticipating && currentEnrolledSessionId && currentEnrolledSessionId !== session.id) {
                        if (setSystemVoiceNotification) {
                          setSystemVoiceNotification({
                            show: true,
                            message: '⚠️ Ya estás participando en una ronda activa. Debes finalizarla y pulsar en "Cerrar Concurso" antes de inscribirte en otra ronda.'
                          });
                        }
                        return;
                      }

                      const sessionFee = session?.entryFee || 10;
                      const currentUserBalance = typeof userProfile?.balance === 'number' ? userProfile.balance : 0;
                      if (currentUserBalance < sessionFee) {
                        if (onExecutePaymentAndJoinSession) {
                          onExecutePaymentAndJoinSession(session);
                        }
                        return;
                      }

                      const is1000EuroRound = sessionFee === 1000 || feeInfo?.feeInWords?.includes('1.000');

                      if (is1000EuroRound) {
                        // 🌟 En la ronda de 1.000 euros (RONDA GLAMOUR ✨), redirigir directamente a la ronda
                        // y comenzar por la página de la captura image.png con 5 minutos de exposición por participante
                        let targetIdx = activeSessionsOnly.findIndex(s => 
                          s.entryFee === 1000 || 
                          s.id === 'sess-empresarios-1' || 
                          s.title?.toUpperCase().includes('GLAMOUR') || 
                          s.category?.toUpperCase().includes('GLAMOUR')
                        );
                        if (targetIdx === -1) targetIdx = index;
                        const targetSession = activeSessionsOnly[targetIdx] || session;

                        setActiveFinanzasSessionIndex(targetIdx);
                        scrollToRound(targetIdx);

                        // Cerrar modales para ver limpia la pantalla de la captura image.png
                        if (setShowParticipantsGatheringModal) {
                          setShowParticipantsGatheringModal(false);
                        }
                        setShowVotingProjectsModal(false);
                        setShowFinanzasInscriptionInChannel(false);
                        setShowProjectDetailsInPopup(false);
                        setDetailProjectUser(null);
                        setActiveChannelsMenuSessionId(null);
                        if (setShowFinanzasResults) setShowFinanzasResults(false);
                        if (setShowFinanzasRecount) setShowFinanzasRecount(false);

                        // Garantizar que la ronda comience en la fase de exposición de 5 minutos
                        setSessionVotingPhaseMap(prev => {
                          const next = { ...prev, [targetSession.id]: false };
                          try {
                            localStorage.setItem('finanzas_session_voting_phase_map', JSON.stringify(next));
                            localStorage.setItem(`finanzas_is_voting_phase_active_${targetSession.id}`, 'false');
                          } catch (err) {}
                          return next;
                        });

                        // Reiniciar la cuenta atrás de 5 minutos (300 segundos) para el participante
                        setSessionExpositionTimerMap(prev => ({ ...prev, [targetSession.id]: 300 }));

                        // Asignar el Turno 1 con Alessia Vance como ponente en directo (captura image.png)
                        const targetParticipants = getSessionParticipants(targetSession);
                        const firstPresenter = targetParticipants[0] || FINANZAS_USERS[0];
                        setSessionSelectedPresenterMap(prev => ({ ...prev, [targetSession.id]: firstPresenter }));
                        if (setSelectedFinanzasUser) {
                          setSelectedFinanzasUser(firstPresenter);
                        }

                        // Conectar e iniciar la voz en directo de la ponente
                        resumeOrStartLucasSpeech();

                        try {
                          localStorage.setItem(`user_paid_session_${targetSession.id}`, 'true');
                          localStorage.setItem('finanzas_user_participating', 'true');
                          localStorage.setItem('finanzas_user_is_participating', 'true');
                          localStorage.setItem('finanzas_target_session_id', targetSession.id);
                          localStorage.setItem('finanzas_active_session_fee', '1000');
                        } catch (err) {}

                        if (onExecutePaymentAndJoinSession) {
                          onExecutePaymentAndJoinSession(targetSession);
                        }

                        if (setSystemVoiceNotification) {
                          setSystemVoiceNotification({
                            show: true,
                            message: '✨ Inscripción confirmada en la Ronda Glamour (1.000€). Comienza el Turno 1 con 5 minutos de exposición.'
                          });
                        }
                        return;
                      }

                      setActiveFinanzasSessionIndex(index);

                      // 1. Guardar en localStorage que el usuario está inscrito
                      try {
                        localStorage.setItem(`user_paid_session_${session.id}`, 'true');
                        localStorage.setItem('finanzas_user_participating', 'true');
                        localStorage.setItem('finanzas_user_is_participating', 'true');
                        localStorage.setItem('finanzas_target_session_id', session.id);
                        localStorage.setItem(`finanzas_is_voting_phase_active_${session.id}`, 'false');
                        localStorage.setItem('finanzas_is_voting_phase_active', 'false');
                        localStorage.removeItem(`finanzas_is_voting_phase_active_${session.id}`);
                        localStorage.removeItem('finanzas_is_voting_phase_active');
                      } catch (err) {}

                      // 2. Cerrar modales superpuestos y NUNCA abrir la sala de espera
                      setShowVotingProjectsModal(false);
                      setShowFinanzasInscriptionInChannel(false);
                      setShowProjectDetailsInPopup(false);
                      setDetailProjectUser(null);
                      if (setShowFinanzasResults) setShowFinanzasResults(false);
                      if (setShowFinanzasRecount) setShowFinanzasRecount(false);
                      if (setShowParticipantsGatheringModal) {
                        setShowParticipantsGatheringModal(false);
                      }

                      // 3. Salir INMEDIATAMENTE de la fase de votación de 10 min y activar la página de exposición de 5 minutos (image.png)
                      setSessionVotingPhaseMap(prev => {
                        const updated = { ...prev, [session.id]: false };
                        try {
                          localStorage.setItem('finanzas_session_voting_phase_map', JSON.stringify(updated));
                        } catch (e) {}
                        return updated;
                      });

                      // Sincronizar cuenta atrás de 5 minutos para el turno 1 de exposición (exactamente 4:29 / 5:00 de image.png)
                      const now = Date.now();
                      try {
                        localStorage.setItem(`finanzas_active_session_start_${session.id}`, String(now - (31 * 1000)));
                      } catch (e) {}
                      setSessionExpositionTimerMap(prev => ({
                        ...prev,
                        [session.id]: 269
                      }));

                      // Asegurar que el presentador del turno 1 está en foco
                      const turn1Presenter = participants[0];
                      if (turn1Presenter) {
                        setSessionSelectedPresenterMap(prev => ({ ...prev, [session.id]: turn1Presenter }));
                        if (setSelectedFinanzasUser) setSelectedFinanzasUser(turn1Presenter);
                      }

                      // 4. Notificar al componente padre para procesar inscripción, pago y añadir a Adriana Lima
                      if (onExecutePaymentAndJoinSession) {
                        onExecutePaymentAndJoinSession(session);
                      }

                      if (setSystemVoiceNotification) {
                        setSystemVoiceNotification({
                          show: true,
                          message: `🎤 ¡Inscripción confirmada (${feeInfo.feeShort})! Abriendo la ronda en vivo: cada participante tiene 5 minutos para exponer su proyecto.`
                        });
                      }
                    }}
                    className={`custom-bg w-full font-black text-[11px] sm:text-[12px] py-2 sm:py-2.5 px-3 sm:px-4 rounded-full border shadow-2xs flex items-center justify-center gap-1.5 sm:gap-2 font-sans transition shrink-0 cursor-pointer active:scale-95 ${
                      isContestPendingClose || localStorage.getItem('finanzas_contest_pending_close') === 'true' || showFinanzasResults
                        ? 'bg-[#f4e4e7] text-[#5c4f53] border-[#d6c2c6]'
                        : isUserEnrolledInThisRound
                        ? 'bg-gradient-to-r from-[#df1773] to-[#ec167f] hover:brightness-110 text-white border-[#be185d] shadow-[0_2px_14px_rgba(225,29,116,0.4)]'
                        : 'bg-gradient-to-r from-[#ebd0d4] via-[#e4c1c7] to-[#dfb5bc] hover:brightness-97 text-[#1a1416] border-[#d2aeb4]'
                    }`}
                    id={`btn-inscribirse-ronda-${session.id}`}
                    title={
                      (isContestPendingClose || localStorage.getItem('finanzas_contest_pending_close') === 'true' || showFinanzasResults)
                        ? 'Debes pulsar "Cerrar Concurso" antes de participar en otra ronda de financiación'
                        : isUserParticipating 
                        ? `Estás inscrita como participante (${feeInfo.feeInWords})` 
                        : `Inscribirse en una ronda de (${feeInfo.feeInWords})`
                    }
                  >
                    <span className="text-base shrink-0">
                      {(isContestPendingClose || localStorage.getItem('finanzas_contest_pending_close') === 'true' || showFinanzasResults) ? '🔒' : '✍️'}
                    </span>
                    <span className="truncate min-w-0 font-black">
                      {(isContestPendingClose || localStorage.getItem('finanzas_contest_pending_close') === 'true' || showFinanzasResults)
                        ? '🔒 PENDIENTE: CERRAR CONCURSO'
                        : isUserEnrolledInThisRound
                        ? `Estás inscrita como participante (${feeInfo.feeInWords})`
                        : `Inscribirse en una ronda de (${feeInfo.feeInWords})`}
                    </span>
                  </button>

                  {/* Button: 📋 TOTAL PROYECTOS (matching image.png) */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFinanzasSessionIndex(index);
                      if (setVotingProjectSlideIndex) {
                        setVotingProjectSlideIndex(0);
                      }
                      const firstUser = participants[0];
                      if (setSelectedFinanzasUser && firstUser) {
                        setSelectedFinanzasUser(firstUser);
                      }

                      setShowFinanzasInscriptionInChannel(false);
                      setShowProjectDetailsInPopup(false);
                      setDetailProjectUser(null);
                      setActiveFinanzasPopupUser(null);
                      if (setShowFinanzasResults) setShowFinanzasResults(false);
                      if (setShowFinanzasRecount) setShowFinanzasRecount(false);
                      setShowVotingProjectsModal(true);
                    }}
                    className="custom-bg w-full bg-white hover:bg-[#fdf5f7] text-[#1a1416] font-black text-[10.5px] xs:text-[11px] sm:text-[12px] py-1.5 sm:py-2 px-3 sm:px-4 rounded-full border border-[#d6c2c6] shadow-2xs flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer uppercase tracking-wider font-sans transition active:scale-95 shrink-0 mb-0.5 sm:mb-1"
                    id={`btn-total-proyectos-ronda-${session.id}`}
                    title="Total Proyectos - Ver proyectos de los participantes"
                  >
                    <span className="text-base shrink-0">📋</span>
                    <span className="font-black">TOTAL PROYECTOS</span>
                  </button>
                </div>
              
                {/* 💬 COMENTARIOS DE USUARIOS Y POSIBILIDAD DE COMENTAR - OCUPA TODO EL ANCHO DEL CANAL CON FONDO BLANCO */}
                {isCommentsOpenForThisSession && (
                  <div 
                    className={`absolute inset-x-0 bottom-0 z-50 w-full bg-white rounded-t-3xl border-t border-slate-200/90 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] flex flex-col gap-1.5 animate-slide-up pointer-events-auto text-left transition-all duration-300 ${
                      sessionComments.length <= 1 ? 'p-2.5 sm:p-3 pb-2.5' : 'p-3 sm:p-3.5 pb-3'
                    }`}
                    id={`normal-card-comments-${session.id}`}
                  >
                    <div className="flex items-center justify-between pb-1 shrink-0 px-1 border-b border-slate-100">
                      <div className="flex items-center gap-1.5 text-left">
                        <MessageCircle className="w-3.5 h-3.5 text-rose-500" />
                        <span className="text-[10px] sm:text-[11px] font-black uppercase text-slate-900 tracking-wider">
                          COMENTARIOS ({commentsCount})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveCommentsSessionId(null);
                          setSessionReplyingToMap(prev => ({ ...prev, [session.id]: null }));
                        }}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition active:scale-90"
                        title="Cerrar comentarios"
                        aria-label="Cerrar comentarios"
                      >
                        <X className="w-4 h-4 text-slate-700 stroke-[2.5]" />
                      </button>
                    </div>

                    {/* Comments List - Altura dinámica compacta cuando hay pocos comentarios */}
                    <div className={`w-full overflow-y-auto pr-1 text-left select-text scrollbar-thin scrollbar-thumb-slate-300 flex flex-col transition-all duration-300 ${
                      sessionComments.length === 0
                        ? 'max-h-[36px]'
                        : sessionComments.length === 1
                        ? 'max-h-[54px]'
                        : sessionComments.length === 2
                        ? 'max-h-[105px]'
                        : 'max-h-[140px] sm:max-h-[160px]'
                    }`}>
                      <div className="mt-auto space-y-1.5">
                        {sessionComments.map((comm) => (
                          <div key={comm.id} className="flex items-start gap-2 bg-slate-50 hover:bg-slate-100/80 p-2 rounded-xl border border-slate-200/80 shadow-xs transition group/normal-comm">
                            <img
                              src={comm.userAvatar}
                              alt={comm.userName}
                              className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-300 mt-0.5"
                              onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'; }}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-black text-rose-600 truncate">{comm.userName}</span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="text-[8px] text-slate-400 font-mono">{comm.timeAgo}</span>
                                  {/* Botón eliminar comentario */}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSessionComment(session.id, comm.id)}
                                    className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition cursor-pointer"
                                    title="Eliminar comentario"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              </div>
                              {comm.replyTo && (
                                <div className="text-[8.5px] text-slate-500 font-semibold mb-0.5 flex items-center gap-1">
                                  <span>↩️</span>
                                  <span>En respuesta a <span className="text-rose-600 font-bold">@{comm.replyTo}</span></span>
                                </div>
                              )}
                              <p className="text-[10px] text-slate-800 mt-0.5 leading-snug break-words font-medium">
                                {comm.text}
                              </p>
                              {/* Botón para responder */}
                              <div className="mt-0.5 flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSessionReplyingToMap(prev => ({ ...prev, [session.id]: { id: comm.id, userName: comm.userName } }));
                                  }}
                                  className="text-[9px] font-bold text-slate-500 hover:text-rose-600 flex items-center gap-0.5 transition cursor-pointer px-1 py-0.2 rounded hover:bg-rose-50"
                                >
                                  <Reply className="w-2.5 h-2.5" />
                                  <span>Responder</span>
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCommentLike(session.id, comm.id)}
                              className={`flex flex-col items-center gap-0.5 p-1 transition cursor-pointer shrink-0 ${
                                comm.userLiked ? 'text-rose-600 scale-110' : 'text-slate-400 hover:text-rose-500'
                              }`}
                              title="Me gusta"
                            >
                              <Heart className={`w-3 h-3 ${comm.userLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
                              <span className="text-[8px] font-mono text-slate-500 font-bold">{comm.likes}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Banner de respuesta si se está respondiendo a un comentario */}
                    {sessionReplyingToMap[session.id] && (
                      <div className="flex items-center justify-between bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-lg text-[9.5px] text-rose-700 shrink-0 animate-fade-in">
                        <div className="flex items-center gap-1 font-bold truncate">
                          <Reply className="w-3 h-3 text-rose-500 shrink-0" />
                          <span className="truncate">Respondiendo a @{sessionReplyingToMap[session.id]?.userName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSessionReplyingToMap(prev => ({ ...prev, [session.id]: null }))}
                          className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer ml-1 shrink-0"
                          title="Cancelar respuesta"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    )}

                    {/* Quick Emojis strip - Tap to send directly! */}
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 px-1.5 shrink-0 bg-slate-100 rounded-full border border-slate-200/90 shadow-xs">
                      <span className="text-[8px] text-amber-600 font-black uppercase tracking-wider pl-1 pr-0.5 shrink-0 flex items-center gap-1">
                        <span>⚡</span>
                        <span>ENVIAR EMOJI:</span>
                      </span>
                      {['💖', '🔥', '👏', '🚀', '💯', '😂', '🤩', '🙌', '💡', '💰', '✨', '👍', '💎', '🎉', '🥂', '👑'].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            handleAddSessionComment(session.id, emoji);
                            window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                              detail: { emoji, icon: emoji, pureEmoji: true }
                            }));
                          }}
                          className="p-1 hover:bg-white hover:shadow-xs rounded-lg transition active:scale-130 hover:scale-110 cursor-pointer text-xs shrink-0 select-none text-slate-800"
                          title={`Enviar ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {/* Bloque para escribir con emoji dentro que abre glosario */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddSessionComment(session.id);
                      }}
                      className="relative flex items-center gap-1.5 pt-0.5 shrink-0 w-full"
                    >
                      {/* 📚 Glosario de Emojis que se abre al pulsar en el emoji del bloque */}
                      {renderEmojiGlossary(session.id)}

                      {/* Bloque para escribir comentarios con el emoji dentro */}
                      <div className="flex-1 flex items-center bg-slate-100 border border-slate-300 rounded-full pl-2 pr-2.5 py-1 focus-within:border-rose-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-rose-500/20 transition shadow-inner min-w-0">
                        {/* Emoji en el bloque para escribir: al pinchar sobre él abre el glosario de emojis */}
                        <button
                          type="button"
                          onClick={() => setShowEmojiPickerSessionId(prev => prev === session.id ? null : session.id)}
                          className="p-1 text-base sm:text-lg hover:scale-125 transition active:scale-95 cursor-pointer bg-transparent border-0 shrink-0 leading-none select-none"
                          title="Abrir glosario de emojis"
                          id={`btn-open-emoji-glossary-normal-${session.id}`}
                        >
                          😊
                        </button>

                        <input
                          type="text"
                          value={commentInputMap[session.id] || ''}
                          onChange={(e) => setCommentInputMap(prev => ({ ...prev, [session.id]: e.target.value }))}
                          placeholder={sessionReplyingToMap[session.id] ? `Responder a @${sessionReplyingToMap[session.id]?.userName}...` : "Escribe un comentario o emoji..."}
                          className="flex-1 bg-transparent text-[10px] sm:text-[11px] text-slate-900 placeholder-slate-400 focus:outline-none min-w-0 px-1 py-0.5"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={!(commentInputMap[session.id] || '').trim()}
                        className={`p-2 rounded-full transition cursor-pointer shrink-0 flex items-center justify-center ${
                          (commentInputMap[session.id] || '').trim()
                            ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-md active:scale-95'
                            : 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                        }`}
                        title="Publicar comentario"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )}

              
                {/* 🔊 ZONA CENTRAL IZQUIERDA SENSIBLE AL RATÓN Y BARRA DE VOLUMEN (APARECE SOLO AL PASAR EL PUNTERO POR EL CENTRO-IZQUIERDA) */}
                <div 
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-[380px] sm:h-[460px] w-28 sm:w-36 z-[170] flex items-center pl-2.5 sm:pl-3 group/volumezone pointer-events-auto select-none"
                  id={`volume-hover-zone-${session.id}`}
                  onMouseEnter={() => setIsVolumeHovered(true)}
                  onMouseLeave={() => {
                    if (!isDraggingVolume) setIsVolumeHovered(false);
                  }}
                  onWheel={handleVolumeWheel}
                >
                  {/* Cápsula de volumen vertical más fina y larga */}
                  <div 
                    className={`flex flex-col items-center bg-[#070b14]/95 backdrop-blur-2xl border-[1.5px] border-[#00f2fe]/80 rounded-full py-2.5 px-1 sm:px-1.5 shadow-[0_0_20px_rgba(0,242,254,0.4),0_15px_45px_rgba(0,0,0,0.95)] transition-all duration-300 transform ${
                      isDraggingVolume || isVolumeHovered
                        ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto ring-1 ring-[#00f2fe]/40'
                        : 'opacity-0 -translate-x-4 scale-95 pointer-events-none group-hover/volumezone:opacity-100 group-hover/volumezone:translate-x-0 group-hover/volumezone:scale-100 group-hover/volumezone:pointer-events-auto'
                    } hover:border-[#00f2fe] hover:shadow-[0_0_25px_rgba(0,242,254,0.6)]`}
                    id={`channel-volume-bar-${session.id}`}
                    onPointerDown={handleVolumePointerDown}
                    onPointerMove={handleVolumePointerMove}
                    onPointerUp={handleVolumePointerUp}
                  >
                    {/* Botón Mute / Unmute con altavoz de color cian / esmeralda (estilo captura) */}
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="p-0.5 text-white hover:scale-110 transition cursor-pointer active:scale-90"
                      title={isPresenterCameraAudioMuted || channelVolume === 0 ? "Activar audio" : "Silenciar audio"}
                    >
                      {isPresenterCameraAudioMuted || channelVolume === 0 ? (
                        <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#00f2fe] drop-shadow-[0_0_6px_rgba(0,242,254,0.6)]" />
                      )}
                    </button>

                    {/* Barra deslizante vertical de volumen (Track) - Más fina y larga */}
                    <div 
                      data-volume-track="true"
                      className="relative w-1.5 sm:w-2 h-36 sm:h-44 bg-slate-900/95 border border-slate-700/80 rounded-full cursor-pointer overflow-hidden my-1 flex flex-col justify-end shadow-inner touch-none select-none"
                      title={`Volumen: ${isPresenterCameraAudioMuted ? 0 : channelVolume}%`}
                    >
                      {/* Relleno cian/verde neón brillante desde la base hacia arriba */}
                      <div 
                        className={`w-full rounded-full transition-all duration-75 ${
                          isPresenterCameraAudioMuted || channelVolume === 0 
                            ? 'bg-rose-500/40' 
                            : 'bg-gradient-to-t from-emerald-500 via-teal-400 to-[#00f2fe] shadow-[0_0_12px_rgba(0,242,254,0.8)]'
                        }`}
                        style={{ height: `${isPresenterCameraAudioMuted ? 0 : channelVolume}%` }}
                      />
                    </div>

                    {/* Porcentaje en texto: 100%, 80%, 0% */}
                    <span className="text-[7.5px] sm:text-[8px] font-mono font-black text-white tracking-tighter select-none mt-0.5">
                      {isPresenterCameraAudioMuted ? '0%' : `${channelVolume}%`}
                    </span>
                  </div>
                </div>

                {/* 📱 ZONA CENTRAL DERECHA SENSIBLE AL RATÓN Y BOTONES DE ACCIÓN (Centrada a la mitad de la página) */}
                <div 
                  className="absolute right-0 top-1/2 -translate-y-1/2 h-[340px] sm:h-[380px] w-20 sm:w-24 z-[350] flex items-center justify-end pr-2 sm:pr-3.5 group/actionszone pointer-events-auto select-none"
                  id={`actions-hover-zone-${session.id}`}
                  onMouseEnter={() => setHoveredActionsSessionId(session.id)}
                  onMouseLeave={() => setHoveredActionsSessionId(null)}
                >
                  {/* 📱 TIKTOK ACTION COLUMN ON THE RIGHT */}
                  <div 
                    className={`flex flex-col items-center gap-2.5 sm:gap-3 select-none shrink-0 transition-all duration-300 transform ${
                      hoveredActionsSessionId === session.id
                        ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto'
                        : 'opacity-0 translate-x-4 scale-95 pointer-events-none group-hover/actionszone:opacity-100 group-hover/actionszone:translate-x-0 group-hover/actionszone:scale-100 group-hover/actionszone:pointer-events-auto'
                    }`}
                    id={`tiktok-actions-sidebar-${session.id}`}
                  >
                    {/* Like button with count (e.g. 43.2K) - Queda marcado y lanza lluvia de corazones */}
                    <div className="flex flex-col items-center relative group/channel-heart-zone">
                      {/* Recuadro de emojis dentro del canal - Centrado y con vista cómoda SIEMPRE por delante */}
                      <div 
                        onWheel={(e) => e.stopPropagation()}
                        className={`absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-[400] w-[272px] min-w-[272px] max-w-[272px] box-border flex-col items-center bg-[#0a0e1a]/95 backdrop-blur-2xl border border-slate-700/80 p-2.5 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.95)] ring-1 ring-white/10 animate-fade-in select-none after:content-[''] after:absolute after:-right-4 after:inset-y-0 after:w-6 ${
                        showEmojiPickerSessionId === session.id ? 'flex' : 'hidden group-hover/channel-heart-zone:flex'
                      }`}>
                        {/* Cabecera del recuadro */}
                        <div className="w-full flex items-center justify-between pb-2 mb-1.5 border-b border-white/10 px-1">
                          <div className="flex items-center gap-1.5 text-xs font-black text-white uppercase tracking-wider">
                            <span>✨</span>
                            <span>Reacciones</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-bold">Toca para enviar</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowEmojiPickerSessionId(null);
                              }}
                              className="w-5 h-5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs transition cursor-pointer"
                              title="Cerrar ventana de reacciones"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Rejilla de emojis centrada y cómoda desplazable con ratón */}
                        <div className="grid grid-cols-6 gap-1 w-full justify-items-center max-h-[210px] overflow-y-auto overscroll-contain pr-0.5">
                          {TIKTOK_HEART_HOVER_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleLike(session.id);
                                window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
                                  detail: { emoji, icon: emoji, pureEmoji: true }
                                }));
                                triggerContinuousRain(emoji);
                                setShowEmojiPickerSessionId(null);
                              }}
                              className="w-9 h-9 min-w-9 min-h-9 text-[22px] sm:text-[24px] flex items-center justify-center hover:scale-125 active:scale-90 hover:bg-white/15 rounded-xl transition-all transform cursor-pointer bg-transparent border-0 select-none shrink-0"
                              title={`Enviar ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleLike(session.id)}
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 active:scale-90 cursor-pointer ${
                          likesData.userLiked
                            ? 'bg-[#0b101d]/90 ring-2 ring-[#fe2c55] border-2 border-rose-500 shadow-[0_0_20px_rgba(254,44,85,0.85)] scale-105'
                            : 'bg-slate-800/80 hover:bg-slate-700/90 text-white'
                        }`}
                        title={likesData.userLiked ? "¡Marcado con Me Gusta!" : "Me gusta"}
                        id={`btn-like-heart-${session.id}`}
                      >
                        <Heart 
                          className={`w-5 h-5 transition-transform duration-200 ${
                            likesData.userLiked 
                              ? 'fill-white text-white scale-110 drop-shadow-[0_0_6px_rgba(255,255,255,0.9)] animate-heart-beat' 
                              : 'text-white'
                          }`} 
                        />
                      </button>
                      <span className={`text-[10px] sm:text-[11px] font-bold mt-0.5 transition-colors ${
                        likesData.userLiked ? 'text-[#fe2c55] font-black' : 'text-slate-700 dark:text-slate-200'
                      }`}>
                        {formatCount(likesData.count)}
                      </span>
                    </div>

                    {/* Comment icon with count (e.g. 17) */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (enlargedWindowUser) {
                            window.dispatchEvent(new CustomEvent('toggle-live-comments'));
                            setIsEnlargedCommentsVisible(prev => !prev);
                          } else {
                            setActiveCommentsSessionId(prev => (prev === session.id ? null : session.id));
                          }
                          if (onOpenComments) onOpenComments();
                        }}
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer ${
                          (enlargedWindowUser ? isEnlargedCommentsVisible : isCommentsOpenForThisSession)
                            ? 'bg-rose-600 text-white ring-2 ring-rose-400 shadow-rose-600/50 scale-105'
                            : 'bg-slate-800/80 hover:bg-slate-700/90 text-white'
                        }`}
                        title={
                          enlargedWindowUser
                            ? (isEnlargedCommentsVisible ? "Ocultar comentarios" : "Ver comentarios")
                            : (isCommentsOpenForThisSession ? "Ocultar comentarios" : "Ver comentarios")
                        }
                      >
                        <MessageCircle className="w-5 h-5 text-white" />
                      </button>
                      <span className={`text-[10px] sm:text-[11px] font-bold mt-0.5 ${(enlargedWindowUser ? isEnlargedCommentsVisible : isCommentsOpenForThisSession) ? 'text-rose-400 font-black' : 'text-slate-700 dark:text-slate-200'}`}>
                        {commentsCount}
                      </span>
                    </div>

                    {/* Bookmark / Save icon with count (e.g. 592) */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => handleToggleSave(session.id)}
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-800/80 hover:bg-slate-700/90 text-white flex items-center justify-center shadow-lg transition active:scale-90 cursor-pointer"
                        title="Guardar"
                      >
                        <Bookmark className={`w-5 h-5 ${savesData.userSaved ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
                      </button>
                      <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 dark:text-slate-200 mt-0.5">
                        {formatCount(savesData.count)}
                      </span>
                    </div>
                  </div>
                </div>

                </div>

              </div>
            </div>
          );
        }))}
      </div>

      {/* 🎵 FICHA DEL SONIDO MODAL (Al pulsar el último icono musical de la barra lateral) */}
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
          return [
            ...channelUploadedVideos,
            ...DEFAULT_FASHION_PRESETS,
            ...DEFAULT_FRIENDS_PRESETS,
            ...storedVideos,
          ];
        })()}
        onClose={() => setSoundSheetVideo(null)}
        onSelectVideo={(selectedVid) => {
          const idx = channelUploadedVideos.findIndex((v) => v.id === selectedVid.id);
          if (idx >= 0) {
            setActiveChannelVideoIdx(idx);
          }
        }}
        onUseAudioForNewVideo={(trackFullTitle, audioUrl) => {
          setSoundSheetVideo(null);
          window.dispatchEvent(
            new CustomEvent('open-casting-upload-modal', {
              detail: {
                category: currentChannel === 'Todos' ? 'Fashion' : currentChannel,
                music: trackFullTitle,
                audioUrl,
              },
            })
          );
        }}
      />
    </div>
  );
};
