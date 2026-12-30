import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Pencil, Plus, X } from 'lucide-react';
import { formatFirebaseError } from '../../lib/firebase';
import {
  deleteCustomSection,
  saveCustomSection,
  saveSiteSettings,
  toggleCustomSectionActive,
  type CustomSectionRecord,
  type CustomSectionType,
  type SectionPlacement,
  type SiteSettings,
} from '../../lib/siteDb';
import { ConfirmDeleteButton, MediaField, ToggleRow } from './AdminShared';

const PLACEMENT_LABELS: Record<SectionPlacement, string> = {
  after_hero: "Juste après la vidéo d'accueil",
  after_services: 'Après « Nos services »',
  after_shop: 'Après « Notre boutique »',
  after_realizations: 'Après « Nos réalisations »',
  before_contact: 'Avant « Contact »',
};

const TYPE_LABELS: Record<CustomSectionType, string> = {
  text: 'Bloc texte',
  banner: 'Bannière colorée',
  cta: "Carte appel à l'action",
  media: 'Photo / Vidéo + texte',
};

// ── Custom Sections (Add new features/blocks anywhere on the site) ────────────

export function AdminSectionsTab({
  userId,
  sections,
  onRefresh,
}: {
  userId: string;
  sections: CustomSectionRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sectionType, setSectionType] = useState<CustomSectionType>('banner');
  const [placement, setPlacement] = useState<SectionPlacement>('after_services');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [storagePath, setStoragePath] = useState<string | undefined>();
  const [order, setOrder] = useState(sections.length + 1);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setSectionType('banner');
    setPlacement('after_services');
    setCtaLabel('');
    setCtaUrl('');
    setMediaUrl('');
    setMediaType('image');
    setStoragePath(undefined);
    setOrder(sections.length + 1);
    setActive(true);
    setError(null);
  };

  const startEdit = (s: CustomSectionRecord) => {
    setEditingId(s.id);
    setTitle(s.title);
    setBody(s.body);
    setSectionType(s.sectionType);
    setPlacement(s.placement);
    setCtaLabel(s.ctaLabel ?? '');
    setCtaUrl(s.ctaUrl ?? '');
    setMediaUrl(s.mediaUrl ?? '');
    setMediaType(s.mediaType ?? 'image');
    setStoragePath(s.storagePath);
    setOrder(s.order);
    setActive(s.active);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveCustomSection(
        userId,
        {
          title,
          body,
          sectionType,
          placement,
          ctaLabel: ctaLabel || undefined,
          ctaUrl: ctaUrl || undefined,
          mediaUrl: mediaUrl || undefined,
          mediaType: mediaUrl ? mediaType : undefined,
          storagePath,
          order: Number(order) || 1,
          active,
        },
        editingId ?? undefined
      );
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement de la section"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (s: CustomSectionRecord) => {
    setError(null);
    try {
      await toggleCustomSectionActive(s.id, !s.active);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'le changement de statut de la section'));
    }
  };

  const handleDelete = async (item: CustomSectionRecord) => {
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteCustomSection(item);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression de la section'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm lg:col-span-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#08617a]">
              {editingId ? 'Modifier la section' : 'Ajouter une nouvelle section'}
            </h2>
            <p className="text-xs text-slate-500">
              Créez un bloc, une bannière ou une vidéo n&apos;importe où sur la page d&apos;accueil.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-slate-500 hover:text-[#08617a]">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre de la section"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />
        <textarea
          required
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Contenu texte..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={sectionType}
            onChange={(e) => setSectionType(e.target.value as CustomSectionType)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#08617a] focus:outline-none"
          >
            {(Object.keys(TYPE_LABELS) as CustomSectionType[]).map((k) => (
              <option key={k} value={k}>
                {TYPE_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as SectionPlacement)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#08617a] focus:outline-none"
          >
            {(Object.keys(PLACEMENT_LABELS) as SectionPlacement[]).map((k) => (
              <option key={k} value={k}>
                {PLACEMENT_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        {sectionType === 'media' && (
          <MediaField
            label="Photo ou vidéo de la section"
            folder="sections"
            allowVideo
            value={mediaUrl}
            mediaType={mediaType}
            storagePath={storagePath}
            onChange={({ mediaUrl: mu, mediaType: mt, storagePath: sp }) => {
              setMediaUrl(mu);
              setMediaType(mt);
              setStoragePath(sp);
            }}
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texte bouton (optionnel)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
          <input
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="Lien (https://, tel:, #)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <input
          type="number"
          min={1}
          value={order}
          onChange={(e) => setOrder(Number(e.target.value))}
          placeholder="Ordre"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
        />

        <ToggleRow label="Section active" checked={active} onChange={setActive} />

        {error && <p className="text-xs font-semibold text-[#b32231]">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {editingId ? 'Enregistrer' : 'Publier cette section'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {sections.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
            Aucune section personnalisée ajoutée pour le moment. Créez-en une à gauche pour
            enrichir le site sans toucher au code.
          </p>
        ) : (
          sections.map((s) => (
            <div
              key={s.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#188c77]">
                  {TYPE_LABELS[s.sectionType]} · {PLACEMENT_LABELS[s.placement]} ·{' '}
                  {s.active ? 'Active' : 'Masquée'}
                </p>
                <h3 className="text-sm font-extrabold text-[#08617a]">{s.title}</h3>
                <p className="line-clamp-2 text-xs text-slate-600">{s.body}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(s)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  {s.active ? 'Mettre en pause' : 'Activer'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </button>
                <ConfirmDeleteButton
                  isConfirming={confirmId === s.id}
                  isDeleting={deletingId === s.id}
                  onRequest={() => setConfirmId(s.id)}
                  onConfirm={() => void handleDelete(s)}
                  onCancel={() => setConfirmId(null)}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Settings & Feature Flags Tab ──────────────────────────────────────────────

export function AdminSettingsTab({
  settings,
  onRefresh,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await saveSiteSettings(draft);
      setSaved(true);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement des paramètres"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Coordonnées & Identité */}
      <div className="space-y-4 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm">
        <h2 className="text-base font-extrabold text-[#08617a]">Identité & Coordonnées</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold text-slate-600">Nom de l&apos;entreprise</label>
            <input
              required
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Pays</label>
            <input
              value={draft.country}
              onChange={(e) => setDraft({ ...draft, country: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold text-slate-600">WhatsApp affiché</label>
            <input
              value={draft.whatsappDisplay}
              onChange={(e) => setDraft({ ...draft, whatsappDisplay: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">
              WhatsApp lien (chiffres seuls)
            </label>
            <input
              required
              value={draft.whatsappDigits}
              onChange={(e) => setDraft({ ...draft, whatsappDigits: e.target.value })}
              placeholder="2250141105707"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold text-slate-600">Téléphone affiché</label>
            <input
              required
              value={draft.phoneDisplay}
              onChange={(e) => setDraft({ ...draft, phoneDisplay: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Lien d&apos;appel (tel:+225...)</label>
            <input
              required
              value={draft.phoneHref}
              onChange={(e) => setDraft({ ...draft, phoneHref: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600">E-mail de contact</label>
          <input
            type="email"
            required
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600">Description du pied de page</label>
          <textarea
            rows={2}
            value={draft.footerDescription}
            onChange={(e) => setDraft({ ...draft, footerDescription: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <MediaField
          label="Vidéo d'accueil (MP4)"
          folder="hero"
          allowVideo
          mediaType="video"
          value={draft.heroVideoUrl}
          onChange={({ mediaUrl }) => setDraft({ ...draft, heroVideoUrl: mediaUrl })}
        />
      </div>

      {/* Interrupteurs de fonctionnalités */}
      <div className="space-y-3 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm">
        <h2 className="text-base font-extrabold text-[#08617a]">
          Fonctionnalités & Sections actives
        </h2>

        <ToggleRow
          label="Bannière d'annonce en haut du site"
          checked={draft.announcementEnabled}
          onChange={(v) => setDraft({ ...draft, announcementEnabled: v })}
        />
        {draft.announcementEnabled && (
          <input
            value={draft.announcementText}
            onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
            placeholder="Texte de la bannière d'annonce..."
            maxLength={200}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        )}

        <ToggleRow
          label="Formulaire de demande de devis"
          description="Enregistre les messages dans « Demandes & Devis »"
          checked={draft.showContactForm}
          onChange={(v) => setDraft({ ...draft, showContactForm: v })}
        />
        <ToggleRow
          label="Bouton WhatsApp flottant"
          description="Affiché en bas à droite sur tout le site"
          checked={draft.showFloatingWhatsApp}
          onChange={(v) => setDraft({ ...draft, showFloatingWhatsApp: v })}
        />
        <ToggleRow
          label="Section « Promotions en cours »"
          checked={draft.showPromotionsSection}
          onChange={(v) => setDraft({ ...draft, showPromotionsSection: v })}
        />
        <ToggleRow
          label="Section « Nos services »"
          checked={draft.showServicesSection}
          onChange={(v) => setDraft({ ...draft, showServicesSection: v })}
        />
        <ToggleRow
          label="Section « Notre boutique »"
          checked={draft.showShopSection}
          onChange={(v) => setDraft({ ...draft, showShopSection: v })}
        />
        <ToggleRow
          label="Section « Nos réalisations »"
          checked={draft.showRealizationsSection}
          onChange={(v) => setDraft({ ...draft, showRealizationsSection: v })}
        />
        <ToggleRow
          label="Bande orange « Liens directs »"
          checked={draft.showQuickLinksSection}
          onChange={(v) => setDraft({ ...draft, showQuickLinksSection: v })}
        />

        <ToggleRow
          label="Mode maintenance"
          description="Masque temporairement le site public (/admin reste actif)"
          checked={draft.maintenanceMode}
          onChange={(v) => setDraft({ ...draft, maintenanceMode: v })}
        />
        {draft.maintenanceMode && (
          <textarea
            rows={2}
            value={draft.maintenanceMessage}
            onChange={(e) => setDraft({ ...draft, maintenanceMessage: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        )}

        {error && <p className="text-xs font-semibold text-[#b32231]">{error}</p>}
        {saved && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#12685a]">
            <CheckCircle2 className="h-4 w-4" />
            Paramètres enregistrés et publiés.
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#08617a] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#064c61] disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Enregistrer tous les paramètres</span>
        </button>
      </div>
    </form>
  );
}
