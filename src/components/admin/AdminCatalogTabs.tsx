import { useEffect, useState, type FormEvent } from 'react';
import { Camera, CheckCircle2, Film, Loader2, Pencil, Plus, X } from 'lucide-react';
import { formatFirebaseError } from '../../lib/firebase';
import {
  deleteHeroSequence,
  deleteProduct,
  deleteRealization,
  deleteService,
  saveHeroSequence,
  saveProduct,
  saveRealization,
  saveService,
  toggleHeroSequenceActive,
  toggleProductActive,
  toggleRealizationActive,
  toggleServiceActive,
  type ExtendedArtworkType,
  type HeroSequenceRecord,
  type ProductCat,
  type ProductRecord,
  type RealizationRecord,
  type ServiceRecord,
} from '../../lib/siteDb';
import { ConfirmDeleteButton, MediaField, ToggleRow } from './AdminShared';

// ── Services Tab ──────────────────────────────────────────────────────────────

export function AdminServicesTab({
  userId,
  services,
  onRefresh,
}: {
  userId: string;
  services: ServiceRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [imageUrl, setImageUrl] = useState('/assets/service-panneaux.jpg');
  const [storagePath, setStoragePath] = useState<string | undefined>();
  const [ctaLabel, setCtaLabel] = useState('Demander un devis');
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [order, setOrder] = useState(services.length + 1);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setHighlightsText('');
    setImageUrl('/assets/service-panneaux.jpg');
    setStoragePath(undefined);
    setCtaLabel('Demander un devis');
    setWhatsappMessage('');
    setOrder(services.length + 1);
    setActive(true);
    setError(null);
  };

  const startEdit = (s: ServiceRecord) => {
    setEditingId(s.id);
    setTitle(s.title);
    setDescription(s.description);
    setHighlightsText(s.highlights.join('\n'));
    setImageUrl(s.imageUrl);
    setStoragePath(s.storagePath);
    setCtaLabel(s.ctaLabel);
    setWhatsappMessage(s.whatsappMessage);
    setOrder(s.order);
    setActive(s.active);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveService(
        userId,
        {
          title,
          description,
          highlights: highlightsText.split('\n').filter((l) => l.trim()),
          imageUrl,
          storagePath,
          ctaLabel,
          whatsappMessage,
          order: Number(order) || 1,
          active,
        },
        editingId ?? undefined
      );
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement du service"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (s: ServiceRecord) => {
    setError(null);
    try {
      await toggleServiceActive(s.id, !s.active);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'le changement de statut du service'));
    }
  };

  const handleDelete = async (item: ServiceRecord) => {
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteService(item);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression du service'));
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
          <h2 className="text-base font-extrabold text-[#08617a]">
            {editingId ? 'Modifier le service' : 'Ajouter un service'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-bold text-slate-500 hover:text-[#08617a]">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre du service"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />
        <textarea
          rows={3}
          value={highlightsText}
          onChange={(e) => setHighlightsText(e.target.value)}
          placeholder="Points forts (1 par ligne, max 8)"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-[#08617a] focus:outline-none"
        />

        <MediaField
          label="Photo du service"
          folder="services"
          value={imageUrl}
          storagePath={storagePath}
          onChange={({ mediaUrl, storagePath: sp }) => {
            setImageUrl(mediaUrl);
            setStoragePath(sp);
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texte bouton"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            placeholder="Ordre"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <input
          value={whatsappMessage}
          onChange={(e) => setWhatsappMessage(e.target.value)}
          placeholder="Message WhatsApp pré-rempli"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
        />

        <ToggleRow label="Afficher sur le site" checked={active} onChange={setActive} />

        {error && <p className="text-xs font-semibold text-[#b32231]">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {editingId ? 'Enregistrer les modifications' : 'Ajouter ce service'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {services.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
            Aucun service enregistré dans la base. Utilisez l&apos;import rapide depuis le tableau
            de bord ou ajoutez un service à gauche.
          </p>
        ) : (
          services.map((s) => (
            <div
              key={s.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <img
                src={s.imageUrl}
                alt={s.title}
                className="h-20 w-full shrink-0 rounded-xl object-cover sm:w-28"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#188c77]">
                  #{s.order} · {s.active ? 'Visible' : 'Masqué'}
                </p>
                <h3 className="truncate text-sm font-extrabold text-[#08617a]">{s.title}</h3>
                <p className="line-clamp-2 text-xs text-slate-600">{s.description}</p>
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

// ── Products Tab ──────────────────────────────────────────────────────────────

export function AdminProductsTab({
  userId,
  products,
  onRefresh,
}: {
  userId: string;
  products: ProductRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCat>('eclairage');
  const [categoryLabel, setCategoryLabel] = useState('Éclairage autonome');
  const [description, setDescription] = useState('');
  const [priceLabel, setPriceLabel] = useState('Prix sur demande');
  const [artwork, setArtwork] = useState<ExtendedArtworkType>('lampe');
  const [imageUrl, setImageUrl] = useState('');
  const [storagePath, setStoragePath] = useState<string | undefined>();
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [order, setOrder] = useState(products.length + 1);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('eclairage');
    setCategoryLabel('Éclairage autonome');
    setDescription('');
    setPriceLabel('Prix sur demande');
    setArtwork('lampe');
    setImageUrl('');
    setStoragePath(undefined);
    setWhatsappMessage('');
    setOrder(products.length + 1);
    setActive(true);
    setError(null);
  };

  const startEdit = (p: ProductRecord) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setCategoryLabel(p.categoryLabel);
    setDescription(p.description);
    setPriceLabel(p.priceLabel);
    setArtwork(p.artwork);
    setImageUrl(p.imageUrl ?? '');
    setStoragePath(p.storagePath);
    setWhatsappMessage(p.whatsappMessage);
    setOrder(p.order);
    setActive(p.active);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveProduct(
        userId,
        {
          name,
          category,
          categoryLabel,
          description,
          priceLabel,
          artwork,
          imageUrl: imageUrl || undefined,
          storagePath,
          whatsappMessage,
          order: Number(order) || 1,
          active,
        },
        editingId ?? undefined
      );
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement du produit"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p: ProductRecord) => {
    setError(null);
    try {
      await toggleProductActive(p.id, !p.active);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'le changement de statut du produit'));
    }
  };

  const handleDelete = async (item: ProductRecord) => {
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteProduct(item);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression du produit'));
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
          <h2 className="text-base font-extrabold text-[#08617a]">
            {editingId ? 'Modifier le produit' : 'Ajouter un produit'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-slate-500 hover:text-[#08617a]">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom du produit"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCat)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#08617a] focus:outline-none"
          >
            <option value="eclairage">Éclairage solaire</option>
            <option value="chauffe-eau">Chauffe-eau</option>
            <option value="autre">Autre catégorie</option>
          </select>
          <input
            required
            value={categoryLabel}
            onChange={(e) => setCategoryLabel(e.target.value)}
            placeholder="Sous-catégorie"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description du produit"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            required
            value={priceLabel}
            onChange={(e) => setPriceLabel(e.target.value)}
            placeholder="Prix (ex. Prix sur demande)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
          <select
            value={artwork}
            onChange={(e) => setArtwork(e.target.value as ExtendedArtworkType)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          >
            <option value="lampe">Visuel lampe</option>
            <option value="lampadaire">Visuel lampadaire</option>
            <option value="chauffe-eau">Visuel chauffe-eau</option>
            <option value="custom">Photo personnalisée</option>
          </select>
        </div>

        <MediaField
          label="Photo produit (optionnelle, remplace le visuel)"
          folder="products"
          value={imageUrl}
          storagePath={storagePath}
          onChange={({ mediaUrl, storagePath: sp }) => {
            setImageUrl(mediaUrl);
            setStoragePath(sp);
          }}
        />

        <div className="grid grid-cols-3 gap-3">
          <input
            value={whatsappMessage}
            onChange={(e) => setWhatsappMessage(e.target.value)}
            placeholder="Message WhatsApp"
            className="col-span-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            placeholder="Ordre"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        </div>

        <ToggleRow label="Afficher dans la boutique" checked={active} onChange={setActive} />

        {error && <p className="text-xs font-semibold text-[#b32231]">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {editingId ? 'Enregistrer le produit' : 'Ajouter à la boutique'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {products.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
            Aucun produit en base. Importez le contenu actuel depuis le tableau de bord ou ajoutez
            un produit.
          </p>
        ) : (
          products.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#188c77]">
                  #{p.order} · {p.categoryLabel} · {p.active ? 'Visible' : 'Masqué'}
                </p>
                <h3 className="truncate text-sm font-extrabold text-[#08617a]">
                  {p.name} — <span className="font-semibold text-[#ef6122]">{p.priceLabel}</span>
                </h3>
                <p className="line-clamp-2 text-xs text-slate-600">{p.description}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(p)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  {p.active ? 'Mettre en pause' : 'Activer'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </button>
                <ConfirmDeleteButton
                  isConfirming={confirmId === p.id}
                  isDeleting={deletingId === p.id}
                  onRequest={() => setConfirmId(p.id)}
                  onConfirm={() => void handleDelete(p)}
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

// ── Realizations Tab ──────────────────────────────────────────────────────────

export function AdminRealizationsTab({
  userId,
  realizations,
  onRefresh,
}: {
  userId: string;
  realizations: RealizationRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Panneaux solaires');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [storagePath, setStoragePath] = useState<string | undefined>();
  const [order, setOrder] = useState(realizations.length + 1);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Panneaux solaires');
    setDescription('');
    setImageUrl('');
    setStoragePath(undefined);
    setOrder(realizations.length + 1);
    setActive(true);
    setError(null);
  };

  const startEdit = (r: RealizationRecord) => {
    setEditingId(r.id);
    setTitle(r.title);
    setCategory(r.category);
    setDescription(r.description ?? '');
    setImageUrl(r.imageUrl ?? '');
    setStoragePath(r.storagePath);
    setOrder(r.order);
    setActive(r.active);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveRealization(
        userId,
        {
          title,
          category,
          description: description || undefined,
          imageUrl: imageUrl || undefined,
          storagePath,
          order: Number(order) || 1,
          active,
        },
        editingId ?? undefined
      );
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement de la réalisation"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (r: RealizationRecord) => {
    setError(null);
    try {
      await toggleRealizationActive(r.id, !r.active);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'le changement de statut de la réalisation'));
    }
  };

  const handleDelete = async (item: RealizationRecord) => {
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteRealization(item);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression de la réalisation'));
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
          <h2 className="text-base font-extrabold text-[#08617a]">
            {editingId ? 'Modifier la réalisation' : 'Ajouter une réalisation'}
          </h2>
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
          placeholder="Titre du projet"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
        />
        <div className="grid grid-cols-3 gap-3">
          <input
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Catégorie"
            className="col-span-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            placeholder="Ordre"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
          />
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description courte (optionnelle)"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#08617a] focus:outline-none"
        />
        <MediaField
          label="Photo du chantier (laisser vide = « Photo à venir »)"
          folder="realizations"
          value={imageUrl}
          storagePath={storagePath}
          onChange={({ mediaUrl, storagePath: sp }) => {
            setImageUrl(mediaUrl);
            setStoragePath(sp);
          }}
        />
        <ToggleRow label="Afficher sur le site" checked={active} onChange={setActive} />
        {error && <p className="text-xs font-semibold text-[#b32231]">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {editingId ? 'Enregistrer' : 'Ajouter la réalisation'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {realizations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
            Aucune réalisation enregistrée.
          </p>
        ) : (
          realizations.map((r) => (
            <div
              key={r.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              {r.imageUrl ? (
                <img
                  src={r.imageUrl}
                  alt={r.title}
                  className="h-20 w-full shrink-0 rounded-xl object-cover sm:w-28"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-xl bg-[#f1f9fa] text-[#08617a] sm:w-28">
                  <Camera className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#188c77]">
                  #{r.order} · {r.category} · {r.active ? 'Visible' : 'Masquée'} ·{' '}
                  {r.imageUrl ? 'Photo ajoutée' : 'Photo à venir'}
                </p>
                <h3 className="truncate text-sm font-extrabold text-[#08617a]">{r.title}</h3>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(r)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  {r.active ? 'Mettre en pause' : 'Activer'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(r)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </button>
                <ConfirmDeleteButton
                  isConfirming={confirmId === r.id}
                  isDeleting={deletingId === r.id}
                  onRequest={() => setConfirmId(r.id)}
                  onConfirm={() => void handleDelete(r)}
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

// ── Hero Sequences Tab ────────────────────────────────────────────────────────

export function AdminHeroTab({
  userId,
  sequences,
  heroVideoUrl,
  onSaveHeroVideo,
  onRefresh,
}: {
  userId: string;
  sequences: HeroSequenceRecord[];
  heroVideoUrl: string;
  onSaveHeroVideo: (url: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [videoDraft, setVideoDraft] = useState(heroVideoUrl);
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoSaved, setVideoSaved] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    setVideoDraft(heroVideoUrl);
  }, [heroVideoUrl]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [align, setAlign] = useState<'left' | 'center'>('center');
  const [showCtas, setShowCtas] = useState(false);
  const [order, setOrder] = useState(sequences.length + 1);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setAlign('center');
    setShowCtas(false);
    setOrder(sequences.length + 1);
    setActive(true);
    setError(null);
  };

  const startEdit = (h: HeroSequenceRecord) => {
    setEditingId(h.id);
    setTitle(h.title);
    setSubtitle(h.subtitle);
    setAlign(h.align);
    setShowCtas(h.showCtas);
    setOrder(h.order);
    setActive(h.active);
    setError(null);
  };

  const handleSaveVideo = async (e: FormEvent) => {
    e.preventDefault();
    setSavingVideo(true);
    setVideoSaved(false);
    setVideoError(null);
    try {
      await onSaveHeroVideo(videoDraft);
      setVideoSaved(true);
    } catch (err) {
      setVideoError(formatFirebaseError(err, "l'enregistrement de la vidéo d'accueil"));
    } finally {
      setSavingVideo(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveHeroSequence(
        userId,
        { title, subtitle, align, showCtas, order: Number(order) || 1, active },
        editingId ?? undefined
      );
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, "l'enregistrement de la séquence d'accueil"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (h: HeroSequenceRecord) => {
    setError(null);
    try {
      await toggleHeroSequenceActive(h.id, !h.active);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'le changement de statut de la séquence'));
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      await deleteHeroSequence(id);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression de la séquence'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Hero Video Card */}
      <form
        onSubmit={handleSaveVideo}
        className="space-y-4 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#08617a]">
              <Film className="h-5 w-5" />
              Vidéo d&apos;accueil principale
            </h2>
            <p className="text-xs text-slate-500">
              Téléversez un fichier MP4/WebM dans Firebase Storage ou renseignez un lien direct.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingVideo}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#08617a] px-4 py-2 text-xs font-bold text-white hover:bg-[#064c61] disabled:opacity-60"
          >
            {savingVideo && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Enregistrer la vidéo
          </button>
        </div>

        <MediaField
          label="Fichier vidéo ou URL"
          folder="hero"
          allowVideo
          mediaType="video"
          value={videoDraft}
          onChange={({ mediaUrl }) => {
            setVideoDraft(mediaUrl);
            setVideoSaved(false);
          }}
        />

        {videoError && (
          <p className="rounded-xl bg-[#f73e4e]/10 px-4 py-2.5 text-xs font-semibold text-[#b32231]">
            {videoError}
          </p>
        )}
        {videoSaved && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#12685a]">
            <CheckCircle2 className="h-4 w-4" />
            Vidéo d&apos;accueil enregistrée et publiée.
          </p>
        )}
      </form>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#23aad1]/25 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#08617a]">
              {editingId ? 'Modifier la séquence' : "Ajouter un texte d'accueil"}
            </h2>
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
            placeholder="Grand titre affiché sur la vidéo"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
          />
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Sous-titre"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08617a] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={align}
              onChange={(e) => setAlign(e.target.value as 'left' | 'center')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#08617a] focus:outline-none"
            >
              <option value="center">Centré</option>
              <option value="left">Aligné à gauche</option>
            </select>
            <input
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              placeholder="Ordre"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#08617a] focus:outline-none"
            />
          </div>
          <ToggleRow label="Afficher boutons Devis / Appeler" checked={showCtas} onChange={setShowCtas} />
          <ToggleRow label="Séquence active" checked={active} onChange={setActive} />
          {error && (
            <p className="rounded-xl bg-[#f73e4e]/10 px-4 py-2.5 text-xs font-semibold text-[#b32231]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Enregistrer' : 'Ajouter la séquence'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {sequences.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center text-sm text-slate-500">
              Aucune séquence personnalisée (les 5 phrases par défaut sont affichées).
            </p>
          ) : (
            sequences.map((h) => (
              <div
                key={h.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-[#188c77]">
                    #{h.order} · {h.active ? 'Active' : 'Masquée'}
                    {h.showCtas ? ' · Avec boutons' : ''}
                  </p>
                  <h3 className="text-sm font-extrabold text-[#08617a]">{h.title}</h3>
                  <p className="text-xs text-slate-600">{h.subtitle}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggle(h)}
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                  >
                    {h.active ? 'Mettre en pause' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(h)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  <ConfirmDeleteButton
                    isConfirming={confirmId === h.id}
                    isDeleting={deletingId === h.id}
                    onRequest={() => setConfirmId(h.id)}
                    onConfirm={() => void handleDelete(h.id)}
                    onCancel={() => setConfirmId(null)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
