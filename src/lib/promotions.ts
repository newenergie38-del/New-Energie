import { type User } from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  collection as liteCollection,
  getDocs as liteGetDocs,
  limit as liteLimit,
  query as liteQuery,
  where as liteWhere,
} from 'firebase/firestore/lite';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { ADMIN_EMAIL, db, dbLite, handleFirestoreError, OperationType, storage } from './firebase';

export const PROMOTIONS_COLLECTION = 'promotions';

// Exact constraints mirrored verbatim from firebase-blueprint.json & firestore.rules
export const PROMOTION_LIMITS = {
  maxTitleLength: 120,
  minDescriptionLength: 1,
  maxDescriptionLength: 600,
  minUrlLength: 10,
  maxUrlLength: 2048,
  maxStoragePathLength: 500,
  maxImageBytes: 10 * 1024 * 1024, // 10 MB
  maxVideoBytes: 100 * 1024 * 1024, // 100 MB
} as const;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;

export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const HTTPS_URL_PATTERN = /^https:\/\/.+/;

export type PromotionMediaType = 'image' | 'video';

export interface Promotion {
  id: string;
  title?: string;
  description: string;
  mediaType: PromotionMediaType;
  mediaUrl: string;
  storagePath?: string;
  endDate: string; // YYYY-MM-DD
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface CreatePromotionInput {
  title?: string;
  description: string;
  mediaType: PromotionMediaType;
  mediaUrl: string;
  storagePath?: string;
  endDate: string;
  active?: boolean;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPromotionExpired(endDate: string): boolean {
  if (!DATE_PATTERN.test(endDate)) return true;
  return endDate < getTodayDateString();
}

export function formatFrenchDate(isoDate: string): string {
  if (!DATE_PATTERN.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function toDateValue(raw: unknown): Date | null {
  if (raw instanceof Timestamp) return raw.toDate();
  if (raw !== null && typeof raw === 'object' && 'toDate' in raw) {
    const fn = (raw as { toDate?: unknown }).toDate;
    if (typeof fn === 'function') {
      try {
        const d = fn.call(raw);
        return d instanceof Date ? d : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function mapDocToPromotion(id: string, data: Record<string, unknown>): Promotion {
  return {
    id,
    title: typeof data.title === 'string' && data.title.trim() ? data.title : undefined,
    description: typeof data.description === 'string' ? data.description : '',
    mediaType: data.mediaType === 'video' ? 'video' : 'image',
    mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : '',
    storagePath:
      typeof data.storagePath === 'string' && data.storagePath.trim()
        ? data.storagePath
        : undefined,
    endDate: typeof data.endDate === 'string' ? data.endDate : '',
    active: data.active === true,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: toDateValue(data.createdAt),
    updatedAt: toDateValue(data.updatedAt),
  };
}

function sortByNewest(items: Promotion[]): Promotion[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? a.createdAt.getTime() : 0;
    const tB = b.createdAt ? b.createdAt.getTime() : 0;
    return tB - tA;
  });
}

export function validatePromotionFile(file: File): { mediaType: PromotionMediaType } {
  const isImage = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type);
  const isVideo = (ALLOWED_VIDEO_TYPES as readonly string[]).includes(file.type);

  if (!isImage && !isVideo) {
    throw new Error(
      'Format non pris en charge. Utilisez une image (JPG, PNG, WebP, GIF) ou une vidéo (MP4, WebM, MOV).'
    );
  }

  if (isImage && file.size > PROMOTION_LIMITS.maxImageBytes) {
    throw new Error('La photo ne doit pas dépasser 10 Mo.');
  }

  if (isVideo && file.size > PROMOTION_LIMITS.maxVideoBytes) {
    throw new Error('La vidéo ne doit pas dépasser 100 Mo.');
  }

  return { mediaType: isVideo ? 'video' : 'image' };
}

export async function isUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }

  if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }

  const adminDocPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    console.warn('Admin check skipped:', adminDocPath, error);
    return false;
  }
}

export function validateSafeHttpsUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (
    trimmed.length < PROMOTION_LIMITS.minUrlLength ||
    trimmed.length > PROMOTION_LIMITS.maxUrlLength ||
    !HTTPS_URL_PATTERN.test(trimmed)
  ) {
    throw new Error("L'URL du média doit commencer par https:// et rester valide.");
  }
  return trimmed;
}

export async function uploadPromotionMedia(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ mediaUrl: string; storagePath: string; mediaType: PromotionMediaType }> {
  const { mediaType } = validatePromotionFile(file);

  const safeExtension = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || (mediaType === 'video' ? 'mp4' : 'jpg');
  const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${safeExtension}`;
  const storagePath = `promotions/${uniqueName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const mediaUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ mediaUrl, storagePath, mediaType });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function fetchActivePromotions(): Promise<Promotion[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return [];
  }
  try {
    const q = liteQuery(
      liteCollection(dbLite, PROMOTIONS_COLLECTION),
      liteWhere('active', '==', true),
      liteLimit(20)
    );
    const snapshot = await liteGetDocs(q);
    const items = snapshot.docs
      .map((d) => mapDocToPromotion(d.id, d.data()))
      .filter((item) => item.active && HTTPS_URL_PATTERN.test(item.mediaUrl) && !isPromotionExpired(item.endDate));
    return sortByNewest(items);
  } catch (error) {
    // Public homepage gracefully falls back without crashing the showcase
    console.warn('Active promotions fetch skipped:', error);
    return [];
  }
}

export async function fetchAllPromotionsForAdmin(): Promise<Promotion[]> {
  try {
    const q = query(collection(db, PROMOTIONS_COLLECTION), limit(50));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapDocToPromotion(d.id, d.data()));
    return sortByNewest(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROMOTIONS_COLLECTION);
  }
}

export async function createPromotion(
  userId: string,
  input: CreatePromotionInput
): Promise<string> {
  const title = (input.title ?? '').trim().slice(0, PROMOTION_LIMITS.maxTitleLength);
  const description = input.description.trim();
  const endDate = input.endDate.trim();
  const mediaUrl = validateSafeHttpsUrl(input.mediaUrl);

  if (
    description.length < PROMOTION_LIMITS.minDescriptionLength ||
    description.length > PROMOTION_LIMITS.maxDescriptionLength
  ) {
    throw new Error(
      `Le texte de promotion doit contenir entre 1 et ${PROMOTION_LIMITS.maxDescriptionLength} caractères.`
    );
  }

  if (!DATE_PATTERN.test(endDate)) {
    throw new Error('Veuillez choisir une date de fin valide (AAAA-MM-JJ).');
  }

  if (input.mediaType !== 'image' && input.mediaType !== 'video') {
    throw new Error('Type de média invalide.');
  }

  const payload: Record<string, unknown> = {
    description,
    mediaType: input.mediaType,
    mediaUrl,
    endDate,
    active: input.active ?? true,
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (title.length > 0) {
    payload.title = title;
  }

  if (input.storagePath && input.storagePath.length <= PROMOTION_LIMITS.maxStoragePathLength) {
    payload.storagePath = input.storagePath;
  }

  try {
    const docRef = await addDoc(collection(db, PROMOTIONS_COLLECTION), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, PROMOTIONS_COLLECTION);
  }
}

export async function updatePromotion(
  id: string,
  input: CreatePromotionInput
): Promise<void> {
  const title = (input.title ?? '').trim().slice(0, PROMOTION_LIMITS.maxTitleLength);
  const description = input.description.trim();
  const endDate = input.endDate.trim();
  const mediaUrl = validateSafeHttpsUrl(input.mediaUrl);

  if (
    description.length < PROMOTION_LIMITS.minDescriptionLength ||
    description.length > PROMOTION_LIMITS.maxDescriptionLength
  ) {
    throw new Error(
      `Le texte de promotion doit contenir entre 1 et ${PROMOTION_LIMITS.maxDescriptionLength} caractères.`
    );
  }
  if (!DATE_PATTERN.test(endDate)) {
    throw new Error('Veuillez choisir une date de fin valide (AAAA-MM-JJ).');
  }

  const payload: Record<string, unknown> = {
    title,
    description,
    mediaType: input.mediaType,
    mediaUrl,
    endDate,
    active: input.active ?? true,
    updatedAt: serverTimestamp(),
  };

  if (input.storagePath && input.storagePath.length <= PROMOTION_LIMITS.maxStoragePathLength) {
    payload.storagePath = input.storagePath;
  }

  const docPath = `${PROMOTIONS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, PROMOTIONS_COLLECTION, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deletePromotion(promotion: Promotion): Promise<void> {
  const docPath = `${PROMOTIONS_COLLECTION}/${promotion.id}`;
  try {
    await deleteDoc(doc(db, PROMOTIONS_COLLECTION, promotion.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }

  // Clean up associated Storage file if it was uploaded via Firebase Storage
  if (promotion.storagePath) {
    try {
      await deleteObject(ref(storage, promotion.storagePath));
    } catch (storageErr) {
      // Do not fail the already-completed Firestore deletion if the file is missing
      console.warn('Could not remove media file from Storage:', storageErr);
    }
  }
}
