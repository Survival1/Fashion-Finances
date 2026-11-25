import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export type SocialProviderId = 'google.com' | 'apple.com';

export interface SocialAuthResult {
  user: User;
  providerId: SocialProviderId;
}

const sanitizeUsername = (raw: string): string => {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : `user_${Date.now().toString().slice(-6)}`;
};

const sanitizeDisplayName = (raw: string): string => {
  const cleaned = raw.trim().slice(0, 120);
  return cleaned.length >= 1 ? cleaned : 'Usuario Fashion Finances';
};

export async function signInWithGoogle(): Promise<SocialAuthResult> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return { user: result.user, providerId: 'google.com' };
}

export async function signInWithApple(): Promise<SocialAuthResult> {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  provider.setCustomParameters({ locale: 'es' });
  const result = await signInWithPopup(auth, provider);
  return { user: result.user, providerId: 'apple.com' };
}

export async function syncSocialUserToFirestore(
  user: User,
  providerId: SocialProviderId,
  profile: {
    username: string;
    displayName: string;
    avatar?: string;
    referenceNumber: string;
  }
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;

  const publicPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const publicRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  const safeUsername = sanitizeUsername(profile.username);
  const safeDisplayName = sanitizeDisplayName(profile.displayName);
  const safeAvatar = (profile.avatar || '').trim().slice(0, 1000);
  const safeRef = (profile.referenceNumber || '100001').trim().slice(0, 32);
  const safeEmail = (user.email || '').trim().slice(0, 254);

  let existingPublicSnap;
  try {
    existingPublicSnap = await getDoc(publicRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  let existingPrivateSnap;
  if (existingPublicSnap.exists()) {
    try {
      existingPrivateSnap = await getDoc(privateRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privatePath);
    }
  }

  try {
    const batch = writeBatch(db);
    if (!existingPublicSnap.exists()) {
      const publicPayload: Record<string, unknown> = {
        uid: user.uid,
        username: safeUsername,
        displayName: safeDisplayName,
        provider: providerId,
        referenceNumber: safeRef,
        role: 'investor',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeAvatar) {
        publicPayload.avatar = safeAvatar;
      }
      batch.set(publicRef, publicPayload);
    } else {
      const publicUpdate: Record<string, unknown> = {
        username: safeUsername,
        displayName: safeDisplayName,
        provider: providerId,
        updatedAt: serverTimestamp(),
      };
      if (safeAvatar) {
        publicUpdate.avatar = safeAvatar;
      }
      batch.update(publicRef, publicUpdate);
    }

    if (safeEmail.length >= 3) {
      if (!existingPrivateSnap || !existingPrivateSnap.exists()) {
        batch.set(privateRef, {
          uid: user.uid,
          email: safeEmail,
          provider: providerId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(privateRef, {
          email: safeEmail,
          provider: providerId,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch (error) {
    console.error('Firebase signOut error:', error);
  }
}
