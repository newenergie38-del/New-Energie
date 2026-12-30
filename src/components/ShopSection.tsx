import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { ProductCat } from '../lib/siteDb';
import ProductArtwork from './ProductArtwork';

type FilterValue = 'all' | ProductCat;

const FILTER_OPTIONS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'Tous les produits' },
  { value: 'eclairage', label: 'Éclairage solaire' },
  { value: 'chauffe-eau', label: 'Chauffe-eau' },
  { value: 'autre', label: 'Autres' },
];

export default function ShopSection() {
  const { settings, products, buildWaUrl, onWhatsAppClick } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<FilterValue>('all');

  const activeProducts = products.filter((p) => p.active);
  if (!settings.showShopSection || activeProducts.length === 0) return null;

  const hasAutre = activeProducts.some((p) => p.category === 'autre');
  const visibleFilters = FILTER_OPTIONS.filter((opt) => opt.value !== 'autre' || hasAutre);

  const filteredProducts =
    selectedCategory === 'all'
      ? activeProducts
      : activeProducts.filter((product) => product.category === selectedCategory);

  return (
    <section
      id="boutique"
      className="relative z-10 scroll-mt-[72px] border-y border-[#26a68d]/20 bg-[#f1f9fa] py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-heading">Notre boutique</h2>
          <div className="section-underline mt-4" aria-hidden="true" />
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            Découvrez nos équipements. Les tarifs sont communiqués sur demande selon vos besoins et
            quantités.
          </p>
        </div>

        <div className="mt-10 flex justify-center">
          <div
            className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-[#23aad1]/25"
            role="tablist"
            aria-label="Filtrer les produits"
          >
            {visibleFilters.map((option) => {
              const isActive = selectedCategory === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(option.value)}
                  className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-colors duration-200 sm:text-sm ${
                    isActive
                      ? 'bg-[#08617a] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#e7f4f6] hover:text-[#08617a]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`mt-12 grid items-stretch gap-8 ${
            filteredProducts.length === 1
              ? 'mx-auto max-w-md grid-cols-1'
              : filteredProducts.length === 2
              ? 'mx-auto max-w-4xl grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#23aad1]/20 bg-white shadow-[0_6px_26px_rgba(8,97,122,0.06)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(8,97,122,0.14)]"
            >
              <div className="aspect-[16/11] w-full overflow-hidden border-b border-slate-100 bg-[#f0f9f8]">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                ) : (
                  <ProductArtwork
                    type={product.artwork === 'custom' ? 'lampe' : product.artwork}
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col p-7">
                <p className="text-xs font-semibold text-[#188c77]">{product.categoryLabel}</p>
                <h3 className="mt-1.5 text-xl font-bold tracking-tight text-[#08617a]">
                  {product.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{product.description}</p>

                <div className="mt-auto pt-6">
                  <div className="flex items-center justify-between border-t border-slate-100 py-4">
                    <span className="text-xs font-medium text-slate-500">Tarif</span>
                    <span className="text-sm font-bold text-[#08617a]">{product.priceLabel}</span>
                  </div>

                  <a
                    href={buildWaUrl(
                      product.whatsappMessage ||
                        `Bonjour ${settings.brandName}, je souhaite commander : ${product.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#d44d12]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>Commander sur WhatsApp</span>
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
