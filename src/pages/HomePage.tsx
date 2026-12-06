import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { Brand, Listing, ListingFilters } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { ListingCard } from '../components/ListingCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandLogo } from '../components/BrandLogo';
import { FilterSheet } from '../components/FilterSheet';
import { apiFetch } from '../services/apiClient';

const DEFAULT_FEED_FILTERS: ListingFilters = {
  category: '',
  q: '',
  brand: '',
  model: '',
  conditionFilter: 'all',
  minPrice: '',
  maxPrice: '',
  minYear: '',
  maxYear: '',
  maxMileage: '',
  region: '',
  fuelType: '',
  transmission: '',
  bodyType: '',
  color: '',
  specs: {},
  sort: 'newest',
};

export function HomePage() {
  const {
    lang,
    navigate,
    categories,
    brands,
    selectedRegion,
    setSelectedRegion,
    listingsVersion,
    refreshCatalogMeta,
    sharedBackendMissing,
  } = useApp();
  const t = useTranslations(lang);

  const [filters, setFilters] = useState<ListingFilters>({
    ...DEFAULT_FEED_FILTERS,
    region: selectedRegion,
  });
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Sync top bar region picker with feed filters
  useEffect(() => {
    setFilters((prev) => (prev.region === selectedRegion ? prev : { ...prev, region: selectedRegion }));
  }, [selectedRegion]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setFetchError(null);
      const params = new URLSearchParams();
      if (filters.category) params.set('category', filters.category);
      if (filters.q.trim()) params.set('q', filters.q.trim());
      if (filters.brand) params.set('brand', filters.brand);
      if (filters.model) params.set('model', filters.model);
      if (filters.conditionFilter && filters.conditionFilter !== 'all') {
        params.set('conditionFilter', filters.conditionFilter);
      }
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      if (filters.minYear) params.set('minYear', filters.minYear);
      if (filters.maxYear) params.set('maxYear', filters.maxYear);
      if (filters.maxMileage) params.set('maxMileage', filters.maxMileage);
      if (filters.region) params.set('region', filters.region);
      if (filters.fuelType) params.set('fuelType', filters.fuelType);
      if (filters.transmission) params.set('transmission', filters.transmission);
      if (filters.bodyType) params.set('bodyType', filters.bodyType);
      if (filters.color) params.set('color', filters.color);
      const nonEmptySpecs = Object.fromEntries(
        Object.entries(filters.specs).filter(([, v]) => String(v).trim() !== '')
      );
      if (Object.keys(nonEmptySpecs).length > 0) {
        params.set('specs', JSON.stringify(nonEmptySpecs));
      }
      if (filters.sort) params.set('sort', filters.sort);
      params.set('limit', '60');

      apiFetch(`/api/listings?${params.toString()}`, { signal: controller.signal })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const msg =
              typeof data?.error === 'string' && data.error
                ? data.error
                : lang === 'uz'
                  ? "Ma'lumotlar bazasidan e'lonlarni yuklashda xatolik yuz berdi."
                  : 'Ошибка загрузки объявлений из базы данных.';
            throw new Error(msg);
          }
          return data;
        })
        .then((data) => {
          if (controller.signal.aborted) return;
          setListings(data.listings || []);
          setTotal(data.total || 0);
          setFetchError(null);
        })
        .catch((err) => {
          if (err?.name !== 'AbortError' && !controller.signal.aborted) {
            setListings([]);
            setTotal(0);
            setFetchError(
              err instanceof Error && err.message
                ? err.message
                : lang === 'uz'
                  ? "Server yoki ma'lumotlar bazasiga ulanib bo'lmadi."
                  : 'Не удалось подключиться к серверу или базе данных.'
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, listingsVersion, retryNonce, lang]);

  const activeCategoryBrands = useMemo(() => {
    if (filters.category) {
      return brands
        .filter((b) => b.category_slug === filters.category && b.name !== 'Other brands')
        .sort((a, b) => b.popular - a.popular || b.listing_count - a.listing_count)
        .slice(0, 12);
    }
    const byName = new Map<string, Brand>();
    for (const b of brands) {
      if (b.popular !== 1 || b.name === 'Other brands') continue;
      const existing = byName.get(b.name);
      if (!existing) {
        byName.set(b.name, { ...b });
      } else {
        existing.listing_count += b.listing_count;
      }
    }
    return Array.from(byName.values())
      .sort((a, b) => b.listing_count - a.listing_count || a.name.localeCompare(b.name))
      .slice(0, 12);
  }, [brands, filters.category]);

  const activeFilterCount = useMemo(() => {
    let cnt = 0;
    if (filters.category) cnt++;
    if (filters.brand) cnt++;
    if (filters.model) cnt++;
    if (filters.minPrice || filters.maxPrice) cnt++;
    if (filters.minYear || filters.maxYear) cnt++;
    if (filters.maxMileage) cnt++;
    if (filters.region) cnt++;
    if (filters.fuelType) cnt++;
    if (filters.transmission) cnt++;
    if (filters.color) cnt++;
    cnt += Object.values(filters.specs).filter((v) => String(v).trim() !== '').length;
    return cnt;
  }, [filters]);

  const resetAllFilters = () => {
    setSelectedRegion('');
    setFilters(DEFAULT_FEED_FILTERS);
  };

  const handleFilterSheetChange = (next: ListingFilters) => {
    if (next.region !== selectedRegion) {
      setSelectedRegion(next.region);
    }
    setFilters(next);
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3 pb-24 space-y-4">
        {/* 1. Mobile Search Input + Filter Icon Trigger */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
              placeholder={t.mobile.searchPlaceholder}
              className="w-full h-[46px] pl-10 pr-9 text-sm bg-slate-100/90 border border-transparent rounded-2xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 transition-colors"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, q: '' }))}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200/80 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            aria-label={t.catalog.filters}
            className={`relative h-[46px] px-3.5 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              activeFilterCount > 0
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-slate-100/90 border-transparent text-slate-700 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-4.5 h-4.5" />
            <span className="hidden sm:inline">{t.catalog.filters}</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* 2. Segmented Condition Toggle: Barchasi | Yangi | Yurgan */}
        <div className="bg-slate-100/90 p-1 rounded-2xl grid grid-cols-3 gap-1">
          {(
            [
              { key: 'all', label: t.mobile.filterAll },
              { key: 'new', label: t.mobile.filterNew },
              { key: 'used', label: t.mobile.filterUsed },
            ] as const
          ).map((item) => {
            const active = (filters.conditionFilter || 'all') === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, conditionFilter: item.key }))}
                className={`py-2 text-xs sm:text-sm rounded-xl transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A] font-bold shadow-xs'
                    : 'text-slate-500 font-semibold hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 3. Horizontally Scrollable Categories */}
        <section aria-label={t.home.categoriesTitle}>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-6">
            {categories
              .filter((c) => c.is_active === 1)
              .map((cat) => {
                const active = filters.category === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: prev.category === cat.slug ? '' : cat.slug,
                        brand: '',
                        model: '',
                        specs: {},
                      }))
                    }
                    className={`min-w-[116px] md:min-w-0 p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 shrink-0 ${
                      active
                        ? 'bg-gradient-to-br from-blue-600 to-violet-600 border-transparent text-white shadow-md shadow-blue-600/15'
                        : 'bg-slate-50/90 border-slate-200/70 hover:border-blue-300 text-[#0F172A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          active ? 'bg-white/20 text-white' : 'bg-white text-blue-600 shadow-2xs'
                        }`}
                      >
                        <CategoryIcon icon={cat.icon} className="w-4.5 h-4.5" />
                      </span>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {cat.listing_count}
                      </span>
                    </div>
                    <span className="text-xs font-bold leading-snug line-clamp-2">
                      {lang === 'uz' ? cat.name_uz : cat.name_ru}
                    </span>
                  </button>
                );
              })}
          </div>
        </section>

        {/* 4. Swipeable Promotional Banners */}
        <section aria-label="Promotions">
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x md:grid md:grid-cols-3">
            {/* Banner 1: Uzum Avto style soft blue-lavender sell banner */}
            <div
              onClick={() => navigate({ name: 'sell' })}
              className="snap-start shrink-0 w-[86%] sm:w-[70%] md:w-auto rounded-2xl bg-gradient-to-r from-sky-100 via-blue-100 to-violet-100 p-4 flex items-center justify-between gap-3 cursor-pointer border border-blue-200/50 hover:shadow-md transition-shadow"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] leading-tight">
                  {t.mobile.banner1Title}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2">{t.mobile.banner1Desc}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 pt-0.5">
                  <span>{t.mobile.banner1Cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <img
                src="/src/assets/images/car_chevrolet_tracker_1796378014392.jpg"
                alt={t.mobile.banner1Title}
                className="w-24 h-20 object-cover rounded-xl shadow-xs shrink-0"
              />
            </div>

            {/* Banner 2: Deep Blue-Purple EV Highlight */}
            <div
              onClick={() =>
                setFilters((prev) => ({ ...prev, category: 'electric', brand: '', model: '', specs: {} }))
              }
              className="snap-start shrink-0 w-[86%] sm:w-[70%] md:w-auto rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-4 text-white flex items-center justify-between gap-3 cursor-pointer shadow-sm shadow-blue-600/15"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-display text-sm sm:text-base font-extrabold leading-tight">
                  {t.mobile.banner2Title}
                </p>
                <p className="text-xs text-blue-100 line-clamp-2">{t.mobile.banner2Desc}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-white pt-0.5">
                  <span>{t.mobile.banner2Cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <img
                src="/src/assets/images/car_byd_song_plus_1796378016252.jpg"
                alt={t.mobile.banner2Title}
                className="w-24 h-20 object-cover rounded-xl ring-2 ring-white/25 shrink-0"
              />
            </div>

            {/* Banner 3: Heavy & Commercial Equipment */}
            <div
              onClick={() =>
                setFilters((prev) => ({ ...prev, category: 'special', brand: '', model: '', specs: {} }))
              }
              className="snap-start shrink-0 w-[86%] sm:w-[70%] md:w-auto rounded-2xl bg-gradient-to-r from-[#0F172A] to-blue-900 p-4 text-white flex items-center justify-between gap-3 cursor-pointer shadow-sm"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-display text-sm sm:text-base font-extrabold leading-tight">
                  {t.mobile.banner3Title}
                </p>
                <p className="text-xs text-slate-300 line-clamp-2">{t.mobile.banner3Desc}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-300 pt-0.5">
                  <span>{t.mobile.banner3Cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <img
                src="/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg"
                alt={t.mobile.banner3Title}
                className="w-24 h-20 object-cover rounded-xl ring-2 ring-white/20 shrink-0"
              />
            </div>
          </div>
        </section>

        {/* 5. Quick Brand Filter Strip ("Tezroq toping") */}
        {activeCategoryBrands.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                <span>{t.mobile.quickFind}</span>
              </h2>
              {filters.brand && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, brand: '', model: '' }))}
                  className="text-xs font-semibold text-blue-600 cursor-pointer"
                >
                  {t.catalog.all}
                </button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {activeCategoryBrands.map((b) => {
                const active = filters.brand === b.name;
                return (
                  <button
                    key={`${b.id}-${b.name}`}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        brand: prev.brand === b.name ? '' : b.name,
                        model: '',
                      }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white border-slate-200/80 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <BrandLogo brand={b.name} size="sm" />
                    <span>{b.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. Active Feed Header + Sort + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A]">
              {filters.brand
                ? `${filters.brand}${filters.model ? ` ${filters.model}` : ''}`
                : t.mobile.feedTitle}
            </h1>
            <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
              ({total})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.catalog.resetFilters}</span>
              </button>
            )}

            <select
              value={filters.sort}
              onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value as ListingFilters['sort'] }))}
              aria-label={t.catalog.sortBy}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 rounded-xl text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="newest">{t.catalog.sortNewest}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="year_desc">{t.catalog.sortYearDesc}</option>
              <option value="mileage_asc">{t.catalog.sortMileageAsc}</option>
            </select>
          </div>
        </div>

        {/* 7. Vertical Scrolling Vehicle Feed (1 col mobile, 2 cols tablet, 3 cols desktop) */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-72 bg-slate-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : sharedBackendMissing ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-3">
            <h3 className="font-display text-base font-bold text-amber-950">
              {lang === 'uz'
                ? 'Umumiy e’lonlar bazasi ushbu havolaga ulanmagan'
                : 'Общая база объявлений не подключена к этому адресу'}
            </h3>
            <p className="text-xs sm:text-sm text-amber-900 max-w-md mx-auto">
              {lang === 'uz'
                ? "E'lonlar barcha foydalanuvchilarga ko'rinishi uchun HAOavto ilovasini asosiy server havolasidan oching."
                : 'Чтобы объявления были видны всем пользователям, откройте HAOavto по основной ссылке приложения.'}
            </p>
            <button
              type="button"
              onClick={() => {
                refreshCatalogMeta();
                setRetryNonce((n) => n + 1);
              }}
              className="px-4 py-2 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 rounded-xl cursor-pointer"
            >
              {lang === 'uz' ? 'Qayta tekshirish' : 'Проверить снова'}
            </button>
          </div>
        ) : fetchError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-red-950">
              {lang === 'uz'
                ? "E'lonlarni yuklashda xatolik yuz berdi"
                : 'Ошибка при загрузке объявлений'}
            </h3>
            <p className="text-xs sm:text-sm text-red-800 max-w-md mx-auto">{fetchError}</p>
            <button
              type="button"
              onClick={() => {
                refreshCatalogMeta();
                setRetryNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'uz' ? 'Qayta urinish' : 'Повторить'}</span>
            </button>
          </div>
        ) : listings.length === 0 ? (
          activeFilterCount > 0 || filters.q.trim() !== '' || (filters.conditionFilter || 'all') !== 'all' ? (
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center space-y-3">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">{t.catalog.emptyTitle}</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">{t.catalog.emptyDesc}</p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
              >
                {t.catalog.resetFilters}
              </button>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center space-y-3">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">{t.catalog.emptyMarketplaceTitle}</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">{t.catalog.emptyMarketplaceDesc}</p>
              <button
                type="button"
                onClick={() => navigate({ name: 'sell' })}
                className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
              >
                {t.catalog.emptyMarketplaceCta}
              </button>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>

      <FilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        onChange={handleFilterSheetChange}
        onReset={resetAllFilters}
        totalCount={total}
      />
    </div>
  );
}
