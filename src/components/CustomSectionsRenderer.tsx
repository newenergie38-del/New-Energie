import { ArrowUpRight } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { SectionPlacement } from '../lib/siteDb';

interface CustomSectionsRendererProps {
  placement: SectionPlacement;
}

function isExternalHref(url: string): boolean {
  return url.startsWith('https://');
}

export default function CustomSectionsRenderer({ placement }: CustomSectionsRendererProps) {
  const { customSections, onWhatsAppClick, onPhoneClick } = useSiteData();
  const sections = customSections.filter((s) => s.active && s.placement === placement);

  if (sections.length === 0) return null;

  const handleCtaClick = (url?: string) => {
    if (!url) return;
    if (url.includes('wa.me')) onWhatsAppClick();
    if (url.startsWith('tel:')) onPhoneClick();
  };

  return (
    <>
      {sections.map((section) => {
        if (section.sectionType === 'banner') {
          return (
            <section
              key={section.id}
              className="relative z-10 border-y border-[#f9cc3e]/40 bg-[#08617a] py-14 text-white"
            >
              <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 lg:flex-row lg:px-8 lg:text-left">
                <div className="max-w-2xl">
                  <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {section.title}
                  </h2>
                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-white/90 sm:text-base">
                    {section.body}
                  </p>
                </div>
                {section.ctaLabel && section.ctaUrl && (
                  <a
                    href={section.ctaUrl}
                    target={isExternalHref(section.ctaUrl) ? '_blank' : undefined}
                    rel={isExternalHref(section.ctaUrl) ? 'noopener noreferrer' : undefined}
                    onClick={() => handleCtaClick(section.ctaUrl)}
                    className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-[#ef6122] px-7 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#d44d12]"
                  >
                    <span>{section.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            </section>
          );
        }

        if (section.sectionType === 'cta') {
          return (
            <section key={section.id} className="relative z-10 bg-[#f1f9fa] py-16 sm:py-20">
              <div className="mx-auto max-w-4xl rounded-2xl border border-[#23aad1]/25 bg-white p-8 text-center shadow-sm sm:p-12">
                <h2 className="section-heading">{section.title}</h2>
                <div className="section-underline mt-4" aria-hidden="true" />
                <p className="mx-auto mt-5 max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-600">
                  {section.body}
                </p>
                {section.ctaLabel && section.ctaUrl && (
                  <a
                    href={section.ctaUrl}
                    target={isExternalHref(section.ctaUrl) ? '_blank' : undefined}
                    rel={isExternalHref(section.ctaUrl) ? 'noopener noreferrer' : undefined}
                    onClick={() => handleCtaClick(section.ctaUrl)}
                    className="mt-8 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-[#ef6122] px-8 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#d44d12]"
                  >
                    <span>{section.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            </section>
          );
        }

        if (section.sectionType === 'media' && section.mediaUrl) {
          return (
            <section key={section.id} className="relative z-10 bg-white py-16 sm:py-20">
              <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
                <div className="overflow-hidden rounded-2xl border border-[#23aad1]/20 bg-[#042a38] shadow-md">
                  {section.mediaType === 'video' ? (
                    <video
                      src={section.mediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <img
                      src={section.mediaUrl}
                      alt={section.title}
                      className="aspect-[16/10] w-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#08617a] sm:text-3xl">
                    {section.title}
                  </h2>
                  <div className="ne-spectrum-bar mt-4 h-1 w-16 rounded-full" aria-hidden="true" />
                  <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-slate-600">
                    {section.body}
                  </p>
                  {section.ctaLabel && section.ctaUrl && (
                    <a
                      href={section.ctaUrl}
                      target={isExternalHref(section.ctaUrl) ? '_blank' : undefined}
                      rel={isExternalHref(section.ctaUrl) ? 'noopener noreferrer' : undefined}
                      onClick={() => handleCtaClick(section.ctaUrl)}
                      className="mt-7 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#ef6122] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d44d12]"
                    >
                      <span>{section.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </section>
          );
        }

        // Default text section
        return (
          <section key={section.id} className="relative z-10 bg-white py-16 sm:py-20">
            <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
              <h2 className="section-heading">{section.title}</h2>
              <div className="section-underline mt-4" aria-hidden="true" />
              <p className="mx-auto mt-5 max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-600">
                {section.body}
              </p>
              {section.ctaLabel && section.ctaUrl && (
                <a
                  href={section.ctaUrl}
                  target={isExternalHref(section.ctaUrl) ? '_blank' : undefined}
                  rel={isExternalHref(section.ctaUrl) ? 'noopener noreferrer' : undefined}
                  onClick={() => handleCtaClick(section.ctaUrl)}
                  className="mt-7 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#08617a] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#064c61]"
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
