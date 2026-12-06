import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Listing, ListingFilters } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import {
  CAR_COLORS,
  UZBEKISTAN_REGIONS,
  YEARS_LIST,
} from '../constants/uzbekistan';
import { ListingCard } from '../components/ListingCard';
import { BrandDropdown, CategoryDropdown, ModelDropdown } from '../components/BrandModelSelector';
import { DynamicSpecFields } from '../components/DynamicSpecFields';
import { apiFetch } from '../services/apiClient';

const DEFAULT_FILTERS: ListingFilters = {
  category: '',
  q: '',
  brand: '',
  model: '',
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

export function CatalogPage({ initialFilters }: { initialFilters?: Partial<ListingFilters> }) {
  const {
    lang,
    categories,
    brands,
    specifications,
    compareIds,
    navigate,
    listingsVersion,
    refreshCatalogMeta,
    sharedBackendMissing,
  } = useApp();
  const t = useTranslations(lang);

  const [filters, setFilters] = useState<ListingFilters>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
    specs: initialFilters?.specs || {},
  });
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setFilters({
      ...DEFAULT_FILTERS,
      ...initialFilters,
      specs: initialFilters?.specs || {},
    });
  }, [initialFilters]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === filters.category || String(c.id) === filters.category),
    [categories, filters.category]
  );

  const activeCategorySpecs = useMemo(() => {
    if (!activeCategoryObj) return [];
    return specifications.filter((s) => s.category_id === activeCategoryObj.id);
  }, [specifications, activeCategoryObj]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFetchError(null);
    const params = new URLSearchParams();
    if (filters.category) params.set('category', filters.category);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.brand) params.set('brand', filters.brand);
    if (filters.model) params.set('model', filters.model);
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
      Object.entries(filters.specs).filter(([, val]) => String(val).trim() !== '')
    );
    if (Object.keys(nonEmptySpecs).length > 0) {
      params.set('specs', JSON.stringify(nonEmptySpecs));
    }
    if (filters.sort) params.set('sort', filters.sort);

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

    return () => controller.abort();
  }, [filters, listingsVersion, retryNonce, lang]);

  const updateFilter = <K extends keyof ListingFilters>(key: K, value: ListingFilters[K]) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'category' ? { brand: '', model: '', specs: {} } : {}),
      ...(key === 'brand' ? { model: '' } : {}),
    }));
  };

  const updateSpecFilter = (key: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      specs: {
        ...prev.specs,
        [key]: value,
      },
    }));
  };

  const resetAll = () => setFilters(DEFAULT_FILTERS);

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            {activeCategoryObj ? (lang === 'uz' ? activeCategoryObj.name_uz : activeCategoryObj.name_ru) : t.catalog.title}
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-mono tabular-nums">
            {total} {t.catalog.found}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-white border border-slate-300 rounded-lg cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.catalog.filters}</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-semibold text-slate-600">
              {t.catalog.sortBy}:
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value as ListingFilters['sort'])}
              className="px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="newest">{t.catalog.sortNewest}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="year_desc">{t.catalog.sortYearDesc}</option>
              <option value="mileage_asc">{t.catalog.sortMileageAsc}</option>
            </select>
          </div>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => navigate({ name: 'compare' })}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#132845] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {t.nav.compare} ({compareIds.length})
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Filter Sidebar */}
        <aside
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 space-y-5 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">{t.catalog.filters}</h2>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.catalog.resetFilters}</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.searchKeyword}</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder={t.hero.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* 3-level Cascading Selectors: Category -> Brand -> Model */}
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.category}</label>
              <CategoryDropdown
                value={filters.category}
                onChange={(nextSlug) => updateFilter('category', nextSlug)}
                categories={categories.filter((c) => c.is_active === 1)}
                allowAll
                variant="compact"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.brand}</label>
              <BrandDropdown
                value={filters.brand}
                category={filters.category}
                onChange={(nextBrand) => updateFilter('brand', nextBrand)}
                brands={brands}
                allowAll
                variant="compact"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.model}</label>
              <ModelDropdown
                brand={filters.brand}
                category={filters.category}
                value={filters.model}
                onChange={(nextModel) => updateFilter('model', nextModel)}
                allowAll
                variant="compact"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.priceRange}</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                step={1000000}
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                placeholder={t.catalog.minPrice}
                className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
              <input
                type="number"
                min={0}
                step={1000000}
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                placeholder={t.catalog.maxPrice}
                className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.yearRange}</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={filters.minYear}
                onChange={(e) => updateFilter('minYear', e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              >
                <option value="">{t.catalog.minYear}</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                value={filters.maxYear}
                onChange={(e) => updateFilter('maxYear', e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              >
                <option value="">{t.catalog.maxYear}</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filters.category !== 'special' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.maxMileage}</label>
              <select
                value={filters.maxMileage}
                onChange={(e) => updateFilter('maxMileage', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
              >
                <option value="">{t.catalog.all}</option>
                <option value="10000">10 000 {t.catalog.km}</option>
                <option value="30000">30 000 {t.catalog.km}</option>
                <option value="50000">50 000 {t.catalog.km}</option>
                <option value="100000">100 000 {t.catalog.km}</option>
                <option value="200000">200 000 {t.catalog.km}</option>
                <option value="500000">500 000 {t.catalog.km}</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.region}</label>
            <select
              value={filters.region}
              onChange={(e) => updateFilter('region', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">{t.catalog.all}</option>
              {UZBEKISTAN_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Dynamic Category-Specific Technical Specification Filters */}
          {activeCategorySpecs.length > 0 ? (
            <DynamicSpecFields
              mode="filter"
              specs={activeCategorySpecs}
              values={filters.specs}
              onChange={updateSpecFilter}
            />
          ) : (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-500 leading-relaxed">{t.catalog.selectCategoryForSpecs}</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.color}</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateFilter('color', '')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  filters.color === '' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                {t.catalog.all}
              </button>
              {CAR_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => updateFilter('color', filters.color === c.key ? '' : c.key)}
                  title={t.labels.color[c.key as keyof typeof t.labels.color]}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
                    filters.color === c.key
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
                  <span>{t.labels.color[c.key as keyof typeof t.labels.color]}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 bg-slate-200/70 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : sharedBackendMissing ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center space-y-3">
              <h3 className="font-display text-lg font-bold text-amber-950">
                {lang === 'uz'
                  ? 'Umumiy e’lonlar bazasi ushbu havolaga ulanmagan'
                  : 'Общая база объявлений не подключена к этому адресу'}
              </h3>
              <p className="text-sm text-amber-900 max-w-md mx-auto">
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
                className="px-5 py-2.5 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 rounded-xl cursor-pointer"
              >
                {lang === 'uz' ? 'Qayta tekshirish' : 'Проверить снова'}
              </button>
            </div>
          ) : fetchError ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-red-950">
                {lang === 'uz' ? "E'lonlarni yuklashda xatolik yuz berdi" : 'Ошибка при загрузке объявлений'}
              </h3>
              <p className="text-sm text-red-800 max-w-md mx-auto">{fetchError}</p>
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
            filters.category ||
            filters.q.trim() ||
            filters.brand ||
            filters.model ||
            filters.minPrice ||
            filters.maxPrice ||
            filters.minYear ||
            filters.maxYear ||
            filters.maxMileage ||
            filters.region ||
            filters.color ||
            Object.values(filters.specs).some((v) => String(v).trim() !== '') ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <h3 className="font-display text-xl font-bold text-[#0B192C]">{t.catalog.emptyTitle}</h3>
                <p className="text-sm text-slate-500 mt-2">{t.catalog.emptyDesc}</p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  {t.catalog.resetFilters}
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <h3 className="font-display text-xl font-bold text-[#0B192C]">{t.catalog.emptyMarketplaceTitle}</h3>
                <p className="text-sm text-slate-500 mt-2">{t.catalog.emptyMarketplaceDesc}</p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'sell' })}
                  className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
                >
                  {t.catalog.emptyMarketplaceCta}
                </button>
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
