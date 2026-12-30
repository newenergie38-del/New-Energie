import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
} from 'lucide-react';
import { formatFirebaseError } from '../../lib/firebase';
import {
  EXPLORER_COLLECTIONS,
  deleteExplorerDocument,
  fetchExplorerCollection,
  saveExplorerDocument,
  type ExplorerCollectionName,
  type ExplorerDocumentRecord,
} from '../../lib/siteDb';
import { ConfirmDeleteButton } from './AdminShared';

interface AdminDatabaseExplorerTabProps {
  currentUserId: string;
}

export default function AdminDatabaseExplorerTab({
  currentUserId,
}: AdminDatabaseExplorerTabProps) {
  const [collectionName, setCollectionName] = useState<ExplorerCollectionName>('services');
  const [docs, setDocs] = useState<ExplorerDocumentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorText, setEditorText] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const meta = useMemo(
    () =>
      EXPLORER_COLLECTIONS.find((c) => c.name === collectionName) ?? EXPLORER_COLLECTIONS[0],
    [collectionName]
  );

  const loadCollection = useCallback(
    async (name: ExplorerCollectionName, preserveSelectedId?: string | null) => {
      setLoading(true);
      setError(null);
      setSuccess(null);
      try {
        const items = await fetchExplorerCollection(name, currentUserId);
        setDocs(items);
        const nextDoc =
          (preserveSelectedId && items.find((d) => d.id === preserveSelectedId)) ||
          items[0] ||
          null;
        setSelectedId(nextDoc?.id ?? null);
        setEditorText(nextDoc ? JSON.stringify(nextDoc.json, null, 2) : '');
      } catch (err) {
        setDocs([]);
        setSelectedId(null);
        setEditorText('');
        setError(formatFirebaseError(err, `la lecture de la collection ${name}`));
      } finally {
        setLoading(false);
      }
    },
    [currentUserId]
  );

  useEffect(() => {
    setSearch('');
    setConfirmDeleteId(null);
    void loadCollection(collectionName);
  }, [collectionName, loadCollection]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) => d.id.toLowerCase().includes(q) || JSON.stringify(d.json).toLowerCase().includes(q)
    );
  }, [docs, search]);

  const selectedDoc = useMemo(
    () => docs.find((d) => d.id === selectedId) ?? null,
    [docs, selectedId]
  );

  const handleSelectDoc = (docItem: ExplorerDocumentRecord) => {
    setSelectedId(docItem.id);
    setEditorText(JSON.stringify(docItem.json, null, 2));
    setConfirmDeleteId(null);
    setError(null);
    setSuccess(null);
  };

  const handleReset = () => {
    if (!selectedDoc) return;
    setEditorText(JSON.stringify(selectedDoc.json, null, 2));
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    if (!selectedDoc || meta.readOnly) return;
    setError(null);
    setSuccess(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(editorText);
    } catch (e) {
      setError(`JSON invalide : ${e instanceof Error ? e.message : 'syntaxe incorrecte'}.`);
      return;
    }

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setError('Le document JSON doit être un objet (accolades { ... }).');
      return;
    }

    setSaving(true);
    try {
      await saveExplorerDocument(
        collectionName,
        selectedDoc.id,
        parsed as Record<string, unknown>,
        selectedDoc
      );
      setSuccess(`Document ${collectionName}/${selectedDoc.id} enregistré.`);
      await loadCollection(collectionName, selectedDoc.id);
    } catch (err) {
      setError(formatFirebaseError(err, `l'enregistrement de ${collectionName}/${selectedDoc.id}`));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedDoc || !meta.canDelete) return;
    setDeleting(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteExplorerDocument(collectionName, selectedDoc.id);
      setConfirmDeleteId(null);
      setSuccess(`Document ${collectionName}/${selectedDoc.id} supprimé.`);
      await loadCollection(collectionName);
    } catch (err) {
      setError(formatFirebaseError(err, `la suppression de ${collectionName}/${selectedDoc.id}`));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#08617a]">
            <Database className="h-5 w-5" />
            Explorateur de la base Firestore
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Consultez et éditez en JSON contrôlé toutes les collections sans ouvrir la console
            Firebase. Les champs <code>createdAt</code>, <code>createdBy</code> et{' '}
            <code>updatedAt</code> sont protégés automatiquement.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadCollection(collectionName, selectedId)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-[#08617a] hover:bg-[#f1f9fa] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Recharger
        </button>
      </div>

      {/* Collection Selector */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#23aad1]/20 bg-white p-3 shadow-sm">
        {EXPLORER_COLLECTIONS.map((col) => {
          const active = col.name === collectionName;
          return (
            <button
              key={col.name}
              type="button"
              onClick={() => setCollectionName(col.name)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#08617a] text-white shadow-sm'
                  : 'bg-[#f1f9fa] text-[#08617a] hover:bg-[#e1f2f5]'
              }`}
            >
              <span>{col.label}</span>
              {col.readOnly && <Lock className="h-3 w-3 opacity-75" />}
            </button>
          );
        })}
      </div>

      {/* Active collection info */}
      <div className="rounded-xl border border-[#23aad1]/20 bg-white px-4 py-3 text-xs text-slate-600">
        <span className="font-extrabold text-[#08617a]">{meta.label}</span> — {meta.description}
        {meta.readOnly && (
          <span className="ml-2 font-bold text-[#d46008]">(Lecture seule)</span>
        )}
        {meta.note && <p className="mt-1 text-[11px] font-medium text-slate-500">{meta.note}</p>}
      </div>

      {error && (
        <p className="rounded-xl border border-[#f73e4e]/30 bg-[#f73e4e]/10 px-4 py-3 text-xs font-semibold text-[#b32231]">
          {error}
        </p>
      )}
      {success && (
        <p className="flex items-center gap-1.5 rounded-xl border border-[#26a68d]/30 bg-[#26a68d]/10 px-4 py-3 text-xs font-bold text-[#12685a]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </p>
      )}

      {/* Split Viewer */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Document list */}
        <div className="space-y-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par ID ou contenu..."
              className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-8 text-xs focus:border-[#08617a] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>{filteredDocs.length} document(s)</span>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#08617a]" />}
          </div>

          {loading ? (
            <div className="flex h-40 items-center justify-center text-xs text-slate-500">
              Chargement...
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              Aucun document trouvé dans « {collectionName} ».
            </div>
          ) : (
            <div className="max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
              {filteredDocs.map((item) => {
                const isSelected = item.id === selectedId;
                const previewTitle =
                  (typeof item.json.title === 'string' && item.json.title) ||
                  (typeof item.json.name === 'string' && item.json.name) ||
                  (typeof item.json.date === 'string' && item.json.date) ||
                  (typeof item.json.email === 'string' && item.json.email) ||
                  '';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectDoc(item)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#08617a] bg-[#08617a] text-white'
                        : 'border-slate-200 bg-white text-[#0f2e3a] hover:bg-[#f1f9fa]'
                    }`}
                  >
                    <p className="truncate font-mono text-xs font-bold">{item.id}</p>
                    {previewTitle && (
                      <p
                        className={`mt-0.5 truncate text-[11px] ${
                          isSelected ? 'text-white/80' : 'text-slate-500'
                        }`}
                      >
                        {previewTitle}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* JSON Editor */}
        <div className="space-y-3 rounded-2xl border border-[#23aad1]/20 bg-white p-4 shadow-sm lg:col-span-8">
          {!selectedDoc ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              Sélectionnez un document à gauche pour consulter ou modifier son contenu JSON.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-400">Document sélectionné</p>
                  <p className="truncate font-mono text-sm font-extrabold text-[#08617a]">
                    {collectionName}/{selectedDoc.id}
                  </p>
                </div>

                {meta.canDelete && (
                  <ConfirmDeleteButton
                    isConfirming={confirmDeleteId === selectedDoc.id}
                    isDeleting={deleting}
                    onRequest={() => setConfirmDeleteId(selectedDoc.id)}
                    onConfirm={() => void handleDelete()}
                    onCancel={() => setConfirmDeleteId(null)}
                  />
                )}
              </div>

              <textarea
                value={editorText}
                onChange={(e) => setEditorText(e.target.value)}
                readOnly={meta.readOnly}
                spellCheck={false}
                rows={18}
                className={`w-full rounded-xl border border-slate-300 p-4 font-mono text-xs leading-relaxed focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/25 ${
                  meta.readOnly ? 'bg-slate-50 text-slate-600' : 'bg-[#041d27] text-[#dff8ff]'
                }`}
                aria-label="Contenu JSON du document"
              />

              {!meta.readOnly && (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleReset}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Réinitialiser
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#ef6122] px-5 py-2 text-xs font-bold text-white hover:bg-[#d44d12] disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Enregistrer le JSON
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
