// Service for synchronizing friends across the app (Profile z.png, Mis Finanzas image.png, etc.)

export interface FriendUser {
  id: string;
  name: string;
  username: string;
  avatar: string;
  role?: string;
  bio?: string;
  online?: boolean;
  addedMe?: boolean;
  isNew?: boolean;
}

export const DEFAULT_FRIENDS: FriendUser[] = [
  {
    id: 'friend-1',
    name: 'Adriana Lima',
    username: 'adrianalima_w1',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Modelo internacional y apasionado/a del fitness.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-2',
    name: 'Alexander Vance',
    username: 'alexandervance1',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Creador/a de trends y embajador/a de marcas de alta.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-3',
    name: 'Isabella Dubois',
    username: 'isabelladubois2',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Enfocado/a en el empoderamiento y nuevos negocios creativos.',
    online: true,
    addedMe: false
  },
  {
    id: 'friend-4',
    name: 'Mia Kincaid',
    username: 'miakincaid',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Influencer de estilo de vida, mentor de creadores emergentes.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-5',
    name: 'Elena Rostova',
    username: 'elenarostova',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Estilo de vida, moda urbana e innovación sostenible.',
    online: false,
    addedMe: true
  },
  {
    id: 'friend-6',
    name: 'Alessandra Ambrosio',
    username: 'alessandraambrosio_w2',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Top Model de pasarela y embajadora de la moda sostenible.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-7',
    name: 'Candice Swanepoel',
    username: 'candiceswanepoel_w3',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Ángel icónico y diseñadora de moda ecológica.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-8',
    name: 'Sophia Loren',
    username: 'sophialoren_w3',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150',
    role: 'model',
    bio: 'Promotora oficial de marcas sustentables y nuevos talentos colectivos.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-9',
    name: 'Marcus Vance',
    username: 'marcusvance_m2',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Modelo de pasarela y consultor de moda masculina.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-10',
    name: 'Sienna Cole',
    username: 'siennacole_w4',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Estilismo prêt-à-porter y creadora de tendencias.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-11',
    name: 'Liam Cooper',
    username: 'liamcooper_m3',
    avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Diseño vanguardista y fotografía de pasarela.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-12',
    name: 'Gisele Bündchen',
    username: 'giselebundchen_w5',
    avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Top model internacional e icono de la moda.',
    online: true,
    addedMe: true
  }
];

export const getFriendsFromStorage = (excludeSelf?: { id?: string; username?: string; name?: string }): FriendUser[] => {
  let list: FriendUser[] = DEFAULT_FRIENDS;
  try {
    const raw = localStorage.getItem('coll_friends');
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    } else {
      localStorage.setItem('coll_friends', JSON.stringify(DEFAULT_FRIENDS));
    }
  } catch (_) {}

  // Also include accepted extra friends from ff_accepted_extra_friends if not yet merged
  try {
    const rawExtra = localStorage.getItem('ff_accepted_extra_friends');
    if (rawExtra) {
      const parsedExtra = JSON.parse(rawExtra);
      if (Array.isArray(parsedExtra)) {
        parsedExtra.forEach((extra: any) => {
          const exists = list.some(f => 
            (extra.username && f.username?.toLowerCase() === extra.username.toLowerCase()) ||
            (extra.id && f.id === extra.id)
          );
          if (!exists) {
            list = [extra, ...list];
          }
        });
      }
    }
  } catch (_) {}

  if (excludeSelf) {
    const selfId = (excludeSelf.id || '').toLowerCase().trim();
    const selfUser = (excludeSelf.username || '').toLowerCase().replace(/^@/, '').trim();
    const selfName = (excludeSelf.name || '').toLowerCase().trim();

    list = list.filter(item => {
      if (!item) return false;
      const itemId = (item.id || '').toLowerCase().trim();
      const itemUser = (item.username || '').toLowerCase().replace(/^@/, '').trim();
      const itemName = (item.name || '').toLowerCase().trim();

      const isSelf = 
        (selfId && itemId && selfId === itemId) ||
        (selfUser && itemUser && selfUser === itemUser) ||
        (selfName && itemName && selfName === itemName) ||
        ((selfName.includes('adriana') || selfUser.includes('adrianalima')) && 
         (itemName.includes('adriana') || itemUser.includes('adrianalima') || itemId === 'friend-1'));

      return !isSelf;
    });
  }

  return list;
};

export const saveFriendsToStorage = (friends: FriendUser[]) => {
  try {
    localStorage.setItem('coll_friends', JSON.stringify(friends));
  } catch (e) {
    console.error('Error saving coll_friends:', e);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sync-friends-list', { detail: friends }));
    window.dispatchEvent(new CustomEvent('sync-friend-requests'));
  }
};

export const removeFriendFromStorage = (
  target: SocialIdentity,
  excludeSelf?: SocialIdentity
): FriendUser[] => {
  const current = getFriendsFromStorage(excludeSelf);
  const nextFriends = current.filter(
    (friend) =>
      !isSameSocialIdentity(
        { id: friend?.id, username: friend?.username, name: friend?.name },
        target
      )
  );

  try {
    localStorage.setItem(ERNESTO_SIMULATED_FRIENDS_SEED_KEY, 'true');
    const rawExtra = localStorage.getItem('ff_accepted_extra_friends');
    if (rawExtra) {
      const parsedExtra = JSON.parse(rawExtra);
      if (Array.isArray(parsedExtra)) {
        const nextExtra = parsedExtra.filter(
          (friend: any) =>
            !isSameSocialIdentity(
              { id: friend?.id, username: friend?.username, name: friend?.name },
              target
            )
        );
        localStorage.setItem('ff_accepted_extra_friends', JSON.stringify(nextExtra));
      }
    }
  } catch (e) {
    console.error('Error updating extra friends on removal:', e);
  }

  saveFriendsToStorage(nextFriends);
  return nextFriends;
};

export const ERNESTO_SIMULATED_FRIENDS_SEED_KEY = 'ff_ernesto_5_friends_seeded_v1';

export const ERNESTO_SIMULATED_FRIENDS: FriendUser[] = [
  {
    id: 'topf-1',
    name: 'Adriana Lima',
    username: 'adrianalima_w1',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Modelo internacional y embajadora oficial de pasarela.',
    online: true,
    addedMe: true
  },
  {
    id: 'topf-2',
    name: 'Alessandra Ambrosio',
    username: 'alessandraambrosio_w2',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Top Model de pasarela y embajadora de la moda sostenible.',
    online: true,
    addedMe: true
  },
  {
    id: 'topf-3',
    name: 'Candice Swanepoel',
    username: 'candiceswanepoel_w3',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Ángel icónico y diseñadora de moda ecológica.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-2',
    name: 'Alexander Vance',
    username: 'alexandervance1',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Creador de tendencias y embajador de marcas de alta costura.',
    online: true,
    addedMe: true
  },
  {
    id: 'friend-8',
    name: 'Sophia Loren',
    username: 'sophialoren_w3',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
    role: 'model',
    bio: 'Promotora oficial de marcas sustentables y nuevos talentos colectivos.',
    online: true,
    addedMe: true
  }
];

export const isErnestoUser = (
  user?: { id?: string; username?: string; name?: string } | null
): boolean => {
  if (!user) return false;
  const id = (user.id || '').toLowerCase().trim();
  const username = (user.username || '').toLowerCase().replace(/^@/, '').trim();
  const name = (user.name || '').toLowerCase().trim();
  return (
    id === 'user-ernesto' ||
    username === 'ernestovs' ||
    username === 'ernesto' ||
    name === 'ernesto vs'
  );
};

export const ensureErnestoSimulatedFriends = (
  user?: { id?: string; username?: string; name?: string } | null
): FriendUser[] | null => {
  if (!isErnestoUser(user)) return null;
  try {
    const alreadySeeded = localStorage.getItem(ERNESTO_SIMULATED_FRIENDS_SEED_KEY) === 'true';
    const current = getFriendsFromStorage(user || undefined);
    if (!alreadySeeded) {
      const seeded = ERNESTO_SIMULATED_FRIENDS.map((f) => ({ ...f }));
      localStorage.setItem(ERNESTO_SIMULATED_FRIENDS_SEED_KEY, 'true');
      saveFriendsToStorage(seeded);
      return seeded;
    }
    return current;
  } catch {
    return ERNESTO_SIMULATED_FRIENDS.map((f) => ({ ...f }));
  }
};

const normalizeFriendText = (value?: string): string =>
  (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeFriendHandle = (value?: string): string =>
  normalizeFriendText(value).replace(/^@+/, '').replace(/\s+/g, '');

const getBaseFriendHandle = (handle: string): string => {
  const stripped = handle.replace(/(_[wm]\d+|\d+)$/i, '');
  return stripped.length >= 5 ? stripped : handle;
};

export const isUserInFriendsList = (
  candidate: { id?: string; username?: string; name?: string },
  friends: FriendUser[]
): boolean => {
  if (!candidate || !Array.isArray(friends) || friends.length === 0) return false;

  const candId = normalizeFriendText(candidate.id);
  const candUser = normalizeFriendHandle(candidate.username);
  const candBaseUser = candUser ? getBaseFriendHandle(candUser) : '';
  const candName = normalizeFriendText(candidate.name);

  return friends.some((friend) => {
    if (!friend) return false;
    const fId = normalizeFriendText(friend.id);
    const fUser = normalizeFriendHandle(friend.username);
    const fBaseUser = fUser ? getBaseFriendHandle(fUser) : '';
    const fName = normalizeFriendText(friend.name);

    if (candId && fId && candId === fId) return true;
    if (candUser && fUser && (candUser === fUser || (candBaseUser && fBaseUser && candBaseUser === fBaseUser))) {
      return true;
    }
    if (candName && fName && candName === fName) return true;
    return false;
  });
};

/**
 * Verifies that a friend relationship is strictly mutual (both users have added/accepted each other).
 * Friends explicitly flagged with addedMe === false have not reciprocated friendship yet.
 */
export const isMutualFriend = (friend?: FriendUser | null): boolean => {
  if (!friend) return false;
  return friend.addedMe !== false;
};

export interface SocialIdentity {
  id?: string;
  username?: string;
  name?: string;
}

const isAdrianaIdentity = (identity?: SocialIdentity | null): boolean => {
  if (!identity) return false;
  const id = normalizeFriendText(identity.id);
  const handle = normalizeFriendHandle(identity.username);
  const baseHandle = handle ? getBaseFriendHandle(handle) : '';
  const name = normalizeFriendText(identity.name);

  return (
    id === 'user-investor' ||
    id === 'topf-1' ||
    id === 'model-1' ||
    id === 'friend-1' ||
    handle === 'adrianalima' ||
    handle === 'adrianalima_w1' ||
    baseHandle === 'adrianalima' ||
    name === 'adriana lima' ||
    name === 'adriana lim' ||
    name.includes('adriana lim')
  );
};

export const isSameSocialIdentity = (
  a?: SocialIdentity | null,
  b?: SocialIdentity | null
): boolean => {
  if (!a || !b) return false;

  const aId = normalizeFriendText(a.id);
  const bId = normalizeFriendText(b.id);
  if (aId && bId && aId === bId) return true;

  const aUser = normalizeFriendHandle(a.username);
  const bUser = normalizeFriendHandle(b.username);
  if (aUser && bUser) {
    if (aUser === bUser) return true;
    const aBase = getBaseFriendHandle(aUser);
    const bBase = getBaseFriendHandle(bUser);
    if (aBase.length >= 5 && bBase.length >= 5 && aBase === bBase) return true;
  }

  const aName = normalizeFriendText(a.name);
  const bName = normalizeFriendText(b.name);
  if (aName && bName && aName === bName) return true;

  if (isAdrianaIdentity(a) && isAdrianaIdentity(b)) return true;

  return false;
};

export const isPendingFriendRequestForUser = (
  req: {
    id?: string;
    senderId?: string;
    name?: string;
    senderName?: string;
    username?: string;
    senderUsername?: string;
    recipientId?: string;
    recipientName?: string;
    recipientUsername?: string;
  } | null | undefined,
  currentUser?: SocialIdentity | null
): boolean => {
  if (!req) return false;

  // Never allow receiving a friend request from oneself
  const senderIdentity: SocialIdentity = {
    id: req.senderId || req.id,
    name: req.name || req.senderName,
    username: req.username || req.senderUsername
  };
  if (currentUser && isSameSocialIdentity(senderIdentity, currentUser)) {
    return false;
  }

  // If the request explicitly specifies a recipient, only show it to that recipient
  const hasExplicitRecipient = Boolean(
    req.recipientId || req.recipientName || req.recipientUsername
  );
  if (!hasExplicitRecipient) {
    return true;
  }

  if (!currentUser) return false;

  return isSameSocialIdentity(
    {
      id: req.recipientId,
      name: req.recipientName,
      username: req.recipientUsername
    },
    currentUser
  );
};


