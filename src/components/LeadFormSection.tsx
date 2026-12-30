import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { submitLead } from '../lib/siteDb';

export default function LeadFormSection() {
  const { settings, services } = useSiteData();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState('Panneaux solaires');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!settings.showContactForm) return null;

  const serviceOptions = [
    ...services.map((s) => s.title),
    'Lampe solaire',
    'Lampadaire solaire',
    'Chauffe-eau instantané',
    'Autre demande',
  ].filter((v, i, arr) => arr.indexOf(v) === i);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    setSubmitting(true);

    try {
      await submitLead({ name, phone, email, serviceType, message });
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'envoyer votre demande pour le moment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-12 max-w-2xl rounded-2xl border border-[#23aad1]/25 bg-[#f1f9fa] p-6 text-left shadow-sm sm:p-8">
      <h3 className="text-center text-xl font-extrabold text-[#08617a]">
        Envoyer une demande de devis
      </h3>
      <p className="mt-1.5 text-center text-sm text-slate-600">
        Laissez vos coordonnées, notre équipe vous recontacte rapidement.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-name" className="block text-xs font-bold text-[#08617a]">
              Nom complet
            </label>
            <input
              id="lead-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Votre nom"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
            />
          </div>
          <div>
            <label htmlFor="lead-phone" className="block text-xs font-bold text-[#08617a]">
              Téléphone / WhatsApp
            </label>
            <input
              id="lead-phone"
              type="tel"
              required
              minLength={6}
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex. 07 00 00 00 00"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-email" className="block text-xs font-bold text-[#08617a]">
              E-mail <span className="font-normal text-slate-400">(optionnel)</span>
            </label>
            <input
              id="lead-email"
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
            />
          </div>
          <div>
            <label htmlFor="lead-service" className="block text-xs font-bold text-[#08617a]">
              Besoin
            </label>
            <select
              id="lead-service"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
            >
              {serviceOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="lead-message" className="block text-xs font-bold text-[#08617a]">
            Message / Détails du projet
          </label>
          <textarea
            id="lead-message"
            rows={3}
            required
            minLength={2}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Précisez votre ville et votre besoin..."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm leading-relaxed text-[#0f2e3a] focus:border-[#08617a] focus:outline-none focus:ring-2 focus:ring-[#23aad1]/30"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-[#f73e4e]/10 px-4 py-2.5 text-xs font-semibold text-[#b32231]"
          >
            {error}
          </p>
        )}

        {sent && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-[#26a68d]/15 px-4 py-2.5 text-xs font-semibold text-[#12685a]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Merci ! Votre demande a bien été enregistrée.</span>
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#d44d12] disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span>{submitting ? 'Envoi en cours...' : 'Envoyer ma demande'}</span>
        </button>
      </form>
    </div>
  );
}
