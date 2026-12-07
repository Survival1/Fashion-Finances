import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, ModelProfile } from '../types';
import { saveLuxuryWatchGift, playLuxuryWatchSoundEffect } from './LuxuryWatchAnimation';
import { depositGiftIntoVault } from '../utils/userGiftsVaultSync';
import {
  ADMIN_HIDDEN_MESSAGES_KEY,
  ADMIN_CHAT_ENFORCEMENT_EVENT,
  refreshChatEnforcementFromServer,
  getActiveChatRestrictionForUser
} from '../utils/adminContentSync';
import { 
  Send, 
  Image, 
  MessageCircle, 
  ShieldAlert, 
  Sparkles, 
  AlertCircle, 
  Search, 
  Users, 
  CheckCheck, 
  Check,
  UserCheck, 
  TrendingUp, 
  UserPlus2,
  Gift,
  X,
  Smile,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

const CHAT_EMOJI_CATEGORIES: Array<{ id: string; label: string; icon: string; emojis: string[] }> = [
  {
    id: 'faces',
    label: 'Caras',
    icon: '😊',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
      '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😗',
      '😙', '😋', '😜', '🤪', '🤩', '🥳', '😎', '😏',
      '🥺', '🥹', '😢', '😭', '😤', '😡', '🤯', '😳',
      '🤭', '🤫', '🤔', '🤗', '😴', '🤤', '😱', '🤩'
    ]
  },
  {
    id: 'love_fashion',
    label: 'Moda y Amor',
    icon: '💖',
    emojis: [
      '❤️', '🩷', '💖', '💗', '💓', '💞', '💕', '💘',
      '💝', '❤️‍🔥', '🤍', '💋', '💄', '💅', '👠', '👗',
      '👜', '👑', '💎', '💍', '✨', '🌟', '⭐', '🔥',
      '💫', '🌹', '💐', '🥂', '🍾', '🎉', '🎊', '🦋'
    ]
  },
  {
    id: 'gestures',
    label: 'Gestos',
    icon: '🫶',
    emojis: [
      '👍', '👏', '🙌', '🫶', '🤝', '🙏', '✌️', '🤞',
      '🫰', '🤟', '👌', '🤌', '👋', '💪', '👀', '💯',
      '✅', '🚀', '📸', '🎬', '🏆', '🥇', '🎁', '💶'
    ]
  }
];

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
  { name: 'Collar de oro 18k', icon: '📿', cost: 1800 },
  { name: 'Un viaje', icon: '✈️', cost: 5000 },
  { name: 'Un coche', icon: '🚗', cost: 50000 },
  { name: 'Una casa', icon: '🏠', cost: 100000 },
  { name: 'Una copa', icon: '🏆', cost: 5 },
  { name: 'Anillo diamantes', icon: '💍', cost: 3500 },
  { name: 'Gafas de moda', icon: '🕶️', cost: 400 },
  { name: 'Vestido de moda', icon: '👗', cost: 100 },
  { name: 'Un avión', icon: '🛩️', cost: 1000000 },
  { name: 'Dos Alas de ángel', icon: '👼', cost: 2 },
  { name: 'Ala de ángel VS', icon: '🪽', cost: 1 },
  { name: 'Collar de oro', icon: '🟡', cost: 100 },
  { name: 'Collar de perlas', icon: '⚪', cost: 80 },
  { name: 'Vestido de gala', icon: '🥻', cost: 3000 },
  { name: 'Zapatos costura', icon: '👠', cost: 800 },
  { name: 'Ramo de rosas', icon: '💐', cost: 20 },
  { name: 'Bolígrafo de oro', icon: '🖊️', cost: 10 },
  { name: 'Reloj', icon: '⌚', cost: 100000 },
  { name: 'Una moneda de oro', icon: '🪙', cost: 2 },
  { name: 'Varias monedas de oro', icon: '🪙✨', cost: 5 },
  { name: 'Tesoro de monedas', icon: '💰', cost: 10 },
  { name: 'Cena de lujo', icon: '🍽️', cost: 250 },
  { name: 'Manos juntas', icon: '🫶', cost: 1 },
  { name: 'Café', icon: '☕', cost: 2 }
];

export interface Patrocinado {
  id: string;
  name: string;
  username: string;
  avatar: string;
  role: 'model' | 'investor';
  registeredAt: string;
  earningsGenerated: number;
  status: 'active' | 'pending' | 'inactive';
}

interface DirectMessageChatProps {
  models: ModelProfile[];
  patrocinados?: Patrocinado[];
  initialMessages: ChatMessage[];
  currentUserId: string;
  currentUserRole?: string;
  currentUserName?: string;
  currentUserUsername?: string;
  currentUserBalance?: number;
  onSendMessage: (msg: ChatMessage) => void;
  selectedContactId?: string;
  onSelectModel?: (model: ModelProfile) => void;
  onPatrocinateClick?: (modelId: string) => void;
  onGiftTransaction?: (giftCostInCoins: number, recipientName: string, recipientIdOrUsername: string) => boolean | void;
  onBack?: () => void;
  sharedDraftImage?: string | null;
  onClearSharedDraftImage?: () => void;
}

interface MessageTarget {
  id: string;
  name: string;
  username: string;
  avatar: string;
  role: 'model' | 'investor' | 'admin' | 'user';
  status: 'active' | 'inactive' | 'offline' | 'online';
}

export default function DirectMessageChat({
  models,
  patrocinados = [],
  initialMessages,
  currentUserId,
  currentUserRole,
  currentUserName,
  currentUserUsername,
  currentUserBalance,
  onSendMessage,
  selectedContactId,
  onSelectModel,
  onPatrocinateClick,
  onGiftTransaction,
  onBack,
  sharedDraftImage = null,
  onClearSharedDraftImage
}: DirectMessageChatProps) {
  // Built-in list of other standard users/contacts on the platform (excluding Adriana Lima as she is current user)
  const defaultStandardContacts: MessageTarget[] = [
    {
      id: 'topf-2',
      name: 'Alessandra Ambrosio',
      username: 'alessandraambrosio_w2',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
      role: 'investor',
      status: 'online'
    },
    {
      id: 'topf-3',
      name: 'Candice Swanepoel',
      username: 'candiceswanepoel_w3',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150',
      role: 'investor',
      status: 'online'
    },
    {
      id: 'topf-4',
      name: 'Jasmine Tookes',
      username: 'jasminetookes_w4',
      avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=150',
      role: 'investor',
      status: 'online'
    },
    {
      id: 'topm-1',
      name: 'Alexander Vance',
      username: 'alexandervance_m1',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
      role: 'investor',
      status: 'online'
    },
    {
      id: 'topm-2',
      name: 'Marcus Sterling',
      username: 'marcussterling_m2',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150',
      role: 'investor',
      status: 'online'
    },
    {
      id: 'usr-1',
      name: 'Elena Rostova',
      username: 'elena_r',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150',
      role: 'user',
      status: 'online'
    }
  ];

  // Helper to determine if a contact is the logged in user (Adriana Lima)
  const isSelf = (target: { id?: string; name?: string; username?: string }) => {
    if (!target) return false;
    if (target.id && currentUserId && target.id === currentUserId) return true;
    if (target.username && currentUserUsername && target.username.toLowerCase() === currentUserUsername.toLowerCase()) return true;
    if (target.name && currentUserName && target.name.toLowerCase() === currentUserName.toLowerCase()) return true;

    // Explicit check: When logged in as Adriana Lima, exclude all Adriana Lima instances
    const isCurrentUserAdriana = 
      !currentUserName || 
      currentUserName.toLowerCase().includes('adriana') || 
      (currentUserUsername && currentUserUsername.toLowerCase().includes('adrianalima')) ||
      currentUserId === 'topf-1' || 
      currentUserId === 'model-1' || 
      currentUserId === 'user-investor' ||
      currentUserId === 'user';

    if (isCurrentUserAdriana) {
      if (target.id === 'topf-1' || target.id === 'model-1' || target.id === 'user-investor') return true;
      if (target.name && target.name.toLowerCase().includes('adriana lima')) return true;
      if (target.username && target.username.toLowerCase().includes('adrianalima')) return true;
    }

    return false;
  };

  // Compile active targets (exclude current user to avoid self-chatting)
  const getCombinedContacts = (): MessageTarget[] => {
    const list: MessageTarget[] = [];
    
    // 1. Add models
    models.forEach(m => {
      if (!isSelf(m)) {
        list.push({
          id: m.id,
          name: m.name,
          username: m.username,
          avatar: m.avatar,
          role: 'model',
          status: m.totalLikes > 100 ? 'online' : 'offline'
        });
      }
    });

    // 2. Add patrocinados (avoid duplicates and exclude self)
    patrocinados.forEach(p => {
      if (!isSelf(p) && !list.some(item => item.username === p.username || item.id === p.id)) {
        list.push({
          id: p.id,
          name: p.name,
          username: p.username,
          avatar: p.avatar,
          role: p.role,
          status: p.status === 'active' ? 'online' : 'offline'
        });
      }
    });

    // 3. Add standard contacts (avoid duplicates and exclude self)
    defaultStandardContacts.forEach(c => {
      if (!isSelf(c) && !list.some(item => item.username === c.username || item.id === c.id)) {
        list.push(c);
      }
    });

    return list;
  };

  const [allContacts, setAllContacts] = useState<MessageTarget[]>(getCombinedContacts());
  const [activeContactId, setActiveContactId] = useState<string>('');
  const [unfoldedContactIds, setUnfoldedContactIds] = useState<{[contactId: string]: boolean}>({});
  const [deletedContactIds, setDeletedContactIds] = useState<string[]>(() => {
    const cached = localStorage.getItem('deleted_chat_contacts');
    return cached ? JSON.parse(cached) : [];
  });
  const [inputText, setInputText] = useState('');
  const [selectedAttachmentImage, setSelectedAttachmentImage] = useState<string | null>(sharedDraftImage);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const [chatFeedback, setChatFeedback] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState<string>('faces');

  useEffect(() => {
    if (sharedDraftImage) {
      setSelectedAttachmentImage(sharedDraftImage);
    }
  }, [sharedDraftImage]);
  const [showGiftsHoverMenu, setShowGiftsHoverMenu] = useState(false);
  const [giftsMenuPinned, setGiftsMenuPinned] = useState(false);
  const chatPaneRef = useRef<HTMLDivElement>(null);
  const giftsMenuRef = useRef<HTMLDivElement>(null);
  const giftsGridRef = useRef<HTMLDivElement>(null);
  const giftsCloseTimerRef = useRef<number | null>(null);

  const openGiftsMenu = () => {
    if (giftsCloseTimerRef.current !== null) {
      window.clearTimeout(giftsCloseTimerRef.current);
      giftsCloseTimerRef.current = null;
    }
    setShowGiftsHoverMenu(true);
  };

  const scheduleCloseGiftsMenu = () => {
    if (giftsMenuPinned) return;
    if (giftsCloseTimerRef.current !== null) {
      window.clearTimeout(giftsCloseTimerRef.current);
    }
    giftsCloseTimerRef.current = window.setTimeout(() => {
      setShowGiftsHoverMenu(false);
      giftsCloseTimerRef.current = null;
    }, 350);
  };

  const closeGiftsMenuNow = () => {
    if (giftsCloseTimerRef.current !== null) {
      window.clearTimeout(giftsCloseTimerRef.current);
      giftsCloseTimerRef.current = null;
    }
    setGiftsMenuPinned(false);
    setShowGiftsHoverMenu(false);
  };

  const scrollGiftsBy = (deltaY: number) => {
    giftsGridRef.current?.scrollBy({ top: deltaY, behavior: 'smooth' });
  };

  useEffect(() => {
    return () => {
      if (giftsCloseTimerRef.current !== null) {
        window.clearTimeout(giftsCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!showGiftsHoverMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (giftsMenuRef.current && !giftsMenuRef.current.contains(e.target as Node)) {
        closeGiftsMenuNow();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeGiftsMenuNow();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showGiftsHoverMenu]);

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showEmojiPicker]);
  const readBackofficeBalance = (): number => {
    if (typeof currentUserBalance === 'number' && !isNaN(currentUserBalance)) {
      return Number(Math.max(0, currentUserBalance).toFixed(2));
    }
    try {
      const rawUser = localStorage.getItem('coll_userProfile');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (typeof parsed?.balance === 'number' && !isNaN(parsed.balance)) {
          return Number(Math.max(0, parsed.balance).toFixed(2));
        }
      }
    } catch {}
    return 0;
  };

  const [backofficeBalance, setBackofficeBalance] = useState<number>(() => readBackofficeBalance());
  const [giftBalanceError, setGiftBalanceError] = useState<string | null>(null);
  const [fallingEmojis, setFallingEmojis] = useState<Array<{ id: number; char: string; x: number; delay: number; duration: number; size: number }>>([]);

  useEffect(() => {
    const syncBalance = () => {
      setBackofficeBalance(readBackofficeBalance());
    };
    syncBalance();
    window.addEventListener('user-profile-updated', syncBalance);
    window.addEventListener('wallet-updated', syncBalance);
    window.addEventListener('storage', syncBalance);
    return () => {
      window.removeEventListener('user-profile-updated', syncBalance);
      window.removeEventListener('wallet-updated', syncBalance);
      window.removeEventListener('storage', syncBalance);
    };
  }, [currentUserBalance]);

  useEffect(() => {
    if (!giftBalanceError) return;
    const t = setTimeout(() => setGiftBalanceError(null), 3500);
    return () => clearTimeout(t);
  }, [giftBalanceError]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'models' | 'referred' | 'others'>('all');
  
  // Custom dialog to add messaging directly to any custom username
  const [showCustomContactModal, setShowCustomContactModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUsername, setCustomUsername] = useState('');
  const [customRole, setCustomRole] = useState<'model' | 'investor'>('model');

  const [isBlocked, setIsBlocked] = useState(false);
  const [isReported, setIsReported] = useState(false);

  // Fullscreen container expansion state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Synchronize with native fullscreen API and Escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isDocFs = Boolean(document.fullscreenElement);
      setIsFullscreen(isDocFs);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Sync contacts if models or patrocinados list gets modified
  useEffect(() => {
    setAllContacts(getCombinedContacts());
  }, [models, patrocinados, currentUserId, currentUserName, currentUserUsername]);

  // Set default active contact on load
  useEffect(() => {
    const combined = getCombinedContacts();
    setAllContacts(combined);

    if (selectedContactId) {
      const targetLower = selectedContactId.toLowerCase();
      const match = combined.find(c =>
        c.id === selectedContactId ||
        c.username.toLowerCase() === targetLower ||
        c.id.toLowerCase() === targetLower
      );
      if (match && !isSelf(match)) {
        setActiveContactId(match.id);
        if (deletedContactIds.includes(match.id)) {
          const nextDeleted = deletedContactIds.filter(id => id !== match.id);
          setDeletedContactIds(nextDeleted);
          localStorage.setItem('deleted_chat_contacts', JSON.stringify(nextDeleted));
        }
      } else if (combined.length > 0) {
        const cleanName = selectedContactId.replace(/_/g, ' ').replace(/[0-9]/g, '');
        const formattedName = cleanName ? (cleanName.charAt(0).toUpperCase() + cleanName.slice(1)).trim() : selectedContactId;
        const newContact: MessageTarget = {
          id: selectedContactId,
          name: formattedName,
          username: selectedContactId,
          avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=150',
          role: 'model',
          status: 'online'
        };
        if (!isSelf(newContact)) {
          setAllContacts(prev => [newContact, ...prev.filter(c => c.id !== selectedContactId && !isSelf(c))]);
          setActiveContactId(selectedContactId);
        }
      }
    } else if (combined.length > 0) {
      const visible = combined.filter(c => !deletedContactIds.includes(c.id) && !isSelf(c));
      if (!activeContactId || isSelf({ id: activeContactId }) || !visible.some(c => c.id === activeContactId)) {
        if (visible.length > 0) {
          setActiveContactId(visible[0].id);
        }
      }
    }
  }, [selectedContactId, deletedContactIds, currentUserId, currentUserName, currentUserUsername]);

  // Scroll viewport down
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [initialMessages, activeContactId]);

  const [adminHiddenMessageIds, setAdminHiddenMessageIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(ADMIN_HIDDEN_MESSAGES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    refreshChatEnforcementFromServer().then(({ hiddenMessageIds }) => {
      setAdminHiddenMessageIds(hiddenMessageIds);
    }).catch(() => {});
    const onEnforcementUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (Array.isArray(detail?.hiddenMessageIds)) {
        setAdminHiddenMessageIds(detail.hiddenMessageIds);
      }
    };
    window.addEventListener(ADMIN_CHAT_ENFORCEMENT_EVENT, onEnforcementUpdate);
    return () => window.removeEventListener(ADMIN_CHAT_ENFORCEMENT_EVENT, onEnforcementUpdate);
  }, []);

  const activeContact = allContacts.find(c => c.id === activeContactId);

  // Filter messages exchanged with selected contact (excluding admin-hidden/removed messages)
  const currentChatHistory = initialMessages.filter(
    (msg) =>
      !adminHiddenMessageIds.includes(msg.id) &&
      ((msg.senderId === currentUserId && msg.receiverId === activeContactId) ||
      (msg.senderId === activeContactId && msg.receiverId === currentUserId) ||
      (msg.id.startsWith('msg-reply') && (msg.senderId === activeContactId || (msg.receiverId === currentUserId && activeContact && msg.senderId === activeContact.id))))
  );

  const handleSend = (e: React.FormEvent, customImg?: string) => {
    e.preventDefault();
    const finalImg = customImg || selectedAttachmentImage || undefined;
    if (!inputText.trim() && !finalImg) return;
    if (!activeContactId) return;
    const adminRestriction = getActiveChatRestrictionForUser({
      id: currentUserId,
      username: currentUserUsername
    });
    if (adminRestriction) {
      setChatFeedback(`⚠️ Mensajería restringida por moderación: ${adminRestriction.reason || 'Consulta con soporte.'}`);
      setTimeout(() => setChatFeedback(null), 4500);
      return;
    }
    if (isBlocked) {
      setChatFeedback('⚠️ Has bloqueado a este usuario. Desbloquéalo antes de enviar mensajes.');
      setTimeout(() => setChatFeedback(null), 3500);
      return;
    }

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: currentUserId,
      receiverId: activeContactId,
      text: inputText,
      timestamp: new Date().toISOString(),
      imageUrl: finalImg
    };

    onSendMessage(newMsg);
    setInputText('');
    setShowEmojiPicker(false);
    setSelectedAttachmentImage(null);
    if (onClearSharedDraftImage) {
      onClearSharedDraftImage();
    }

    // Trigger highly realistic reply based on recipient role
    const recipient = activeContact;
    setTimeout(() => {
      let answers = [
        '¡Mensaje privado recibido! Me pondré en contacto contigo más tarde.',
        'De acuerdo, revisaré tu propuesta en mi bandeja de entrada privada hoy mismo.',
        'Perfecto, mantengamos la comunicación por esta de mensajes privados.',
        'Muchas gracias por el mensaje. ¿Tienes alguna pregunta sobre el sistema coordinado?'
      ];

      if (recipient) {
        if (recipient.role === 'model') {
          answers = [
            '¡Hola! Gracias de verdad por tu mensaje de apoyo. ¿Has visto mis últimas fotos en el Muro?',
            'Me encanta que me escribas por privado. Estaba revisando mi posición de Likes del Ranking general.',
            'Perfecto. Recuerda dejar tu like oficial en mi perfil para votar en el ranking semanal.',
            '¡Mil gracias por el mensaje! Es un gusto hablar contigo por este canal privado.'
          ];
        } else if (recipient.role === 'investor' || patrocinados.some(p => p.id === recipient.id)) {
          answers = [
            '¡Qué tal! Gracias por escribirme. El patrocinio que nos ofreces es fantástico.',
            'De acuerdo con las finanzas. Me parece que el 10% de comisión automática me viene excelente.',
            'Hecho. Cuéntame si hay más marcas patrocinadoras ingresando hoy.',
            '¡Buenas! Sí, ya completé el registro desde tu enlace único de patrocinado.'
          ];
        }
      }

      const randomAnswer = answers[Math.floor(Math.random() * answers.length)];
      
      const replyMsg: ChatMessage = {
        id: `msg-reply-${Date.now()}`,
        senderId: activeContactId,
        receiverId: currentUserId,
        text: randomAnswer,
        timestamp: new Date().toISOString()
      };
      
      onSendMessage(replyMsg);
    }, 1200);
  };

  const handleCreateCustomContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customUsername.trim()) return;

    const cleanUsername = customUsername.trim().toLowerCase().replace(/\s+/g, '').replace('@', '');
    
    // Check if we already have a contact with this username that was deleted, and un-delete it
    const existing = allContacts.find(c => c.username.toLowerCase() === cleanUsername);
    if (existing) {
      if (deletedContactIds.includes(existing.id)) {
        const nextDeleted = deletedContactIds.filter(id => id !== existing.id);
        setDeletedContactIds(nextDeleted);
        localStorage.setItem('deleted_chat_contacts', JSON.stringify(nextDeleted));
      }
      setActiveContactId(existing.id);
    } else {
      const newTarget: MessageTarget = {
        id: `custom-usr-${Date.now()}`,
        name: customName.trim(),
        username: cleanUsername,
        avatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 500000)}?auto=format&fit=crop&q=80&w=150`,
        role: customRole,
        status: 'online'
      };

      setAllContacts(prev => [newTarget, ...prev]);
      setActiveContactId(newTarget.id);
    }
    
    // Clear form
    setCustomName('');
    setCustomUsername('');
    setShowCustomContactModal(false);
    setChatFeedback(`🎉 Chat privado iniciado con @${cleanUsername}`);
    setTimeout(() => setChatFeedback(null), 3500);
  };

  // Open native desktop file dialog to pick any file or picture from user's computer
  const handleOpenDesktopFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDesktopFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setSelectedAttachmentImage(result);
          setChatFeedback(`📷 Imagen "${file.name}" cargada desde tu escritorio lista para enviar.`);
          setTimeout(() => setChatFeedback(null), 3000);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSendGiftDirect = (gift: { name: string; icon: string; cost: number }): boolean => {
    if (isBlocked) {
      setChatFeedback('⚠️ No puedes enviar regalos a un usuario bloqueado.');
      setTimeout(() => setChatFeedback(null), 3000);
      return false;
    }

    // 1 Coin = 1.00€ deducted directly from Backoffice balance
    const euroCost = Number((gift.cost * 1.0).toFixed(2));
    const currentBalance = readBackofficeBalance();

    // Strictly block gift if Backoffice balance is insufficient
    if (currentBalance < euroCost) {
      const errMsg = `Saldo insuficiente en Backoffice (${currentBalance.toFixed(2)}€). Necesitas ${euroCost.toFixed(2)}€ para enviar "${gift.name}".`;
      setGiftBalanceError(errMsg);
      setChatFeedback(`⚠️ ${errMsg}`);
      setTimeout(() => setChatFeedback(null), 4000);
      return false;
    }

    if (onGiftTransaction) {
      const result = onGiftTransaction(gift.cost, activeContact?.name || '', activeContact?.id || activeContact?.username || '');
      if (result === false) {
        const errMsg = `Saldo insuficiente en Backoffice (${currentBalance.toFixed(2)}€). Necesitas ${euroCost.toFixed(2)}€ para enviar "${gift.name}".`;
        setGiftBalanceError(errMsg);
        setChatFeedback(`⚠️ ${errMsg}`);
        setTimeout(() => setChatFeedback(null), 4000);
        return false;
      }
    } else {
      // Fallback deduction directly on coll_userProfile if no handler provided
      const nextBalance = Number(Math.max(0, currentBalance - euroCost).toFixed(2));
      try {
        const rawUser = localStorage.getItem('coll_userProfile');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          const updated = { ...parsed, balance: nextBalance };
          localStorage.setItem('coll_userProfile', JSON.stringify(updated));
          localStorage.setItem('coll_current_user', JSON.stringify(updated));
          localStorage.setItem('casting_live_coins_qty', Math.floor(nextBalance).toString());
          window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: updated }));
          window.dispatchEvent(new CustomEvent('wallet-updated', { detail: { newBalance: nextBalance } }));
        }
        const rawMovements = localStorage.getItem('coll_movements');
        const existingMovements = rawMovements ? JSON.parse(rawMovements) : [];
        const movList = Array.isArray(existingMovements) ? existingMovements : [];
        movList.unshift({
          id: `mov-gift-${Date.now()}`,
          userId: currentUserId,
          type: 'investment',
          amount: -euroCost,
          date: new Date().toISOString(),
          description: `Regalo "${gift.name}" enviado a ${activeContact?.name || 'usuario'} (${euroCost.toFixed(2)}€)`
        });
        localStorage.setItem('coll_movements', JSON.stringify(movList));
        window.dispatchEvent(new CustomEvent('movements-updated', { detail: movList }));
      } catch {}
    }

    setGiftBalanceError(null);
    setBackofficeBalance(Number(Math.max(0, currentBalance - euroCost).toFixed(2)));

    // Resolve active sender profile for celebration banner & vault record
    let activeSenderName = 'Ernesto VS';
    let activeSenderUsername = 'ernestovs';
    let activeSenderAvatar = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150';
    try {
      const rawSender = localStorage.getItem('coll_userProfile');
      if (rawSender) {
        const parsedSender = JSON.parse(rawSender);
        if (parsedSender?.name) activeSenderName = parsedSender.name;
        if (parsedSender?.username) activeSenderUsername = String(parsedSender.username).replace(/^@+/, '');
        if (parsedSender?.avatar) activeSenderAvatar = parsedSender.avatar;
      }
    } catch {}

    const isWatchGift = gift.name.toLowerCase().includes('reloj') || gift.icon === '⌚' || gift.icon === '⏰';
    const giftRecordId = isWatchGift ? `watch-${Date.now()}` : `chat-gift-${Date.now()}`;

    // Always deposit EVERY gift into Bóveda de Regalos Custodiados (ff_received_gifts_v3)
    depositGiftIntoVault({
      id: giftRecordId,
      senderName: activeSenderName,
      senderUsername: activeSenderUsername,
      senderAvatar: activeSenderAvatar,
      receiverName: activeContact?.name || 'Modelo',
      receiverUsername: activeContact?.username || 'modelo',
      receiverAvatar: activeContact?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      giftName: gift.name,
      giftIcon: gift.icon,
      price: gift.cost,
      euroCost,
      message: `¡Regalo especial "${gift.name}" enviado desde el chat privado a ${activeContact?.name || 'ti'}! 🎉💖`,
      status: 'delivered',
      alsoRecordSent: true
    });

    // Trigger falling emojis rain effect!
    const rain: Array<{ id: number; char: string; x: number; delay: number; duration: number; size: number }> = [];
    for (let i = 0; i < 40; i++) {
      rain.push({
        id: Date.now() + i + Math.random(),
        char: gift.icon,
        x: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 1.5 + Math.random() * 2,
        size: 18 + Math.random() * 30
      });
    }
    setFallingEmojis(rain);
    
    setTimeout(() => {
      setFallingEmojis([]);
    }, 4500);
    
    // Play audio synth chime
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc1.type = 'sine';
      osc2.type = 'triangle';
      
      osc1.frequency.setValueAtTime(659.25, audioCtx.currentTime);
      osc2.frequency.setValueAtTime(987.77, audioCtx.currentTime);
      
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.55);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc1.start();
      osc2.start();
      osc1.stop(audioCtx.currentTime + 0.55);
      osc2.stop(audioCtx.currentTime + 0.55);
    } catch (_) {}

    // Send message
    const newMsgStr = `🎁 ¡He enviado un Regalo Extra: ${gift.icon} ${gift.name}! (🪙 ${gift.cost} monedas)`;
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: currentUserId,
      receiverId: activeContactId,
      text: newMsgStr,
      timestamp: new Date().toISOString()
    };
    onSendMessage(newMsg);

    // Always display centered celebration card inside the active chat pane for ANY gift type
    let chatCenterX = window.innerWidth / 2;
    let chatCenterY = window.innerHeight / 2;
    if (chatPaneRef.current) {
      const rect = chatPaneRef.current.getBoundingClientRect();
      const visLeft = Math.max(0, rect.left);
      const visRight = Math.min(window.innerWidth, rect.right);
      const visTop = Math.max(0, rect.top);
      const visBottom = Math.min(window.innerHeight, rect.bottom);
      if (visRight > visLeft && visBottom > visTop) {
        chatCenterX = Math.round((visLeft + visRight) / 2);
        chatCenterY = Math.round((visTop + visBottom) / 2);
      }
    }

    window.dispatchEvent(new CustomEvent('trigger-heart-rain', {
      detail: {
        icon: gift.icon,
        name: gift.name,
        cost: gift.cost,
        recipientName: activeContact?.name || 'la modelo',
        senderName: activeSenderName,
        channelSelector: '#direct-message-chat-viewport',
        x: chatCenterX,
        y: chatCenterY
      }
    }));

    if (isWatchGift) {
      saveLuxuryWatchGift({
        id: giftRecordId,
        senderId: currentUserId,
        senderName: activeSenderName,
        senderAvatar: activeSenderAvatar,
        receiverId: activeContactId,
        receiverName: activeContact?.name || 'Modelo',
        receiverAvatar: activeContact?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
        giftName: gift.name,
        giftIcon: gift.icon,
        cost: gift.cost,
        euroCost: gift.cost,
        message: 'Regalado desde el chat directo',
        timestamp: Date.now()
      });
    }

    // Sweet simulated reaction
    setTimeout(() => {
      let replyStr = `🎁 ¡Ooooohhh! Un detalle precioso, mil gracias por el regalo de ${gift.icon} ${gift.name}. ¡Me encanta hablar contigo! 🥰`;
      if (gift.icon === '💋' || gift.name.toLowerCase().includes('beso')) {
        replyStr = `💋 ¡Muaaaak! ¡Mil besos recibidos con todo el cariño! Eres un encanto, gracias por alegrarme el día con estos besos. 🥰✨`;
      } else if (activeContact?.role === 'model') {
        replyStr = `💖 ¡Muchísimas gracias por enviarme ${gift.icon} ${gift.name} de los Regalos Extra! Tu patrocinio me ayuda muchísimo a subir en el Ranking Semanal. ¡Eres un sol! 🥰✨`;
      }
      const replyMsg: ChatMessage = {
        id: `msg-reply-${Date.now()}`,
        senderId: activeContactId,
        receiverId: currentUserId,
        text: replyStr,
        timestamp: new Date().toISOString()
      };
      onSendMessage(replyMsg);
    }, 1800);
    return true;
  };

  // Filter contacts by selection & text search
  const filteredContacts = allContacts.filter(c => {
    // 0. Filter out deleted conversations
    if (deletedContactIds.includes(c.id)) return false;

    // 1. Text Search Filter
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.username.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    // 2. Tab Category Filter
    if (selectedFilter === 'models') return c.role === 'model';
    if (selectedFilter === 'referred') return patrocinados.some(p => p.username === c.username);
    if (selectedFilter === 'others') return c.role !== 'model' && !patrocinados.some(p => p.username === c.username);
    
    return true;
  });

  const handleDeleteConversation = (e: React.MouseEvent, contactId: string) => {
    e.stopPropagation();
    const nextDeleted = [...deletedContactIds, contactId];
    setDeletedContactIds(nextDeleted);
    localStorage.setItem('deleted_chat_contacts', JSON.stringify(nextDeleted));
    
    // Select another contact if active was deleted
    if (activeContactId === contactId) {
      const remaining = filteredContacts.filter(c => c.id !== contactId);
      if (remaining.length > 0) {
        setActiveContactId(remaining[0].id);
      } else {
        setActiveContactId('');
      }
    }
  };

  return (
    <>
      {/* Fullscreen Backdrop when maximized */}
      {isFullscreen && (
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[240] animate-fade-in"
          onClick={() => setIsFullscreen(false)}
        />
      )}

      <div 
        className={`bg-[#fff8fa] border-2 border-pink-200 rounded-3xl overflow-hidden shadow-lg shadow-pink-100/50 flex flex-col md:flex-row transition-all duration-300 ${
          isFullscreen
            ? 'fixed inset-2 sm:inset-4 md:inset-6 z-[250] h-[calc(100vh-1rem)] sm:h-[calc(100vh-2rem)] md:h-[calc(100vh-3rem)] shadow-2xl ring-2 ring-pink-500/20'
            : 'w-full h-[calc(100vh-140px)] min-h-[680px] max-h-[960px] 2xl:min-h-[820px] 2xl:max-h-[1200px]'
        }`} 
        id="private-messages-viewport"
      >
        
        {/* LEFT PANE: CONTACT LIST WITH FILTERS & SEARCH */}
        <div className={`w-full md:w-60 lg:w-64 xl:w-72 shrink-0 border-r border-pink-200/80 flex flex-col bg-[#fff8fa] ${activeContactId ? 'hidden md:flex' : 'flex'}`}>
          
          {/* Header containing name and Add user option */}
          <div className="p-3 sm:p-3.5 border-b border-pink-200/80 bg-gradient-to-r from-[#fff0f4] via-[#fdebf1] to-[#fff5f8] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {onBack && (
                  <button
                    onClick={onBack}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-pink-900 hover:text-pink-950 bg-white hover:bg-pink-50 border border-pink-200 rounded-lg transition cursor-pointer shadow-3xs"
                    title="Volver"
                  >
                    <span>← Volver</span>
                  </button>
                )}
                <span className="p-1.5 bg-pink-500/15 text-pink-600 rounded-lg">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <h3 className="font-extrabold text-pink-950 text-sm sm:text-base tracking-tight">Mensajes</h3>
              </div>
            </div>

            {/* Search Contacts input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar por alias, nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white border border-pink-200/80 text-xs rounded-xl w-full pl-8.5 pr-3 py-2 text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-300 placeholder-pink-300 font-medium shadow-3xs"
              />
            </div>
          </div>

          {/* Filter Categories Tabs */}
          <div className="flex border-b border-pink-200/80 bg-[#fff5f8] p-1.5 sm:p-2 gap-1 text-xs select-none">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`tab-trigger flex-1 py-1.5 px-1 rounded-lg text-center text-[10.5px] sm:text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                selectedFilter === 'all' 
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-pink-600 shadow-sm shadow-pink-300/40' 
                  : 'text-pink-900/80 hover:bg-pink-100/80 border border-transparent hover:text-pink-950'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setSelectedFilter('models')}
              className={`tab-trigger flex-1 py-1.5 px-1 rounded-lg text-center text-[10.5px] sm:text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                selectedFilter === 'models' 
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-pink-600 shadow-sm shadow-pink-300/40' 
                  : 'text-pink-900/80 hover:bg-pink-100/80 border border-transparent hover:text-pink-950'
              }`}
            >
              Sponsores
            </button>
            <button
              onClick={() => setSelectedFilter('referred')}
              className={`tab-trigger flex-1 py-1.5 px-1 rounded-lg text-center text-[10.5px] sm:text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                selectedFilter === 'referred' 
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-pink-600 shadow-sm shadow-pink-300/40' 
                  : 'text-pink-900/80 hover:bg-pink-100/80 border border-transparent hover:text-pink-950'
              }`}
            >
              Referidos
            </button>
          </div>

          {/* List scroll container */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-2.5 space-y-1 sm:space-y-1.5 bg-[#fff8fa]">
            {filteredContacts.length === 0 ? (
              <div className="text-center py-10 text-pink-400 text-xs space-y-2">
                <Users className="w-7 h-7 mx-auto text-pink-300" />
                <p className="font-semibold text-pink-700 text-[11px]">Ningún contacto coincide.</p>
                <button 
                  onClick={() => setShowCustomContactModal(true)} 
                  className="tab-trigger text-pink-700 hover:text-pink-950 font-bold underline text-[11px] border-0 bg-transparent cursor-pointer"
                >
                  Escribir a @usuario personalizado
                </button>
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const isActive = contact.id === activeContactId;
                // Check last message Preview
                const lastMsg = initialMessages
                  .filter(m => (m.senderId === currentUserId && m.receiverId === contact.id) || (m.senderId === contact.id && m.receiverId === currentUserId))
                  .slice(-1)[0];

                return (
                  <div key={contact.id} className="relative group">
                    <button
                      onClick={() => {
                        setActiveContactId(contact.id);
                        setUnfoldedContactIds(prev => ({ ...prev, [contact.id]: true }));
                        setIsBlocked(false);
                        setIsReported(false);
                      }}
                      className={`tab-trigger w-full flex items-center gap-2.5 p-2 sm:p-2.5 rounded-xl text-left transition border cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-[#fde8ef] to-[#fce4ec] border-pink-300 shadow-xs text-pink-950 font-bold'
                          : 'hover:bg-[#fdebf1] border-transparent text-pink-900'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={contact.avatar}
                          alt={contact.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-pink-200/90 shadow-2xs transition-transform group-hover:scale-102"
                        />
                        <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                          contact.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                        }`} />
                      </div>

                      <div className="truncate flex-1 min-w-0 pr-4">
                        <div className="flex justify-between items-baseline gap-1">
                          <p className="text-xs sm:text-[13px] font-bold text-pink-950 truncate leading-snug">{contact.name}</p>
                        </div>
                        
                        {lastMsg ? (
                          <p className="text-[10.5px] sm:text-[11px] text-pink-900/80 truncate mt-0.5 font-medium leading-tight">
                            {lastMsg.senderId === currentUserId ? 'Tú: ' : ''}{lastMsg.text || '📍 Imagen enviada'}
                          </p>
                        ) : (
                          <p className="text-[10px] sm:text-[10.5px] text-pink-600/70 font-medium mt-0.5 truncate leading-tight">¡Escríbele un privado!</p>
                        )}
                      </div>
                    </button>

                    <button
                      onClick={(e) => handleDeleteConversation(e, contact.id)}
                      className="tab-trigger absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus:opacity-100 bg-white hover:bg-rose-50 border border-pink-200 hover:border-rose-300 text-pink-400 hover:text-rose-600 p-1 rounded-md transition-all duration-150 cursor-pointer z-10 shadow-3xs"
                      title="Eliminar conversación"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

      {/* RIGHT PANE: ACTIVE MESSAGE CHAT GRID viewport */}
      <div
        ref={chatPaneRef}
        id="direct-message-chat-viewport"
        className={`flex-1 min-w-0 flex flex-col bg-[#fff6f8] relative ${activeContactId ? 'flex' : 'hidden md:flex'}`}
      >
        {activeContact ? (
          <>
            {/* Header chat detail bar */}
            <div className="p-3 sm:p-4 border-b border-pink-200/80 bg-gradient-to-r from-[#fff0f4] via-[#fdebf1] to-[#fff5f8] flex items-center justify-between z-10 shadow-3xs gap-2">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {/* Back to Contacts List button on Mobile */}
                <button
                  type="button"
                  onClick={() => setActiveContactId('')}
                  className="md:hidden flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-pink-900 hover:text-pink-950 bg-white hover:bg-pink-50 border border-pink-200 rounded-lg transition cursor-pointer shadow-3xs shrink-0"
                  title="Volver a contactos"
                >
                  <span>← Contactos</span>
                </button>
                {(() => {
                  const matchedModel = models.find(m => m.id === activeContact.id || m.username.toLowerCase() === activeContact.username.toLowerCase());
                  return (
                    <>
                      <img
                        src={activeContact.avatar}
                        alt={activeContact.name}
                        onClick={() => {
                          if (matchedModel && onSelectModel) {
                            onSelectModel(matchedModel);
                          }
                        }}
                        referrerPolicy="no-referrer"
                        className={`w-9 h-9 rounded-xl object-cover border border-pink-200 shrink-0 transition-transform ${
                          matchedModel ? 'cursor-pointer hover:scale-105 hover:border-pink-400' : ''
                        }`}
                        title={matchedModel ? `Ver perfil completo de ${activeContact.name}` : undefined}
                      />
                      <div className="truncate min-w-0">
                        <h4 
                          onClick={() => {
                            if (matchedModel && onSelectModel) {
                              onSelectModel(matchedModel);
                            }
                          }}
                          className={`text-xs sm:text-sm font-bold truncate text-pink-950 flex items-center gap-1.5 ${
                            matchedModel ? 'cursor-pointer hover:text-pink-600 hover:underline' : ''
                          }`}
                          title={matchedModel ? `Ver perfil completo de ${activeContact.name}` : undefined}
                        >
                          <span>{activeContact.name}</span>
                          <span className={`w-2 h-2 rounded-full inline-block shrink-0 ${activeContact.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        </h4>
                        <p className="text-[10px] text-pink-400 font-mono truncate">@{activeContact.username}</p>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Private messaging safety utilities */}
              <div className="flex items-center gap-1.5 text-xs shrink-0">
                <button
                  onClick={() => setIsBlocked(!isBlocked)}
                  className={`tab-trigger px-2.5 py-1.5 rounded-xl font-bold text-[10px] uppercase tracking-wider transition ${
                    isBlocked 
                      ? 'bg-rose-100 text-rose-700 border border-rose-300' 
                      : 'bg-pink-100/80 hover:bg-pink-200 text-pink-900 border border-pink-200'
                  }`}
                >
                  {isBlocked ? 'Bloqueado' : 'Bloquear'}
                </button>
              </div>
            </div>

            {(() => {
              const matchedModel = models.find(m => m.id === activeContact.id || m.username.toLowerCase() === activeContact.username.toLowerCase());
              const isUnfolded = Boolean(unfoldedContactIds[activeContact.id]);

              if (!isUnfolded) {
                const bioText = matchedModel?.bio || (activeContact.role === 'model' || activeContact.id.startsWith('top')
                  ? "Top Modelo Global. Creadora oficial registrada, enfocada en conectar inversores con proyectos potentes."
                  : "Perfil oficial verificado en la plataforma. Conéctate conmigo para explorar alianzas, patrocinios y proyectos exclusivos.");

                return (
                  <div className={`flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#fff8fa] border border-pink-200/90 rounded-2xl m-4 shadow-3xs overflow-y-auto ${
                    isFullscreen ? 'p-8 sm:p-12 space-y-7' : 'space-y-6'
                  }`}>
                    {/* Model Avatar Details */}
                    <div className="relative inline-block mt-4 select-none">
                      <img
                        src={activeContact.avatar}
                        alt={activeContact.name}
                        referrerPolicy="no-referrer"
                        className={`${isFullscreen ? 'w-28 h-28 sm:w-36 sm:h-36' : 'w-24 h-24 sm:w-28 sm:h-28'} rounded-3xl object-cover border-4 border-pink-200 shadow-md mx-auto transition-all`}
                      />
                      <span className={`absolute -bottom-1 -right-1 text-white text-[9px] font-bold px-2 py-0.5 rounded-full border-2 border-white uppercase ${
                        activeContact.status === 'online' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}>
                        {activeContact.status === 'online' ? 'Online' : 'Offline'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className={`${isFullscreen ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'} font-bold text-pink-950 font-display flex items-center justify-center gap-2`}>
                        <span>{activeContact.name}</span>
                        <span className="bg-pink-100 text-pink-700 text-[10px] font-black tracking-wider px-2 py-0.5 rounded border border-pink-200 uppercase">
                          {activeContact.role === 'model' || activeContact.id.startsWith('top') ? 'SPONSOR' : activeContact.role.toUpperCase()}
                        </span>
                      </h3>
                      <p className={`${isFullscreen ? 'text-sm' : 'text-xs'} text-pink-400 font-mono`}>@{activeContact.username}</p>
                    </div>

                    {/* Custom personalized description by model */}
                    <div className={`bg-white/80 border border-pink-200/80 rounded-2xl text-pink-900 ${
                      isFullscreen ? 'p-6 sm:p-7 text-sm sm:text-base max-w-xl xl:max-w-2xl' : 'p-5 text-xs sm:text-sm max-w-md'
                    } leading-relaxed italic mx-auto relative shadow-3xs transition-all`}>
                      <span className="absolute -top-3 left-6 text-2xl text-pink-300 font-serif select-none">“</span>
                      <p className="font-sans font-medium text-pink-950 max-w-lg mx-auto leading-relaxed">
                        {bioText}
                      </p>
                      <p className="text-[10px] text-pink-400 mt-2 font-mono not-italic uppercase tracking-wider font-bold">
                        — Descripción personalizada por la modelo
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className={`flex flex-col sm:flex-row gap-3 justify-center items-center w-full ${isFullscreen ? 'max-w-md' : 'max-w-sm'} mx-auto pt-2 select-none pb-4`}>
                      {currentUserRole === 'visitor' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (onPatrocinateClick) {
                              onPatrocinateClick(matchedModel?.id || activeContact.id);
                            }
                          }}
                          className="w-full sm:flex-1 py-3 px-5 rounded-xl text-xs font-bold bg-pink-600 hover:bg-pink-700 text-white transition-all shadow-md shadow-pink-500/20 active:translate-y-px cursor-pointer border-none"
                        >
                          Patrocíname
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUnfoldedContactIds(prev => ({ ...prev, [activeContact.id]: true }));
                        }}
                        className={`w-full ${isFullscreen ? 'py-4 px-8 text-sm sm:text-base' : 'py-3.5 px-6 text-xs sm:text-sm'} font-bold tracking-wider uppercase bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white transition-all shadow-md shadow-pink-300/40 active:translate-y-px cursor-pointer border-none rounded-xl`}
                      >
                        CHATEA CONMIGO
                      </button>
                    </div>
                    {currentUserRole === 'visitor' && (
                      <p className="text-[10px] text-slate-400 leading-relaxed max-w-xs mx-auto pb-4">
                        Al patrocinar a <strong>{activeContact.name}</strong>, serás redirigido al formulario de registro patrocinado por la modelo. El 10% de tus premios apoyará estratégicamente su red.
                      </p>
                    )}
                  </div>
                );
              }

              return (
                <>
                  {/* Falling Emoji Rain Container */}
                  {fallingEmojis.length > 0 && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[9999]">
                      <style dangerouslySetInnerHTML={{__html: `
                        @keyframes fall-down {
                          0% {
                            transform: translateY(-50px) rotate(0deg);
                            opacity: 0;
                          }
                          10% {
                            opacity: 1;
                          }
                          90% {
                            opacity: 1;
                          }
                          100% {
                            transform: translateY(100vh) rotate(360deg);
                            opacity: 0;
                          }
                        }
                      `}} />
                      {fallingEmojis.map(emoji => (
                        <div
                          key={emoji.id}
                          className="absolute text-3xl select-none"
                          style={{
                            left: `${emoji.x}%`,
                            top: `-10%`,
                            fontSize: `${emoji.size}px`,
                            animation: `fall-down ${emoji.duration}s linear ${emoji.delay}s forwards`,
                          }}
                        >
                          {emoji.char}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* MESSAGE STREAMS VIEWER */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-gradient-to-b from-[#fff8fa] via-[#fff3f6] to-[#fdebf1]">
                    
                    {/* Info Notification indicating secure connection */}
                    <div className="mx-auto max-w-xs text-center py-2 px-3 bg-[#fde8ef] border border-pink-200 text-pink-900 rounded-xl text-[9px] font-semibold flex items-center justify-center gap-1 shadow-3xs">
                      <Sparkles className="w-3 h-3 text-pink-500 shrink-0" />
                      <span>Conversación de canal privado cifrada punto-a-punto</span>
                    </div>

                    {/* 🎁 PROACTIVE GIFT SENDING OFFER BOX FOR USERS */}
                    <div className="mx-auto max-w-sm bg-gradient-to-tr from-[#ffe4ed] via-[#fff0f5] to-[#fde8ef] border-2 border-pink-300/80 rounded-2xl p-3.5 text-center space-y-1.5 shadow-sm animate-fade-in relative z-10">
                      <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-black text-pink-600 leading-none">
                        <Gift className="w-3.5 h-3.5 text-pink-500 animate-bounce" />
                        <span className="uppercase tracking-wider">¿QUIERES IMPRESIONAR A {activeContact.name.toUpperCase()}?</span>
                      </div>
                      <p className="text-[10px] text-pink-950/80 leading-relaxed max-w-[280px] mx-auto">
                        Ofrécele un <strong>Regalo Extra del Canal</strong> de la barra inferior para captar su atención preferente, acelerar tu rango de sponsor y desbloquear sorpresas.
                      </p>
                    </div>

                    {isBlocked && (
                      <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-2xl flex gap-2 items-start max-w-md mx-auto">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <div>
                          <span className="font-bold block">Destinatario Bloqueado</span>
                          <span className="text-[10px] leading-relaxed block text-rose-600">
                            Has bloqueado a @{activeContact.username}. Puedes leer vuestro historial pero no le llegarán mensajes tuyos hasta que no lo desbloquees.
                          </span>
                        </div>
                      </div>
                    )}

                    {currentChatHistory.length === 0 && (
                      <div className="text-center py-16 text-pink-400 text-xs space-y-1 bg-white/70 border-2 border-dashed border-pink-250 rounded-2xl p-6 max-w-sm mx-auto shadow-3xs">
                        <MessageCircle className="w-8 h-8 text-pink-400 mx-auto mb-1 animate-pulse" />
                        <p className="font-bold text-pink-950">Sin Mensajes Previos</p>
                        <p className="text-[10px] text-pink-900/70 leading-relaxed">
                          Escribe un mensaje privado seguro para iniciar la conversación con @{activeContact.username}.
                        </p>
                      </div>
                    )}

                    {currentChatHistory.map((msg) => {
                      const isReply = msg.id.startsWith('msg-reply') || msg.id.startsWith('msg-gcal-2');
                      const isOtherUser = isReply || msg.senderId === activeContactId || (msg.receiverId === currentUserId && msg.senderId !== currentUserId);
                      const isMine = !isOtherUser && msg.senderId === currentUserId;
                      const isGiftMsg = msg.text?.includes('Regalo Extra');

                      return (
                        <div key={msg.id} className={`flex w-full ${isMine ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                          <div className={`max-w-[85%] ${isFullscreen ? 'sm:max-w-[65%] p-4 text-sm sm:text-[14.5px]' : 'sm:max-w-[70%] p-3.5 text-xs'} rounded-2xl space-y-1.5 transition-all ${
                            isMine
                              ? isGiftMsg
                                ? 'bg-amber-50 text-amber-950 rounded-tr-none shadow-3xs border border-amber-200 ml-auto'
                                : 'bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-tr-none shadow-sm shadow-pink-300/40 ml-auto'
                              : 'bg-white text-pink-950 rounded-tl-none border border-pink-200/90 shadow-3xs mr-auto'
                          }`}>
                            {msg.text && (() => {
                              const trimmedText = msg.text.trim();
                              const isPureShortEmoji =
                                trimmedText.length > 0 &&
                                trimmedText.length <= 12 &&
                                /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s]+$/u.test(trimmedText);
                              return (
                                <p
                                  className={`${
                                    isPureShortEmoji
                                      ? 'text-2xl leading-snug tracking-wide'
                                      : isFullscreen
                                        ? 'text-sm sm:text-[14px] leading-relaxed'
                                        : 'text-xs leading-relaxed'
                                  } font-medium whitespace-pre-wrap`}
                                >
                                  {msg.text}
                                </p>
                              );
                            })()}
                            {msg.imageUrl && (
                               <div className="rounded-xl overflow-hidden border border-pink-200 mt-1 max-w-[200px]">
                                <img src={msg.imageUrl} alt="attachment" referrerPolicy="no-referrer" className="w-[200px] h-auto object-cover" />
                              </div>
                            )}
                            
                            <div className={`flex items-center ${isMine ? 'justify-end' : 'justify-start'} gap-1 text-[9px] mt-1 shrink-0 select-none`}>
                              <span className={isMine ? isGiftMsg ? 'text-amber-700 font-mono' : 'text-pink-100 font-mono' : 'text-pink-400 font-mono'}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {isMine && (
                                <CheckCheck className="w-3.5 h-3.5 text-white/90 shrink-0" title="Mensaje Leído por destinatario" />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={bottomRef} />
                  </div>

                  {/* SEND INPUT CONTAINER - HOLDS PREMIUM EMOJI-LIKE GIFTS SELECTOR ON HOVER */}
                  <form onSubmit={(e) => handleSend(e)} className="p-2.5 sm:p-3 border-t border-pink-200/80 bg-gradient-to-r from-[#fff0f4] via-[#fdebf1] to-[#fff5f8] flex gap-2 items-center shadow-3xs relative overflow-visible w-full min-w-0">
                    
                    {chatFeedback && (
                      <div className="absolute bottom-full left-3 right-3 mb-2 bg-pink-950/95 text-white text-[11px] font-semibold py-1.5 px-3 rounded-xl shadow-lg z-50 backdrop-blur-md flex items-center justify-between animate-fade-in border border-pink-500/30">
                        <span>{chatFeedback}</span>
                        <button type="button" onClick={() => setChatFeedback(null)} className="ml-2 text-pink-300 hover:text-white cursor-pointer">✕</button>
                      </div>
                    )}

                    {selectedAttachmentImage && (
                      <div className="absolute bottom-full left-0 right-0 bg-white/95 backdrop-blur-xs border-t border-b border-pink-100 p-2.5 px-4 flex items-center justify-between gap-3 animate-fade-in z-40 shadow-md">
                        <div className="flex items-center gap-3">
                          <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-pink-250 bg-white shrink-0 shadow-xs">
                            <img src={selectedAttachmentImage || undefined} alt="Preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          </div>
                          <div className="text-left">
                            <div className="text-[10px] font-black text-pink-600 uppercase tracking-wider leading-none flex items-center gap-1">
                              <span>📷</span> Imagen para compartir en mensaje
                            </div>
                            <div className="text-[9px] text-pink-800/70 mt-1 font-medium leading-none">
                              Se enviará junto con tu mensaje privado
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAttachmentImage(null);
                            if (onClearSharedDraftImage) {
                              onClearSharedDraftImage();
                            }
                          }}
                          className="p-1.5 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600 transition cursor-pointer border-none flex items-center justify-center shrink-0"
                          title="Quitar imagen"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* 📷 CONTENEDOR IZQUIERDO: BUSCADOR DE ARCHIVOS DEL ESCRITORIO CON ICONO ROSA */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleDesktopFileSelect}
                      accept="image/*,video/*,.png,.jpg,.jpeg,.webp,.gif"
                      className="hidden"
                      id="chat-desktop-file-input"
                    />
                    <button
                      type="button"
                      onClick={handleOpenDesktopFilePicker}
                      className="tab-trigger w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border border-pink-300 bg-pink-100/70 hover:bg-pink-200/80 text-pink-600 shadow-xs hover:scale-105 active:scale-95 duration-150 transition cursor-pointer"
                      title="Elegir archivo o foto de mi escritorio"
                    >
                      <Image className="w-5 h-5 text-pink-500 hover:text-pink-600 transition-colors" />
                    </button>

                    {/* 💋 CONTENEDOR DERECHO: ICONO DE BESOS Y MENÚ DE REGALOS */}
                    <div 
                      ref={giftsMenuRef}
                      className="relative z-50 shrink-0"
                      onMouseEnter={openGiftsMenu}
                      onMouseLeave={scheduleCloseGiftsMenu}
                    >
                      {/* BOTÓN CON ICONO DE BESOS */}
                      <button
                        type="button"
                        onClick={() => {
                          if (showGiftsHoverMenu && giftsMenuPinned) {
                            closeGiftsMenuNow();
                          } else {
                            setGiftsMenuPinned(true);
                            openGiftsMenu();
                          }
                        }}
                        className="tab-trigger w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border border-pink-300 bg-gradient-to-tr from-[#ffe4ed] to-[#fde8ef] hover:from-[#fcd9e5] hover:to-[#fbd0df] shadow-xs transition-all duration-150 cursor-pointer text-lg relative group"
                        title="Abrir catálogo de Regalos & Besos 💋"
                      >
                        <span className="animate-pulse select-none text-xl">💋</span>
                        <span className="absolute -bottom-1 -right-1 bg-pink-500 text-white font-mono text-[7px] px-1 rounded-full font-black scale-90">
                          588
                        </span>
                      </button>

                      {/* POPUP CONTAINER WITH SEAMLESS HOVER BRIDGE & COMFORTABLE MOUSE SCROLL */}
                      {showGiftsHoverMenu && (
                        <div
                          className="absolute bottom-full pb-2 -left-12 sm:-left-36 w-[360px] sm:w-[392px] z-[9999]"
                          onMouseEnter={openGiftsMenu}
                          onMouseLeave={scheduleCloseGiftsMenu}
                        >
                          <div className="bg-[#FFFDFC]/98 backdrop-blur-md border border-pink-200 rounded-2xl shadow-2xl p-4 animate-bounce-in text-left">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-pink-100 mb-3">
                              <span className="text-[11px] font-black uppercase text-pink-700 tracking-wider flex items-center gap-1.5 min-w-0">
                                <span>💋</span>
                                <span className="truncate">Regalos & Besos (Sponsor)</span>
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <div
                                  className={`border px-2.5 py-1 rounded-lg text-[10px] font-black font-mono tracking-wide ${
                                    backofficeBalance > 0
                                      ? 'bg-pink-50 border-pink-150 text-pink-700'
                                      : 'bg-rose-50 border-rose-300 text-rose-600'
                                  }`}
                                  title="Saldo real disponible en tu Backoffice"
                                >
                                  Backoffice: 🪙 {backofficeBalance.toFixed(2)}€
                                </div>
                                <button
                                  type="button"
                                  onClick={closeGiftsMenuNow}
                                  className="w-6 h-6 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-600 flex items-center justify-center transition cursor-pointer shrink-0"
                                  title="Cerrar regalos"
                                  aria-label="Cerrar regalos"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {giftBalanceError && (
                              <div className="mb-2.5 px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-[10px] font-bold leading-snug">
                                ⚠️ {giftBalanceError}
                              </div>
                            )}

                            <div 
                              ref={giftsGridRef}
                              onWheel={(e) => e.stopPropagation()}
                              className="grid grid-cols-3 gap-2.5 max-h-[360px] overflow-y-scroll overscroll-contain scroll-smooth pr-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-pink-50 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-pink-300 hover:[&::-webkit-scrollbar-thumb]:bg-pink-500 [&::-webkit-scrollbar-thumb]:rounded-full"
                              style={{ scrollbarWidth: 'thin', scrollbarColor: '#f472b6 #fdf2f8' }}
                            >
                              {EXTRA_GIFTS.map((gift, idx) => {
                                const canAfford = backofficeBalance >= gift.cost;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      const sent = handleSendGiftDirect(gift);
                                      if (sent) {
                                        closeGiftsMenuNow();
                                      }
                                    }}
                                    className={`flex flex-col items-center justify-center p-2 rounded-2xl border transition duration-150 text-center relative group shadow-3xs ${
                                      canAfford
                                        ? 'hover:bg-pink-50/70 border-pink-100 hover:border-pink-250 bg-white cursor-pointer hover:shadow'
                                        : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                                    }`}
                                    title={canAfford ? `Enviar ${gift.name} (${gift.cost.toFixed(2)}€)` : `Saldo insuficiente en Backoffice (necesitas ${gift.cost.toFixed(2)}€)`}
                                  >
                                    <span className={`text-3xl select-none mb-1 text-center transform transition-all duration-200 ${canAfford ? 'group-hover:scale-110 active:scale-90' : 'grayscale-[40%]'}`}>
                                      {gift.icon}
                                    </span>
                                    <span className="text-[10px] text-pink-950 font-bold leading-tight truncate w-full text-center" title={gift.name}>
                                      {gift.name}
                                    </span>
                                    <span className={`text-[10px] font-extrabold font-mono mt-0.5 whitespace-nowrap leading-none flex items-center justify-center gap-0.5 ${canAfford ? 'text-pink-600' : 'text-rose-600'}`}>
                                      🪙 {gift.cost}€
                                    </span>
                                    {!canAfford && (
                                      <span className="text-[8px] font-black uppercase text-rose-600 leading-none mt-0.5">
                                        Sin saldo
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[9px] text-pink-400 mt-3 border-t border-pink-100 pt-2.5 leading-none">
                              <span className="truncate">
                                Presiona para enviar · Backoffice: <span className="font-mono text-pink-600 font-bold">🪙 {backofficeBalance.toFixed(2)}€</span>
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => scrollGiftsBy(-220)}
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200/80 text-pink-600 transition cursor-pointer"
                                  title="Subir en regalos"
                                  aria-label="Subir en regalos"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => scrollGiftsBy(220)}
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200/80 text-pink-600 transition cursor-pointer"
                                  title="Bajar en regalos"
                                  aria-label="Bajar en regalos"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* INPUT + EMOJI PICKER WRAPPER */}
                    <div ref={emojiPickerRef} className="relative flex-1 min-w-0 flex items-center bg-white border border-pink-200/90 rounded-xl focus-within:border-pink-400 focus-within:ring-2 focus-within:ring-pink-200 transition-all shadow-3xs">
                      <input
                        ref={chatInputRef}
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder={`Escribe un mensaje privado a @${activeContact?.username || 'user'}...`}
                        className={`flex-1 min-w-0 bg-transparent border-0 ${
                          isFullscreen ? 'pl-4 pr-2 py-3 text-sm' : 'pl-3 pr-1.5 py-2 text-xs'
                        } text-pink-950 focus:outline-none placeholder-pink-300`}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setShowGiftsHoverMenu(false);
                          setShowEmojiPicker((prev) => !prev);
                        }}
                        className={`shrink-0 mr-1.5 w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                          showEmojiPicker
                            ? 'bg-pink-500 text-white shadow-xs'
                            : 'text-pink-400 hover:text-pink-600 hover:bg-pink-50'
                        }`}
                        title="Añadir emoji al mensaje"
                        aria-label="Abrir selector de emojis"
                      >
                        <Smile className="w-4.5 h-4.5" />
                      </button>

                      {/* FLOATING EMOJI PICKER PANEL */}
                      {showEmojiPicker && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute bottom-full right-0 mb-2.5 w-[290px] sm:w-[325px] bg-white border border-pink-200 rounded-2xl shadow-[0_18px_45px_rgba(236,72,153,0.22)] p-3 z-[9999] animate-fade-in text-left"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-pink-100">
                            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                              {CHAT_EMOJI_CATEGORIES.map((cat) => {
                                const isActive = activeEmojiCategory === cat.id;
                                return (
                                  <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setActiveEmojiCategory(cat.id)}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                                      isActive
                                        ? 'bg-pink-500 text-white shadow-3xs'
                                        : 'bg-pink-50/70 text-pink-700 hover:bg-pink-100'
                                    }`}
                                  >
                                    <span>{cat.icon}</span>
                                    <span>{cat.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowEmojiPicker(false)}
                              className="p-1 rounded-full text-pink-400 hover:text-pink-700 hover:bg-pink-50 transition cursor-pointer shrink-0"
                              title="Cerrar emojis"
                              aria-label="Cerrar selector de emojis"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-8 gap-1 max-h-[190px] overflow-y-auto pr-0.5 scrollbar-thin scrollbar-thumb-pink-200 scrollbar-track-transparent">
                            {(CHAT_EMOJI_CATEGORIES.find((c) => c.id === activeEmojiCategory)?.emojis || CHAT_EMOJI_CATEGORIES[0].emojis).map((emoji, idx) => (
                              <button
                                key={`${emoji}-${idx}`}
                                type="button"
                                onClick={() => {
                                  setInputText((prev) => prev + emoji);
                                  chatInputRef.current?.focus();
                                }}
                                className="w-8 h-8 rounded-lg hover:bg-pink-50 active:scale-90 flex items-center justify-center text-lg transition cursor-pointer select-none"
                                title={`Insertar ${emoji}`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-pink-100 flex items-center justify-between text-[9.5px] text-pink-400 font-medium">
                            <span>Toca un emoji para añadirlo</span>
                            <button
                              type="button"
                              onClick={() => {
                                setShowEmojiPicker(false);
                                chatInputRef.current?.focus();
                              }}
                              className="text-pink-600 font-bold hover:underline cursor-pointer"
                            >
                              Listo
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className={`tab-trigger bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shrink-0 ${
                        isFullscreen ? 'p-3 px-4' : 'p-2 px-3'
                      } rounded-xl transition flex items-center justify-center cursor-pointer active:scale-95 shadow-sm shadow-pink-400/40 border-none`}
                    >
                      <Send className={isFullscreen ? "w-4.5 h-4.5" : "w-3.5 h-3.5"} />
                    </button>
                  </form>
                </>
              );
            })()}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-pink-400 text-xs px-6 py-20 text-center bg-[#fff8fa] border-r border-pink-200/80">
            <Users className="w-10 h-10 text-pink-300 mb-2" />
            <p className="font-bold text-pink-950">Selecciona o busca un destinatario</p>
            <p className="text-[10px] text-pink-900/70 mt-1 max-w-xs">
              Usa la barra izquierda para elegir modelos sponsors, referidos de tu red, o escribe su alias directamente para enviarles mensajes privados de forma libre.
            </p>
          </div>
        )}
      </div>

      {/* DIALOG POPUP: START PRIVATE CHAT BY ENTERING ANY USERNAME */}
      {showCustomContactModal && (
        <div className="fixed inset-0 bg-pink-950/40 backdrop-blur-xs flex items-center justify-center z-[99999] p-4">
          <div className="bg-[#fff8fa] rounded-3xl border-2 border-pink-200 max-w-sm w-full p-6 space-y-4 shadow-2xl animate-fade-in" id="modal-new-contact">
            
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-pink-950">
                <span className="p-1.5 bg-pink-100 rounded-lg text-pink-600">
                  <UserPlus2 className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm">Escribir a un @usuario nuevo</h3>
              </div>
              <p className="text-[11px] text-pink-800/80">
                Sumoriza o escribe un alias para inicializar la bandeja de mensajes directos.
              </p>
            </div>

            <form onSubmit={handleCreateCustomContact} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-pink-900 uppercase">Nombre Completo:</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Lorena Gómez"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="bg-white border border-pink-200/90 rounded-xl w-full px-3 py-2 text-xs text-pink-950 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-200"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-pink-900 uppercase">Nombre de usuario (Alias):</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-pink-400 font-mono">@</span>
                  <input
                    type="text"
                    required
                    placeholder="lorenagomez"
                    value={customUsername}
                    onChange={(e) => setCustomUsername(e.target.value)}
                    className="bg-white border border-pink-200/90 rounded-xl w-full pl-7 pr-3 py-2 text-xs text-pink-950 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-200 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-pink-900 uppercase">Rol que desempeña:</label>
                <div className="flex gap-2">
                  {(['model', 'investor'] as const).map(roleOpt => (
                    <button
                      key={roleOpt}
                      type="button"
                      onClick={() => setCustomRole(roleOpt)}
                      className={`flex-1 py-2 text-[11px] font-bold capitalize rounded-lg border transition cursor-pointer ${
                        customRole === roleOpt 
                          ? 'bg-gradient-to-r from-pink-500 to-rose-500 border-pink-600 text-white shadow-xs' 
                          : 'bg-white border-pink-200 text-pink-900 hover:bg-pink-50'
                      }`}
                    >
                      {roleOpt === 'model' ? 'Modelo' : 'Inversor'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomContactModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-pink-700 hover:bg-pink-100/70 rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 rounded-xl transition shadow-sm shadow-pink-300/40 border-none cursor-pointer"
                >
                  Abrir Bandeja Privada
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      </div>
    </>
  );
}
