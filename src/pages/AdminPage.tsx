import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Database,
  Film,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  MailCheck,
  Megaphone,
  Pencil,
  PlusSquare,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { CONTACT } from '../data/content';
import { ADMIN_EMAIL, auth, db, formatFirebaseError } from '../lib/firebase';
import {
  PROMOTION_LIMITS,
  createPromotion,
  deletePromotion,
  fetchAllPromotionsForAdmin,
  formatFrenchDate,
  getTodayDateString,
  isPromotionExpired,
  isUserAdmin,
  mapDocToPromotion,
  updatePromotion,
  validateSafeHttpsUrl,
  type Promotion,
  type PromotionMediaType,
} from '../lib/promotions';
import {
  DEFAULT_SITE_SETTINGS,
  fetchAdminAllCollections,
  fetchAnalyticsForAdmin,
  initializeDatabaseWithDefaults,
  mapCustomSection,
  mapHeroSequence,
  mapLead,
  mapProduct,
  mapRealization,
  mapService,
  mapSettings,
  saveHeroVideoUrl,
  togglePromotionActive,
  type AnalyticsSummary,
  type CustomSectionRecord,
  type DailyStatRecord,
  type HeroSequenceRecord,
  type LeadRecord,
  type ProductRecord,
  type RealizationRecord,
  type ServiceRecord,
  type SiteSettings,
} from '../lib/siteDb';
import AdminDashboardTab from '../components/admin/AdminDashboardTab';
import AdminDatabaseExplorerTab from '../components/admin/AdminDatabaseExplorerTab';
import AdminLeadsTab from '../components/admin/AdminLeadsTab';
import {
  AdminHeroTab,
  AdminProductsTab,
  AdminRealizationsTab,
  AdminServicesTab,
} from '../components/admin/AdminCatalogTabs';
import {
  AdminSectionsTab,
  AdminSettingsTab,
} from '../components/admin/AdminSectionsAndSettings';
import { ConfirmDeleteButton, MediaField } from '../components/admin/AdminShared';

interface AdminPageProps {
  onNavigateHome: () => void;
}

type AdminTab =
  | 'dashboard'
  | 'leads'
  | 'promotions'
  | 'hero'
  | 'services'
  | 'products'
  | 'realizations'
  | 'sections'
  | 'settings'
  | 'explorer';

function translateAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';
  const message = error instanceof Error ? error.message : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail/mot de passe n'est pas activée dans votre projet Firebase. Cliquez sur « Se connecter avec Google » ci-dessus (ou activez E-mail/Mot de passe dans la console Firebase > Authentication > Sign-in method).";
    case 'auth/admin-restricted-operation':
      return 'Cette méthode de connexion est restreinte dans la configuration Firebase Auth.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
    case 'auth/popup-closed-by-user':
      return "Le navigateur ou l'aperçu a interrompu la fenêtre Google avant la validation (aucune minuterie n'est imposée par le site). Utilisez le bouton « Connexion sans pop-up (redirection) » ci-dessous ou ouvrez /admin dans un nouvel onglet.";
    case 'auth/popup-blocked':
      return "La fenêtre Google a été bloquée par le navigateur. Utilisez « Connexion sans pop-up (redirection) » ci-dessous ou autorisez les pop-ups pour ce site.";
    case 'auth/cancelled-popup-request':
      return 'Demande de connexion annulée. Cliquez une seule fois sur « Se connecter avec Google ».';
    case 'auth/unauthorized-domain':
      return `Domaine non autorisé dans Firebase Auth (${window.location.hostname}). Ajoutez-le dans Firebase Console > Authentication > Paramètres > Domaines autorisés.`;
    case 'auth/internal-error':
      return "Erreur interne Firebase Auth lors de l'ouverture de Google. Vérifiez que les cookies tiers et pop-ups sont autorisés, ou ouvrez la page /admin dans un nouvel onglet du navigateur.";
    case 'auth/web-storage-unsupported':
      return 'Stockage navigateur bloqué (navigation privée ou iframe restreinte). Ouvrez la page /admin dans un onglet normal.';
    case 'auth/account-exists-with-different-credential':
      return 'Un compte existe déjà avec cette adresse e-mail via une autre méthode de connexion.';
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet puis réessayez.';
    default:
      if (code) {
        return `Échec de connexion (${code}).${message ? ` ${message}` : ''}`;
      }
      return 'Impossible de vous connecter pour le moment. Essayez « Se connecter avec Google » ou ouvrez /admin dans un nouvel onglet.';
  }
}

export default function AdminPage({ onNavigateHome }: AdminPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null);
  const manualSignInInFlightRef = useRef(false);

  // Navigation & data state
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loadingDb, setLoadingDb] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);

  const [settingsExists, setSettingsExists] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [realizations, setRealizations] = useState<RealizationRecord[]>([]);
  const [heroSequences, setHeroSequences] = useState<HeroSequenceRecord[]>([]);
  const [customSections, setCustomSections] = useState<CustomSectionRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary>({
    totalVisits: 0,
    whatsappClicks: 0,
    phoneClicks: 0,
    leadSubmissions: 0,
  });
  const [daily, setDaily] = useState<DailyStatRecord[]>([]);

  // Promotion form state
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoActive, setPromoActive] = useState(true);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDescription, setPromoDescription] = useState('');
  const [promoMediaUrl, setPromoMediaUrl] = useState('');
  const [promoMediaType, setPromoMediaType] = useState<PromotionMediaType>('image');
  const [promoStoragePath, setPromoStoragePath] = useState<string | undefined>();
  const [promoEndDate, setPromoEndDate] = useState(getTodayDateString());
  const [promoSubmitting, setPromoSubmitting] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoSuccess, setPromoSuccess] = useState<string | null>(null);
  const [confirmPromoId, setConfirmPromoId] = useState<string | null>(null);
  const [deletingPromoId, setDeletingPromoId] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    setLoadingDb(true);
    setDbError(null);
    try {
      const [cols, promos, analytics] = await Promise.all([
        fetchAdminAllCollections(),
        fetchAllPromotionsForAdmin(),
        fetchAnalyticsForAdmin(),
      ]);

      setSettingsExists(cols.settingsExists);
      setSettings(cols.settings);
      setServices(cols.services);
      setProducts(cols.products);
      setRealizations(cols.realizations);
      setHeroSequences(cols.heroSequences);
      setCustomSections(cols.customSections);
      setLeads(cols.leads);
      setPromotions(promos);
      setSummary(analytics.summary);
      setDaily(analytics.daily);
    } catch (err) {
      setDbError(formatFirebaseError(err, 'le chargement de la base de données'));
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    // Capture any error returned after a Google redirect sign-in attempt.
    getRedirectResult(auth).catch((err) => {
      setAuthError(translateAuthError(err));
    });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (manualSignInInFlightRef.current) {
        return;
      }

      if (!currentUser) {
        setUser(null);
        setIsAdmin(false);
        setLiveConnected(false);
        setAuthReady(true);
        return;
      }

      if (!currentUser.emailVerified) {
        setUser(currentUser);
        setIsAdmin(false);
        setLiveConnected(false);
        setAuthReady(true);
        return;
      }

      setCheckingRole(true);
      try {
        const allowed = await isUserAdmin(currentUser);
        if (!allowed) {
          const blockedEmail = currentUser.email ?? 'ce compte';
          setDeniedEmail(blockedEmail);
          setIsAdmin(false);
          setLiveConnected(false);
          setUser(null);
          await signOut(auth);
          return;
        }
        setDeniedEmail(null);
        setUser(currentUser);
        setIsAdmin(true);
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore subscriptions gated strictly on verified admin session
  useEffect(() => {
    if (!authReady || !isAdmin || !user?.emailVerified) {
      setLiveConnected(false);
      return;
    }

    setDbError(null);
    setLiveConnected(true);
    const onSnapErr = (label: string) => (err: unknown) => {
      setDbError(formatFirebaseError(err, `la lecture en direct (${label})`));
    };

    const unsubscribers = [
      onSnapshot(
        doc(db, 'site_settings', 'main'),
        (snap) => {
          setSettingsExists(snap.exists());
          setSettings(mapSettings(snap.exists() ? snap.data() : undefined));
        },
        onSnapErr('site_settings')
      ),
      onSnapshot(
        query(collection(db, 'promotions'), limit(60)),
        (snap) => {
          const items = snap.docs
            .map((d) => mapDocToPromotion(d.id, d.data()))
            .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
          setPromotions(items);
        },
        onSnapErr('promotions')
      ),
      onSnapshot(
        query(collection(db, 'services'), limit(40)),
        (snap) => {
          setServices(
            snap.docs
              .map((d) => mapService(d.id, d.data()))
              .sort((a, b) => a.order - b.order)
          );
        },
        onSnapErr('services')
      ),
      onSnapshot(
        query(collection(db, 'products'), limit(60)),
        (snap) => {
          setProducts(
            snap.docs
              .map((d) => mapProduct(d.id, d.data()))
              .sort((a, b) => a.order - b.order)
          );
        },
        onSnapErr('products')
      ),
      onSnapshot(
        query(collection(db, 'realizations'), limit(40)),
        (snap) => {
          setRealizations(
            snap.docs
              .map((d) => mapRealization(d.id, d.data()))
              .sort((a, b) => a.order - b.order)
          );
        },
        onSnapErr('realizations')
      ),
      onSnapshot(
        query(collection(db, 'hero_sequences'), limit(20)),
        (snap) => {
          setHeroSequences(
            snap.docs
              .map((d) => mapHeroSequence(d.id, d.data()))
              .sort((a, b) => a.order - b.order)
          );
        },
        onSnapErr('hero_sequences')
      ),
      onSnapshot(
        query(collection(db, 'custom_sections'), limit(30)),
        (snap) => {
          setCustomSections(
            snap.docs
              .map((d) => mapCustomSection(d.id, d.data()))
              .sort((a, b) => a.order - b.order)
          );
        },
        onSnapErr('custom_sections')
      ),
      onSnapshot(
        query(collection(db, 'leads'), limit(100)),
        (snap) => {
          setLeads(
            snap.docs
              .map((d) => mapLead(d.id, d.data()))
              .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
          );
        },
        onSnapErr('leads')
      ),
      onSnapshot(
        doc(db, 'site_analytics', 'summary'),
        (snap) => {
          const d = snap.exists() ? snap.data() : {};
          setSummary({
            totalVisits: typeof d.totalVisits === 'number' ? d.totalVisits : 0,
            whatsappClicks: typeof d.whatsappClicks === 'number' ? d.whatsappClicks : 0,
            phoneClicks: typeof d.phoneClicks === 'number' ? d.phoneClicks : 0,
            leadSubmissions: typeof d.leadSubmissions === 'number' ? d.leadSubmissions : 0,
          });
        },
        onSnapErr('site_analytics')
      ),
      onSnapshot(
        query(collection(db, 'daily_stats'), limit(60)),
        (snap) => {
          setDaily(
            snap.docs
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
              .slice(-14)
          );
        },
        onSnapErr('daily_stats')
      ),
    ];

    return () => {
      unsubscribers.forEach((unsub) => unsub());
      setLiveConnected(false);
    };
  }, [authReady, isAdmin, user?.emailVerified, user?.uid]);

  const handleEmailSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setDeniedEmail(null);
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (err) {
      setAuthError(translateAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (manualSignInInFlightRef.current) return;
    setAuthError(null);
    setAuthNotice(null);
    setDeniedEmail(null);
    setAuthLoading(true);
    manualSignInInFlightRef.current = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      if (!credential.user.emailVerified) {
        setUser(credential.user);
        setIsAdmin(false);
        return;
      }
      const allowed = await isUserAdmin(credential.user);
      if (!allowed) {
        const blockedEmail = credential.user.email ?? 'ce compte Google';
        setDeniedEmail(blockedEmail);
        setIsAdmin(false);
        setLiveConnected(false);
        setUser(null);
        await signOut(auth);
      } else {
        setDeniedEmail(null);
        setUser(credential.user);
        setIsAdmin(true);
      }
    } catch (err) {
      setAuthError(translateAuthError(err));
    } finally {
      manualSignInInFlightRef.current = false;
      setAuthLoading(false);
      setAuthReady(true);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    if (manualSignInInFlightRef.current) return;
    setAuthError(null);
    setAuthNotice(null);
    setDeniedEmail(null);
    setAuthLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithRedirect(auth, provider);
    } catch (err) {
      setAuthError(translateAuthError(err));
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError("Entrez d'abord votre adresse e-mail administrateur.");
      return;
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice('Un e-mail de réinitialisation a été envoyé.');
    } catch (err) {
      setAuthError(translateAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(user);
      setAuthNotice("Un lien de vérification vient d'être envoyé.");
    } catch {
      setAuthError("Impossible d'envoyer l'e-mail de vérification.");
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setCheckingRole(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      if (!refreshed) {
        setUser(null);
        setIsAdmin(false);
        return;
      }
      if (!refreshed.emailVerified) {
        setUser(refreshed);
        setIsAdmin(false);
        return;
      }
      const allowed = await isUserAdmin(refreshed);
      if (!allowed) {
        setDeniedEmail(refreshed.email ?? 'ce compte');
        setUser(null);
        setIsAdmin(false);
        setLiveConnected(false);
        await signOut(auth);
        return;
      }
      setDeniedEmail(null);
      setUser(refreshed);
      setIsAdmin(true);
    } finally {
      setCheckingRole(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdmin(false);
  };

  const handleSeedDatabase = async () => {
    if (!user) return;
    setSeeding(true);
    setDbError(null);
    setSeedResult(null);
    try {
      const { createdCount, skippedCount } = await initializeDatabaseWithDefaults(user.uid);
      if (createdCount === 0) {
        setSeedResult(
          `Aucun doublon ajouté : les ${skippedCount} élément(s) de base existent déjà.`
        );
      } else {
        setSeedResult(
          `${createdCount} élément(s) ajouté(s), ${skippedCount} déjà présent(s) ignoré(s).`
        );
      }
    } catch (err) {
      setDbError(formatFirebaseError(err, "l'import initial dans Firestore"));
    } finally {
      setSeeding(false);
    }
  };

  const resetPromoForm = () => {
    setEditingPromoId(null);
    setPromoActive(true);
    setPromoTitle('');
    setPromoDescription('');
    setPromoMediaUrl('');
    setPromoMediaType('image');
    setPromoStoragePath(undefined);
    setPromoEndDate(getTodayDateString());
    setPromoError(null);
  };

  const startEditPromo = (promo: Promotion) => {
    setEditingPromoId(promo.id);
    setPromoActive(promo.active);
    setPromoTitle(promo.title ?? '');
    setPromoDescription(promo.description);
    setPromoMediaUrl(promo.mediaUrl);
    setPromoMediaType(promo.mediaType);
    setPromoStoragePath(promo.storagePath);
    setPromoEndDate(promo.endDate);
    setPromoError(null);
    setPromoSuccess(null);
  };

  const handleSubmitPromo = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPromoError(null);
    setPromoSuccess(null);
    setPromoSubmitting(true);
    try {
      const validUrl = validateSafeHttpsUrl(promoMediaUrl);
      if (editingPromoId) {
        await updatePromotion(editingPromoId, {
          title: promoTitle,
          description: promoDescription,
          mediaType: promoMediaType,
          mediaUrl: validUrl,
          storagePath: promoStoragePath,
          endDate: promoEndDate,
          active: promoActive,
        });
        resetPromoForm();
        setPromoSuccess('Promotion mise à jour et synchronisée sur le site.');
      } else {
        await createPromotion(user.uid, {
          title: promoTitle,
          description: promoDescription,
          mediaType: promoMediaType,
          mediaUrl: validUrl,
          storagePath: promoStoragePath,
          endDate: promoEndDate,
          active: promoActive,
        });
        resetPromoForm();
        setPromoSuccess("Promotion publiée ! Elle s'affiche sur la page d'accueil.");
      }
    } catch (err) {
      setPromoError(
        formatFirebaseError(
          err,
          editingPromoId ? 'la modification de la promotion' : 'la publication de la promotion'
        )
      );
    } finally {
      setPromoSubmitting(false);
    }
  };

  const handleTogglePromo = async (promo: Promotion) => {
    setPromoError(null);
    try {
      await togglePromotionActive(promo.id, !promo.active);
    } catch (err) {
      setPromoError(formatFirebaseError(err, 'le changement de statut de la promotion'));
    }
  };

  const handleDeletePromo = async (promo: Promotion) => {
    setDeletingPromoId(promo.id);
    setPromoError(null);
    try {
      await deletePromotion(promo);
      if (editingPromoId === promo.id) {
        resetPromoForm();
      }
      setConfirmPromoId(null);
    } catch (err) {
      setPromoError(formatFirebaseError(err, 'la suppression de la promotion'));
    } finally {
      setDeletingPromoId(null);
    }
  };

  const handleSaveHeroVideo = async (url: string) => {
    await saveHeroVideoUrl(settings, url);
  };

  const newLeadsCount = leads.filter((l) => l.status === 'nouveau').length;
  const needsSeed =
    !settingsExists ||
    services.length === 0 ||
    products.length === 0 ||
    realizations.length === 0 ||
    heroSequences.length === 0;

  const navTabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'dashboard', label: "Vue d'ensemble", icon: LayoutDashboard },
    { id: 'leads', label: 'Demandes & Devis', icon: Inbox, count: newLeadsCount || undefined },
    { id: 'promotions', label: 'Promotions', icon: Megaphone, count: promotions.length || undefined },
    { id: 'hero', label: 'Accueil & Vidéo', icon: Film },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'products', label: 'Boutique', icon: ShoppingBag },
    { id: 'realizations', label: 'Réalisations', icon: Sparkles },
    { id: 'sections', label: 'Sections +', icon: PlusSquare },
    { id: 'settings', label: 'Paramètres', icon: Settings },
    { id: 'explorer', label: 'Explorateur Base', icon: Database },
  ];

  return (
    <div className="min-h-screen bg-[#f1f9fa] text-[#0f2e3a]">
      {/* Fixed Admin Header */}
      <header className="sticky top-0 z-40 bg-[#08617a] text-white shadow-md">
        <div className="flex h-16 w-full items-center justify-between pr-4 sm:h-[72px] sm:pr-6 lg:pr-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="flex h-full shrink-0 items-center gap-3.5 whitespace-nowrap"
          >
            <span className="flex h-full shrink-0 items-center justify-center overflow-hidden rounded-none bg-white px-2.5 py-1.5 sm:px-3">
              <img
                src={CONTACT.logoPath}
                alt="Logo New Énergie"
                className="h-full w-auto max-h-full rounded-none object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
              {CONTACT.brandName} — Admin
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAdmin && (
              <button
                type="button"
                disabled={loadingDb}
                onClick={() => void loadAllData()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white/95 hover:bg-white/10 disabled:opacity-60"
                title="Actualiser la base de données"
              >
                <RefreshCw className={`h-4 w-4 ${loadingDb ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Actualiser</span>
              </button>
            )}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-white/95 hover:bg-white/10 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Voir le site</span>
            </a>
            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ef6122] px-3 text-xs font-bold text-white hover:bg-[#d44d12] sm:px-4 sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            )}
          </div>
        </div>
        <div className="ne-spectrum-bar h-[3px] w-full" aria-hidden="true" />
      </header>

      {!authReady || checkingRole ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-[#08617a]">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm font-semibold">Vérification de votre session...</p>
        </div>
      ) : !user ? (
        <main className="mx-auto max-w-md px-4 py-14">
          <div className="overflow-hidden rounded-2xl border border-[#23aad1]/25 bg-white shadow-[0_12px_40px_rgba(8,97,122,0.1)]">
            <div className="bg-[#08617a] px-8 py-7 text-center text-white">
              <h1 className="text-2xl font-extrabold tracking-tight">Administration complète</h1>
              <p className="mt-2 text-sm text-white/85">
                Connectez-vous pour gérer tout le contenu, les statistiques et les demandes de New
                Énergie.
              </p>
            </div>
            <div className="ne-spectrum-bar h-1 w-full" aria-hidden="true" />
            <div className="p-8">
              {deniedEmail && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-xl border border-[#f73e4e]/35 bg-[#f73e4e]/10 p-4 text-left"
                >
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#b32231]" />
                  <div className="text-xs leading-relaxed text-[#7c1420]">
                    <p className="text-sm font-extrabold text-[#b32231]">Accès refusé</p>
                    <p className="mt-0.5">
                      Le compte <strong>{deniedEmail}</strong> n&apos;est pas autorisé à accéder à
                      l&apos;administration. Il a été déconnecté immédiatement.
                    </p>
                  </div>
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-[#f73e4e]/30 bg-[#f73e4e]/10 px-4 py-3 text-xs leading-relaxed font-semibold text-[#b32231]"
                >
                  {authError}
                </div>
              )}

              {authNotice && (
                <div className="mb-4 rounded-xl bg-[#26a68d]/12 px-4 py-3 text-xs font-semibold text-[#12685a]">
                  {authNotice}
                </div>
              )}

              <p className="mb-3 text-center text-xs leading-relaxed text-slate-600">
                Connectez-vous avec votre compte Google administrateur (
                <strong className="text-[#08617a]">{ADMIN_EMAIL}</strong>) :
              </p>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleGoogleSignIn()}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#08617a] shadow-sm ring-2 ring-[#08617a]/20 transition-all hover:bg-[#f1f9fa] hover:ring-[#08617a]/50 disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#08617a]" />
                ) : (
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29a7.17 7.17 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                )}
                <span>Se connecter avec Google</span>
              </button>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleGoogleRedirectSignIn()}
                className="mt-2.5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#08617a]/25 bg-[#f1f9fa] px-4 py-2.5 text-xs font-bold text-[#08617a] transition-colors hover:bg-[#e1f2f5] disabled:opacity-60"
              >
                <span>Connexion sans pop-up (redirection)</span>
              </button>

              <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
                Aucune minuterie n&apos;est appliquée à la fenêtre Google. Si l&apos;aperçu coupe la
                pop-up, essayez la redirection ou{' '}
                <a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#08617a] underline underline-offset-2"
                >
                  ouvrez /admin dans un nouvel onglet
                </a>
                .
              </p>

              <details className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <summary className="cursor-pointer text-xs font-bold text-[#08617a]">
                  Connexion par e-mail / mot de passe (optionnel)
                </summary>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Cette option fonctionne uniquement après activation de{' '}
                  <strong>E-mail/Mot de passe</strong> dans la console Firebase (Authentication →
                  Sign-in method).
                </p>
                <form onSubmit={handleEmailSignIn} className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="admin-email" className="block text-xs font-bold text-[#08617a]">
                      Adresse e-mail
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={ADMIN_EMAIL}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="admin-password"
                        className="block text-xs font-bold text-[#08617a]"
                      >
                        Mot de passe
                      </label>
                      <button
                        type="button"
                        onClick={() => void handlePasswordReset()}
                        className="text-[11px] font-semibold text-[#188c77] hover:underline"
                      >
                        Mot de passe oublié ?
                      </button>
                    </div>
                    <input
                      id="admin-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
                  >
                    {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Se connecter
                  </button>
                </form>
              </details>
            </div>
          </div>
        </main>
      ) : !user.emailVerified ? (
        <main className="mx-auto max-w-lg px-4 py-16">
          <div className="rounded-2xl border border-[#f9cc3e]/60 bg-white p-8 text-center shadow-lg">
            <MailCheck className="mx-auto h-12 w-12 text-[#08617a]" />
            <h1 className="mt-4 text-xl font-extrabold text-[#08617a]">
              Vérification d&apos;e-mail requise
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              L&apos;adresse <strong>{user.email}</strong> doit être vérifiée pour accéder à
              l&apos;administration.
            </p>
            {authNotice && <p className="mt-4 text-xs font-semibold text-[#12685a]">{authNotice}</p>}
            {authError && <p className="mt-4 text-xs font-semibold text-[#b32231]">{authError}</p>}
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleSendVerification()}
                className="min-h-[44px] rounded-xl bg-[#08617a] px-5 py-2.5 text-sm font-bold text-white"
              >
                Envoyer le lien
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshVerification()}
                className="min-h-[44px] rounded-xl bg-[#ef6122] px-5 py-2.5 text-sm font-bold text-white"
              >
                Actualiser le statut
              </button>
            </div>
          </div>
        </main>
      ) : !isAdmin ? (
        <main className="mx-auto max-w-lg px-4 py-16">
          <div className="rounded-2xl border border-[#f73e4e]/30 bg-white p-8 text-center shadow-lg">
            <ShieldAlert className="mx-auto h-12 w-12 text-[#b32231]" />
            <h1 className="mt-4 text-xl font-extrabold">Accès refusé</h1>
            <p className="mt-2 text-sm text-slate-600">
              Le compte <strong>{user.email}</strong> n&apos;est pas administrateur.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-6 min-h-[44px] rounded-xl bg-[#08617a] px-6 py-2.5 text-sm font-bold text-white"
            >
              Changer de compte
            </button>
          </div>
        </main>
      ) : (
        <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
          {/* Sidebar Navigation (desktop) / Horizontal Scroll Tabs (mobile) */}
          <aside className="shrink-0 border-b border-[#23aad1]/20 bg-white lg:min-h-[calc(100vh-75px)] lg:w-64 lg:border-r lg:border-b-0">
            <div className="hidden border-b border-slate-100 px-5 py-4 lg:block">
              <p className="text-[11px] font-bold text-slate-400">Administrateur</p>
              <p className="truncate text-xs font-bold text-[#08617a]">{user.email}</p>
            </div>
            <nav
              aria-label="Sections d'administration"
              className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:p-3"
            >
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-h-[42px] shrink-0 items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors lg:w-full lg:text-sm ${
                      active
                        ? 'bg-[#08617a] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-[#f1f9fa] hover:text-[#08617a]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </span>
                    {tab.count !== undefined && (
                      <span
                        className={`tabular-nums text-[11px] font-extrabold ${
                          active ? 'text-[#f9cc3e]' : 'text-[#ef6122]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Admin Workspace */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            {dbError && (
              <p className="mb-5 rounded-xl border border-[#f73e4e]/30 bg-[#f73e4e]/10 px-4 py-3 text-xs font-semibold text-[#b32231]">
                {dbError}
              </p>
            )}

            {activeTab === 'dashboard' && (
              <AdminDashboardTab
                summary={summary}
                daily={daily}
                promotions={promotions}
                services={services}
                products={products}
                realizations={realizations}
                customSections={customSections}
                leads={leads}
                needsSeed={needsSeed}
                seeding={seeding}
                liveConnected={liveConnected}
                seedResult={seedResult}
                onSeed={() => void handleSeedDatabase()}
                onNavigateTab={(t) => setActiveTab(t as AdminTab)}
              />
            )}

            {activeTab === 'leads' && (
              <AdminLeadsTab leads={leads} onRefresh={loadAllData} />
            )}

            {activeTab === 'promotions' && (
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSubmitPromo}
                  className="space-y-4 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-[#08617a]">
                      {editingPromoId ? 'Modifier la promotion' : 'Nouvelle promotion'}
                    </h2>
                    {editingPromoId && (
                      <button
                        type="button"
                        onClick={resetPromoForm}
                        className="text-slate-500 hover:text-[#08617a]"
                        aria-label="Annuler la modification"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <MediaField
                    label="Photo ou vidéo de la promotion"
                    folder="promotions"
                    allowVideo
                    value={promoMediaUrl}
                    mediaType={promoMediaType}
                    storagePath={promoStoragePath}
                    onChange={({ mediaUrl, mediaType, storagePath }) => {
                      setPromoMediaUrl(mediaUrl);
                      setPromoMediaType(mediaType);
                      setPromoStoragePath(storagePath);
                    }}
                  />
                  <input
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    maxLength={PROMOTION_LIMITS.maxTitleLength}
                    placeholder="Titre court (optionnel)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    value={promoDescription}
                    onChange={(e) => setPromoDescription(e.target.value)}
                    maxLength={PROMOTION_LIMITS.maxDescriptionLength}
                    placeholder="Texte de promotion..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
                  />
                  <div>
                    <label className="text-xs font-bold text-[#08617a]">Date de fin</label>
                    <input
                      type="date"
                      required
                      min={getTodayDateString()}
                      value={promoEndDate}
                      onChange={(e) => setPromoEndDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
                    />
                  </div>
                  {promoError && (
                    <p className="rounded-xl bg-[#f73e4e]/10 px-4 py-2.5 text-xs font-semibold text-[#b32231]">
                      {promoError}
                    </p>
                  )}
                  {promoSuccess && (
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#12685a]">
                      <CheckCircle2 className="h-4 w-4" />
                      {promoSuccess}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={promoSubmitting}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
                  >
                    {promoSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingPromoId ? 'Enregistrer les modifications' : 'Publier la promotion'}
                  </button>
                </form>

                <div className="space-y-4 lg:col-span-7">
                  {promotions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
                      Aucune promotion publiée pour le moment.
                    </div>
                  ) : (
                    promotions.map((promo) => {
                      const expired = isPromotionExpired(promo.endDate);
                      return (
                        <article
                          key={promo.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[#23aad1]/20 bg-white shadow-sm sm:flex-row"
                        >
                          <div className="aspect-[16/10] w-full shrink-0 bg-[#042a38] sm:aspect-auto sm:w-48">
                            {promo.mediaType === 'video' ? (
                              <video
                                src={promo.mediaUrl}
                                controls
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <img
                                src={promo.mediaUrl}
                                alt={promo.title || promo.description.slice(0, 60)}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                              <span
                                className={
                                  !promo.active || expired ? 'text-[#b32231]' : 'text-[#188c77]'
                                }
                              >
                                {expired ? 'Expirée' : promo.active ? 'En cours' : 'En pause'}
                              </span>
                              <span className="text-slate-300">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Calendar className="h-3 w-3 text-[#ef6122]" />
                                {formatFrenchDate(promo.endDate)}
                              </span>
                            </div>
                            {promo.title && (
                              <h3 className="mt-1 text-sm font-extrabold text-[#08617a]">
                                {promo.title}
                              </h3>
                            )}
                            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                              {promo.description}
                            </p>
                            <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-3">
                              <button
                                type="button"
                                onClick={() => void handleTogglePromo(promo)}
                                className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                              >
                                {promo.active ? 'Mettre en pause' : 'Activer'}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditPromo(promo)}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Modifier
                              </button>
                              <ConfirmDeleteButton
                                isConfirming={confirmPromoId === promo.id}
                                isDeleting={deletingPromoId === promo.id}
                                onRequest={() => setConfirmPromoId(promo.id)}
                                onConfirm={() => void handleDeletePromo(promo)}
                                onCancel={() => setConfirmPromoId(null)}
                              />
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'hero' && (
              <AdminHeroTab
                userId={user.uid}
                sequences={heroSequences}
                heroVideoUrl={settings.heroVideoUrl}
                onSaveHeroVideo={handleSaveHeroVideo}
                onRefresh={loadAllData}
              />
            )}

            {activeTab === 'services' && (
              <AdminServicesTab userId={user.uid} services={services} onRefresh={loadAllData} />
            )}

            {activeTab === 'products' && (
              <AdminProductsTab userId={user.uid} products={products} onRefresh={loadAllData} />
            )}

            {activeTab === 'realizations' && (
              <AdminRealizationsTab
                userId={user.uid}
                realizations={realizations}
                onRefresh={loadAllData}
              />
            )}

            {activeTab === 'sections' && (
              <AdminSectionsTab
                userId={user.uid}
                sections={customSections}
                onRefresh={loadAllData}
              />
            )}

            {activeTab === 'settings' && (
              <AdminSettingsTab settings={settings} onRefresh={loadAllData} />
            )}

            {activeTab === 'explorer' && (
              <AdminDatabaseExplorerTab currentUserId={user.uid} />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
