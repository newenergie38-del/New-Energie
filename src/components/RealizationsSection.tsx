import { Camera } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

export default function RealizationsSection() {
  const { settings, realizations } = useSiteData();
  const visible = realizations.filter((r) => r.active);

  if (!settings.showRealizationsSection || visible.length === 0) return null;

  return (
    <section
      id="realisations"
      className="relative z-10 scroll-mt-[72px] bg-[#f1f9fa] py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-tight tracking-tight text-[#08617a]">
            Nos réalisations
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Un aperçu de nos projets et installations en {settings.country}.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {visible.map((slot) => (
            <div key={slot.id} className="group flex flex-col">
              <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#23aad1]/40 bg-white px-6 text-center shadow-sm transition-colors duration-200 group-hover:border-[#08617a]/50">
                {slot.imageUrl ? (
                  <img
                    src={slot.imageUrl}
                    alt={slot.title}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1f9fa] text-[#08617a]">
                      <Camera className="h-7 w-7" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-[#08617a]">Photo à venir</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Espace réservé aux réalisations
                    </p>
                  </>
                )}
              </div>

              <div className="mt-4 text-center">
                <p className="text-xs font-bold tracking-wider text-[#26a68d] uppercase">
                  {slot.category}
                </p>
                <h3 className="mt-1 text-base font-bold text-[#08617a]">{slot.title}</h3>
                {slot.description && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {slot.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
