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
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  addDoc as liteAddDoc,
  collection as liteCollection,
  doc as liteDoc,
  getDoc as liteGetDoc,
  getDocs as liteGetDocs,
  increment as liteIncrement,
  limit as liteLimit,
  query as liteQuery,
  serverTimestamp as liteServerTimestamp,
  setDoc as liteSetDoc,
  updateDoc as liteUpdateDoc,
  where as liteWhere,
} from 'firebase/firestore/lite';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  CONTACT,
  HERO_SEQUENCES,
  PRODUCTS,
  REALIZATIONS,
  SERVICES,
  type ProductArtworkType,
} from '../data/content';
import { db, dbLite, handleFirestoreError, OperationType, storage } from './firebase';
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  PROMOTION_LIMITS,
  fetchActivePromotions,
  getTodayDateString,
  type Promotion,
} from './promotions';

// ── Types ─────────────────────────────────────────────────────────────────────

export type UploadFolder =
  | 'promotions'
  | 'services'
  | 'products'
  | 'realizations'
  | 'sections'
  | 'hero';

export type SectionPlacement =
  | 'after_hero'
  | 'after_services'
  | 'after_shop'
  | 'after_realizations'
  | 'before_contact';

export type CustomSectionType = 'text' | 'banner' | 'cta' | 'media';
export type ProductCat = 'eclairage' | 'chauffe-eau' | 'autre';
export type ExtendedArtworkType = ProductArtworkType | 'custom';
export type LeadStatus = 'nouveau' | 'en_cours' | 'traite';

export interface SiteSettings {
  brandName: string;
  country: string;
  whatsappDisplay: string;
  whatsappDigits: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  footerDescription: string;
  heroVideoUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  showPromotionsSection: boolean;
  showServicesSection: boolean;
  showShopSection: boolean;
  showRealizationsSection: boolean;
  showQuickLinksSection: boolean;
  showContactForm: boolean;
  showFloatingWhatsApp: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface ServiceRecord {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  storagePath?: string;
  ctaLabel: string;
  whatsappMessage: string;
  order: number;
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface ProductRecord {
  id: string;
  name: string;
  category: ProductCat;
  categoryLabel: string;
  description: string;
  priceLabel: string;
  artwork: ExtendedArtworkType;
  imageUrl?: string;
  storagePath?: string;
  whatsappMessage: string;
  order: number;
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface RealizationRecord {
  id: string;
  title: string;
  category: string;
  description?: string;
  imageUrl?: string;
  storagePath?: string;
  order: number;
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface HeroSequenceRecord {
  id: string;
  title: string;
  subtitle: string;
  align: 'left' | 'center';
  showCtas: boolean;
  order: number;
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface CustomSectionRecord {
  id: string;
  title: string;
  body: string;
  sectionType: CustomSectionType;
  ctaLabel?: string;
  ctaUrl?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  storagePath?: string;
  placement: SectionPlacement;
  order: number;
  active: boolean;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface LeadRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  serviceType: string;
  message: string;
  status: LeadStatus;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface AnalyticsSummary {
  totalVisits: number;
  whatsappClicks: number;
  phoneClicks: number;
  leadSubmissions: number;
}

export interface DailyStatRecord {
  date: string;
  visits: number;
  whatsappClicks: number;
  phoneClicks: number;
}

export interface PublicSitePayload {
  settings: SiteSettings;
  services: ServiceRecord[];
  products: ProductRecord[];
  realizations: RealizationRecord[];
  heroSequences: HeroSequenceRecord[];
  promotions: Promotion[];
  customSections: CustomSectionRecord[];
}

// ── Defaults (used cleanly before admin customizes collections) ───────────────

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: CONTACT.brandName,
  country: CONTACT.country,
  whatsappDisplay: CONTACT.whatsappNumberDisplay,
  whatsappDigits: '2250141105707',
  phoneDisplay: CONTACT.phoneDisplay,
  phoneHref: CONTACT.phoneHref,
  email: CONTACT.email,
  footerDescription:
    "Entreprise d'énergie solaire et d'électricité du bâtiment en Côte d'Ivoire. Installation, éclairage solaire et maintenance.",
  heroVideoUrl: CONTACT.videoSrc,
  announcementEnabled: false,
  announcementText: '',
  showPromotionsSection: true,
  showServicesSection: true,
  showShopSection: true,
  showRealizationsSection: true,
  showQuickLinksSection: true,
  showContactForm: true,
  showFloatingWhatsApp: true,
  maintenanceMode: false,
  maintenanceMessage:
    'Notre site est temporairement en maintenance. Vous pouvez toujours nous contacter directement sur WhatsApp.',
};

export const DEFAULT_SERVICES: ServiceRecord[] = SERVICES.map((s, idx) => ({
  id: s.id,
  title: s.title,
  description: s.description,
  highlights: s.highlights,
  imageUrl: s.image,
  ctaLabel: s.ctaLabel,
  whatsappMessage: s.whatsappMessage,
  order: idx + 1,
  active: true,
  createdBy: 'default',
}));

export const DEFAULT_PRODUCTS: ProductRecord[] = PRODUCTS.map((p, idx) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  categoryLabel: p.categoryLabel,
  description: p.description,
  priceLabel: p.priceLabel,
  artwork: p.artwork,
  whatsappMessage: p.whatsappMessage,
  order: idx + 1,
  active: true,
  createdBy: 'default',
}));

export const DEFAULT_REALIZATIONS: RealizationRecord[] = REALIZATIONS.map((r, idx) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  order: idx + 1,
  active: true,
  createdBy: 'default',
}));

export const DEFAULT_HERO_SEQUENCES: HeroSequenceRecord[] = HERO_SEQUENCES.map((h, idx) => ({
  id: `seq-${h.id}`,
  title: h.title,
  subtitle: h.subtitle,
  align: h.align,
  showCtas: Boolean(h.showCtas),
  order: idx + 1,
  active: true,
  createdBy: 'default',
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val !== null && typeof val === 'object' && 'toDate' in val) {
    const fn = (val as { toDate?: unknown }).toDate;
    if (typeof fn === 'function') {
      try {
        const d = fn.call(val);
        return d instanceof Date ? d : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isSafeMedia(url: string): boolean {
  const t = url.trim();
  return t === '' || t.startsWith('https://') || t.startsWith('/assets/');
}

function isSafeAction(url: string): boolean {
  const t = url.trim();
  return (
    t === '' ||
    t.startsWith('https://') ||
    /^tel:[+0-9]+$/.test(t) ||
    /^mailto:.+@.+/.test(t) ||
    /^#[a-zA-Z0-9_-]+$/.test(t)
  );
}

export async function uploadMediaToFolder(
  folder: UploadFolder,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ mediaUrl: string; storagePath: string; mediaType: 'image' | 'video' }> {
  const isImage = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type);
  const isVideo = (ALLOWED_VIDEO_TYPES as readonly string[]).includes(file.type);
  if (!isImage && !isVideo) {
    throw new Error('Format non supporté (JPG, PNG, WebP, GIF, MP4, WebM, MOV).');
  }
  if (isImage && file.size > PROMOTION_LIMITS.maxImageBytes) {
    throw new Error('Image trop lourde (max 10 Mo).');
  }
  if (isVideo && file.size > PROMOTION_LIMITS.maxVideoBytes) {
    throw new Error('Vidéo trop lourde (max 100 Mo).');
  }

  const ext =
    file.name
      .split('.')
      .pop()
      ?.replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase() || (isVideo ? 'mp4' : 'jpg');
  const storagePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const mediaUrl = await getDownloadURL(task.snapshot.ref);
          resolve({ mediaUrl, storagePath, mediaType: isVideo ? 'video' : 'image' });
        } catch (e) {
          reject(e);
        }
      }
    );
  });
}

async function tryDeleteStorageFile(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Could not delete Storage object:', storagePath, err);
  }
}

// ── Mappers ───────────────────────────────────────────────────────────────────

export function mapSettings(data: Record<string, unknown> | undefined): SiteSettings {
  if (!data) return DEFAULT_SITE_SETTINGS;
  return {
    brandName: typeof data.brandName === 'string' && data.brandName ? data.brandName : DEFAULT_SITE_SETTINGS.brandName,
    country: typeof data.country === 'string' && data.country ? data.country : DEFAULT_SITE_SETTINGS.country,
    whatsappDisplay:
      typeof data.whatsappDisplay === 'string' && data.whatsappDisplay
        ? data.whatsappDisplay
        : DEFAULT_SITE_SETTINGS.whatsappDisplay,
    whatsappDigits:
      typeof data.whatsappDigits === 'string' && /^[0-9]+$/.test(data.whatsappDigits)
        ? data.whatsappDigits
        : DEFAULT_SITE_SETTINGS.whatsappDigits,
    phoneDisplay:
      typeof data.phoneDisplay === 'string' && data.phoneDisplay
        ? data.phoneDisplay
        : DEFAULT_SITE_SETTINGS.phoneDisplay,
    phoneHref:
      typeof data.phoneHref === 'string' && /^tel:[+0-9]+$/.test(data.phoneHref)
        ? data.phoneHref
        : DEFAULT_SITE_SETTINGS.phoneHref,
    email: typeof data.email === 'string' && data.email ? data.email : DEFAULT_SITE_SETTINGS.email,
    footerDescription:
      typeof data.footerDescription === 'string'
        ? data.footerDescription
        : DEFAULT_SITE_SETTINGS.footerDescription,
    heroVideoUrl:
      typeof data.heroVideoUrl === 'string' && data.heroVideoUrl && isSafeMedia(data.heroVideoUrl)
        ? data.heroVideoUrl
        : DEFAULT_SITE_SETTINGS.heroVideoUrl,
    announcementEnabled: data.announcementEnabled === true,
    announcementText: typeof data.announcementText === 'string' ? data.announcementText : '',
    showPromotionsSection: data.showPromotionsSection !== false,
    showServicesSection: data.showServicesSection !== false,
    showShopSection: data.showShopSection !== false,
    showRealizationsSection: data.showRealizationsSection !== false,
    showQuickLinksSection: data.showQuickLinksSection !== false,
    showContactForm: data.showContactForm !== false,
    showFloatingWhatsApp: data.showFloatingWhatsApp !== false,
    maintenanceMode: data.maintenanceMode === true,
    maintenanceMessage:
      typeof data.maintenanceMessage === 'string' && data.maintenanceMessage
        ? data.maintenanceMessage
        : DEFAULT_SITE_SETTINGS.maintenanceMessage,
  };
}

export function mapService(id: string, d: Record<string, unknown>): ServiceRecord {
  return {
    id,
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    highlights: Array.isArray(d.highlights)
      ? d.highlights.filter((x): x is string => typeof x === 'string')
      : [],
    imageUrl: String(d.imageUrl ?? '/assets/service-panneaux.jpg'),
    storagePath: typeof d.storagePath === 'string' && d.storagePath ? d.storagePath : undefined,
    ctaLabel: String(d.ctaLabel ?? 'Demander un devis'),
    whatsappMessage: String(d.whatsappMessage ?? ''),
    order: typeof d.order === 'number' ? d.order : 0,
    active: d.active !== false,
    createdBy: String(d.createdBy ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function mapProduct(id: string, d: Record<string, unknown>): ProductRecord {
  const cat = d.category === 'chauffe-eau' || d.category === 'autre' ? d.category : 'eclairage';
  const art =
    d.artwork === 'lampadaire' || d.artwork === 'chauffe-eau' || d.artwork === 'custom'
      ? d.artwork
      : 'lampe';
  return {
    id,
    name: String(d.name ?? ''),
    category: cat,
    categoryLabel: String(d.categoryLabel ?? ''),
    description: String(d.description ?? ''),
    priceLabel: String(d.priceLabel ?? 'Prix sur demande'),
    artwork: art,
    imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
    storagePath: typeof d.storagePath === 'string' && d.storagePath ? d.storagePath : undefined,
    whatsappMessage: String(d.whatsappMessage ?? ''),
    order: typeof d.order === 'number' ? d.order : 0,
    active: d.active !== false,
    createdBy: String(d.createdBy ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function mapRealization(id: string, d: Record<string, unknown>): RealizationRecord {
  return {
    id,
    title: String(d.title ?? ''),
    category: String(d.category ?? ''),
    description: typeof d.description === 'string' && d.description ? d.description : undefined,
    imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
    storagePath: typeof d.storagePath === 'string' && d.storagePath ? d.storagePath : undefined,
    order: typeof d.order === 'number' ? d.order : 0,
    active: d.active !== false,
    createdBy: String(d.createdBy ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function mapHeroSequence(id: string, d: Record<string, unknown>): HeroSequenceRecord {
  return {
    id,
    title: String(d.title ?? ''),
    subtitle: String(d.subtitle ?? ''),
    align: d.align === 'left' ? 'left' : 'center',
    showCtas: d.showCtas === true,
    order: typeof d.order === 'number' ? d.order : 0,
    active: d.active !== false,
    createdBy: String(d.createdBy ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function mapCustomSection(id: string, d: Record<string, unknown>): CustomSectionRecord {
  const type: CustomSectionType =
    d.sectionType === 'banner' || d.sectionType === 'cta' || d.sectionType === 'media'
      ? d.sectionType
      : 'text';
  const placement: SectionPlacement =
    d.placement === 'after_hero' ||
    d.placement === 'after_services' ||
    d.placement === 'after_shop' ||
    d.placement === 'after_realizations'
      ? d.placement
      : 'before_contact';
  return {
    id,
    title: String(d.title ?? ''),
    body: String(d.body ?? ''),
    sectionType: type,
    ctaLabel: typeof d.ctaLabel === 'string' && d.ctaLabel ? d.ctaLabel : undefined,
    ctaUrl: typeof d.ctaUrl === 'string' && d.ctaUrl ? d.ctaUrl : undefined,
    mediaUrl: typeof d.mediaUrl === 'string' && d.mediaUrl ? d.mediaUrl : undefined,
    mediaType: d.mediaType === 'video' ? 'video' : 'image',
    storagePath: typeof d.storagePath === 'string' && d.storagePath ? d.storagePath : undefined,
    placement,
    order: typeof d.order === 'number' ? d.order : 0,
    active: d.active !== false,
    createdBy: String(d.createdBy ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function mapLead(id: string, d: Record<string, unknown>): LeadRecord {
  const status: LeadStatus =
    d.status === 'en_cours' || d.status === 'traite' ? d.status : 'nouveau';
  return {
    id,
    name: String(d.name ?? ''),
    phone: String(d.phone ?? ''),
    email: typeof d.email === 'string' && d.email ? d.email : undefined,
    serviceType: String(d.serviceType ?? 'Autre'),
    message: String(d.message ?? ''),
    status,
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

// ── Public Data Loader (one-time bounded queries) ─────────────────────────────

export async function loadPublicSiteData(): Promise<PublicSitePayload> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      services: DEFAULT_SERVICES,
      products: DEFAULT_PRODUCTS,
      realizations: DEFAULT_REALIZATIONS,
      heroSequences: DEFAULT_HERO_SEQUENCES,
      promotions: [],
      customSections: [],
    };
  }

  const [settingsSnap, servicesSnap, productsSnap, realSnap, heroSnap, customSnap, promotions] =
    await Promise.all([
      liteGetDoc(liteDoc(dbLite, 'site_settings', 'main')).catch(() => null),
      liteGetDocs(
        liteQuery(liteCollection(dbLite, 'services'), liteWhere('active', '==', true), liteLimit(20))
      ).catch(() => null),
      liteGetDocs(
        liteQuery(liteCollection(dbLite, 'products'), liteWhere('active', '==', true), liteLimit(40))
      ).catch(() => null),
      liteGetDocs(
        liteQuery(
          liteCollection(dbLite, 'realizations'),
          liteWhere('active', '==', true),
          liteLimit(24)
        )
      ).catch(() => null),
      liteGetDocs(
        liteQuery(
          liteCollection(dbLite, 'hero_sequences'),
          liteWhere('active', '==', true),
          liteLimit(15)
        )
      ).catch(() => null),
      liteGetDocs(
        liteQuery(
          liteCollection(dbLite, 'custom_sections'),
          liteWhere('active', '==', true),
          liteLimit(20)
        )
      ).catch(() => null),
      fetchActivePromotions(),
    ]);

  const settings = mapSettings(settingsSnap?.exists() ? settingsSnap.data() : undefined);

  const services =
    servicesSnap && !servicesSnap.empty
      ? servicesSnap.docs.map((d) => mapService(d.id, d.data())).sort((a, b) => a.order - b.order)
      : DEFAULT_SERVICES;

  const products =
    productsSnap && !productsSnap.empty
      ? productsSnap.docs.map((d) => mapProduct(d.id, d.data())).sort((a, b) => a.order - b.order)
      : DEFAULT_PRODUCTS;

  const realizations =
    realSnap && !realSnap.empty
      ? realSnap.docs.map((d) => mapRealization(d.id, d.data())).sort((a, b) => a.order - b.order)
      : DEFAULT_REALIZATIONS;

  const heroSequences =
    heroSnap && !heroSnap.empty
      ? heroSnap.docs.map((d) => mapHeroSequence(d.id, d.data())).sort((a, b) => a.order - b.order)
      : DEFAULT_HERO_SEQUENCES;

  const customSections = customSnap
    ? customSnap.docs.map((d) => mapCustomSection(d.id, d.data())).sort((a, b) => a.order - b.order)
    : [];

  return {
    settings,
    services,
    products,
    realizations,
    heroSequences,
    promotions,
    customSections,
  };
}

// ── Visitor & Interaction Analytics (deduplicated +1 increments) ──────────────

async function bumpCounter(
  summaryField: 'totalVisits' | 'whatsappClicks' | 'phoneClicks' | 'leadSubmissions',
  dailyField?: 'visits' | 'whatsappClicks' | 'phoneClicks'
): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    const summaryRef = liteDoc(dbLite, 'site_analytics', 'summary');
    try {
      await liteUpdateDoc(summaryRef, {
        [summaryField]: liteIncrement(1),
        updatedAt: liteServerTimestamp(),
      });
    } catch {
      await liteSetDoc(summaryRef, {
        totalVisits: summaryField === 'totalVisits' ? 1 : 0,
        whatsappClicks: summaryField === 'whatsappClicks' ? 1 : 0,
        phoneClicks: summaryField === 'phoneClicks' ? 1 : 0,
        leadSubmissions: summaryField === 'leadSubmissions' ? 1 : 0,
        updatedAt: liteServerTimestamp(),
      });
    }

    if (dailyField) {
      const today = getTodayDateString();
      const dailyRef = liteDoc(dbLite, 'daily_stats', today);
      try {
        await liteUpdateDoc(dailyRef, {
          [dailyField]: liteIncrement(1),
          updatedAt: liteServerTimestamp(),
        });
      } catch {
        await liteSetDoc(dailyRef, {
          date: today,
          visits: dailyField === 'visits' ? 1 : 0,
          whatsappClicks: dailyField === 'whatsappClicks' ? 1 : 0,
          phoneClicks: dailyField === 'phoneClicks' ? 1 : 0,
          updatedAt: liteServerTimestamp(),
        });
      }
    }
  } catch (err) {
    // Never disturb visitor UX if analytics write is blocked or offline
    console.debug('Analytics tracking skipped:', err);
  }
}

export function trackVisitOnce(): void {
  try {
    const key = `ne_visit_${getTodayDateString()}`;
    if (window.sessionStorage.getItem(key) === '1') return;
    window.sessionStorage.setItem(key, '1');
    void bumpCounter('totalVisits', 'visits');
  } catch {
    // Ignore storage access errors
  }
}

export function trackWhatsAppClick(): void {
  void bumpCounter('whatsappClicks', 'whatsappClicks');
}

export function trackPhoneClick(): void {
  void bumpCounter('phoneClicks', 'phoneClicks');
}

// ── Public Lead / Contact Form Submission ─────────────────────────────────────

export async function submitLead(input: {
  name: string;
  phone: string;
  email?: string;
  serviceType: string;
  message: string;
}): Promise<string> {
  const name = input.name.trim();
  const phone = input.phone.trim();
  const email = (input.email ?? '').trim();
  const serviceType = input.serviceType.trim() || 'Autre demande';
  const message = input.message.trim();

  if (name.length < 2 || name.length > 120) {
    throw new Error('Veuillez indiquer votre nom (2 à 120 caractères).');
  }
  if (phone.length < 6 || phone.length > 40) {
    throw new Error('Veuillez indiquer un numéro de téléphone valide.');
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("L'adresse e-mail semble invalide.");
  }
  if (message.length < 2 || message.length > 1500) {
    throw new Error('Veuillez décrire votre besoin (2 à 1500 caractères).');
  }

  const payload: Record<string, unknown> = {
    name,
    phone,
    serviceType: serviceType.slice(0, 100),
    message,
    status: 'nouveau',
    createdAt: liteServerTimestamp(),
    updatedAt: liteServerTimestamp(),
  };
  if (email) {
    payload.email = email;
  }

  try {
    const refDoc = await liteAddDoc(liteCollection(dbLite, 'leads'), payload);
    void bumpCounter('leadSubmissions');
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'leads');
  }
}

// ── Admin Fetchers ────────────────────────────────────────────────────────────

export async function fetchAnalyticsForAdmin(): Promise<{
  summary: AnalyticsSummary;
  daily: DailyStatRecord[];
}> {
  try {
    const [summarySnap, dailySnap] = await Promise.all([
      getDoc(doc(db, 'site_analytics', 'summary')),
      getDocs(query(collection(db, 'daily_stats'), limit(60))),
    ]);

    const sData = summarySnap.exists() ? summarySnap.data() : {};
    const summary: AnalyticsSummary = {
      totalVisits: typeof sData.totalVisits === 'number' ? sData.totalVisits : 0,
      whatsappClicks: typeof sData.whatsappClicks === 'number' ? sData.whatsappClicks : 0,
      phoneClicks: typeof sData.phoneClicks === 'number' ? sData.phoneClicks : 0,
      leadSubmissions: typeof sData.leadSubmissions === 'number' ? sData.leadSubmissions : 0,
    };

    const daily = dailySnap.docs
      .map((d) => {
        const x = d.data();
        return {
          date: String(x.date ?? d.id),
          visits: typeof x.visits === 'number' ? x.visits : 0,
          whatsappClicks: typeof x.whatsappClicks === 'number' ? x.whatsappClicks : 0,
          phoneClicks: typeof x.phoneClicks === 'number' ? x.phoneClicks : 0,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    return { summary, daily };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'site_analytics');
  }
}

export async function fetchAdminAllCollections() {
  const [settingsSnap, servicesSnap, productsSnap, realSnap, heroSnap, customSnap, leadsSnap] =
    await Promise.all([
      getDoc(doc(db, 'site_settings', 'main')),
      getDocs(query(collection(db, 'services'), limit(40))),
      getDocs(query(collection(db, 'products'), limit(60))),
      getDocs(query(collection(db, 'realizations'), limit(40))),
      getDocs(query(collection(db, 'hero_sequences'), limit(20))),
      getDocs(query(collection(db, 'custom_sections'), limit(30))),
      getDocs(query(collection(db, 'leads'), limit(100))),
    ]);

  return {
    settingsExists: settingsSnap.exists(),
    settings: mapSettings(settingsSnap.exists() ? settingsSnap.data() : undefined),
    services: servicesSnap.docs
      .map((d) => mapService(d.id, d.data()))
      .sort((a, b) => a.order - b.order),
    products: productsSnap.docs
      .map((d) => mapProduct(d.id, d.data()))
      .sort((a, b) => a.order - b.order),
    realizations: realSnap.docs
      .map((d) => mapRealization(d.id, d.data()))
      .sort((a, b) => a.order - b.order),
    heroSequences: heroSnap.docs
      .map((d) => mapHeroSequence(d.id, d.data()))
      .sort((a, b) => a.order - b.order),
    customSections: customSnap.docs
      .map((d) => mapCustomSection(d.id, d.data()))
      .sort((a, b) => a.order - b.order),
    leads: leadsSnap.docs
      .map((d) => mapLead(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)),
  };
}

// ── Admin One-Click Duplicate-Safe Database Seed ──────────────────────────────

export async function initializeDatabaseWithDefaults(
  userId: string
): Promise<{ createdCount: number; skippedCount: number }> {
  const [settingsSnap, servicesSnap, productsSnap, realSnap, heroSnap] = await Promise.all([
    getDoc(doc(db, 'site_settings', 'main')),
    getDocs(query(collection(db, 'services'), limit(60))),
    getDocs(query(collection(db, 'products'), limit(80))),
    getDocs(query(collection(db, 'realizations'), limit(60))),
    getDocs(query(collection(db, 'hero_sequences'), limit(40))),
  ]);

  const existingServiceIds = new Set(servicesSnap.docs.map((d) => d.id));
  const existingProductIds = new Set(productsSnap.docs.map((d) => d.id));
  const existingRealIds = new Set(realSnap.docs.map((d) => d.id));
  const existingHeroIds = new Set(heroSnap.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let createdCount = 0;
  let skippedCount = 0;

  if (!settingsSnap.exists()) {
    batch.set(doc(db, 'site_settings', 'main'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  } else {
    skippedCount += 1;
  }

  DEFAULT_SERVICES.forEach((s) => {
    if (existingServiceIds.has(s.id)) {
      skippedCount += 1;
      return;
    }
    batch.set(doc(db, 'services', s.id), {
      title: s.title,
      description: s.description,
      highlights: s.highlights,
      imageUrl: s.imageUrl,
      ctaLabel: s.ctaLabel,
      whatsappMessage: s.whatsappMessage,
      order: s.order,
      active: s.active,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  });

  DEFAULT_PRODUCTS.forEach((p) => {
    if (existingProductIds.has(p.id)) {
      skippedCount += 1;
      return;
    }
    batch.set(doc(db, 'products', p.id), {
      name: p.name,
      category: p.category,
      categoryLabel: p.categoryLabel,
      description: p.description,
      priceLabel: p.priceLabel,
      artwork: p.artwork,
      whatsappMessage: p.whatsappMessage,
      order: p.order,
      active: p.active,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  });

  DEFAULT_REALIZATIONS.forEach((r) => {
    if (existingRealIds.has(r.id)) {
      skippedCount += 1;
      return;
    }
    batch.set(doc(db, 'realizations', r.id), {
      title: r.title,
      category: r.category,
      order: r.order,
      active: r.active,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  });

  DEFAULT_HERO_SEQUENCES.forEach((h) => {
    if (existingHeroIds.has(h.id)) {
      skippedCount += 1;
      return;
    }
    batch.set(doc(db, 'hero_sequences', h.id), {
      title: h.title,
      subtitle: h.subtitle,
      align: h.align,
      showCtas: h.showCtas,
      order: h.order,
      active: h.active,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  });

  if (createdCount === 0) {
    return { createdCount: 0, skippedCount };
  }

  try {
    await batch.commit();
    return { createdCount, skippedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_init');
  }
}

// ── Admin CRUD Operations ─────────────────────────────────────────────────────

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const digits = settings.whatsappDigits.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 20) {
    throw new Error('Le numéro WhatsApp (chiffres uniquement) est invalide.');
  }
  if (!isSafeMedia(settings.heroVideoUrl)) {
    throw new Error("L'URL vidéo doit commencer par https:// ou /assets/.");
  }
  const phoneClean = settings.phoneHref.replace(/\s+/g, '');
  if (!/^tel:[+0-9]+$/.test(phoneClean)) {
    throw new Error('Le lien téléphone doit avoir le format tel:+225...');
  }

  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      brandName: settings.brandName.trim().slice(0, 80),
      country: settings.country.trim().slice(0, 80),
      whatsappDisplay: settings.whatsappDisplay.trim().slice(0, 40),
      whatsappDigits: digits,
      phoneDisplay: settings.phoneDisplay.trim().slice(0, 40),
      phoneHref: phoneClean.slice(0, 40),
      email: settings.email.trim().slice(0, 254),
      footerDescription: settings.footerDescription.trim().slice(0, 300),
      heroVideoUrl: settings.heroVideoUrl.trim().slice(0, 2048),
      announcementEnabled: Boolean(settings.announcementEnabled),
      announcementText: settings.announcementText.trim().slice(0, 200),
      showPromotionsSection: Boolean(settings.showPromotionsSection),
      showServicesSection: Boolean(settings.showServicesSection),
      showShopSection: Boolean(settings.showShopSection),
      showRealizationsSection: Boolean(settings.showRealizationsSection),
      showQuickLinksSection: Boolean(settings.showQuickLinksSection),
      showContactForm: Boolean(settings.showContactForm),
      showFloatingWhatsApp: Boolean(settings.showFloatingWhatsApp),
      maintenanceMode: Boolean(settings.maintenanceMode),
      maintenanceMessage: settings.maintenanceMessage.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/main');
  }
}

export async function saveService(
  userId: string,
  input: Omit<ServiceRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (!isSafeMedia(input.imageUrl) || !input.imageUrl.trim()) {
    throw new Error("L'image du service est invalide (https:// ou /assets/...).");
  }
  const cleanHighlights = input.highlights
    .map((h) => h.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 8);

  const basePayload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 100),
    description: input.description.trim().slice(0, 500),
    highlights: cleanHighlights,
    imageUrl: input.imageUrl.trim().slice(0, 2048),
    ctaLabel: input.ctaLabel.trim().slice(0, 60) || 'Demander un devis',
    whatsappMessage: input.whatsappMessage.trim().slice(0, 400),
    order: Number.isFinite(input.order) ? input.order : 1,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (input.storagePath) basePayload.storagePath = input.storagePath.slice(0, 500);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'services', existingId), basePayload);
      return existingId;
    }
    const created = await addDoc(collection(db, 'services'), {
      ...basePayload,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'services');
  }
}

export async function deleteService(item: ServiceRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${item.id}`);
  }
  await tryDeleteStorageFile(item.storagePath);
}

export async function saveProduct(
  userId: string,
  input: Omit<ProductRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (input.imageUrl && !isSafeMedia(input.imageUrl)) {
    throw new Error("L'URL de l'image produit est invalide.");
  }

  const basePayload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 100),
    category: input.category,
    categoryLabel: input.categoryLabel.trim().slice(0, 80),
    description: input.description.trim().slice(0, 500),
    priceLabel: input.priceLabel.trim().slice(0, 80) || 'Prix sur demande',
    artwork: input.artwork,
    whatsappMessage: input.whatsappMessage.trim().slice(0, 400),
    order: Number.isFinite(input.order) ? input.order : 1,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (input.imageUrl) basePayload.imageUrl = input.imageUrl.trim().slice(0, 2048);
  if (input.storagePath) basePayload.storagePath = input.storagePath.slice(0, 500);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'products', existingId), basePayload);
      return existingId;
    }
    const created = await addDoc(collection(db, 'products'), {
      ...basePayload,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'products');
  }
}

export async function deleteProduct(item: ProductRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${item.id}`);
  }
  await tryDeleteStorageFile(item.storagePath);
}

export async function saveRealization(
  userId: string,
  input: Omit<RealizationRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (input.imageUrl && !isSafeMedia(input.imageUrl)) {
    throw new Error("L'URL de la photo est invalide.");
  }

  const basePayload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 120),
    category: input.category.trim().slice(0, 80),
    description: (input.description ?? '').trim().slice(0, 400),
    order: Number.isFinite(input.order) ? input.order : 1,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (input.imageUrl) basePayload.imageUrl = input.imageUrl.trim().slice(0, 2048);
  if (input.storagePath) basePayload.storagePath = input.storagePath.slice(0, 500);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'realizations', existingId), basePayload);
      return existingId;
    }
    const created = await addDoc(collection(db, 'realizations'), {
      ...basePayload,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      'realizations'
    );
  }
}

export async function deleteRealization(item: RealizationRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'realizations', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `realizations/${item.id}`);
  }
  await tryDeleteStorageFile(item.storagePath);
}

export async function saveHeroSequence(
  userId: string,
  input: Omit<HeroSequenceRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const basePayload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 160),
    subtitle: input.subtitle.trim().slice(0, 240),
    align: input.align,
    showCtas: Boolean(input.showCtas),
    order: Number.isFinite(input.order) ? input.order : 1,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'hero_sequences', existingId), basePayload);
      return existingId;
    }
    const created = await addDoc(collection(db, 'hero_sequences'), {
      ...basePayload,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      'hero_sequences'
    );
  }
}

export async function deleteHeroSequence(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'hero_sequences', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `hero_sequences/${id}`);
  }
}

export async function saveCustomSection(
  userId: string,
  input: Omit<CustomSectionRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (input.ctaUrl && !isSafeAction(input.ctaUrl)) {
    throw new Error('Le lien du bouton doit commencer par https://, tel:, mailto: ou #.');
  }
  if (input.mediaUrl && !isSafeMedia(input.mediaUrl)) {
    throw new Error("L'URL du média doit commencer par https:// ou /assets/.");
  }

  const basePayload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 140),
    body: input.body.trim().slice(0, 2000),
    sectionType: input.sectionType,
    placement: input.placement,
    order: Number.isFinite(input.order) ? input.order : 1,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (input.ctaLabel) basePayload.ctaLabel = input.ctaLabel.trim().slice(0, 60);
  if (input.ctaUrl) basePayload.ctaUrl = input.ctaUrl.trim().slice(0, 2048);
  if (input.mediaUrl) {
    basePayload.mediaUrl = input.mediaUrl.trim().slice(0, 2048);
    basePayload.mediaType = input.mediaType ?? 'image';
  }
  if (input.storagePath) basePayload.storagePath = input.storagePath.slice(0, 500);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'custom_sections', existingId), basePayload);
      return existingId;
    }
    const created = await addDoc(collection(db, 'custom_sections'), {
      ...basePayload,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      'custom_sections'
    );
  }
}

export async function deleteCustomSection(item: CustomSectionRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'custom_sections', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `custom_sections/${item.id}`);
  }
  await tryDeleteStorageFile(item.storagePath);
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'leads', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${id}`);
  }
}

export async function deleteLead(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leads/${id}`);
  }
}

export async function togglePromotionActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'promotions', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `promotions/${id}`);
  }
}

export async function toggleServiceActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'services', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `services/${id}`);
  }
}

export async function toggleProductActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'products', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
}

export async function toggleRealizationActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'realizations', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `realizations/${id}`);
  }
}

export async function toggleHeroSequenceActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'hero_sequences', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `hero_sequences/${id}`);
  }
}

export async function toggleCustomSectionActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'custom_sections', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `custom_sections/${id}`);
  }
}

export async function saveHeroVideoUrl(
  currentSettings: SiteSettings,
  heroVideoUrl: string
): Promise<void> {
  await saveSiteSettings({ ...currentSettings, heroVideoUrl });
}

// ── Controlled Database Explorer (Admin only) ─────────────────────────────────

export type ExplorerCollectionName =
  | 'site_settings'
  | 'promotions'
  | 'services'
  | 'products'
  | 'realizations'
  | 'hero_sequences'
  | 'custom_sections'
  | 'leads'
  | 'site_analytics'
  | 'daily_stats'
  | 'admins';

export interface ExplorerCollectionMeta {
  name: ExplorerCollectionName;
  label: string;
  description: string;
  readOnly: boolean;
  canDelete: boolean;
  singleDocId?: string;
  note?: string;
}

export const EXPLORER_COLLECTIONS: ExplorerCollectionMeta[] = [
  {
    name: 'site_settings',
    label: 'site_settings',
    description: 'Paramètres globaux du site (document unique main)',
    readOnly: false,
    canDelete: false,
    singleDocId: 'main',
  },
  {
    name: 'promotions',
    label: 'promotions',
    description: 'Campagnes et bannières promotionnelles',
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'services',
    label: 'services',
    description: 'Services affichés dans « Nos services »',
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'products',
    label: 'products',
    description: 'Articles de la boutique',
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'realizations',
    label: 'realizations',
    description: 'Photos et projets de réalisations',
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'hero_sequences',
    label: 'hero_sequences',
    description: "Textes défilants sur la vidéo d'accueil",
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'custom_sections',
    label: 'custom_sections',
    description: 'Blocs et fonctionnalités ajoutés dynamiquement',
    readOnly: false,
    canDelete: true,
  },
  {
    name: 'leads',
    label: 'leads',
    description: 'Demandes et devis envoyés par les visiteurs',
    readOnly: false,
    canDelete: true,
    note: 'Les règles Firestore autorisent uniquement la modification du champ « status » (nouveau, en_cours, traite).',
  },
  {
    name: 'site_analytics',
    label: 'site_analytics',
    description: 'Compteurs globaux de visites et clics (lecture seule)',
    readOnly: true,
    canDelete: false,
    singleDocId: 'summary',
  },
  {
    name: 'daily_stats',
    label: 'daily_stats',
    description: 'Statistiques journalières YYYY-MM-DD (lecture seule)',
    readOnly: true,
    canDelete: false,
  },
  {
    name: 'admins',
    label: 'admins',
    description: 'Fiche administrateur active (lecture seule)',
    readOnly: true,
    canDelete: false,
    note: 'Pour des raisons de sécurité, seul votre propre document /admins/{uid} est lisible.',
  },
];

export interface ExplorerDocumentRecord {
  id: string;
  json: Record<string, unknown>;
  rawCreatedAt?: unknown;
  rawCreatedBy?: unknown;
}

function serializeFirestoreValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeFirestoreValue(item));
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

function toExplorerRecord(id: string, raw: Record<string, unknown>): ExplorerDocumentRecord {
  return {
    id,
    json: serializeFirestoreValue(raw) as Record<string, unknown>,
    rawCreatedAt: raw.createdAt,
    rawCreatedBy: raw.createdBy,
  };
}

export async function fetchExplorerCollection(
  collectionName: ExplorerCollectionName,
  currentUserId: string
): Promise<ExplorerDocumentRecord[]> {
  try {
    if (collectionName === 'site_settings') {
      const snap = await getDoc(doc(db, 'site_settings', 'main'));
      return snap.exists() ? [toExplorerRecord(snap.id, snap.data())] : [];
    }
    if (collectionName === 'site_analytics') {
      const snap = await getDoc(doc(db, 'site_analytics', 'summary'));
      return snap.exists() ? [toExplorerRecord(snap.id, snap.data())] : [];
    }
    if (collectionName === 'admins') {
      const snap = await getDoc(doc(db, 'admins', currentUserId));
      return snap.exists() ? [toExplorerRecord(snap.id, snap.data())] : [];
    }

    const snap = await getDocs(query(collection(db, collectionName), limit(100)));
    return snap.docs
      .map((d) => toExplorerRecord(d.id, d.data()))
      .sort((a, b) => a.id.localeCompare(b.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function saveExplorerDocument(
  collectionName: ExplorerCollectionName,
  docId: string,
  parsed: Record<string, unknown>,
  original?: ExplorerDocumentRecord
): Promise<void> {
  const meta = EXPLORER_COLLECTIONS.find((c) => c.name === collectionName);
  if (!meta || meta.readOnly) {
    throw new Error(`La collection « ${collectionName} » est en lecture seule.`);
  }

  // Strip immutable/server-controlled keys from user JSON before rebuilding payload
  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (k === 'createdAt' || k === 'createdBy' || k === 'updatedAt') continue;
    sanitized[k] = v;
  }

  if (collectionName === 'leads') {
    const nextStatus = sanitized.status;
    if (nextStatus !== 'nouveau' && nextStatus !== 'en_cours' && nextStatus !== 'traite') {
      throw new Error('Le champ « status » d’une demande doit être : nouveau, en_cours ou traite.');
    }
    try {
      await updateDoc(doc(db, 'leads', docId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `leads/${docId}`);
    }
  }

  const payload: Record<string, unknown> = {
    ...sanitized,
    updatedAt: serverTimestamp(),
  };

  if (collectionName !== 'site_settings') {
    if (original?.rawCreatedAt !== undefined) {
      payload.createdAt = original.rawCreatedAt;
    }
    if (original?.rawCreatedBy !== undefined) {
      payload.createdBy = original.rawCreatedBy;
    }
  }

  try {
    await setDoc(doc(db, collectionName, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${docId}`);
  }
}

export async function deleteExplorerDocument(
  collectionName: ExplorerCollectionName,
  docId: string
): Promise<void> {
  const meta = EXPLORER_COLLECTIONS.find((c) => c.name === collectionName);
  if (!meta || !meta.canDelete) {
    throw new Error(`La suppression n'est pas autorisée pour « ${collectionName} ».`);
  }
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

