import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { Brand, BrandModel, Listing } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatSpecValue, formatUzs, useTranslations } from '../i18n/translations';
import { CAR_COLORS, CONDITIONS, UZBEKISTAN_REGIONS, YEARS_LIST } from '../constants/uzbekistan';
import { VehicleImage } from '../components/VehicleImage';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandDropdown, ModelDropdown } from '../components/BrandModelSelector';
import { DynamicSpecFields } from '../components/DynamicSpecFields';
import { apiFetch } from '../services/apiClient';

export function SellCarPage({ editListing }: { editListing?: Listing }) {
  const {
    lang,
    user,
    token,
    categories,
    brands,
    specifications,
    refreshCatalogMeta,
    navigate,
    setAuthModalOpen,
    setAuthModalMode,
  } = useApp();
  const t = useTranslations(lang);

  const activeCategories = useMemo(() => categories.filter((c) => c.is_active === 1), [categories]);

  const [step, setStep] = useState(1);
  const [categorySlug, setCategorySlug] = useState(editListing?.category_slug || activeCategories[0]?.slug || 'passenger');
  const [brand, setBrand] = useState(editListing?.brand || '');
  const [selectedBrandObj, setSelectedBrandObj] = useState<Brand | undefined>(undefined);
  const [model, setModel] = useState(editListing?.model || '');
  const [selectedModelObj, setSelectedModelObj] = useState<BrandModel | undefined>(undefined);
  const [year, setYear] = useState(editListing?.year || 2024);

  const [specsValues, setSpecsValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (editListing?.specs) {
      for (const [k, v] of Object.entries(editListing.specs)) {
        initial[k] = String(v ?? '');
      }
    }
    return initial;
  });

  const [mileageKm, setMileageKm] = useState(editListing?.mileage_km ?? 0);
  const [color, setColor] = useState(editListing?.color || 'white');
  const [condition, setCondition] = useState<Listing['condition']>(editListing?.condition || 'excellent');
  const [ownersCount, setOwnersCount] = useState(editListing?.owners_count || 1);
  const [vin, setVin] = useState(editListing?.vin || '');

  const [images, setImages] = useState<string[]>(editListing?.images || []);
  const [uploading, setUploading] = useState(false);
  const [priceUzs, setPriceUzs] = useState(editListing?.price_uzs ? String(editListing.price_uzs) : '');
  const [region, setRegion] = useState(editListing?.region || user?.region || UZBEKISTAN_REGIONS[0]);
  const [title, setTitle] = useState(editListing?.title || '');
  const [descriptionUz, setDescriptionUz] = useState(editListing?.description_uz || '');
  const [descriptionRu, setDescriptionRu] = useState(editListing?.description_ru || '');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.slug === categorySlug) || activeCategories[0],
    [categories, activeCategories, categorySlug]
  );

  const activeCategorySpecs = useMemo(() => {
    if (!selectedCategory) return [];
    return specifications.filter((s) => s.category_id === selectedCategory.id);
  }, [specifications, selectedCategory]);

  // Keep brand defaulted cleanly for the chosen category when creating a new listing
  useEffect(() => {
    if (editListing || !selectedCategory) return;
    const catBrands = brands.filter((b) => b.category_id === selectedCategory.id);
    if (catBrands.length > 0 && !catBrands.some((b) => b.name === brand)) {
      setBrand(catBrands[0].name);
      setSelectedBrandObj(catBrands[0]);
      setModel('');
      setSelectedModelObj(undefined);
    }
  }, [editListing, selectedCategory, brands, brand]);

  if (!token || !user) {
    return (
      <div className="max-w-xl mx-auto px-3.5 pt-6 pb-24 text-center">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">{t.sell.authRequiredTitle}</h1>
          <p className="text-sm text-slate-600 mt-2">{t.sell.authRequiredDesc}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
            >
              {t.auth.submitLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className="px-5 py-2.5 text-sm font-semibold text-[#0F172A] border border-slate-200 hover:border-blue-500 rounded-xl cursor-pointer"
            >
              {t.auth.submitRegister}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10">
          <CheckCircle2 className="w-12 h-12 text-blue-700 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#0B192C] mt-4">{t.sell.successTitle}</h1>
          <p className="text-sm text-slate-600 mt-2">{t.sell.successDesc}</p>
          <button
            type="button"
            onClick={() => navigate({ name: 'account', tab: 'listings' })}
            className="mt-6 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
          >
            {t.sell.goToMyListings}
          </button>
        </div>
      </div>
    );
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(fileList)
        .slice(0, 8 - images.length)
        .forEach((f) => formData.append('photos', f));

      const res = await apiFetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Upload failed');
      } else {
        setImages((prev) => [...prev, ...(data.urls || [])].slice(0, 8));
      }
    } catch {
      setError('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSpecChange = (key: string, val: string) => {
    setSpecsValues((prev) => ({ ...prev, [key]: val }));
  };

  const validateStep = (targetStep: number): boolean => {
    setError('');
    if (step === 1 && targetStep > 1) {
      if (!selectedCategory) {
        setError(t.selectors.selectCategoryFirst);
        return false;
      }
      if (!brand.trim() || !model.trim()) {
        setError(lang === 'uz' ? 'Marka va modelni tanlang' : 'Выберите марку и модель');
        return false;
      }
    }
    if (step === 2 && targetStep > 2) {
      for (const spec of activeCategorySpecs) {
        if (spec.is_required === 1) {
          const val = (specsValues[spec.field_key] ?? '').trim();
          if (!val) {
            const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
            setError(
              lang === 'uz' ? `"${label}" maydonini to'ldiring` : `Заполните обязательное поле «${label}»`
            );
            return false;
          }
          if (spec.field_type === 'number' && (Number.isNaN(Number(val)) || Number(val) < 0)) {
            const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
            setError(
              lang === 'uz' ? `"${label}" son qiymati bo'lishi kerak` : `Поле «${label}» должно быть числом`
            );
            return false;
          }
        }
      }
      if (mileageKm < 0) {
        setError(lang === 'uz' ? "Yurgan masofa noto'g'ri" : 'Некорректный пробег');
        return false;
      }
    }
    if (step === 3 && targetStep > 3) {
      const parsedPrice = Number(priceUzs);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 1000000) {
        setError(lang === 'uz' ? "Narx kamida 1 000 000 so'm bo'lishi kerak" : 'Укажите корректную цену в UZS');
        return false;
      }
      if (descriptionUz.trim().length < 10) {
        setError(
          lang === 'uz'
            ? "Tavsif kamida 10 ta belgidan iborat bo'lishi kerak"
            : 'Описание должно содержать минимум 10 символов'
        );
        return false;
      }
    }
    return true;
  };

  const goStep = (next: number) => {
    if (validateStep(next)) {
      setStep(next);
    }
  };

  const computedTitle = title.trim() || `${brand} ${model} ${year}`;

  const handlePublish = async () => {
    setError('');
    setSubmitting(true);
    try {
      const endpoint = editListing ? `/api/listings/${editListing.id}` : '/api/listings';
      const method = editListing ? 'PATCH' : 'POST';

      const typedSpecs: Record<string, string | number> = {};
      for (const spec of activeCategorySpecs) {
        const raw = (specsValues[spec.field_key] ?? '').trim();
        if (!raw) continue;
        typedSpecs[spec.field_key] = spec.field_type === 'number' ? Number(raw) : raw;
      }

      const matchedBrand =
        selectedBrandObj ||
        brands.find((b) => b.name === brand && b.category_id === selectedCategory?.id);

      const res = await apiFetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          category_id: selectedCategory?.id,
          category_slug: selectedCategory?.slug || categorySlug,
          brand_id: matchedBrand?.id,
          model_id: selectedModelObj?.id,
          title: computedTitle,
          brand,
          model,
          year: Number(year),
          price_uzs: Number(priceUzs),
          mileage_km: Number(mileageKm),
          region,
          color,
          condition,
          owners_count: Number(ownersCount),
          vin,
          specs: typedSpecs,
          description_uz: descriptionUz.trim(),
          description_ru: descriptionRu.trim() || descriptionUz.trim(),
          images,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish listing');
      } else {
        await refreshCatalogMeta();
        setSubmitted(true);
      }
    } catch {
      setError('Server connection failed');
    } finally {
      setSubmitting(false);
    }
  };

  const stepsLabels = [t.sell.step1, t.sell.step2, t.sell.step3, t.sell.step4];

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
        {editListing ? t.sell.editTitle : t.sell.title}
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 mt-1">{t.sell.subtitle}</p>

      {/* Progress Tabs */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stepsLabels.map((label, idx) => {
          const stepNum = idx + 1;
          const active = step === stepNum;
          const done = step > stepNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => (stepNum < step ? setStep(stepNum) : goStep(stepNum))}
              className={`px-3 py-2.5 text-xs font-semibold rounded-xl border text-left transition-colors cursor-pointer truncate ${
                active
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : done
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-white text-slate-500 border-slate-200'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mt-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>
      )}

      <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                {t.sell.chooseCategory}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {activeCategories.map((cat) => {
                  const active = cat.slug === categorySlug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={Boolean(editListing)}
                      onClick={() => {
                        setCategorySlug(cat.slug);
                        setBrand('');
                        setSelectedBrandObj(undefined);
                        setModel('');
                        setSelectedModelObj(undefined);
                        setSpecsValues({});
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 hover:bg-white text-[#0B192C] border-slate-200 hover:border-blue-500'
                      }`}
                    >
                      <CategoryIcon icon={cat.icon} className={`w-5 h-5 shrink-0 ${active ? 'text-blue-300' : 'text-blue-700'}`} />
                      <span className="text-xs sm:text-sm font-semibold leading-snug">
                        {lang === 'uz' ? cat.name_uz : cat.name_ru}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.brand}</label>
                <BrandDropdown
                  value={brand}
                  category={categorySlug}
                  onChange={(nextBrand, brandObj) => {
                    setBrand(nextBrand);
                    setSelectedBrandObj(brandObj);
                    setModel('');
                    setSelectedModelObj(undefined);
                  }}
                  brands={brands}
                  allowAll={false}
                  disabled={Boolean(editListing)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.model}</label>
                <ModelDropdown
                  brand={brand}
                  category={categorySlug}
                  value={model}
                  onChange={(nextModel, modelObj) => {
                    setModel(nextModel);
                    setSelectedModelObj(modelObj);
                  }}
                  allowAll={false}
                  disabled={Boolean(editListing)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.year}</label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  disabled={Boolean(editListing)}
                  className="w-full px-3.5 py-3 text-sm font-mono border border-slate-300 rounded-xl bg-white disabled:opacity-60 min-h-[44px]"
                >
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <DynamicSpecFields
              mode="form"
              specs={activeCategorySpecs}
              values={specsValues}
              onChange={handleSpecChange}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-slate-100">
              {categorySlug !== 'special' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.mileage}</label>
                  <input
                    type="number"
                    min={0}
                    value={mileageKm}
                    onChange={(e) => setMileageKm(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.condition}</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as Listing['condition'])}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {t.labels.condition[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.owners}</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={ownersCount}
                  onChange={(e) => setOwnersCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.vin}</label>
                <input
                  type="text"
                  maxLength={24}
                  value={vin}
                  onChange={(e) => setVin(e.target.value.toUpperCase())}
                  placeholder="VIN / Serial №"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.color}</label>
                <div className="flex flex-wrap gap-2">
                  {CAR_COLORS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setColor(c.key)}
                      className={`inline-flex items-center gap-2 px-3 py-2 text-xs rounded-xl border cursor-pointer ${
                        color === c.key ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900' : 'border-slate-200'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
                      <span>{t.labels.color[c.key as keyof typeof t.labels.color]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            {!editListing && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">{t.sell.uploadPhotos}</label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-2xl p-6 cursor-pointer transition-colors bg-slate-50/70">
                  <ImagePlus className="w-7 h-7 text-blue-700 mb-2" />
                  <span className="text-sm font-semibold text-[#0B192C]">
                    {uploading ? t.sell.uploading : t.sell.uploadPhotos}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">{t.sell.uploadHint}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploading || images.length >= 8}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                {images.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((url, idx) => (
                      <div key={url} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200">
                        <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-600 rounded-lg border border-slate-200 cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.sell.listingTitle}</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`${brand} ${model} ${year}`}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.region}</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {UZBEKISTAN_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">UZS ({t.catalog.priceRange})</label>
              <input
                type="number"
                min={1000000}
                step={500000}
                value={priceUzs}
                onChange={(e) => setPriceUzs(e.target.value)}
                placeholder="265000000"
                className="w-full px-3.5 py-2.5 text-base font-mono font-bold border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.sell.descriptionUz}</label>
              <textarea
                rows={4}
                value={descriptionUz}
                onChange={(e) => setDescriptionUz(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.sell.descriptionRu}</label>
              <textarea
                rows={3}
                value={descriptionRu}
                onChange={(e) => setDescriptionRu(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <VehicleImage
                  src={images[0]}
                  alt={computedTitle}
                  categorySlug={categorySlug}
                  bodyType={selectedModelObj?.body_type || editListing?.body_type || 'sedan'}
                  color={color}
                  brand={brand}
                  model={model}
                />
              </div>
              <div className="space-y-3">
                <p className="text-xs font-mono text-slate-500">
                  {selectedCategory ? (lang === 'uz' ? selectedCategory.name_uz : selectedCategory.name_ru) : ''} · {year}
                  {categorySlug !== 'special' ? ` · ${formatKm(mileageKm, lang)}` : ''} · {region}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0B192C]">{computedTitle}</h2>
                <p className="font-mono text-2xl font-bold text-blue-700">{formatUzs(Number(priceUzs || 0), lang)}</p>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs">
                  {activeCategorySpecs.map((spec) => (
                    <div key={spec.id} className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">{lang === 'uz' ? spec.label_uz : spec.label_ru}:</span>
                      <span className="font-semibold text-[#0B192C] font-mono">
                        {formatSpecValue(spec, specsValues[spec.field_key], lang)}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-sm text-slate-700 pt-2 border-t border-slate-100 whitespace-pre-line">
                  {lang === 'uz' ? descriptionUz : descriptionRu || descriptionUz}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
              {t.sell.previewNote}
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:border-slate-400 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.sell.prev}</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => goStep(step + 1)}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl cursor-pointer"
            >
              <span>{t.sell.next}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? '...' : editListing ? t.sell.saveChanges : t.sell.publish}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
