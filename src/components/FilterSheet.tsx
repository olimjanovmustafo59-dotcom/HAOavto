import { RotateCcw, X } from 'lucide-react';
import { ListingFilters } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { CAR_COLORS, UZBEKISTAN_REGIONS, YEARS_LIST } from '../constants/uzbekistan';
import { BrandDropdown, CategoryDropdown, ModelDropdown } from './BrandModelSelector';
import { DynamicSpecFields } from './DynamicSpecFields';

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: ListingFilters;
  onChange: (next: ListingFilters) => void;
  onReset: () => void;
  totalCount?: number;
}

export function FilterSheet({ open, onClose, filters, onChange, onReset, totalCount }: FilterSheetProps) {
  const { lang, categories, brands, specifications } = useApp();
  const t = useTranslations(lang);

  if (!open) return null;

  const activeCategoryObj = categories.find(
    (c) => c.slug === filters.category || String(c.id) === filters.category
  );
  const activeCategorySpecs = activeCategoryObj
    ? specifications.filter((s) => s.category_id === activeCategoryObj.id)
    : [];

  const updateField = <K extends keyof ListingFilters>(key: K, value: ListingFilters[K]) => {
    onChange({
      ...filters,
      [key]: value,
      ...(key === 'category' ? { brand: '', model: '', specs: {} } : {}),
      ...(key === 'brand' ? { model: '' } : {}),
    });
  };

  const updateSpec = (key: string, value: string) => {
    onChange({
      ...filters,
      specs: {
        ...filters.specs,
        [key]: value,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-xl bg-white rounded-t-3xl md:rounded-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Sheet Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.catalog.filters}</h2>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.catalog.resetFilters}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Filter Controls */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Category -> Brand -> Model */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.category}</label>
              <CategoryDropdown
                value={filters.category}
                onChange={(next) => updateField('category', next)}
                categories={categories.filter((c) => c.is_active === 1)}
                allowAll
                variant="compact"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.brand}</label>
              <BrandDropdown
                value={filters.brand}
                category={filters.category}
                onChange={(next) => updateField('brand', next)}
                brands={brands}
                allowAll
                variant="compact"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.model}</label>
              <ModelDropdown
                brand={filters.brand}
                category={filters.category}
                value={filters.model}
                onChange={(next) => updateField('model', next)}
                allowAll
                variant="compact"
              />
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.priceRange}</label>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                step={1000000}
                value={filters.minPrice}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder={t.catalog.minPrice}
                className="w-full px-3 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
              />
              <input
                type="number"
                min={0}
                step={1000000}
                value={filters.maxPrice}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder={t.catalog.maxPrice}
                className="w-full px-3 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          {/* Year Range */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.yearRange}</label>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={filters.minYear}
                onChange={(e) => updateField('minYear', e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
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
                onChange={(e) => updateField('maxYear', e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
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

          {/* Region & Mileage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.region}</label>
              <select
                value={filters.region}
                onChange={(e) => updateField('region', e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
              >
                <option value="">{t.mobile.allUzbekistan}</option>
                {UZBEKISTAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {filters.category !== 'special' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.maxMileage}</label>
                <select
                  value={filters.maxMileage}
                  onChange={(e) => updateField('maxMileage', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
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
          </div>

          {/* Fuel Type, Transmission & Sort */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.fuelType}</label>
              <select
                value={filters.fuelType}
                onChange={(e) => updateField('fuelType', e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
              >
                <option value="">{t.catalog.all}</option>
                {Object.entries(t.labels.fuel).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.transmission}</label>
              <select
                value={filters.transmission}
                onChange={(e) => updateField('transmission', e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
              >
                <option value="">{t.catalog.all}</option>
                {Object.entries(t.labels.transmission).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.catalog.sortBy}</label>
              <select
                value={filters.sort}
                onChange={(e) => updateField('sort', e.target.value as ListingFilters['sort'])}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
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

          {/* Category-Specific Dynamic Spec Filters */}
          {activeCategorySpecs.length > 0 && (
            <DynamicSpecFields
              mode="filter"
              specs={activeCategorySpecs}
              values={filters.specs}
              onChange={updateSpec}
            />
          )}

          {/* Color */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">{t.catalog.color}</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateField('color', '')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer ${
                  filters.color === '' ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {t.catalog.all}
              </button>
              {CAR_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => updateField('color', filters.color === c.key ? '' : c.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl border cursor-pointer ${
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
        </div>

        {/* Sheet Sticky Footer CTA */}
        <div className="p-4 border-t border-slate-100 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 px-5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-2xl shadow-md shadow-blue-600/20 transition-all cursor-pointer"
          >
            {t.mobile.applyFilters}
            {typeof totalCount === 'number' ? ` (${totalCount})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
