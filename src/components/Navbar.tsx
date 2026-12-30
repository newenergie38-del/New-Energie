import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { CONTACT, NAV_ITEMS } from '../data/content';
import { useSiteData } from '../context/SiteDataContext';

export default function Navbar() {
  const { settings, buildWaUrl, onWhatsAppClick } = useSiteData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#accueil');

  useEffect(() => {
    const sectionIds = NAV_ITEMS.map((item) => item.href.replace('#', ''));

    const onScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current = '#accueil';

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = `#${id}`;
        }
      }
      setActiveHref(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#08617a] text-white shadow-[0_3px_18px_rgba(4,42,56,0.3)]">
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-[#f9cc3e] px-4 py-1.5 text-center text-xs font-bold text-[#0f2e3a]">
          {settings.announcementText}
        </div>
      )}

      <div className="flex h-16 w-full items-center justify-between pr-4 sm:h-[72px] sm:pr-6 lg:pr-8">
        {/* Zone 1: Full-height unrounded logo flush to left, top, and bottom + Wordmark */}
        <a
          href="#accueil"
          className="flex h-full shrink-0 items-center gap-3.5 whitespace-nowrap sm:gap-4 focus-visible:outline-[#f9cc3e]"
          aria-label={`${settings.brandName} — Retour à l'accueil`}
        >
          <span className="flex h-full shrink-0 items-center justify-center overflow-hidden rounded-none bg-white px-2.5 py-1.5 sm:px-3">
            <img
              src={CONTACT.logoPath}
              alt={`Logo ${settings.brandName}`}
              className="h-full w-auto max-h-full rounded-none object-contain"
              referrerPolicy="no-referrer"
            />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
            {settings.brandName}
          </span>
        </a>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-6 md:flex lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-semibold transition-colors duration-200 ${
                  isActive ? 'text-[#f9cc3e]' : 'text-white/92 hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#f9cc3e] transition-transform duration-200 origin-center ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + Mobile toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <a
            href={buildWaUrl(
              `Bonjour ${settings.brandName}, je souhaite demander un devis pour mon projet.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsAppClick}
            className="hidden shrink-0 whitespace-nowrap rounded-lg bg-[#ef6122] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#d44d12] md:inline-flex md:items-center md:justify-center"
          >
            Demander un devis
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 md:hidden"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Signature logo gradient hairline */}
      <div className="ne-spectrum-bar h-[3px] w-full" aria-hidden="true" />

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Menu mobile"
          className="border-t border-white/15 bg-[#064c61] px-4 pb-5 pt-3 shadow-xl md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={handleLinkClick}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/15 text-[#f9cc3e]'
                      : 'text-white/95 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href={buildWaUrl(
                `Bonjour ${settings.brandName}, je souhaite demander un devis pour mon projet.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onWhatsAppClick();
                handleLinkClick();
              }}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#ef6122] px-4 text-sm font-bold text-white transition-colors hover:bg-[#d44d12]"
            >
              Demander un devis
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
