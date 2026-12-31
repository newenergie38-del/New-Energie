import { Mail, MapPin, MessageCircle, PhoneCall } from 'lucide-react';
import { CONTACT, NAV_ITEMS } from '../data/content';
import { useSiteData } from '../context/SiteDataContext';
import LeadFormSection from './LeadFormSection';

interface ContactAndFooterProps {
  onNavigateAdmin?: () => void;
}

export default function ContactAndFooter({ onNavigateAdmin }: ContactAndFooterProps) {
  const { settings, services, whatsappHref, onWhatsAppClick, onPhoneClick } = useSiteData();

  return (
    <div className="relative z-10">
      <section id="contact" className="scroll-mt-[72px] bg-white py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-tight tracking-tight text-[#08617a]">
            Parlons de votre projet
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Panneaux solaires, lampes et lampadaires solaires, chauffe-eau instantané ou
            électricité du bâtiment : contactez-nous directement.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onWhatsAppClick}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#ef6122] px-8 py-3.5 text-base font-bold text-white shadow-[0_8px_22px_rgba(239,97,34,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#d44d12] sm:w-auto"
            >
              <MessageCircle className="h-5 w-5" />
              <span>Contacter New Énergie</span>
            </a>

            <a
              href={settings.phoneHref}
              onClick={onPhoneClick}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#08617a] bg-white px-8 py-3.5 text-base font-bold text-[#08617a] transition-colors duration-200 hover:bg-[#08617a] hover:text-white sm:w-auto"
            >
              <PhoneCall className="h-5 w-5" />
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
              <p className="mt-4 text-sm leading-relaxed text-white/80">
                {settings.footerDescription}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wider text-white uppercase">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="text-white/80 transition-colors hover:text-[#f9cc3e]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wider text-white uppercase">
                Nos services
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {services
                  .filter((s) => s.active)
                  .map((service) => (
                    <li key={service.id}>
                      <a
                        href="#services"
                        className="text-white/80 transition-colors hover:text-[#f9cc3e]"
                      >
                        {service.title}
                      </a>
                    </li>
                  ))}
                <li>
                  <a
                    href="#boutique"
                    className="text-white/80 transition-colors hover:text-[#f9cc3e]"
                  >
                    Boutique
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold tracking-wider text-white uppercase">
                Contact
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="flex items-start gap-2.5 text-white/80 transition-colors hover:text-[#f9cc3e]"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#55ca90]" />
                    <span className="tabular-nums">{settings.whatsappDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={settings.phoneHref}
                    onClick={onPhoneClick}
                    className="flex items-start gap-2.5 text-white/80 transition-colors hover:text-[#f9cc3e]"
                  >
                    <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#fe8e24]" />
                    <span className="tabular-nums">{settings.phoneDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    className="flex items-start gap-2.5 text-white/80 transition-colors hover:text-[#f9cc3e]"
                  >
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#23aad1]" />
                    <span className="break-all">{settings.email}</span>
                  </a>
                </li>
                <li className="flex items-start gap-2.5 text-white/80">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f9cc3e]" />
                  <span>{settings.country}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/15 bg-[#283339]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-white/75 sm:flex-row sm:px-6 lg:px-8">
            <p>
              © {new Date().getFullYear()} {settings.brandName}. Tous droits réservés.
            </p>
            <div className="flex items-center gap-4">
              <p>Solaire et électricité — {settings.country}</p>
              <a
                href="/admin"
                onClick={(e) => {
                  if (onNavigateAdmin) {
                    e.preventDefault();
                    onNavigateAdmin();
                  }
                }}
                className="text-white/75 transition-colors hover:text-[#f9cc3e]"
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
