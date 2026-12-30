import { Calendar, MessageCircle } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { formatFrenchDate } from '../lib/promotions';

export default function PromotionsSection() {
  const { settings, promotions, loaded, buildWaUrl, onWhatsAppClick } = useSiteData();

  if (!loaded || !settings.showPromotionsSection || promotions.length === 0) {
    return null;
  }

  return (
    <section
      id="promotions"
      className="relative z-10 scroll-mt-[72px] border-b border-[#23aad1]/20 bg-[#f1f9fa] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-heading">Promotions en cours</h2>
          <div className="section-underline mt-4" aria-hidden="true" />
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            Nos offres et actualités du moment, mises à jour directement par l&apos;équipe{' '}
            {settings.brandName}.
          </p>
        </div>

        <div
          className={`mt-14 grid items-stretch gap-8 ${
            promotions.length === 1
              ? 'mx-auto max-w-3xl grid-cols-1'
              : promotions.length === 2
              ? 'mx-auto max-w-5xl grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {promotions.map((promo) => (
            <article
              key={promo.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#23aad1]/25 bg-white shadow-[0_8px_30px_rgba(8,97,122,0.08)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#042a38]">
                {promo.mediaType === 'video' ? (
                  <video
                    src={promo.mediaUrl}
                    className="h-full w-full object-cover"
                    controls
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={promo.mediaUrl}
                    alt={promo.title || promo.description.slice(0, 80)}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                )}
                <div aria-hidden="true" className="ne-spectrum-bar absolute inset-x-0 bottom-0 h-1.5" />
              </div>

              <div className="flex flex-1 flex-col p-7">
                {promo.title && (
                  <h3 className="text-xl font-bold tracking-tight text-[#08617a]">{promo.title}</h3>
                )}

                <p
                  className={`${
                    promo.title ? 'mt-3' : ''
                  } whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]`}
                >
                  {promo.description}
                </p>

                <div className="mt-auto pt-6">
                  <div className="flex items-center gap-2 border-t border-slate-100 py-4 text-xs font-semibold text-[#188c77] sm:text-sm">
                    <Calendar className="h-4 w-4 shrink-0 text-[#ef6122]" />
                    <span>Valable jusqu&apos;au {formatFrenchDate(promo.endDate)}</span>
                  </div>

                  <a
                    href={buildWaUrl(
                      `Bonjour ${settings.brandName}, je suis intéressé par votre promotion : ${
                        promo.title || promo.description.slice(0, 100)
                      }`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#d44d12]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>Profiter sur WhatsApp</span>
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
