import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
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
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail/mot de passe n'est pas encore activée dans la console Firebase. Utilisez le bouton Google ci-dessous ou activez la méthode E-mail/Mot de passe.";
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
    case 'auth/popup-closed-by-user':
      return 'Fenêtre de connexion Google fermée avant la fin.';
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet.';
    default:
      return 'Impossible de vous connecter pour le moment. Vérifiez vos identifiants.';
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
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setIsAdmin(false);
        setLiveConnected(false);
        return;
      }
      setCheckingRole(true);
      try {
        const allowed = await isUserAdmin(currentUser);
        setIsAdmin(allowed);
      } finally {
        setCheckingRole(false);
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
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setAuthError(translateAuthError(err));
    } finally {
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
      const allowed = await isUserAdmin(auth.currentUser);
      setUser(auth.currentUser);
      setIsAdmin(allowed);
      if (allowed) {
        await loadAllData();
      }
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
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="block text-sm font-bold text-[#08617a]">
                    Adresse e-mail
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={ADMIN_EMAIL}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-sm font-bold text-[#08617a]"
                    >
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      onClick={() => void handlePasswordReset()}
                      className="text-xs font-semibold text-[#188c77] hover:underline"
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
                    className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
                  />
                </div>

                {authError && (
                  <p className="rounded-xl bg-[#f73e4e]/10 px-4 py-3 text-xs font-semibold text-[#b32231]">
                    {authError}
                  </p>
                )}
                {authNotice && (
                  <p className="rounded-xl bg-[#26a68d]/12 px-4 py-3 text-xs font-semibold text-[#12685a]">
                    {authNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-3 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
                >
                  {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Se connecter
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-semibold text-slate-400">ou</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleGoogleSignIn()}
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#08617a] hover:bg-[#f1f9fa] disabled:opacity-60"
              >
                Continuer avec Google
              </button>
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
