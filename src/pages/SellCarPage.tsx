import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Edit3,
  Film,
  ImagePlus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  AccidentSeverity,
  BodyPartCondition,
  BodyPartKey,
  Brand,
  BrandModel,
  ComponentGrade,
  Listing,
  VehicleInspectionData,
  YesNoUnknown,
} from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatSpecValue, formatUzs, useTranslations } from '../i18n/translations';
import {
  CAR_COLORS,
  CONDITIONS,
  ENGINE_CAPACITIES,
  INTERIOR_EQUIPMENT_OPTIONS,
  PHOTO_SLOTS_PASSENGER,
  UZBEKISTAN_REGIONS,
  YEARS_LIST,
} from '../constants/uzbekistan';
import { VehicleImage } from '../components/VehicleImage';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandDropdown, ModelDropdown } from '../components/BrandModelSelector';
import { DynamicSpecFields } from '../components/DynamicSpecFields';
import { BodyDiagram } from '../components/BodyDiagram';
import { apiFetch } from '../services/apiClient';

function SegmentedChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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

  // Basic Info extensions
  const [trim, setTrim] = useState(editListing?.inspection?.basic?.trim || '');
  const [city, setCity] = useState(editListing?.inspection?.basic?.city || '');
  const [priceUzs, setPriceUzs] = useState(editListing?.price_uzs ? String(editListing.price_uzs) : '');
  const [region, setRegion] = useState(editListing?.region || user?.region || UZBEKISTAN_REGIONS[0]);
  const [mileageKm, setMileageKm] = useState(editListing?.mileage_km ?? 0);
  const [color, setColor] = useState(editListing?.color || 'white');
  const [vin, setVin] = useState(editListing?.vin || '');

  // Specs
  const [specsValues, setSpecsValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (editListing?.specs) {
      for (const [k, v] of Object.entries(editListing.specs)) {
        initial[k] = String(v ?? '');
      }
    }
    return initial;
  });

  // Engine & Gearbox condition (no optimistic defaults!)
  const [engineCondition, setEngineCondition] = useState<ComponentGrade>(
    editListing?.inspection?.engine_gearbox?.engine_condition || 'not_specified'
  );
  const [gearboxCondition, setGearboxCondition] = useState<ComponentGrade>(
    editListing?.inspection?.engine_gearbox?.gearbox_condition || 'not_specified'
  );

  // Body & Paint (no optimistic defaults!)
  const [hasBeenRepainted, setHasBeenRepainted] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.has_been_repainted || 'unknown'
  );
  const [originalPaintPreserved, setOriginalPaintPreserved] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.original_paint_preserved || 'unknown'
  );
  const [hasRepaintedPanels, setHasRepaintedPanels] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.has_repainted_panels || 'unknown'
  );
  const [hasReplacedPanels, setHasReplacedPanels] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.has_replaced_panels || 'unknown'
  );
  const [hasPutty, setHasPutty] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.has_putty || 'unknown'
  );
  const [hasRustCorrosion, setHasRustCorrosion] = useState<YesNoUnknown>(
    editListing?.inspection?.body_paint?.has_rust_corrosion || 'unknown'
  );
  const [bodyParts, setBodyParts] = useState<Partial<Record<BodyPartKey, BodyPartCondition>>>(
    editListing?.inspection?.body_paint?.parts || {}
  );

  // Accident History (never default to no_accidents!)
  const [accidentStatus, setAccidentStatus] = useState<AccidentSeverity>(
    editListing?.inspection?.accident_history?.accident_status || 'unknown'
  );
  const [chassisDamaged, setChassisDamaged] = useState<YesNoUnknown>(
    editListing?.inspection?.accident_history?.chassis_damaged || 'unknown'
  );
  const [airbagsDeployed, setAirbagsDeployed] = useState<YesNoUnknown>(
    editListing?.inspection?.accident_history?.airbags_deployed || 'unknown'
  );
  const [majorRepairs, setMajorRepairs] = useState<YesNoUnknown>(
    editListing?.inspection?.accident_history?.major_repairs || 'unknown'
  );
  const [currentTechnicalIssues, setCurrentTechnicalIssues] = useState<YesNoUnknown>(
    editListing?.inspection?.accident_history?.current_technical_issues || 'unknown'
  );
  const [issuesNote, setIssuesNote] = useState(editListing?.inspection?.accident_history?.issues_note || '');

  // Technical Condition
  const [suspension, setSuspension] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.suspension || 'not_specified'
  );
  const [brakes, setBrakes] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.brakes || 'not_specified'
  );
  const [steering, setSteering] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.steering || 'not_specified'
  );
  const [electrical, setElectrical] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.electrical || 'not_specified'
  );
  const [airConditioning, setAirConditioning] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.air_conditioning || 'not_specified'
  );
  const [tires, setTires] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.tires || 'not_specified'
  );
  const [battery, setBattery] = useState<ComponentGrade>(
    editListing?.inspection?.technical?.battery || 'not_specified'
  );

  // Interior Condition
  const [seatsCond, setSeatsCond] = useState<ComponentGrade>(
    editListing?.inspection?.interior?.seats || 'not_specified'
  );
  const [dashboardCond, setDashboardCond] = useState<ComponentGrade>(
    editListing?.inspection?.interior?.dashboard || 'not_specified'
  );
  const [steeringWheelCond, setSteeringWheelCond] = useState<ComponentGrade>(
    editListing?.inspection?.interior?.steering_wheel || 'not_specified'
  );
  const [cleanliness, setCleanliness] = useState<'clean' | 'average' | 'needs_cleaning' | 'not_specified'>(
    editListing?.inspection?.interior?.cleanliness || 'not_specified'
  );
  const [smoking, setSmoking] = useState<'non_smoking' | 'smoking' | 'unknown'>(
    editListing?.inspection?.interior?.smoking || 'unknown'
  );
  const [equipment, setEquipment] = useState<string[]>(editListing?.inspection?.interior?.equipment || []);

  // Media
  const [images, setImages] = useState<string[]>(editListing?.images || []);
  const [photoSlots, setPhotoSlots] = useState<Record<string, string[]>>(
    editListing?.inspection?.media?.photo_slots || {}
  );
  const [videoUrl, setVideoUrl] = useState(editListing?.inspection?.media?.video_url || '');
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Additional info
  const [condition, setCondition] = useState<Listing['condition']>(editListing?.condition || 'good');
  const [ownersCount, setOwnersCount] = useState(editListing?.owners_count || 1);
  const [registered, setRegistered] = useState<YesNoUnknown>(
    editListing?.inspection?.additional?.registered || 'unknown'
  );
  const [pledgedOrLoan, setPledgedOrLoan] = useState<YesNoUnknown>(
    editListing?.inspection?.additional?.pledged_or_loan || 'unknown'
  );
  const [negotiable, setNegotiable] = useState<YesNoUnknown>(
    editListing?.inspection?.additional?.negotiable || 'unknown'
  );
  const [exchangePossible, setExchangePossible] = useState<YesNoUnknown>(
    editListing?.inspection?.additional?.exchange_possible || 'unknown'
  );
  const [title, setTitle] = useState(editListing?.title || '');
  const [descriptionUz, setDescriptionUz] = useState(editListing?.description_uz || '');
  const [descriptionRu, setDescriptionRu] = useState(editListing?.description_ru || '');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isPassenger = categorySlug === 'passenger';
  const totalSteps = isPassenger ? 9 : 5;
  const stepsLabels = isPassenger ? t.inspection.stepsPassenger : t.inspection.stepsCategory;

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

  const gradeOptions: { value: ComponentGrade; label: string }[] = [
    { value: 'excellent', label: t.inspection.grades.excellent },
    { value: 'good', label: t.inspection.grades.good },
    { value: 'needs_repair', label: t.inspection.grades.needs_repair },
    { value: 'not_specified', label: t.inspection.grades.not_specified },
  ];

  const ynuOptions: { value: YesNoUnknown; label: string }[] = [
    { value: 'yes', label: t.inspection.yesNoUnknown.yes },
    { value: 'no', label: t.inspection.yesNoUnknown.no },
    { value: 'unknown', label: t.inspection.yesNoUnknown.unknown },
  ];

  const handleSlotUpload = async (slotKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setError('');
    setUploadingSlot(slotKey);
    try {
      const formData = new FormData();
      Array.from(fileList)
        .slice(0, 4)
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
        const newUrls = (data.urls || []) as string[];
        if (slotKey === 'general') {
          setImages((prev) => [...prev, ...newUrls].slice(0, 16));
        } else {
          setPhotoSlots((prev) => {
            const nextSlotUrls = [...(prev[slotKey] || []), ...newUrls].slice(0, 4);
            const nextSlots = { ...prev, [slotKey]: nextSlotUrls };
            // Synchronize flat images array cleanly
            const ordered: string[] = [];
            for (const s of PHOTO_SLOTS_PASSENGER) {
              for (const u of nextSlots[s.key] || []) {
                if (!ordered.includes(u)) ordered.push(u);
              }
            }
            setImages(ordered.slice(0, 16));
            return nextSlots;
          });
        }
      }
    } catch {
      setError('Upload failed');
    } finally {
      setUploadingSlot(null);
      e.target.value = '';
    }
  };

  const removeSlotPhoto = (slotKey: string, idx: number) => {
    if (slotKey === 'general') {
      setImages((prev) => prev.filter((_, i) => i !== idx));
      return;
    }
    setPhotoSlots((prev) => {
      const nextSlotUrls = (prev[slotKey] || []).filter((_, i) => i !== idx);
      const nextSlots = { ...prev, [slotKey]: nextSlotUrls };
      const ordered: string[] = [];
      for (const s of PHOTO_SLOTS_PASSENGER) {
        for (const u of nextSlots[s.key] || []) {
          if (!ordered.includes(u)) ordered.push(u);
        }
      }
      setImages(ordered.slice(0, 16));
      return nextSlots;
    });
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append('video', file);
      const res = await apiFetch('/api/upload-video', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Video upload failed');
      } else if (data.url) {
        setVideoUrl(data.url);
      }
    } catch {
      setError('Video upload failed');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleSpecChange = (key: string, val: string) => {
    setSpecsValues((prev) => ({ ...prev, [key]: val }));
  };

  const toggleEquipment = (key: string) => {
    setEquipment((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const validateBasicStep = (): boolean => {
    if (!selectedCategory) {
      setError(t.selectors.selectCategoryFirst);
      return false;
    }
    if (!brand.trim() || !model.trim()) {
      setError(lang === 'uz' ? 'Marka va modelni tanlang' : 'Выберите марку и модель');
      return false;
    }
    const parsedPrice = Number(priceUzs);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1000000) {
      setError(lang === 'uz' ? "Narx kamida 1 000 000 so'm bo'lishi kerak" : 'Укажите корректную цену (минимум 1 000 000 сум)');
      return false;
    }
    if (mileageKm < 0) {
      setError(lang === 'uz' ? "Yurgan masofa noto'g'ri" : 'Некорректный пробег');
      return false;
    }
    return true;
  };

  const validateSpecsStep = (): boolean => {
    for (const spec of activeCategorySpecs) {
      if (spec.is_required === 1) {
        const val = (specsValues[spec.field_key] ?? '').trim();
        if (!val) {
          const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
          setError(lang === 'uz' ? `"${label}" maydonini to'ldiring` : `Заполните обязательное поле «${label}»`);
          return false;
        }
        if (spec.field_type === 'number' && (Number.isNaN(Number(val)) || Number(val) < 0)) {
          const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
          setError(lang === 'uz' ? `"${label}" son qiymati bo'lishi kerak` : `Поле «${label}» должно быть числом`);
          return false;
        }
      }
    }
    return true;
  };

  const validateStep = (targetStep: number): boolean => {
    setError('');
    if (targetStep <= step) return true;

    if (step === 1 && !validateBasicStep()) return false;

    if (step === 2 && !validateSpecsStep()) return false;

    if (isPassenger && step === 7 && !editListing) {
      const missing = PHOTO_SLOTS_PASSENGER.some((s) => s.required && (!photoSlots[s.key] || photoSlots[s.key].length === 0));
      if (missing) {
        setError(t.inspection.missingRequiredPhotos);
        return false;
      }
    }

    const descriptionStep = isPassenger ? 8 : 4;
    if (step === descriptionStep) {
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const computedTitle = title.trim() || `${brand} ${model} ${year}${trim ? ` ${trim}` : ''}`;

  const inspectionPayload: VehicleInspectionData = {
    basic: {
      trim: trim.trim(),
      city: city.trim(),
    },
    engine_gearbox: {
      engine_condition: engineCondition,
      gearbox_condition: gearboxCondition,
    },
    body_paint: {
      has_been_repainted: hasBeenRepainted,
      original_paint_preserved: originalPaintPreserved,
      has_repainted_panels: hasRepaintedPanels,
      has_replaced_panels: hasReplacedPanels,
      has_putty: hasPutty,
      has_rust_corrosion: hasRustCorrosion,
      parts: bodyParts,
    },
    accident_history: {
      accident_status: accidentStatus,
      chassis_damaged: chassisDamaged,
      airbags_deployed: airbagsDeployed,
      major_repairs: majorRepairs,
      current_technical_issues: currentTechnicalIssues,
      issues_note: issuesNote.trim(),
    },
    technical: {
      suspension,
      brakes,
      steering,
      electrical,
      air_conditioning: airConditioning,
      tires,
      battery,
    },
    interior: {
      seats: seatsCond,
      dashboard: dashboardCond,
      steering_wheel: steeringWheelCond,
      cleanliness,
      smoking,
      equipment,
    },
    media: {
      photo_slots: photoSlots,
      video_url: videoUrl.trim(),
    },
    additional: {
      registered,
      pledged_or_loan: pledgedOrLoan,
      negotiable,
      exchange_possible: exchangePossible,
    },
  };

  const handlePublish = async () => {
    setError('');
    if (!validateBasicStep() || !validateSpecsStep()) return;
    if (descriptionUz.trim().length < 10) {
      setError(
        lang === 'uz'
          ? "Tavsif kamida 10 ta belgidan iborat bo'lishi kerak"
          : 'Описание должно содержать минимум 10 символов'
      );
      return;
    }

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
          inspection: inspectionPayload,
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

  const renderBasicStep = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          {t.sell.chooseCategory}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                  setStep(1);
                }}
                className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-2.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-slate-50 hover:bg-white text-[#0F172A] border-slate-200 hover:border-blue-500'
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.brand} *</label>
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
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.model} *</label>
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
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.year} *</label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            disabled={Boolean(editListing)}
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl bg-white disabled:opacity-60 min-h-[44px]"
          >
            {YEARS_LIST.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.inspection.trim}</label>
          <input
            type="text"
            maxLength={80}
            value={trim}
            onChange={(e) => setTrim(e.target.value)}
            placeholder={t.inspection.trimPlaceholder}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">UZS ({t.catalog.priceRange}) *</label>
          <input
            type="number"
            min={1000000}
            step={500000}
            value={priceUzs}
            onChange={(e) => setPriceUzs(e.target.value)}
            placeholder="265000000"
            className="w-full px-3.5 py-2.5 text-sm font-mono font-bold border border-slate-300 rounded-xl"
          />
          {Number(priceUzs) >= 1000000 && (
            <p className="text-[11px] font-mono text-blue-700 mt-1">{formatUzs(Number(priceUzs), lang)}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.catalog.region} *</label>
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

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.inspection.city}</label>
          <input
            type="text"
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={t.inspection.cityPlaceholder}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
          />
        </div>

        {categorySlug !== 'special' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.detail.mileage} *</label>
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
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.detail.vin} <span className="text-slate-400 font-normal">({t.inspection.optionalBadge})</span>
          </label>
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
  );

  const renderEngineAndSpecsStep = () => {
    if (!isPassenger) {
      return (
        <div className="space-y-6">
          <DynamicSpecFields mode="form" specs={activeCategorySpecs} values={specsValues} onChange={handleSpecChange} />
          <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SegmentedChoice
              label={t.inspection.engineCondition}
              value={engineCondition}
              options={gradeOptions}
              onChange={setEngineCondition}
            />
            <SegmentedChoice
              label={t.inspection.gearboxCondition}
              value={gearboxCondition}
              options={gradeOptions}
              onChange={setGearboxCondition}
            />
            <SegmentedChoice
              label={t.inspection.technicalFields.brakes}
              value={brakes}
              options={gradeOptions}
              onChange={setBrakes}
            />
            <SegmentedChoice
              label={t.inspection.technicalFields.electrical}
              value={electrical}
              options={gradeOptions}
              onChange={setElectrical}
            />
            <SegmentedChoice
              label={t.inspection.technicalFields.tires}
              value={tires}
              options={gradeOptions}
              onChange={setTires}
            />
            <SegmentedChoice
              label={t.inspection.technicalFields.battery}
              value={battery}
              options={gradeOptions}
              onChange={setBattery}
            />
          </div>
        </div>
      );
    }

    const fuelSpec = activeCategorySpecs.find((s) => s.field_key === 'fuel_type');
    const transSpec = activeCategorySpecs.find((s) => s.field_key === 'transmission');
    const bodySpec = activeCategorySpecs.find((s) => s.field_key === 'body_type');
    const driveSpec = activeCategorySpecs.find((s) => s.field_key === 'drivetrain');

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.inspection.engineCapacitySelect} <span className="text-red-600">*</span>
            </label>
            <select
              value={ENGINE_CAPACITIES.includes(specsValues.engine_capacity as (typeof ENGINE_CAPACITIES)[number]) ? specsValues.engine_capacity : specsValues.engine_capacity ? '__custom__' : ''}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  handleSpecChange('engine_capacity', e.target.value);
                }
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
            >
              <option value="">{lang === 'uz' ? 'Tanlang...' : 'Выберите...'}</option>
              {ENGINE_CAPACITIES.map((cap) => (
                <option key={cap} value={cap}>
                  {cap}
                </option>
              ))}
              {specsValues.engine_capacity &&
                !ENGINE_CAPACITIES.includes(specsValues.engine_capacity as (typeof ENGINE_CAPACITIES)[number]) && (
                  <option value="__custom__">{specsValues.engine_capacity}</option>
                )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.inspection.horsepowerLabel}</label>
            <input
              type="number"
              min={0}
              value={specsValues.horsepower || ''}
              onChange={(e) => handleSpecChange('horsepower', e.target.value)}
              placeholder="150"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
            />
          </div>

          {fuelSpec && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'uz' ? fuelSpec.label_uz : fuelSpec.label_ru} <span className="text-red-600">*</span>
              </label>
              <select
                value={specsValues.fuel_type || ''}
                onChange={(e) => handleSpecChange('fuel_type', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">{lang === 'uz' ? 'Tanlang...' : 'Выберите...'}</option>
                {fuelSpec.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'uz' ? opt.label_uz : opt.label_ru}
                  </option>
                ))}
              </select>
            </div>
          )}

          {transSpec && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'uz' ? transSpec.label_uz : transSpec.label_ru} <span className="text-red-600">*</span>
              </label>
              <select
                value={specsValues.transmission || ''}
                onChange={(e) => handleSpecChange('transmission', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">{lang === 'uz' ? 'Tanlang...' : 'Выберите...'}</option>
                {transSpec.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'uz' ? opt.label_uz : opt.label_ru}
                  </option>
                ))}
              </select>
            </div>
          )}

          {bodySpec && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'uz' ? bodySpec.label_uz : bodySpec.label_ru} <span className="text-red-600">*</span>
              </label>
              <select
                value={specsValues.body_type || ''}
                onChange={(e) => handleSpecChange('body_type', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">{lang === 'uz' ? 'Tanlang...' : 'Выберите...'}</option>
                {bodySpec.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'uz' ? opt.label_uz : opt.label_ru}
                  </option>
                ))}
              </select>
            </div>
          )}

          {driveSpec && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'uz' ? driveSpec.label_uz : driveSpec.label_ru}
              </label>
              <select
                value={specsValues.drivetrain || ''}
                onChange={(e) => handleSpecChange('drivetrain', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">{t.inspection.notSpecified}</option>
                {driveSpec.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'uz' ? opt.label_uz : opt.label_ru}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <SegmentedChoice
            label={t.inspection.engineCondition}
            value={engineCondition}
            options={gradeOptions}
            onChange={setEngineCondition}
          />
          <SegmentedChoice
            label={t.inspection.gearboxCondition}
            value={gearboxCondition}
            options={gradeOptions}
            onChange={setGearboxCondition}
          />
        </div>
      </div>
    );
  };

  const renderBodyPaintStep = () => (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.bodyPaintTitle}</h2>
        <p className="text-xs text-slate-500 mt-1">{t.inspection.bodyPaintSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SegmentedChoice label={t.inspection.qRepainted} value={hasBeenRepainted} options={ynuOptions} onChange={setHasBeenRepainted} />
        <SegmentedChoice
          label={t.inspection.qOriginalPaint}
          value={originalPaintPreserved}
          options={ynuOptions}
          onChange={setOriginalPaintPreserved}
        />
        <SegmentedChoice
          label={t.inspection.qRepaintedPanels}
          value={hasRepaintedPanels}
          options={ynuOptions}
          onChange={setHasRepaintedPanels}
        />
        <SegmentedChoice
          label={t.inspection.qReplacedPanels}
          value={hasReplacedPanels}
          options={ynuOptions}
          onChange={setHasReplacedPanels}
        />
        <SegmentedChoice label={t.inspection.qPutty} value={hasPutty} options={ynuOptions} onChange={setHasPutty} />
        <SegmentedChoice
          label={t.inspection.qRust}
          value={hasRustCorrosion}
          options={ynuOptions}
          onChange={setHasRustCorrosion}
        />
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-2">
        <h3 className="font-display text-base font-bold text-[#0F172A]">{t.inspection.diagramTitle}</h3>
        <p className="text-xs text-slate-500">{t.inspection.diagramHint}</p>
        <BodyDiagram value={bodyParts} onChange={setBodyParts} />
      </div>
    </div>
  );

  const renderAccidentStep = () => {
    const accidentOpts: { value: AccidentSeverity; label: string }[] = [
      { value: 'no_accidents', label: t.inspection.accidentOptions.no_accidents },
      { value: 'minor', label: t.inspection.accidentOptions.minor },
      { value: 'major', label: t.inspection.accidentOptions.major },
      { value: 'unknown', label: t.inspection.accidentOptions.unknown },
    ];

    return (
      <div className="space-y-5">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.accidentTitle}</h2>

        <SegmentedChoice
          label={t.inspection.accidentStatus}
          value={accidentStatus}
          options={accidentOpts}
          onChange={setAccidentStatus}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <SegmentedChoice
            label={t.inspection.qChassisDamaged}
            value={chassisDamaged}
            options={ynuOptions}
            onChange={setChassisDamaged}
          />
          {isPassenger && (
            <SegmentedChoice
              label={t.inspection.qAirbagsDeployed}
              value={airbagsDeployed}
              options={ynuOptions}
              onChange={setAirbagsDeployed}
            />
          )}
          <SegmentedChoice label={t.inspection.qMajorRepairs} value={majorRepairs} options={ynuOptions} onChange={setMajorRepairs} />
          <SegmentedChoice
            label={t.inspection.qCurrentIssues}
            value={currentTechnicalIssues}
            options={ynuOptions}
            onChange={setCurrentTechnicalIssues}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.inspection.issuesNote}</label>
          <textarea
            rows={3}
            maxLength={500}
            value={issuesNote}
            onChange={(e) => setIssuesNote(e.target.value)}
            placeholder={t.inspection.issuesNotePlaceholder}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
          />
        </div>
      </div>
    );
  };

  const renderTechnicalStep = () => (
    <div className="space-y-5">
      <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.technicalTitle}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SegmentedChoice
          label={t.inspection.technicalFields.suspension}
          value={suspension}
          options={gradeOptions}
          onChange={setSuspension}
        />
        <SegmentedChoice label={t.inspection.technicalFields.brakes} value={brakes} options={gradeOptions} onChange={setBrakes} />
        <SegmentedChoice label={t.inspection.technicalFields.steering} value={steering} options={gradeOptions} onChange={setSteering} />
        <SegmentedChoice
          label={t.inspection.technicalFields.electrical}
          value={electrical}
          options={gradeOptions}
          onChange={setElectrical}
        />
        <SegmentedChoice
          label={t.inspection.technicalFields.air_conditioning}
          value={airConditioning}
          options={gradeOptions}
          onChange={setAirConditioning}
        />
        <SegmentedChoice label={t.inspection.technicalFields.tires} value={tires} options={gradeOptions} onChange={setTires} />
        <SegmentedChoice label={t.inspection.technicalFields.battery} value={battery} options={gradeOptions} onChange={setBattery} />
      </div>
    </div>
  );

  const renderInteriorStep = () => {
    const cleanOpts: { value: 'clean' | 'average' | 'needs_cleaning' | 'not_specified'; label: string }[] = [
      { value: 'clean', label: t.inspection.cleanlinessOptions.clean },
      { value: 'average', label: t.inspection.cleanlinessOptions.average },
      { value: 'needs_cleaning', label: t.inspection.cleanlinessOptions.needs_cleaning },
      { value: 'not_specified', label: t.inspection.cleanlinessOptions.not_specified },
    ];
    const smokeOpts: { value: 'non_smoking' | 'smoking' | 'unknown'; label: string }[] = [
      { value: 'non_smoking', label: t.inspection.smokingOptions.non_smoking },
      { value: 'smoking', label: t.inspection.smokingOptions.smoking },
      { value: 'unknown', label: t.inspection.smokingOptions.unknown },
    ];

    return (
      <div className="space-y-6">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.interiorTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SegmentedChoice label={t.inspection.interiorFields.seats} value={seatsCond} options={gradeOptions} onChange={setSeatsCond} />
          <SegmentedChoice
            label={t.inspection.interiorFields.dashboard}
            value={dashboardCond}
            options={gradeOptions}
            onChange={setDashboardCond}
          />
          <SegmentedChoice
            label={t.inspection.interiorFields.steering_wheel}
            value={steeringWheelCond}
            options={gradeOptions}
            onChange={setSteeringWheelCond}
          />
          <SegmentedChoice
            label={t.inspection.interiorFields.cleanliness}
            value={cleanliness}
            options={cleanOpts}
            onChange={setCleanliness}
          />
          <SegmentedChoice
            label={t.inspection.interiorFields.smoking}
            value={smoking}
            options={smokeOpts}
            onChange={setSmoking}
          />
        </div>

        <div className="pt-4 border-t border-slate-100">
          <label className="block text-xs font-semibold text-slate-700 mb-2.5">{t.inspection.interiorEquipmentTitle}</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {INTERIOR_EQUIPMENT_OPTIONS.map((key) => {
              const checked = equipment.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleEquipment(key)}
                  className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                    checked
                      ? 'bg-blue-50 border-blue-600 text-blue-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {checked ? '✓ ' : ''}
                  {t.inspection.equipmentOptions[key]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderMediaSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.mediaTitle}</h2>
        {isPassenger && <p className="text-xs text-slate-500 mt-1">{t.inspection.mediaSubtitle}</p>}
      </div>

      {isPassenger ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {PHOTO_SLOTS_PASSENGER.map((slot) => {
            const slotUrls = photoSlots[slot.key] || [];
            const isSlotBusy = uploadingSlot === slot.key;
            return (
              <div key={slot.key} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-blue-600" />
                    {t.inspection.photoSlots[slot.key]}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      slot.required ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {slot.required ? t.inspection.requiredBadge : t.inspection.optionalBadge}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {slotUrls.map((url, idx) => (
                    <div key={url + idx} className="relative w-20 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white">
                      <img src={url} alt={`${slot.key} ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeSlotPhoto(slot.key, idx)}
                        className="absolute top-1 right-1 p-1 bg-white/90 text-red-600 rounded-md border border-slate-200 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {slotUrls.length < 4 && (
                    <label className="w-20 h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 flex flex-col items-center justify-center cursor-pointer bg-white text-slate-500 hover:text-blue-600">
                      <ImagePlus className="w-4 h-4" />
                      <span className="text-[10px] font-semibold mt-0.5">{isSlotBusy ? '...' : '+'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        disabled={Boolean(uploadingSlot)}
                        onChange={(e) => handleSlotUpload(slot.key, e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">{t.sell.uploadPhotos}</label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-2xl p-6 cursor-pointer transition-colors bg-slate-50/70">
            <ImagePlus className="w-7 h-7 text-blue-700 mb-2" />
            <span className="text-sm font-semibold text-[#0F172A]">
              {uploadingSlot === 'general' ? t.sell.uploading : t.sell.uploadPhotos}
            </span>
            <span className="text-xs text-slate-500 mt-1">{t.sell.uploadHint}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={Boolean(uploadingSlot) || images.length >= 16}
              onChange={(e) => handleSlotUpload('general', e)}
              className="hidden"
            />
          </label>
        </div>
      )}

      {images.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-2">
            {lang === 'uz' ? `Yuklangan barcha rasmlar (${images.length})` : `Все загруженные фото (${images.length})`}
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {images.map((url, idx) => (
              <div key={url + idx} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200">
                <img src={url} alt={`Vehicle ${idx + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Video */}
      <div className="pt-4 border-t border-slate-100 space-y-2.5">
        <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <Film className="w-4 h-4 text-violet-600" />
          {t.inspection.videoLabel}
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            maxLength={300}
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder={t.inspection.videoUrlPlaceholder}
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
          />
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer shrink-0">
            <Film className="w-4 h-4" />
            <span>{uploadingVideo ? t.sell.uploading : t.inspection.uploadVideoBtn}</span>
            <input
              type="file"
              accept="video/mp4,video/webm"
              disabled={uploadingVideo}
              onChange={handleVideoUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </div>
  );

  const renderAdditionalAndDescriptionStep = () => (
    <div className="space-y-6">
      <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.inspection.additionalTitle}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

        <SegmentedChoice label={t.inspection.qRegistered} value={registered} options={ynuOptions} onChange={setRegistered} />
        <SegmentedChoice label={t.inspection.qPledged} value={pledgedOrLoan} options={ynuOptions} onChange={setPledgedOrLoan} />
        <SegmentedChoice label={t.inspection.qNegotiable} value={negotiable} options={ynuOptions} onChange={setNegotiable} />
        <SegmentedChoice
          label={t.inspection.qExchange}
          value={exchangePossible}
          options={ynuOptions}
          onChange={setExchangePossible}
        />
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-4">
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
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.sell.descriptionUz} <span className="text-red-600">*</span>
          </label>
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
    </div>
  );

  const renderGradeLabel = (g: ComponentGrade) => t.inspection.grades[g] || t.inspection.notSpecified;
  const renderYnuLabel = (v: YesNoUnknown) =>
    v === 'unknown' ? t.inspection.notSpecified : t.inspection.yesNoUnknown[v];

  const renderPreviewStep = () => (
    <div className="space-y-6">
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">{t.inspection.sellerDeclaredBadge}</p>
          <p className="mt-0.5 text-amber-800">{t.inspection.sellerDeclaredNotice}</p>
        </div>
      </div>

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
            {city ? ` (${city})` : ''}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#0F172A]">{computedTitle}</h2>
          <p className="font-mono text-2xl font-bold text-blue-700">{formatUzs(Number(priceUzs || 0), lang)}</p>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">{t.inspection.trim}:</span>
              <span className="font-semibold text-[#0F172A]">{trim || t.inspection.notSpecified}</span>
            </div>
            {activeCategorySpecs.map((spec) => (
              <div key={spec.id} className="flex items-center justify-between gap-2">
                <span className="text-slate-500">{lang === 'uz' ? spec.label_uz : spec.label_ru}:</span>
                <span className="font-semibold text-[#0F172A] font-mono">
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

      {/* Condition Summary Passport */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#0F172A]">{t.inspection.reportSummaryBanner}</h3>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {t.inspection.editStepBtn}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
            <p className="font-bold text-[#0F172A]">{t.inspection.engineCondition}: {renderGradeLabel(engineCondition)}</p>
            <p className="font-bold text-[#0F172A]">{t.inspection.gearboxCondition}: {renderGradeLabel(gearboxCondition)}</p>
            <p className="text-slate-600">
              {t.inspection.accidentStatus}:{' '}
              <span className="font-semibold text-[#0F172A]">{t.inspection.accidentOptions[accidentStatus]}</span>
            </p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
            <p className="text-slate-600">
              {t.inspection.qRegistered}: <span className="font-semibold text-[#0F172A]">{renderYnuLabel(registered)}</span>
            </p>
            <p className="text-slate-600">
              {t.inspection.qPledged}: <span className="font-semibold text-[#0F172A]">{renderYnuLabel(pledgedOrLoan)}</span>
            </p>
            <p className="text-slate-600">
              {t.inspection.qNegotiable}: <span className="font-semibold text-[#0F172A]">{renderYnuLabel(negotiable)}</span>
            </p>
          </div>
        </div>

        {isPassenger && (
          <div className="space-y-3 pt-2 border-t border-slate-200/80">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#0F172A]">{t.inspection.diagramTitle}</p>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-semibold text-blue-700 cursor-pointer"
              >
                {t.inspection.editStepBtn}
              </button>
            </div>
            <BodyDiagram value={bodyParts} readOnly />
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
        {t.sell.previewNote}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
        {editListing ? t.sell.editTitle : t.sell.title}
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 mt-1">{t.sell.subtitle}</p>

      {/* Progress Stepper */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {stepsLabels.map((label, idx) => {
          const stepNum = idx + 1;
          const active = step === stepNum;
          const done = step > stepNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => (stepNum < step ? setStep(stepNum) : goStep(stepNum))}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border text-left transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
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
        <div className="mt-4 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs">
        {step === 1 && renderBasicStep()}
        {step === 2 && renderEngineAndSpecsStep()}

        {isPassenger ? (
          <>
            {step === 3 && renderBodyPaintStep()}
            {step === 4 && renderAccidentStep()}
            {step === 5 && renderTechnicalStep()}
            {step === 6 && renderInteriorStep()}
            {step === 7 && renderMediaSection()}
            {step === 8 && renderAdditionalAndDescriptionStep()}
            {step === 9 && renderPreviewStep()}
          </>
        ) : (
          <>
            {step === 3 && renderAccidentStep()}
            {step === 4 && (
              <div className="space-y-8">
                {renderMediaSection()}
                <div className="pt-6 border-t border-slate-200">{renderAdditionalAndDescriptionStep()}</div>
              </div>
            )}
            {step === 5 && renderPreviewStep()}
          </>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep((s) => s - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:border-slate-400 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.sell.prev}</span>
            </button>
          ) : (
            <div />
          )}

          {step < totalSteps ? (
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
