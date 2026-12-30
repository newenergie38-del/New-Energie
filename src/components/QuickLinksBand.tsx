import { FileText, MessageCircle, PhoneCall, Sun } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

export default function QuickLinksBand() {
  const { settings, whatsappHref, buildWaUrl, onWhatsAppClick, onPhoneClick } = useSiteData();

  if (!settings.showQuickLinksSection) return null;

  const links = [
    {
      id: 'devis',
      label: 'Devis',
      sublabel: 'Étude rapide sur WhatsApp',
      href: buildWaUrl(`Bonjour ${settings.brandName}, je souhaite demander un devis.`),
      external: true,
      icon: FileText,
      onClick: onWhatsAppClick,
    },
    {
      id: 'services',
      label: 'Services',
      sublabel: 'Solaire & électricité',
      href: '#services',
      external: false,
      icon: Sun,
      onClick: undefined,
    },
    {
      id: 'appeler',
      label: 'Appeler',
      sublabel: settings.phoneDisplay,
      href: settings.phoneHref,
      external: false,
      icon: PhoneCall,
      onClick: onPhoneClick,
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      sublabel: settings.whatsappDisplay,
      href: whatsappHref,
      external: true,
      icon: MessageCircle,
      onClick: onWhatsAppClick,
    },
  ];

  return (
    <section
      aria-labelledby="quick-links-title"
      className="relative z-10 border-t-4 border-[#f9cc3e] bg-gradient-to-r from-[#ef6122] via-[#f47521] to-[#fe8e24] py-16 text-white sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <h2
            id="quick-links-title"
            className="text-[clamp(1.65rem,2.8vw,2.25rem)] font-extrabold tracking-tight text-white"
          >
            Liens directs
          </h2>
          <div className="mx-auto mt-3.5 h-1 w-16 rounded-full bg-[#f9cc3e]" aria-hidden="true" />
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                onClick={item.onClick}
                className="group flex flex-col items-center rounded-2xl bg-white/15 px-4 py-7 text-center ring-1 ring-white/30 transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:text-[#08617a] hover:shadow-lg sm:px-6 sm:py-8"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#ef6122] shadow-sm transition-colors duration-200 group-hover:bg-[#08617a] group-hover:text-white">
                  <Icon className="h-7 w-7" />
                </span>
                <span className="mt-4 text-base font-extrabold sm:text-lg">{item.label}</span>
                <span className="mt-1 text-xs font-medium text-white/95 transition-colors group-hover:text-slate-600 sm:text-sm">
                  {item.sublabel}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
