import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getFirestore as getFirestoreLite } from 'firebase/firestore/lite';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAIL = 'newenergie38@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);

// Pass firestoreDatabaseId explicitly — never rely on (default).
// Force long-polling so proxied/iframe/filtered networks keep admin live sync stable.
let firestoreDb: Firestore;
try {
  firestoreDb = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true,
      ignoreUndefinedProperties: true,
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreDb;
// Lightweight REST-only Firestore client (no persistent WebChannel stream)
// used by the public showcase to avoid 10-second streaming timeouts.
export const dbLite = getFirestoreLite(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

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

/**
 * Turns raw Firebase / Storage / structured FirestoreErrorInfo errors into
 * clear, actionable French messages for the admin interface.
 */
export function formatFirebaseError(error: unknown, actionLabel = 'cette action'): string {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';

  // Unwrap structured JSON thrown by handleFirestoreError
  let detail = rawMessage;
  let pathHint: string | null = null;
  if (rawMessage.startsWith('{') && rawMessage.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(rawMessage) as Partial<FirestoreErrorInfo>;
      if (parsed.error) detail = parsed.error;
      if (parsed.path) pathHint = parsed.path;
    } catch {
      // Keep rawMessage
    }
  }

  const lower = `${rawCode} ${detail}`.toLowerCase();
  const targetSuffix = pathHint ? ` (${pathHint})` : '';

  if (lower.includes('storage/unauthorized')) {
    return `Accès refusé par Firebase Storage (storage/unauthorized) pour ${actionLabel}. Vérifiez que votre e-mail est vérifié et que les règles de storage.rules sont publiées dans la console Firebase.`;
  }
  if (lower.includes('storage/bucket-not-found') || lower.includes('storage/project-not-found')) {
    return `Firebase Storage n'est pas encore activé sur le projet ${FIREBASE_PROJECT_ID}. Activez Storage ou utilisez l'onglet « Lien » pour coller une URL https://.`;
  }
  if (lower.includes('storage/quota-exceeded')) {
    return `Quota Firebase Storage dépassé pour ${actionLabel}. Supprimez d'anciens médias inutilisés ou utilisez une URL https://.`;
  }
  if (lower.includes('storage/canceled')) {
    return `Téléversement annulé.`;
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return `Action bloquée par les règles Firestore (permission-denied) lors de ${actionLabel}${targetSuffix}. Vérifiez que votre compte (${auth.currentUser?.email ?? 'non connecté'}) est vérifié et autorisé en tant qu'administrateur (/admins/{uid}), et que les champs envoyés respectent le schéma attendu.`;
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota exceeded')) {
    return `Quota quotidien Firestore dépassé (réinitialisation à minuit, heure du Pacifique). Détails : https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
  }
  if (lower.includes('unauthenticated')) {
    return `Session expirée. Veuillez vous reconnecter pour effectuer ${actionLabel}.`;
  }
  if (lower.includes('unavailable') || lower.includes('client is offline')) {
    return `Connexion à Firebase momentanément indisponible. Vérifiez votre réseau Internet, désactivez tout bloqueur de publicité/VPN pour firestore.googleapis.com, puis réessayez.`;
  }
  if (lower.includes('failed-precondition')) {
    return `Précondition Firestore manquante pour ${actionLabel}${targetSuffix}.`;
  }
  if (lower.includes('not-found')) {
    return `Document introuvable dans Firestore${targetSuffix}. Actualisez la liste.`;
  }

  return detail || `Erreur inattendue lors de ${actionLabel}.`;
}

export async function testConnection(): Promise<void> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId) {
    console.error('Missing Firebase projectId or firestoreDatabaseId configuration.');
    return;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'site_settings', 'main'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn(
        'Firestore is currently unreachable from this browser (offline or network restricted). Retrying automatically when connectivity resumes.'
      );
    }
  }
}
