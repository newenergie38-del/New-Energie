import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_HERO_SEQUENCES,
  DEFAULT_PRODUCTS,
  DEFAULT_REALIZATIONS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  loadPublicSiteData,
  trackPhoneClick,
  trackVisitOnce,
  trackWhatsAppClick,
  type PublicSitePayload,
} from '../lib/siteDb';

interface SiteDataContextValue extends PublicSitePayload {
  loaded: boolean;
  whatsappHref: string;
  buildWaUrl: (message?: string) => string;
  onWhatsAppClick: () => void;
  onPhoneClick: () => void;
}

const initialPayload: PublicSitePayload = {
  settings: DEFAULT_SITE_SETTINGS,
  services: DEFAULT_SERVICES,
  products: DEFAULT_PRODUCTS,
  realizations: DEFAULT_REALIZATIONS,
  heroSequences: DEFAULT_HERO_SEQUENCES,
  promotions: [],
  customSections: [],
};

const SiteDataContext = createContext<SiteDataContextValue>({
  ...initialPayload,
  loaded: false,
  whatsappHref: `https://wa.me/${DEFAULT_SITE_SETTINGS.whatsappDigits}`,
  buildWaUrl: (msg) =>
    msg
      ? `https://wa.me/${DEFAULT_SITE_SETTINGS.whatsappDigits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/${DEFAULT_SITE_SETTINGS.whatsappDigits}`,
  onWhatsAppClick: () => {},
  onPhoneClick: () => {},
});

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PublicSitePayload>(initialPayload);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    loadPublicSiteData()
      .then((payload) => {
        if (mounted) {
          setData(payload);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setLoaded(true);
        }
      })
      .finally(() => {
        if (mounted) {
          trackVisitOnce();
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<SiteDataContextValue>(() => {
    const whatsappHref = `https://wa.me/${data.settings.whatsappDigits}`;
    return {
      ...data,
      loaded,
      whatsappHref,
      buildWaUrl: (message?: string) =>
        message ? `${whatsappHref}?text=${encodeURIComponent(message)}` : whatsappHref,
      onWhatsAppClick: trackWhatsAppClick,
      onPhoneClick: trackPhoneClick,
    };
  }, [data, loaded]);

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData(): SiteDataContextValue {
  return useContext(SiteDataContext);
}
