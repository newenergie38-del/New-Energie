import { Camera } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

export default function RealizationsSection() {
  const { settings, realizations, buildWaUrl, onWhatsAppClick } = useSiteData();
  const visible = realizations.filter((r) => r.active);

  if (!settings.showRealizationsSection || visible.length === 0) return null;

  return (
    <section
      id="realisations"
      className="relative z-10 scroll-mt-[72px] bg-white py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-heading">Nos réalisations</h2>
          <div className="section-underline mt-4" aria-hidden="true" />
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            Découvrez nos installations et projets réalisés en {settings.country}.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {visible.map((slot) => (
            <a
              key={slot.id}
              href={buildWaUrl(
                `Bonjour ${settings.brandName}, je souhaite échanger sur un projet de type « ${slot.title} ».`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onWhatsAppClick}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#23aad1]/20 bg-white shadow-[0_4px_20px_rgba(8,97,122,0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-[#26a68d]/50 hover:shadow-[0_12px_28px_rgba(8,97,122,0.12)]"
            >
              {slot.imageUrl ? (
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#042a38]">
                  <img
                    src={slot.imageUrl}
                    alt={slot.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <div aria-hidden="true" className="ne-spectrum-bar absolute inset-x-0 bottom-0 h-1" />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center border-b border-dashed border-[#23aad1]/35 bg-[#f1f9fa] p-6 text-center transition-colors duration-200 group-hover:bg-[#e5f4f6]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#08617a] shadow-sm ring-1 ring-[#23aad1]/20 transition-colors duration-200 group-hover:bg-[#08617a] group-hover:text-white">
                    <Camera className="h-6 w-6" />
                  </div>
                  <span className="mt-4 text-sm font-bold text-[#08617a]">Photo à venir</span>
                  <span className="mt-1 text-xs font-medium text-slate-500">
                    Espace réservé aux réalisations
                  </span>
                </div>
              )}

              <div className="p-6 text-center">
                <p className="text-xs font-semibold text-[#188c77]">{slot.category}</p>
                <h3 className="mt-1 text-base font-bold text-[#0f2e3a] group-hover:text-[#08617a]">
                  {slot.title}
                </h3>
                {slot.description && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{slot.description}</p>
                )}
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
