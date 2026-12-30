import { useState } from 'react';
import { Inbox, Mail, MessageCircle, PhoneCall } from 'lucide-react';
import { formatFirebaseError } from '../../lib/firebase';
import { deleteLead, updateLeadStatus, type LeadRecord, type LeadStatus } from '../../lib/siteDb';
import { ConfirmDeleteButton } from './AdminShared';

interface AdminLeadsTabProps {
  leads: LeadRecord[];
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<LeadStatus, string> = {
  nouveau: 'Nouveau',
  en_cours: 'En cours',
  traite: 'Traité',
};

const STATUS_COLORS: Record<LeadStatus, string> = {
  nouveau: 'text-[#b32231]',
  en_cours: 'text-[#d46008]',
  traite: 'text-[#188c77]',
};

export default function AdminLeadsTab({ leads, onRefresh }: AdminLeadsTabProps) {
  const [filter, setFilter] = useState<'all' | LeadStatus>('all');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = filter === 'all' ? leads : leads.filter((l) => l.status === filter);

  const handleStatusChange = async (id: string, status: LeadStatus) => {
    setError(null);
    try {
      await updateLeadStatus(id, status);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la mise à jour du statut'));
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      await deleteLead(id);
      setConfirmId(null);
      await onRefresh();
    } catch (err) {
      setError(formatFirebaseError(err, 'la suppression de cette demande'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#08617a]">Demandes & Devis</h2>
          <p className="text-xs text-slate-500">
            Messages envoyés depuis le formulaire de la page d&apos;accueil (visibles uniquement par
            l&apos;administrateur)
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-[#23aad1]/20">
          {(['all', 'nouveau', 'en_cours', 'traite'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                filter === st
                  ? 'bg-[#08617a] text-white'
                  : 'text-slate-600 hover:bg-[#f1f9fa]'
              }`}
            >
              {st === 'all' ? 'Tous' : STATUS_LABELS[st]}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-[#f73e4e]/10 px-4 py-2.5 text-xs font-semibold text-[#b32231]">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#23aad1]/35 bg-white p-8 text-center">
          <Inbox className="h-9 w-9 text-[#23aad1]" />
          <p className="mt-3 text-sm font-bold text-[#08617a]">Aucune demande dans cette vue</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((lead) => {
            const digits = lead.phone.replace(/\D/g, '');
            const waUrl = digits.length >= 6 ? `https://wa.me/${digits}` : null;
            return (
              <article
                key={lead.id}
                className="rounded-2xl border border-[#23aad1]/20 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className={STATUS_COLORS[lead.status]}>
                        {STATUS_LABELS[lead.status]}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-[#08617a]">{lead.serviceType}</span>
                      {lead.createdAt && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500">
                            {new Intl.DateTimeFormat('fr-FR', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            }).format(lead.createdAt)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-[#0f2e3a]">{lead.name}</h3>
                  </div>

                  <select
                    value={lead.status}
                    onChange={(e) => void handleStatusChange(lead.id, e.target.value as LeadStatus)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-[#08617a]"
                    aria-label="Changer le statut"
                  >
                    <option value="nouveau">Nouveau</option>
                    <option value="en_cours">En cours</option>
                    <option value="traite">Traité</option>
                  </select>
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {lead.message}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <a
                      href={`tel:${lead.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 text-[#08617a] hover:underline"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-[#ef6122]" />
                      {lead.phone}
                    </a>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#188c77] hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    {lead.email && (
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex items-center gap-1 text-slate-600 hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#23aad1]" />
                        {lead.email}
                      </a>
                    )}
                  </div>

                  <ConfirmDeleteButton
                    isConfirming={confirmId === lead.id}
                    isDeleting={deletingId === lead.id}
                    onRequest={() => setConfirmId(lead.id)}
                    onConfirm={() => void handleDelete(lead.id)}
                    onCancel={() => setConfirmId(null)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
