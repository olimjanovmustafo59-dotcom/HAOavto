import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

export const ADMIN_EMAIL = 'olimjanovmustafo59@gmail.com';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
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
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new Error(serialized);
}

export function formatFirestoreErrorMessage(error: unknown, lang: 'uz' | 'ru'): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return lang === 'uz'
      ? "Ma'lumotlar bazasiga ruxsat yetarli emas (permission-denied). Iltimos, qaytadan kiring yoki administratorga murojaat qiling."
      : 'Недостаточно прав доступа к базе данных (permission-denied). Войдите снова или обратитесь к администратору.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return lang === 'uz'
      ? "Firebase kunlik limiti tugadi. Keyinroq qayta urinib ko'ring."
      : 'Превышен дневной лимит Firebase. Попробуйте позже.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return lang === 'uz'
      ? "Internet yoki Firebase bazasi bilan aloqa yo'q. Ulanishni tekshirib qayta urining."
      : 'Нет соединения с интернетом или базой Firebase. Проверьте сеть и попробуйте снова.';
  }
  if (lower.includes('failed-precondition') || lower.includes('index')) {
    return lang === 'uz'
      ? "Firestore so'rovi uchun indeks kerak. Iltimos, keyinroq urinib ko'ring."
      : 'Для запроса Firestore требуется индекс. Попробуйте позже.';
  }
  return lang === 'uz'
    ? "Firebase ma'lumotlar bazasida xatolik yuz berdi. Qayta urinib ko'ring."
    : 'Произошла ошибка базы данных Firebase. Попробуйте ещё раз.';
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    // Permission denied is expected on default-deny /test/connection when online.
  }
}

void testConnection();
