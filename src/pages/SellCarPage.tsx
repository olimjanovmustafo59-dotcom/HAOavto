import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
  Home,
  Loader2,
  MapPin,
  Phone,
  Trash2,
  Upload,
} from 'lucide-react';
import { AccidentSeverity, Listing, PaintCondition } from '../types';
import { useApp } from '../context/AppContext';
import { formatUzs, useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS, YEARS_LIST } from '../constants/uzbekistan';
import { BrandDropdown, ModelDropdown } from '../components/BrandModelSelector';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  createListing,
  updateListingOwner,
  uploadListingPhoto,
} from '../services/firebaseMarketplace';
import { formatFirestoreErrorMessage } from '../firebase';

const SIMPLIFIED_OPTIONAL_SPEC_KEYS: Record<string, string[]> = {
  passenger: ['fuel_type', 'transmission'],
  special: ['equipment_type', 'operating_weight', 'lifting_capacity'],
  moto: ['moto_type', 'fuel_or_battery'],
  trucks: ['truck_type', 'load_capacity', 'fuel_type'],
  buses: ['bus_type', 'seat_capacity', 'fuel_type', 'transmission'],
  electric: ['ev_type', 'range_km'],
};

export function SellCarPage({ editListing }: { editListing?: Listing }) {
  const {
    lang,
    firebaseUser,
    user,
    categories,
    brands,
    specifications,
    navigate,
    setAuthModalOpen,
    setAuthModalMode,
    bumpListingsVersion,
  } = useApp();
  const t = useTranslations(lang);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active === 1),
    [categories]
  );

  const [categorySlug, setCategorySlug] = useState<string>(editListing?.category_slug || 'passenger');
  const [brand, setBrand] = useState(editListing?.brand || '');
  const [brandId, setBrandId] = useState<number>(editListing?.brand_id || 0);
  const [model, setModel] = useState(editListing?.model || '');
  const [modelId, setModelId] = useState<number>(editListing?.model_id || 0);
  const [year, setYear] = useState<number>(editListing?.year || new Date().getFullYear());
  const [priceUzs, setPriceUzs] = useState<string>(editListing ? String(editListing.price_uzs) : '');
  const [mileageKm, setMileageKm] = useState<string>(editListing ? String(editListing.mileage_km) : '');
  const [workingHours, setWorkingHours] = useState<string>(
    editListing?.specs?.working_hours !== undefined ? String(editListing.specs.working_hours) : ''
  );
  const [region, setRegion] = useState<string>(editListing?.region || user?.region || UZBEKISTAN_REGIONS[0]);
  const [city, setCity] = useState<string>(editListing?.city || editListing?.inspection?.basic?.city || '');
  const [contactPhone, setContactPhone] = useState<string>(
    editListing?.seller_phone || editListing?.contact_phone || user?.phone || ''
  );
  const [images, setImages] = useState<string[]>(editListing?.images || []);
  const [descriptionUz, setDescriptionUz] = useState<string>(editListing?.description_uz || '');

  // Optional section (collapsed by default)
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [specsValues, setSpecsValues] = useState<Record<string, string>>(() => {
    if (!editListing?.specs) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(editListing.specs)) {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        out[k] = String(v);
      }
    }
    return out;
  });
  const [condition, setCondition] = useState<string>(
    editListing?.condition && editListing.condition !== 'not_specified' ? editListing.condition : ''
  );
  const [paintCondition, setPaintCondition] = useState<PaintCondition>(
    editListing?.inspection?.body_paint?.paint_condition || 'not_specified'
  );
  const [accidentStatus, setAccidentStatus] = useState<AccidentSeverity>(
    editListing?.inspection?.accident_history?.accident_status || 'unknown'
  );

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publishedId, setPublishedId] = useState<string | null>(null);

  // Sync user phone / region when user finishes signing in on this screen
  useEffect(() => {
    if (!editListing && user) {
      if (!contactPhone && user.phone) setContactPhone(user.phone);
      if (!region && user.region) setRegion(user.region);
    }
  }, [user, editListing, contactPhone, region]);

  const activeCategoryObj = useMemo(
    () => activeCategories.find((c) => c.slug === categorySlug) || activeCategories[0],
    [activeCategories, categorySlug]
  );

  const activeCategorySpecs = useMemo(() => {
    if (!activeCategoryObj) return [];
    return specifications.filter((s) => s.category_id === activeCategoryObj.id);
  }, [specifications, activeCategoryObj]);

  const optionalSpecs = useMemo(() => {
    const allowedKeys = SIMPLIFIED_OPTIONAL_SPEC_KEYS[categorySlug];
    if (!allowedKeys) {
      return activeCategorySpecs.filter((s) => s.field_key !== 'working_hours').slice(0, 3);
    }
    return allowedKeys
      .map((k) => activeCategorySpecs.find((s) => s.field_key === k))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [categorySlug, activeCategorySpecs]);

  const autoGeneratedTitle = useMemo(() => {
    if (brand && model) return `${brand} ${model} ${year}`;
    if (brand) return `${brand} ${year}`;
    return `${t.sell.listingTitle} — ${year}`;
  }, [brand, model, year, t.sell.listingTitle]);

  const handleCategoryChange = (nextSlug: string) => {
    if (editListing || nextSlug === categorySlug) return;
    setCategorySlug(nextSlug);
    setBrand('');
    setBrandId(0);
    setModel('');
    setModelId(0);
    setSpecsValues({});
    setPaintCondition('not_specified');
    setError('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !firebaseUser) return;
    setError('');
    setUploading(true);
    try {
      const selected = Array.from(files).slice(0, 8 - images.length);
      const uploadedUrls: string[] = [];
      for (const file of selected) {
        const url = await uploadListingPhoto(firebaseUser.uid, file);
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls].slice(0, 8));
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (code.includes('unauthorized') || code.includes('bucket-not-found') || rawMsg.toLowerCase().includes('storage')) {
        setError(
          lang === 'uz'
            ? "Firebase Storage ruxsatlari yoqilmagan. Firebase Console → Storage bo'limida storage.rules ni yoqing yoki pastga to'g'ridan-to'g'ri rasm havolasini (https://...) kiriting."
            : 'Firebase Storage ещё не настроен. Включите storage.rules в Firebase Console → Storage или вставьте прямую ссылку на фото (https://...).'
        );
      } else if (rawMsg === 'UNSUPPORTED_IMAGE_TYPE') {
        setError(
          lang === 'uz'
            ? 'Faqat JPG, PNG yoki WebP rasmlar qabul qilinadi.'
            : 'Поддерживаются только изображения JPG, PNG или WebP.'
        );
      } else {
        setError(lang === 'uz' ? 'Rasm yuklashda xatolik yuz berdi' : 'Ошибка при загрузке фото');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://')) {
      setError(
        lang === 'uz'
          ? 'Rasm havolasi https:// bilan boshlanishi kerak.'
          : 'Ссылка на фото должна начинаться с https://.'
      );
      return;
    }
    if (images.length >= 8) return;
    setError('');
    setImages((prev) => [...prev, trimmed].slice(0, 8));
    setImageUrlInput('');
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSpecChange = (key: string, val: string) => {
    setSpecsValues((prev) => ({ ...prev, [key]: val }));
  };

  const validateForm = (): string | null => {
    if (!categorySlug) {
      return t.selectors.selectCategory;
    }
    if (!brand) {
      return t.selectors.selectBrand;
    }
    if (!model) {
      return t.selectors.selectModel;
    }
    if (!Number.isInteger(year) || year < 1970 || year > 2027) {
      return lang === 'uz' ? "Ishlab chiqarilgan yilni to'g'ri tanlang" : 'Укажите корректный год выпуска';
    }
    const numPrice = Number(priceUzs);
    if (!Number.isFinite(numPrice) || numPrice < 1_000_000) {
      return lang === 'uz'
        ? "Narx kamida 1 000 000 so'm bo'lishi kerak"
        : 'Цена должна быть не менее 1 000 000 сум';
    }
    if (categorySlug === 'special') {
      const numHours = Number(workingHours);
      if (workingHours.trim() === '' || !Number.isFinite(numHours) || numHours < 0) {
        return lang === 'uz'
          ? 'Ishlagan soatini (moto-soat) kiriting'
          : 'Укажите наработку (моточасов)';
      }
    } else {
      const numKm = Number(mileageKm);
      if (mileageKm.trim() === '' || !Number.isFinite(numKm) || numKm < 0) {
        return lang === 'uz' ? 'Yurgan masofani (km) kiriting' : 'Укажите пробег (км)';
      }
    }
    if (!region || city.trim().length < 2) {
      return lang === 'uz' ? 'Hudud va shahar/tumanni kiriting' : 'Укажите регион и город/район';
    }
    if (contactPhone.trim().length < 9) {
      return lang === 'uz' ? "To'g'ri telefon raqamini kiriting" : 'Укажите корректный номер телефона';
    }
    if (images.length < 1) {
      return t.sell.photosRequiredError;
    }
    if (descriptionUz.trim().length < 10) {
      return lang === 'uz'
        ? 'Tavsif kamida 10 ta belgidan iborat bo‘lishi kerak'
        : 'Описание должно содержать минимум 10 символов';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !user) {
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const cleanSpecs: Record<string, string | number> = {};
      for (const spec of activeCategorySpecs) {
        const val = specsValues[spec.field_key];
        if (val !== undefined && String(val).trim() !== '') {
          cleanSpecs[spec.field_key] = spec.field_type === 'number' ? Number(val) : String(val).trim();
        }
      }
      if (categorySlug === 'special' && workingHours.trim() !== '') {
        cleanSpecs.working_hours = Number(workingHours);
      }

      const nextInspection = {
        ...(editListing?.inspection || {}),
        basic: {
          ...(editListing?.inspection?.basic || {}),
          city: city.trim(),
        },
        body_paint: {
          ...(editListing?.inspection?.body_paint || {}),
          paint_condition: paintCondition,
        },
        accident_history: {
          ...(editListing?.inspection?.accident_history || {}),
          accident_status: accidentStatus,
        },
      };

      const validCondition =
        condition === 'new' || condition === 'excellent' || condition === 'good' || condition === 'fair'
          ? condition
          : 'not_specified';

      const payload = {
        category_id: activeCategoryObj?.id || 1,
        category_slug: categorySlug,
        category_name_uz: activeCategoryObj?.name_uz || '',
        category_name_ru: activeCategoryObj?.name_ru || '',
        brand_id: brandId || undefined,
        model_id: modelId || undefined,
        brand,
        model,
        year,
        price_uzs: Number(priceUzs),
        mileage_km: categorySlug === 'special' ? Number(mileageKm || 0) : Number(mileageKm),
        region,
        city: city.trim(),
        contact_phone: contactPhone.trim(),
        condition: validCondition as Listing['condition'],
        specs: cleanSpecs,
        inspection: nextInspection,
        description_uz: descriptionUz.trim(),
        description_ru: descriptionUz.trim(),
        images,
      };

      if (editListing) {
        await updateListingOwner(editListing.id, user, payload);
        bumpListingsVersion();
        setPublishedId(editListing.id);
      } else {
        const created = await createListing(firebaseUser, user, payload);
        bumpListingsVersion();
        setPublishedId(created.id);
      }
    } catch (err) {
      setError(formatFirestoreErrorMessage(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  if (!firebaseUser || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 pb-28">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 text-center shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center mx-auto mb-4">
            <Camera className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#0F172A]">{t.sell.authRequiredTitle}</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{t.sell.authRequiredDesc}</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="flex-1 py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
            >
              {t.auth.submitLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className="flex-1 py-3 px-4 text-sm font-bold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              {t.auth.submitRegister}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (publishedId !== null) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10 pb-28">
        <div className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 text-center shadow-[0_4px_20px_rgba(16,185,129,0.08)]">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {t.sell.successTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{t.sell.successDesc}</p>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => navigate({ name: 'detail', id: publishedId })}
              className="w-full py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-blue-600/20"
            >
              <Eye className="w-4 h-4" />
              <span>{t.sell.viewPublishedListing}</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate({ name: 'home' })}
                className="py-2.5 px-4 text-sm font-bold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4 text-blue-600" />
                <span>{t.sell.goHomeFeed}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'account', tab: 'listings' })}
                className="py-2.5 px-4 text-sm font-bold text-slate-700 border border-slate-200 hover:border-blue-400 rounded-xl cursor-pointer"
              >
                {t.sell.goToMyListings}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const parsedPrice = Number(priceUzs);

  return (
    <div className="min-h-screen bg-slate-50/60 pb-28">
      <div className="max-w-2xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
        {/* Page Header */}
        <div className="px-1">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {editListing ? t.sell.editTitle : t.sell.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{t.sell.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* 1. Vehicle Category */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.sell.chooseCategory} <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {activeCategories.map((cat) => {
                const selected = categorySlug === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={Boolean(editListing)}
                    onClick={() => handleCategoryChange(cat.slug)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white border-transparent shadow-sm shadow-blue-600/20'
                        : 'bg-slate-50 border-slate-200/80 text-[#0F172A] hover:border-blue-300'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        selected ? 'bg-white/20 text-white' : 'bg-white text-blue-600 shadow-2xs'
                      }`}
                    >
                      <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold leading-snug line-clamp-2">
                      {lang === 'uz' ? cat.name_uz : cat.name_ru}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Brand, Model, Year + Auto-generated title */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.catalog.brand} <span className="text-red-500">*</span>
                </label>
                <BrandDropdown
                  value={brand}
                  category={categorySlug}
                  brands={brands}
                  allowAll={false}
                  disabled={Boolean(editListing)}
                  onChange={(nextBrand, brandObj) => {
                    setBrand(nextBrand);
                    setBrandId(brandObj?.id || 0);
                    setModel('');
                    setModelId(0);
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.catalog.model} <span className="text-red-500">*</span>
                </label>
                <ModelDropdown
                  brand={brand}
                  category={categorySlug}
                  value={model}
                  allowAll={false}
                  disabled={Boolean(editListing)}
                  onChange={(nextModel, modelObj) => {
                    setModel(nextModel);
                    setModelId(modelObj?.id || 0);
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sell-year" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.detail.year} <span className="text-red-500">*</span>
                </label>
                <select
                  id="sell-year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  disabled={Boolean(editListing)}
                  className="w-full h-[44px] px-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 disabled:opacity-60"
                >
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.sell.listingTitle}
                </label>
                <div className="h-[44px] px-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center text-sm font-bold text-[#0F172A] truncate">
                  {autoGeneratedTitle}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Price & Mileage / Working Hours */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sell-price" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {lang === 'uz' ? "Narx (so'm)" : 'Цена (сум)'} <span className="text-red-500">*</span>
                </label>
                <input
                  id="sell-price"
                  type="number"
                  min={1000000}
                  step={500000}
                  required
                  value={priceUzs}
                  onChange={(e) => setPriceUzs(e.target.value)}
                  placeholder="145000000"
                  className="w-full h-[44px] px-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                />
                {Number.isFinite(parsedPrice) && parsedPrice >= 1_000_000 && (
                  <p className="text-[11px] font-semibold text-blue-700 mt-1 font-mono tabular-nums">
                    {formatUzs(parsedPrice, lang)}
                  </p>
                )}
              </div>

              {categorySlug === 'special' ? (
                <div>
                  <label htmlFor="sell-hours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.sell.workingHoursLabel} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="sell-hours"
                    type="number"
                    min={0}
                    required
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    placeholder="1200"
                    className="w-full h-[44px] px-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="sell-mileage" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.sell.mileageRequiredHint} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="sell-mileage"
                    type="number"
                    min={0}
                    required
                    value={mileageKm}
                    onChange={(e) => setMileageKm(e.target.value)}
                    placeholder="45000"
                    className="w-full h-[44px] px-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>
              )}
            </div>
          </section>

          {/* 4. Region, City & Phone */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sell-region" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.catalog.region} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="sell-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full h-[44px] pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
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
                <label htmlFor="sell-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.sell.cityLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  id="sell-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={t.sell.cityPlaceholder}
                  className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sell-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.sell.phoneLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="sell-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={t.sell.phonePlaceholder}
                  className="w-full h-[44px] pl-9 pr-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* 5. Vehicle Photos (Minimum 1) */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">
                  {t.sell.uploadPhotos} <span className="text-red-500">*</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{t.sell.uploadHint}</p>
              </div>
              <span className="text-xs font-mono font-bold text-blue-700 tabular-nums">
                {images.length} / 8
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 group"
                >
                  <img src={url} alt={`Vehicle ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold">
                      {t.sell.mainPhotoBadge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label={t.account.delete}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-950/75 text-white flex items-center justify-center cursor-pointer hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {images.length < 8 && (
                <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/40 flex flex-col items-center justify-center gap-1.5 text-center p-2 cursor-pointer transition-colors">
                  {uploading ? (
                    <>
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span className="text-[11px] font-semibold text-blue-700">{t.sell.uploading}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-blue-600" />
                      <span className="text-[11px] font-bold text-slate-700">
                        {lang === 'uz' ? 'Rasm tanlash' : 'Добавить фото'}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploading}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {images.length < 8 && (
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder={
                    lang === 'uz'
                      ? 'Yoki rasm havolasini kiriting (https://...)'
                      : 'Или вставьте ссылку на фото (https://...)'
                  }
                  className="flex-1 h-10 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="h-10 px-3.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl cursor-pointer shrink-0"
                >
                  {lang === 'uz' ? "Qo'shish" : 'Добавить'}
                </button>
              </div>
            )}
          </section>

          {/* 6. Short Description */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-2 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <label htmlFor="sell-desc" className="block text-xs font-semibold text-slate-700">
              {t.sell.descriptionUz} <span className="text-red-500">*</span>
            </label>
            <textarea
              id="sell-desc"
              rows={4}
              required
              minLength={10}
              value={descriptionUz}
              onChange={(e) => setDescriptionUz(e.target.value)}
              placeholder={t.sell.descriptionPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 resize-y"
            />
          </section>

          {/* 7. Collapsed Optional Fields Accordion ("Qo‘shimcha ma'lumotlar") */}
          <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <button
              type="button"
              aria-expanded={optionalOpen}
              onClick={() => setOptionalOpen((o) => !o)}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                  {t.sell.optionalAccordionTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{t.sell.optionalAccordionHint}</p>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                  optionalOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {optionalOpen && (
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {optionalSpecs.map((spec) => {
                  const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
                  const unit = lang === 'uz' ? spec.unit_uz : spec.unit_ru;
                  const val = specsValues[spec.field_key] || '';

                  return (
                    <div key={spec.id}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {label}
                        {unit ? ` (${unit})` : ''}
                      </label>
                      {spec.field_type === 'select' ? (
                        <select
                          value={val}
                          onChange={(e) => handleSpecChange(spec.field_key, e.target.value)}
                          className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                        >
                          <option value="">{t.inspection.notSpecified}</option>
                          {spec.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {lang === 'uz' ? opt.label_uz : opt.label_ru}
                            </option>
                          ))}
                        </select>
                      ) : spec.field_type === 'number' ? (
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={val}
                          onChange={(e) => handleSpecChange(spec.field_key, e.target.value)}
                          placeholder={unit ? `... ${unit}` : ''}
                          className="w-full h-[44px] px-3.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                        />
                      ) : (
                        <input
                          type="text"
                          value={val}
                          onChange={(e) => handleSpecChange(spec.field_key, e.target.value)}
                          className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                        />
                      )}
                    </div>
                  );
                })}

                {/* Vehicle Condition */}
                <div>
                  <label htmlFor="sell-condition" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.detail.condition}
                  </label>
                  <select
                    id="sell-condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="">{t.inspection.notSpecified}</option>
                    <option value="excellent">{t.labels.condition.excellent}</option>
                    <option value="good">{t.labels.condition.good}</option>
                    <option value="fair">{t.labels.condition.fair}</option>
                  </select>
                </div>

                {/* Body Paint Condition (Passenger & Electric) */}
                {(categorySlug === 'passenger' || categorySlug === 'electric') && (
                  <div>
                    <label htmlFor="sell-paint" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.sell.paintConditionLabel}
                    </label>
                    <select
                      id="sell-paint"
                      value={paintCondition}
                      onChange={(e) => setPaintCondition(e.target.value as PaintCondition)}
                      className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                    >
                      <option value="not_specified">{t.inspection.notSpecified}</option>
                      <option value="original">{t.sell.paintOptions.original}</option>
                      <option value="partially_repainted">{t.sell.paintOptions.partially_repainted}</option>
                      <option value="fully_repainted">{t.sell.paintOptions.fully_repainted}</option>
                    </select>
                  </div>
                )}

                {/* Accident History */}
                <div>
                  <label htmlFor="sell-accident" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.sell.accidentLabel}
                  </label>
                  <select
                    id="sell-accident"
                    value={accidentStatus}
                    onChange={(e) => setAccidentStatus(e.target.value as AccidentSeverity)}
                    className="w-full h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="unknown">{t.sell.accidentOptions.unknown}</option>
                    <option value="no_accidents">{t.sell.accidentOptions.no_accidents}</option>
                    <option value="had_accident">{t.sell.accidentOptions.had_accident}</option>
                  </select>
                </div>
              </div>
            )}
          </section>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Submit CTA */}
          <div className="pt-1 space-y-2">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-sm sm:text-base font-extrabold shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editListing ? t.sell.saveChanges : t.sell.publish}</span>
            </button>
            <p className="text-[11px] text-center text-slate-500">{t.sell.previewNote}</p>
          </div>
        </form>
      </div>
    </div>
  );
}
