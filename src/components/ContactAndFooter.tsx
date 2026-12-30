import { Mail, MapPin, MessageCircle, PhoneCall } from 'lucide-react';
import { CONTACT, NAV_ITEMS } from '../data/content';
import { useSiteData } from '../context/SiteDataContext';
import LeadFormSection from './LeadFormSection';

interface ContactAndFooterProps {
  onNavigateAdmin?: () => void;
}

export default function ContactAndFooter({ onNavigateAdmin }: ContactAndFooterProps) {
  const { settings, services, whatsappHref, buildWaUrl, onWhatsAppClick, onPhoneClick } =
    useSiteData();

  return (
    <div className="relative z-10">
      <section id="contact" className="scroll-mt-[72px] bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="section-heading">Parlons de votre projet</h2>
          <div className="section-underline mt-4" aria-hidden="true" />
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Panneaux solaires, lampes et lampadaires solaires, chauffe-eau instantané ou électricité
            du bâtiment : notre équipe vous répond directement.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={buildWaUrl(
                `Bonjour ${settings.brandName}, je souhaite discuter de mon projet solaire ou électrique.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onWhatsAppClick}
              className="inline-flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-[#08617a] px-10 py-4 text-base font-extrabold text-white shadow-[0_12px_32px_rgba(8,97,122,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#064c61] sm:w-auto sm:text-lg"
            >
              <MessageCircle className="h-6 w-6 text-[#f9cc3e]" />
              <span>Contacter {settings.brandName}</span>
            </a>

            <a
              href={settings.phoneHref}
              onClick={onPhoneClick}
              className="inline-flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#08617a] bg-white px-8 py-4 text-base font-bold text-[#08617a] transition-colors duration-200 hover:bg-[#f1f9fa] sm:w-auto"
            >
              <PhoneCall className="h-5 w-5 text-[#ef6122]" />
              <span className="tabular-nums">{settings.phoneDisplay}</span>
            </a>
          </div>

          <LeadFormSection />
        </div>
      </section>

      <div className="ne-spectrum-bar h-1 w-full" aria-hidden="true" />

      <footer className="bg-[#36444b] text-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <a href="#accueil" className="inline-flex items-center gap-3">
                <span className="flex h-12 shrink-0 items-center justify-center rounded-none bg-white px-2 py-1 shadow-sm">
                  <img
                    src={CONTACT.logoPath}
                    alt={`Logo ${settings.brandName}`}
                    className="h-full w-auto rounded-none object-contain"
                    referrerPolicy="no-referrer"
                  />
                </span>
                <span className="text-lg font-extrabold tracking-tight text-white">
                  {settings.brandName}
                </span>
              </a>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {settings.footerDescription}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wide text-white">Navigation</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="text-slate-300 transition-colors hover:text-[#f9cc3e]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wide text-white">Nos services</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {services
                  .filter((s) => s.active)
                  .map((service) => (
                    <li key={service.id}>
                      <a
                        href="#services"
                        className="text-slate-300 transition-colors hover:text-[#f9cc3e]"
                      >
                        {service.title}
                      </a>
                    </li>
                  ))}
                <li>
                  <a
                    href="#boutique"
                    className="text-slate-300 transition-colors hover:text-[#f9cc3e]"
                  >
                    Boutique
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wide text-white">Contact</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="flex items-start gap-2.5 text-slate-300 transition-colors hover:text-[#f9cc3e]"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#55ca90]" />
                    <span className="tabular-nums">WhatsApp : {settings.whatsappDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={settings.phoneHref}
                    onClick={onPhoneClick}
                    className="flex items-start gap-2.5 text-slate-300 transition-colors hover:text-[#f9cc3e]"
                  >
                    <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#fe8e24]" />
                    <span className="tabular-nums">Tél. : {settings.phoneDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    className="flex items-start gap-2.5 text-slate-300 transition-colors hover:text-[#f9cc3e]"
                  >
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#23aad1]" />
                    <span className="break-all">{settings.email}</span>
                  </a>
                </li>
                <li className="flex items-start gap-2.5 text-slate-300">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f9cc3e]" />
                  <span>{settings.country}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#283339]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-slate-300 sm:flex-row sm:px-6 lg:px-8">
            <p>
              © {new Date().getFullYear()} {settings.brandName}. Tous droits réservés.
            </p>
            <div className="flex items-center gap-4">
              <p>Solaire et électricité — {settings.country}</p>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <a
                href="/admin"
                onClick={(e) => {
                  if (onNavigateAdmin) {
                    e.preventDefault();
                    onNavigateAdmin();
                  }
                }}
                className="text-slate-300/90 transition-colors hover:text-[#f9cc3e]"
              >
                Administration
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
