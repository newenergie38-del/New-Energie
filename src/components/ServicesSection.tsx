import { ArrowUpRight } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

export default function ServicesSection() {
  const { settings, services, buildWaUrl, onWhatsAppClick } = useSiteData();
  const visibleServices = services.filter((s) => s.active);

  if (!settings.showServicesSection || visibleServices.length === 0) return null;

  return (
    <section
      id="services"
      className="relative z-10 scroll-mt-[72px] bg-white py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-heading">Nos services</h2>
          <div className="section-underline mt-4" aria-hidden="true" />
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            Des solutions claires et durables pour vos besoins en énergie solaire et en électricité
            en {settings.country}.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 items-stretch gap-8 md:grid-cols-3">
          {visibleServices.map((service) => (
            <article
              key={service.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#23aad1]/20 bg-white shadow-[0_6px_28px_rgba(8,97,122,0.07)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_36px_rgba(8,97,122,0.14)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#08617a]">
                <img
                  src={service.imageUrl}
                  alt={service.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                <div aria-hidden="true" className="ne-spectrum-bar absolute inset-x-0 bottom-0 h-1.5" />
              </div>

              <div className="flex flex-1 flex-col p-7">
                <h3 className="text-xl font-bold tracking-tight text-[#08617a]">{service.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  {service.description}
                </p>

                {service.highlights.length > 0 && (
                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-700">
                    {service.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-[#26a68d]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-7">
                  <a
                    href={buildWaUrl(
                      service.whatsappMessage ||
                        `Bonjour ${settings.brandName}, je souhaite un devis pour : ${service.title}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#d44d12]"
                  >
                    <span>{service.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
