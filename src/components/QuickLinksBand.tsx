import { FileText, MessageCircle, PhoneCall, Sun } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

export default function QuickLinksBand() {
  const { settings, whatsappHref, buildWaUrl, onWhatsAppClick, onPhoneClick } = useSiteData();

  if (!settings.showQuickLinksSection) return null;

  const links = [
    {
      id: 'devis',
      label: 'Devis',
      href: buildWaUrl(`Bonjour ${settings.brandName}, je souhaite demander un devis.`),
      external: true,
      icon: FileText,
      iconBg: 'bg-[#ef6122]/12 text-[#ef6122]',
      hoverBorder: 'hover:border-[#ef6122]/50',
      onClick: onWhatsAppClick,
    },
    {
      id: 'services',
      label: 'Services',
      href: '#services',
      external: false,
      icon: Sun,
      iconBg: 'bg-[#f9cc3e]/25 text-[#9c6f00]',
      hoverBorder: 'hover:border-[#f9cc3e]',
      onClick: undefined,
    },
    {
      id: 'appeler',
      label: 'Appeler',
      href: settings.phoneHref,
      external: false,
      icon: PhoneCall,
      iconBg: 'bg-[#23aad1]/15 text-[#08617a]',
      hoverBorder: 'hover:border-[#23aad1]',
      onClick: onPhoneClick,
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: whatsappHref,
      external: true,
      icon: MessageCircle,
      iconBg: 'bg-[#26a68d]/15 text-[#188c77]',
      hoverBorder: 'hover:border-[#26a68d]',
      onClick: onWhatsAppClick,
    },
  ];

  return (
    <section
      aria-labelledby="quick-links-title"
      className="relative z-10 border-t-4 border-[#f9cc3e] bg-[#eef7f8] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="quick-links-title"
            className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-extrabold tracking-tight text-[#08617a]"
          >
            Liens directs
          </h2>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                onClick={item.onClick}
                className={`group flex flex-col items-center justify-center rounded-2xl border border-[#23aad1]/20 bg-white px-5 py-7 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${item.hoverBorder}`}
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${item.iconBg}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span className="mt-4 text-sm font-extrabold text-[#08617a] sm:text-base">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
