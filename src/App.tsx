/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Navbar from './components/Navbar';
import VideoScrollHero from './components/VideoScrollHero';
import ServicesSection from './components/ServicesSection';
import ShopSection from './components/ShopSection';
import RealizationsSection from './components/RealizationsSection';
import QuickLinksBand from './components/QuickLinksBand';
import ContactAndFooter from './components/ContactAndFooter';

export default function App() {
  return (
    <div className="min-h-screen bg-white text-[#0f2e3a]">
      {/* 1. Barre de menu bleue fixe */}
      <Navbar />

      <main>
        {/* 2. Grande zone vidéo avec cinq séquences synchronisées au défilement */}
        <VideoScrollHero />

        {/* 3. Nos services */}
        <ServicesSection />

        {/* 4. Notre boutique */}
        <ShopSection />

        {/* 5. Nos réalisations */}
        <RealizationsSection />

        {/* 6. Liens directs (bande orange) */}
        <QuickLinksBand />
      </main>

      {/* 7. Grand bouton de contact et pied de page gris en colonnes */}
      <ContactAndFooter />
    </div>
  );
}
