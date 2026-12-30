import {
  CheckCircle2,
  Database,
  Eye,
  Inbox,
  Loader2,
  Megaphone,
  MessageCircle,
  PhoneCall,
  PlusSquare,
  ShoppingBag,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { getTodayDateString, type Promotion } from '../../lib/promotions';
import type {
  AnalyticsSummary,
  CustomSectionRecord,
  DailyStatRecord,
  LeadRecord,
  ProductRecord,
  RealizationRecord,
  ServiceRecord,
} from '../../lib/siteDb';

interface AdminDashboardTabProps {
  summary: AnalyticsSummary;
  daily: DailyStatRecord[];
  promotions: Promotion[];
  services: ServiceRecord[];
  products: ProductRecord[];
  realizations: RealizationRecord[];
  customSections: CustomSectionRecord[];
  leads: LeadRecord[];
  needsSeed: boolean;
  seeding: boolean;
  liveConnected?: boolean;
  seedResult?: string | null;
  onSeed: () => void;
  onNavigateTab: (tab: string) => void;
}

export default function AdminDashboardTab({
  summary,
  daily,
  promotions,
  services,
  products,
  realizations,
  customSections,
  leads,
  needsSeed,
  seeding,
  liveConnected = false,
  seedResult = null,
  onSeed,
  onNavigateTab,
}: AdminDashboardTabProps) {
  const todayStr = getTodayDateString();
  const todayStat = daily.find((d) => d.date === todayStr);
  const newLeadsCount = leads.filter((l) => l.status === 'nouveau').length;
  const maxVisits = Math.max(1, ...daily.map((d) => d.visits));

  const kpis = [
    { label: 'Visites totales', value: summary.totalVisits, sub: `Aujourd'hui : ${todayStat?.visits ?? 0}`, icon: Eye, color: 'text-[#08617a]' },
    { label: 'Clics WhatsApp', value: summary.whatsappClicks, sub: `Aujourd'hui : ${todayStat?.whatsappClicks ?? 0}`, icon: MessageCircle, color: 'text-[#188c77]' },
    { label: 'Clics Appels', value: summary.phoneClicks, sub: `Aujourd'hui : ${todayStat?.phoneClicks ?? 0}`, icon: PhoneCall, color: 'text-[#ef6122]' },
    { label: 'Demandes reçues', value: leads.length, sub: `${newLeadsCount} non traitée(s)`, icon: Inbox, color: 'text-[#b32231]' },
  ];

  const dbOverview = [
    { label: 'Promotions', count: promotions.length, tab: 'promotions', icon: Megaphone },
    { label: 'Services', count: services.length, tab: 'services', icon: Wrench },
    { label: 'Produits boutique', count: products.length, tab: 'products', icon: ShoppingBag },
    { label: 'Réalisations', count: realizations.length, tab: 'realizations', icon: Sparkles },
    { label: 'Sections personnalisées', count: customSections.length, tab: 'sections', icon: PlusSquare },
  ];

  return (
    <div className="space-y-6">
      {seedResult && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#26a68d]/35 bg-[#26a68d]/10 px-4 py-3 text-xs font-bold text-[#12685a]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{seedResult}</span>
        </div>
      )}

      {needsSeed && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f9cc3e] bg-[#fffbe8] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-6 w-6 shrink-0 text-[#08617a]" />
            <div>
              <h2 className="text-sm font-extrabold text-[#08617a]">
                Importer le contenu actuel dans la base Firebase
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Votre base Firestore est prête mais certaines tables sont encore vides. Importez les
                éléments manquants sans créer de doublons ni écraser vos modifications.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeed}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#08617a] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#064c61] disabled:opacity-60"
          >
            {seeding && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{seeding ? 'Import en cours...' : 'Importer maintenant'}</span>
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#23aad1]/20 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <Icon className={`h-5 w-5 ${kpi.color}`} />
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-[#0f2e3a]">{kpi.value}</p>
              <p className="mt-1 text-xs font-medium text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 14-day visits bar chart */}
      <div className="rounded-2xl border border-[#23aad1]/20 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#08617a]">
              Visites des 14 derniers jours
            </h2>
            <p className="text-xs text-slate-500">
              Compteur réel enregistré dans la collection Firestore daily_stats
              {liveConnected ? ' · Synchronisation en direct' : ''}
            </p>
          </div>
        </div>

        {daily.length === 0 ? (
          <div className="mt-6 flex h-36 items-center justify-center rounded-xl bg-[#f1f9fa] text-xs font-medium text-slate-500">
            Les statistiques apparaîtront dès les prochaines visites sur la page d&apos;accueil.
          </div>
        ) : (
          <div className="mt-6 flex h-44 items-end gap-2 overflow-x-auto pb-2">
            {daily.map((day) => {
              const pct = Math.max(8, Math.round((day.visits / maxVisits) * 100));
              const shortLabel = day.date.slice(5).split('-').reverse().join('/');
              return (
                <div key={day.date} className="flex min-w-[34px] flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-bold tabular-nums text-[#08617a]">
                    {day.visits}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-t-lg bg-[#f1f9fa] p-0.5">
                    <div
                      className="w-full rounded-t-md bg-gradient-to-t from-[#08617a] to-[#26a68d] transition-all"
                      style={{ height: `${pct}%` }}
                      title={`${day.date} : ${day.visits} visite(s)`}
                    />
                  </div>
                  <span className="text-[10px] font-medium tabular-nums text-slate-500">
                    {shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Database tables summary */}
      <div className="rounded-2xl border border-[#23aad1]/20 bg-white p-6 shadow-sm">
        <h2 className="text-base font-extrabold text-[#08617a]">Tables de la base de données</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dbOverview.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3.5 text-left transition-colors hover:border-[#08617a]/40 hover:bg-[#f1f9fa]"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-[#08617a]" />
                  <span className="text-sm font-bold text-[#0f2e3a]">{item.label}</span>
                </div>
                <span className="text-lg font-extrabold tabular-nums text-[#ef6122]">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
