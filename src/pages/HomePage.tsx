import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, ShieldCheck, CheckCircle2, Zap } from 'lucide-react';
import { Brand, Listing } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import { ListingCard } from '../components/ListingCard';
import { BrandLogo } from '../components/BrandLogo';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandDropdown, ModelDropdown } from '../components/BrandModelSelector';

export function HomePage() {
  const { lang, navigate, categories, brands, recentlyViewedIds } = useApp();
  const t = useTranslations(lang);

  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [regionStats, setRegionStats] = useState<{ region: string; count: number }[]>([]);
  const [activeTab, setActiveTab] = useState<'latest' | 'recommended'>('latest');
  const [loading, setLoading] = useState(true);

  // Hero search state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [region, setRegion] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetch('/api/listings?limit=48').then((r) => r.json()), fetch('/api/regions/stats').then((r) => r.json())])
      .then(([listingsData, regData]) => {
        if (!active) return;
        setAllListings(listingsData.listings || []);
        setRegionStats(regData.regions || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      name: 'catalog',
      initialFilters: {
        category: selectedCategory,
        q,
        brand,
        model,
        region,
        maxPrice,
      },
    });
  };

  const visiblePopularBrands = useMemo(() => {
    if (selectedCategory) {
      return brands
        .filter((b) => b.category_slug === selectedCategory && b.popular === 1)
        .slice(0, 10);
    }
    const byName = new Map<string, Brand>();
    for (const b of brands) {
      if (b.popular !== 1) continue;
      const existing = byName.get(b.name);
      if (!existing) {
        byName.set(b.name, { ...b });
      } else {
        existing.listing_count += b.listing_count;
      }
    }
    return Array.from(byName.values())
      .sort((a, b) => b.listing_count - a.listing_count || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [brands, selectedCategory]);

  const premiumListings = allListings.filter((l) => l.is_premium === 1).slice(0, 6);
  const latestListings = [...allListings]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);
  const recommendedListings = allListings.filter((l) => l.is_recommended === 1).slice(0, 6);
  const activeGridListings = activeTab === 'latest' ? latestListings : recommendedListings;

  const recentVehicles = recentlyViewedIds
    .map((id) => allListings.find((l) => l.id === id))
    .filter((item): item is Listing => Boolean(item))
    .slice(0, 3);

  const regionCountMap = new Map(regionStats.map((r) => [r.region, r.count]));
  const totalListingCount = categories.reduce((sum, c) => sum + c.listing_count, 0) || allListings.length;

  return (
    <div className="min-h-screen">
      {/* 1. Storefront Hero + Category Tabs + Large Search Section */}
      <section className="relative bg-[#0B192C] text-white">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg"
            alt="HAOavto Uzbekistan Multi-Category Vehicle Marketplace"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06101E]/95 via-[#0B192C]/82 to-[#0B192C]/50" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-mono uppercase tracking-widest text-blue-300 mb-3">{t.hero.kicker}</p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance leading-[1.12]">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">{t.hero.subtitle}</p>
          </div>

          {/* Interactive Category Selector Tabs */}
          <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('');
                setBrand('');
                setModel('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] ${
                selectedCategory === ''
                  ? 'bg-white text-[#0B192C] border-white shadow-sm'
                  : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
              }`}
            >
              <span>{t.hero.allCategories}</span>
            </button>

            {categories
              .filter((c) => c.is_active === 1)
              .map((cat) => {
                const active = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setBrand('');
                      setModel('');
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] ${
                      active
                        ? 'bg-white text-[#0B192C] border-white shadow-sm'
                        : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                    }`}
                  >
                    <CategoryIcon icon={cat.icon} className={`w-4 h-4 ${active ? 'text-blue-700' : 'text-blue-300'}`} />
                    <span>{lang === 'uz' ? cat.name_uz : cat.name_ru}</span>
                  </button>
                );
              })}
          </div>

          {/* Search Panel */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-2 bg-white text-slate-900 rounded-2xl p-4 sm:p-5 shadow-2xl border border-slate-200/80"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="w-full pl-10 pr-3 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 min-h-[44px]"
                />
              </div>

              <BrandDropdown
                value={brand}
                category={selectedCategory}
                onChange={(nextBrand) => {
                  setBrand(nextBrand);
                  setModel('');
                }}
                brands={brands}
                allowAll
              />

              <ModelDropdown
                brand={brand}
                category={selectedCategory}
                value={model}
                onChange={(nextModel) => setModel(nextModel)}
                allowAll
              />

              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label={t.catalog.region}
                className="w-full px-3.5 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 min-h-[44px]"
              >
                <option value="">{t.hero.allRegions}</option>
                {UZBEKISTAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="w-full px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                {t.hero.findCars}
              </button>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-4">
                <span className="font-mono tabular-nums">
                  {totalListingCount} {t.home.listingsCount}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.regionsCoverage}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.directContact}</span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="hero-max-price" className="text-slate-500">
                  {t.hero.maxPrice}:
                </label>
                <select
                  id="hero-max-price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-800"
                >
                  <option value="">{t.catalog.all}</option>
                  <option value="200000000">200 000 000</option>
                  <option value="350000000">350 000 000</option>
                  <option value="500000000">500 000 000</option>
                  <option value="1000000000">1 000 000 000</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Vehicle Categories Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B192C]">{t.home.categoriesTitle}</h2>
            <p className="text-sm text-slate-500 mt-1">{t.home.categoriesSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'catalog' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories
            .filter((c) => c.is_active === 1)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ name: 'catalog', initialFilters: { category: cat.slug } })}
                className="group bg-white border border-slate-200 hover:border-blue-600 rounded-xl p-4 text-left transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-50 group-hover:bg-blue-50 border border-slate-200/70 flex items-center justify-center transition-colors">
                  <CategoryIcon icon={cat.icon} className="w-5 h-5 text-blue-700" />
                </div>
                <div>
                  <p className="font-display font-semibold text-sm text-[#0B192C] group-hover:text-blue-700 transition-colors leading-snug">
                    {lang === 'uz' ? cat.name_uz : cat.name_ru}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-1">
                    {cat.listing_count} {t.home.listingsCount}
                  </p>
                </div>
              </button>
            ))}
        </div>
      </section>

      {/* 3. Popular Brands (scoped by selected category tab if active) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#0B192C]">{t.home.popularBrands}</h2>
          <button
            type="button"
            onClick={() => navigate({ name: 'catalog', initialFilters: selectedCategory ? { category: selectedCategory } : undefined })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {visiblePopularBrands.map((b) => (
            <button
              key={`${b.id}-${b.name}`}
              type="button"
              onClick={() =>
                navigate({
                  name: 'catalog',
                  initialFilters: {
                    ...(selectedCategory ? { category: selectedCategory } : {}),
                    brand: b.name,
                  },
                })
              }
              className="group bg-white border border-slate-200 hover:border-blue-600 rounded-xl p-4 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogo brand={b.name} size="md" />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-[#0B192C] group-hover:text-blue-700 transition-colors truncate">
                    {b.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    {b.listing_count} {t.home.listingsCount}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* 4. Premium Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C]">{t.home.premiumTitle}</h2>
            <p className="text-sm text-slate-500 mt-1">{t.home.premiumSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'catalog', initialFilters: { sort: 'featured' } })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 bg-slate-200/70 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {premiumListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Latest & Recommended Vehicles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('latest')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'latest' ? 'bg-white text-[#0B192C] shadow-xs' : 'text-slate-600 hover:text-[#0B192C]'
              }`}
            >
              {t.home.latestTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('recommended')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'recommended' ? 'bg-white text-[#0B192C] shadow-xs' : 'text-slate-600 hover:text-[#0B192C]'
              }`}
            >
              {t.home.recommendedTab}
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate({ name: 'catalog', initialFilters: { sort: activeTab === 'latest' ? 'newest' : 'featured' } })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeGridListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* 6. Recently Viewed (if any) */}
      {recentVehicles.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-200">
          <h2 className="font-display text-2xl font-bold text-[#0B192C] mb-6">{t.home.recentlyViewed}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentVehicles.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Popular Regions & Marketplace Trust */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#0B192C] mb-5">{t.home.browseByRegion}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {UZBEKISTAN_REGIONS.slice(0, 9).map((reg) => {
                const count = regionCountMap.get(reg) ?? 0;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => navigate({ name: 'catalog', initialFilters: { region: reg } })}
                    className="flex items-center justify-between gap-2 px-4 py-3 bg-white border border-slate-200 hover:border-blue-600 rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-[#0B192C] truncate">
                      <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      <span className="truncate">{reg}</span>
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold">{t.home.whyTitle}</h2>
              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">{t.home.why1Title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{t.home.why1Desc}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">{t.home.why2Title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{t.home.why2Desc}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">{t.home.why3Title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{t.home.why3Desc}</p>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate({ name: 'sell' })}
              className="mt-8 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {t.nav.sellCar}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
