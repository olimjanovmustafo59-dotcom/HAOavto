import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Brand, BrandModel, VehicleCategory } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { apiFetch } from '../services/apiClient';
import { BrandLogo } from './BrandLogo';
import { CategoryIcon } from './CategoryIcon';

interface CategoryDropdownProps {
  value: string; // category slug or ''
  onChange: (slug: string, categoryObj?: VehicleCategory) => void;
  categories: VehicleCategory[];
  allowAll?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'compact';
  className?: string;
}

export function CategoryDropdown({
  value,
  onChange,
  categories,
  allowAll = true,
  disabled = false,
  variant = 'default',
  className = '',
}: CategoryDropdownProps) {
  const { lang } = useApp();
  const t = useTranslations(lang);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selectedCat = categories.find((c) => c.slug === value || String(c.id) === value);
  const padClass = variant === 'compact' ? 'px-3 py-2 text-sm' : 'px-3.5 py-3 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${padClass} bg-slate-50 hover:bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-blue-600 min-h-[44px]`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedCat ? (
            <>
              <CategoryIcon icon={selectedCat.icon} className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="font-medium text-[#0B192C] truncate">
                {lang === 'uz' ? selectedCat.name_uz : selectedCat.name_ru}
              </span>
            </>
          ) : (
            <span className="text-slate-600 truncate">
              {allowAll ? t.hero.allCategories : t.selectors.selectCategory}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[230px]">
          <ul role="listbox" className="max-h-72 overflow-y-auto divide-y divide-slate-50 py-1">
            {allowAll && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                    value === '' ? 'bg-blue-50/70 text-blue-800 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <span>{t.hero.allCategories}</span>
                  {value === '' && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                </button>
              </li>
            )}

            {categories.map((c) => {
              const selected = c.slug === value || String(c.id) === value;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(c.slug, c);
                      setOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                      selected ? 'bg-blue-50/80 text-blue-800 font-semibold' : 'text-[#0B192C]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CategoryIcon icon={c.icon} className="w-4 h-4 text-blue-700 shrink-0" />
                      <span className="truncate">{lang === 'uz' ? c.name_uz : c.name_ru}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-400">{c.listing_count}</span>
                      {selected && <Check className="w-4 h-4 text-blue-700" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

interface BrandDropdownProps {
  value: string;
  category?: string; // optional category slug or id string to scope brands strictly
  onChange: (brandName: string, brandObj?: Brand) => void;
  brands: Brand[];
  allowAll?: boolean;
  disabled?: boolean;
  placeholder?: string;
  variant?: 'default' | 'compact';
  className?: string;
}

export function BrandDropdown({
  value,
  category = '',
  onChange,
  brands,
  allowAll = true,
  disabled = false,
  placeholder,
  variant = 'default',
  className = '',
}: BrandDropdownProps) {
  const { lang } = useApp();
  const t = useTranslations(lang);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const scopedBrands = useMemo(() => {
    if (category) {
      return brands.filter((b) => b.category_slug === category || String(b.category_id) === category);
    }
    // When "All Categories" is active, merge duplicate brand names gracefully for search convenience
    const byName = new Map<string, Brand>();
    for (const b of brands) {
      const existing = byName.get(b.name);
      if (!existing) {
        byName.set(b.name, { ...b });
      } else {
        existing.listing_count += b.listing_count;
      }
    }
    return Array.from(byName.values());
  }, [brands, category]);

  const filteredBrands = scopedBrands.filter((b) =>
    b.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const padClass = variant === 'compact' ? 'px-3 py-2 text-sm' : 'px-3.5 py-3 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${padClass} bg-slate-50 hover:bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-blue-600 min-h-[44px]`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {value ? (
            <>
              <BrandLogo brand={value} size="sm" />
              <span className="font-medium text-[#0B192C] truncate">{value}</span>
            </>
          ) : (
            <span className="text-slate-600 truncate">
              {placeholder || (allowAll ? t.hero.allBrands : t.selectors.selectBrand)}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[230px]">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.selectors.searchBrand}
                className="w-full pl-8 pr-7 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul role="listbox" className="max-h-64 overflow-y-auto divide-y divide-slate-50 py-1">
            {allowAll && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                    value === '' ? 'bg-blue-50/70 text-blue-800 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <span>{t.hero.allBrands}</span>
                  {value === '' && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                </button>
              </li>
            )}

            {filteredBrands.length === 0 ? (
              <li className="px-3.5 py-4 text-xs text-center text-slate-500">{t.selectors.noMatches}</li>
            ) : (
              filteredBrands.map((b) => {
                const selected = b.name === value;
                return (
                  <li key={`${b.id}-${b.name}`}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(b.name, b);
                        setOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                        selected ? 'bg-blue-50/80 text-blue-800 font-semibold' : 'text-[#0B192C]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <BrandLogo brand={b.name} size="sm" />
                        <span className="truncate">{b.name}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono tabular-nums text-slate-400">{b.listing_count}</span>
                        {selected && <Check className="w-4 h-4 text-blue-700" />}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

interface ModelDropdownProps {
  brand: string;
  category?: string; // optional category slug or id
  value: string;
  onChange: (modelName: string, modelObj?: BrandModel) => void;
  allowAll?: boolean;
  disabled?: boolean;
  placeholder?: string;
  variant?: 'default' | 'compact';
  className?: string;
}

export function ModelDropdown({
  brand,
  category = '',
  value,
  onChange,
  allowAll = true,
  disabled = false,
  placeholder,
  variant = 'default',
  className = '',
}: ModelDropdownProps) {
  const { lang, brands } = useApp();
  const t = useTranslations(lang);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [models, setModels] = useState<BrandModel[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!brand) {
      setModels([]);
      return;
    }

    const matchingBrands = brands.filter(
      (b) => b.name === brand && (!category || b.category_slug === category || String(b.category_id) === category)
    );
    if (matchingBrands.length > 0) {
      const merged = new Map<string, BrandModel>();
      for (const mb of matchingBrands) {
        for (const m of mb.models) {
          if (!merged.has(m.name)) merged.set(m.name, m);
        }
      }
      setModels(Array.from(merged.values()));
    }

    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({ brand });
    if (category) {
      if (/^\d+$/.test(category)) params.set('categoryId', category);
      else params.set('categorySlug', category);
    }

    apiFetch(`/api/models?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.models) {
          // Deduplicate names when category is "All"
          const unique = new Map<string, BrandModel>();
          for (const m of data.models as BrandModel[]) {
            if (!unique.has(m.name)) unique.set(m.name, m);
          }
          const finalModels = Array.from(unique.values());
          setModels(finalModels);
          if (value && !finalModels.some((m) => m.name === value)) {
            onChange('');
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [brand, category, brands]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const isDisabled = disabled || !brand;
  const filteredModels = models.filter((m) =>
    m.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const padClass = variant === 'compact' ? 'px-3 py-2 text-sm' : 'px-3.5 py-3 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${padClass} bg-slate-50 hover:bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus:border-blue-600 min-h-[44px]`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="truncate">
          {!brand ? (
            <span className="text-slate-400">{t.selectors.selectBrandFirst}</span>
          ) : value ? (
            <span className="font-medium text-[#0B192C]">{value}</span>
          ) : (
            <span className="text-slate-600">
              {placeholder || (allowAll ? t.hero.allModels : t.selectors.selectModel)}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !isDisabled && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[220px]">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.selectors.searchModel}
                className="w-full pl-8 pr-7 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul role="listbox" className="max-h-64 overflow-y-auto divide-y divide-slate-50 py-1">
            {allowAll && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                    value === '' ? 'bg-blue-50/70 text-blue-800 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <span>{t.hero.allModels}</span>
                  {value === '' && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                </button>
              </li>
            )}

            {loading && models.length === 0 ? (
              <li className="px-3.5 py-4 text-xs text-center text-slate-500">...</li>
            ) : filteredModels.length === 0 ? (
              <li className="px-3.5 py-4 text-xs text-center text-slate-500">{t.selectors.noMatches}</li>
            ) : (
              filteredModels.map((m) => {
                const selected = m.name === value;
                const bodyLabel = t.labels.body[m.body_type as keyof typeof t.labels.body] || m.body_type;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(m.name, m);
                        setOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer ${
                        selected ? 'bg-blue-50/80 text-blue-800 font-semibold' : 'text-[#0B192C]'
                      }`}
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-slate-400">{bodyLabel}</span>
                        {selected && <Check className="w-4 h-4 text-blue-700" />}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
