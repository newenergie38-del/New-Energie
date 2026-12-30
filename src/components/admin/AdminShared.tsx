import { useRef, useState } from 'react';
import { Link as LinkIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { formatFirebaseError } from '../../lib/firebase';
import { uploadMediaToFolder, type UploadFolder } from '../../lib/siteDb';

interface MediaFieldProps {
  label: string;
  folder: UploadFolder;
  value: string;
  mediaType?: 'image' | 'video';
  storagePath?: string;
  allowVideo?: boolean;
  onChange: (next: { mediaUrl: string; storagePath?: string; mediaType: 'image' | 'video' }) => void;
}

export function MediaField({
  label,
  folder,
  value,
  mediaType = 'image',
  allowVideo = false,
  onChange,
}: MediaFieldProps) {
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [progress, setProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const res = await uploadMediaToFolder(folder, file, (pct) => setProgress(pct));
      onChange(res);
    } catch (err) {
      setError(formatFirebaseError(err, "l'envoi du média"));
    } finally {
      setUploading(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#08617a]">{label}</span>
        <div className="inline-flex rounded-lg bg-[#f1f9fa] p-0.5 ring-1 ring-[#23aad1]/20">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'upload' ? 'bg-[#08617a] text-white' : 'text-slate-600'
            }`}
          >
            <Upload className="h-3 w-3" />
            Fichier
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'url' ? 'bg-[#08617a] text-white' : 'text-slate-600'
            }`}
          >
            <LinkIcon className="h-3 w-3" />
            Lien
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={
              allowVideo
                ? 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'
                : 'image/jpeg,image/png,image/webp,image/gif'
            }
            onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
            className="block w-full cursor-pointer rounded-xl border border-dashed border-[#23aad1]/45 bg-[#f1f9fa] px-3 py-2.5 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#08617a] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-[#064c61]"
          />
          {uploading && (
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-[#08617a]">
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Envoi...
                </span>
                <span className="tabular-nums">{progress ?? 0}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="ne-spectrum-bar h-full transition-all"
                  style={{ width: `${progress ?? 0}%` }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) =>
            onChange({
              mediaUrl: e.target.value,
              storagePath: undefined,
              mediaType,
            })
          }
          placeholder="https://... ou /assets/..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
        />
      )}

      {error && (
        <p className="rounded-lg bg-[#f73e4e]/10 px-3 py-2 text-xs font-semibold text-[#b32231]">
          {error}
        </p>
      )}

      {value && (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
          <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[#042a38]">
            {mediaType === 'video' ? (
              <video
                src={value}
                className="h-full w-full object-cover"
                controls
                muted
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={value}
                alt="Aperçu"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
          </div>
          <span className="min-w-0 flex-1 truncate text-[11px] text-slate-500">{value}</span>
          <button
            type="button"
            onClick={() => onChange({ mediaUrl: '', storagePath: undefined, mediaType })}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-[#b32231]"
            aria-label="Retirer le média"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 transition-colors hover:bg-[#f1f9fa]/60">
      <div>
        <span className="block text-sm font-bold text-[#0f2e3a]">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-[#26a68d]' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

interface ConfirmDeleteProps {
  isConfirming: boolean;
  isDeleting: boolean;
  onRequest: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteButton({
  isConfirming,
  isDeleting,
  onRequest,
  onConfirm,
  onCancel,
}: ConfirmDeleteProps) {
  if (isConfirming) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isDeleting}
          onClick={onConfirm}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#f73e4e] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#d62839] disabled:opacity-60"
        >
          {isDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
          Confirmer
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={onCancel}
          className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          Annuler
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onRequest}
      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#f73e4e]/35 px-2.5 py-1 text-xs font-bold text-[#b32231] transition-colors hover:bg-[#f73e4e] hover:text-white"
    >
      <Trash2 className="h-3.5 w-3.5" />
      <span>Supprimer</span>
    </button>
  );
}
