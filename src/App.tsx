/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MessageCircle, Wrench } from 'lucide-react';
import ErrorBoundary from './components/ErrorBoundary';
import { SiteDataProvider, useSiteData } from './context/SiteDataContext';
import Navbar from './components/Navbar';
import VideoScrollHero from './components/VideoScrollHero';
import PromotionsSection from './components/PromotionsSection';
import ServicesSection from './components/ServicesSection';
import ShopSection from './components/ShopSection';
import RealizationsSection from './components/RealizationsSection';
import QuickLinksBand from './components/QuickLinksBand';
import ContactAndFooter from './components/ContactAndFooter';
import CustomSectionsRenderer from './components/CustomSectionsRenderer';
import SmoothCursor from './components/SmoothCursor';
import { CONTACT } from './data/content';
import AdminPage from './pages/AdminPage';

function isAdminRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

function PublicSite({ onNavigateAdmin }: { onNavigateAdmin: () => void }) {
  const { settings, whatsappHref, onWhatsAppClick } = useSiteData();

  if (settings.maintenanceMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#042a38] px-6 text-center text-white">
        <div className="bg-white px-4 py-3 shadow-md">
          <img
            src={CONTACT.logoPath}
            alt={`Logo ${settings.brandName}`}
            className="h-14 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9cc3e]/20 text-[#f9cc3e]">
          <Wrench className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">Site en maintenance</h1>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-white/85">
          {settings.maintenanceMessage}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsAppClick}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#d44d12]"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Nous écrire sur WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white/90 hover:bg-white/10"
          >
            Accès administrateur
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0f2e3a]">
      <Navbar />

      <main>
        <VideoScrollHero />
        <PromotionsSection />
        <CustomSectionsRenderer placement="after_hero" />

        <ServicesSection />
        <CustomSectionsRenderer placement="after_services" />

        <ShopSection />
        <CustomSectionsRenderer placement="after_shop" />

        <RealizationsSection />
        <CustomSectionsRenderer placement="after_realizations" />

        <QuickLinksBand />
        <CustomSectionsRenderer placement="before_contact" />
      </main>

      <ContactAndFooter onNavigateAdmin={onNavigateAdmin} />

      {settings.showFloatingWhatsApp && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onWhatsAppClick}
          aria-label="Contacter New Énergie sur WhatsApp"
          className="fixed right-5 bottom-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#26a68d] text-white shadow-[0_8px_24px_rgba(4,42,56,0.35)] transition-transform duration-200 hover:scale-105 hover:bg-[#1e8c76]"
        >
          <MessageCircle className="h-7 w-7" />
        </a>
      )}
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  if (isAdminRoute(pathname)) {
    return (
      <ErrorBoundary>
        <SmoothCursor />
        <AdminPage onNavigateHome={() => navigate('/')} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <SmoothCursor />
      <SiteDataProvider>
        <PublicSite onNavigateAdmin={() => navigate('/admin')} />
      </SiteDataProvider>
    </ErrorBoundary>
  );
}
