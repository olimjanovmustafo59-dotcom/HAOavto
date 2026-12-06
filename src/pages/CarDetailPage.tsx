import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Film,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Scale,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ComponentGrade, Listing, YesNoUnknown } from '../types';
import { useApp } from '../context/AppContext';
import {
  formatKm,
  formatRelativeTime,
  formatSpecValue,
  formatUzs,
  useTranslations,
} from '../i18n/translations';
import { VehicleImage } from '../components/VehicleImage';
import { ListingCard } from '../components/ListingCard';
import { BodyDiagram } from '../components/BodyDiagram';
import { apiFetch, resolveApiUrl } from '../services/apiClient';

export function CarDetailPage({ id }: { id: number }) {
  const {
    lang,
    navigate,
    token,
    user,
    categories,
    specifications,
    favoriteIds,
    toggleFavorite,
    compareIds,
    toggleCompare,
    recordViewed,
    setAuthModalOpen,
    setAuthModalMode,
  } = useApp();
  const t = useTranslations(lang);

  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [messageError, setMessageError] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFetchError(null);
    setActivePhotoIndex(0);
    setPhoneVisible(false);
    setMessageSent(false);
    setMessageError('');

    apiFetch(`/api/listings/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 404) {
          return { notFound: true as const };
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            typeof data?.error === 'string' && data.error
              ? data.error
              : lang === 'uz'
                ? "E'lon ma'lumotlarini yuklashda xatolik yuz berdi."
                : 'Ошибка при загрузке объявления.';
          throw new Error(msg);
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if ('notFound' in data && data.notFound) {
          setListing(null);
          setSimilar([]);
          setFetchError(null);
        } else if (data?.listing) {
          setListing(data.listing);
          setSimilar(data.similar || []);
          setFetchError(null);
          recordViewed(data.listing.id);
          document.title = `${data.listing.title} — ${formatUzs(data.listing.price_uzs, lang)} | HAOavto`;
        } else {
          setListing(null);
          setSimilar([]);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setListing(null);
          setSimilar([]);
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
  }, [id, token, lang, recordViewed, retryNonce]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="h-72 sm:h-96 bg-slate-100 rounded-2xl animate-pulse" />
        <div className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-[#0F172A]">
          {lang === 'uz' ? "E'lonni yuklashda xatolik yuz berdi" : 'Ошибка при загрузке объявления'}
        </h1>
        <p className="text-sm text-red-700">{fetchError}</p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setRetryNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'uz' ? 'Qayta urinish' : 'Повторить'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="px-5 py-2.5 text-sm font-bold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            {t.mobile.goFeed}
          </button>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-[#0F172A]">
          {lang === 'uz' ? "E'lon topilmadi" : 'Объявление не найдено'}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="mt-5 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
        >
          {t.mobile.goFeed}
        </button>
      </div>
    );
  }

  const isFavorite = favoriteIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);
  const photos = listing.images.length > 0 ? listing.images : [undefined];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return;
    }
    setMessageError('');
    setSendingMsg(true);
    try {
      const res = await apiFetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ listingId: listing.id, body: messageText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessageError(data.error || 'Failed to send message');
      } else {
        setMessageSent(true);
        setMessageText('');
      }
    } catch {
      setMessageError('Network error');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleCopyShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const catObj = categories.find((c) => c.id === listing.category_id || c.slug === listing.category_slug);
  const categoryName =
    (lang === 'uz' ? listing.category_name_uz || catObj?.name_uz : listing.category_name_ru || catObj?.name_ru) || '';

  const categorySpecs = specifications.filter((s) => s.category_id === listing.category_id);

  const specsRows: { label: string; value: string }[] = [
    ...(categoryName ? [{ label: t.detail.category, value: categoryName }] : []),
    ...(listing.inspection?.basic?.trim ? [{ label: t.inspection.trim, value: listing.inspection.basic.trim }] : []),
    { label: t.detail.year, value: String(listing.year) },
    ...(listing.category_slug !== 'special' || listing.mileage_km > 0
      ? [{ label: t.detail.mileage, value: formatKm(listing.mileage_km, lang) }]
      : []),
  ];

  if (categorySpecs.length > 0) {
    for (const spec of categorySpecs) {
      const raw = listing.specs?.[spec.field_key];
      if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
        specsRows.push({
          label: lang === 'uz' ? spec.label_uz : spec.label_ru,
          value: formatSpecValue(spec, raw, lang),
        });
      }
    }
  } else {
    if (listing.engine_volume) {
      specsRows.push({ label: t.detail.engine, value: listing.engine_volume });
    }
    if (listing.horsepower > 0) {
      specsRows.push({ label: t.detail.horsepower, value: `${listing.horsepower} ${t.detail.hpUnit}` });
    }
    if (listing.fuel_type) {
      specsRows.push({
        label: t.detail.fuel,
        value: t.labels.fuel[listing.fuel_type as keyof typeof t.labels.fuel] || listing.fuel_type,
      });
    }
    if (listing.transmission) {
      specsRows.push({
        label: t.detail.transmission,
        value: t.labels.transmission[listing.transmission as keyof typeof t.labels.transmission] || listing.transmission,
      });
    }
    if (listing.drivetrain) {
      specsRows.push({ label: t.detail.drivetrain, value: listing.drivetrain });
    }
    if (listing.body_type) {
      specsRows.push({
        label: t.detail.body,
        value: t.labels.body[listing.body_type as keyof typeof t.labels.body] || listing.body_type,
      });
    }
  }

  const cityName = listing.city || listing.inspection?.basic?.city || '';
  if (listing.color) {
    specsRows.push({
      label: t.detail.color,
      value: t.labels.color[listing.color as keyof typeof t.labels.color] || listing.color,
    });
  }
  if (listing.condition && listing.condition !== 'not_specified') {
    specsRows.push({ label: t.detail.condition, value: t.labels.condition[listing.condition] });
  }
  if (listing.owners_count > 1) {
    specsRows.push({ label: t.detail.owners, value: String(listing.owners_count) });
  }
  specsRows.push({
    label: t.detail.region,
    value: cityName ? `${listing.region}, ${cityName}` : listing.region,
  });

  const insp = listing.inspection;
  const hasEngineGearbox = Boolean(
    insp?.engine_gearbox &&
      ((insp.engine_gearbox.engine_condition && insp.engine_gearbox.engine_condition !== 'not_specified') ||
        (insp.engine_gearbox.gearbox_condition && insp.engine_gearbox.gearbox_condition !== 'not_specified'))
  );
  const paintCondition = insp?.body_paint?.paint_condition;
  const hasPaintCondition = Boolean(paintCondition && paintCondition !== 'not_specified');
  const hasLegacyBodyBool = Boolean(
    insp?.body_paint &&
      [
        insp.body_paint.has_been_repainted,
        insp.body_paint.original_paint_preserved,
        insp.body_paint.has_repainted_panels,
        insp.body_paint.has_replaced_panels,
        insp.body_paint.has_putty,
        insp.body_paint.has_rust_corrosion,
      ].some((v) => v && v !== 'unknown')
  );
  const hasBodyDiagramParts = Boolean(
    insp?.body_paint?.parts && Object.keys(insp.body_paint.parts).length > 0
  );
  const hasAccidentStatus = Boolean(
    insp?.accident_history?.accident_status && insp.accident_history.accident_status !== 'unknown'
  );
  const hasDetailedAccident = Boolean(
    insp?.accident_history &&
      ([
        insp.accident_history.chassis_damaged,
        insp.accident_history.airbags_deployed,
        insp.accident_history.major_repairs,
        insp.accident_history.current_technical_issues,
      ].some((v) => v && v !== 'unknown') ||
        Boolean(insp.accident_history.issues_note))
  );
  const hasTechnical = Boolean(
    insp?.technical &&
      [
        insp.technical.suspension,
        insp.technical.brakes,
        insp.technical.steering,
        insp.technical.electrical,
        insp.technical.air_conditioning,
        insp.technical.tires,
        insp.technical.battery,
      ].some((v) => v && v !== 'not_specified')
  );
  const hasInterior = Boolean(
    insp?.interior &&
      ([
        insp.interior.seats,
        insp.interior.dashboard,
        insp.interior.steering_wheel,
        insp.interior.cleanliness,
      ].some((v) => v && v !== 'not_specified') ||
        (insp.interior.smoking && insp.interior.smoking !== 'unknown') ||
        (insp.interior.equipment && insp.interior.equipment.length > 0))
  );
  const hasAdditional = Boolean(
    insp?.additional &&
      [
        insp.additional.registered,
        insp.additional.pledged_or_loan,
        insp.additional.negotiable,
        insp.additional.exchange_possible,
      ].some((v) => v && v !== 'unknown')
  );
  const hasVideo = Boolean(insp?.media?.video_url);
  const hasAnyInspectionDetails =
    hasEngineGearbox ||
    hasPaintCondition ||
    hasLegacyBodyBool ||
    hasBodyDiagramParts ||
    hasAccidentStatus ||
    hasDetailedAccident ||
    hasTechnical ||
    hasInterior ||
    hasAdditional ||
    hasVideo;

  const photoSlotByUrl = new Map<string, string>();
  if (insp?.media?.photo_slots) {
    for (const [slotKey, urls] of Object.entries(insp.media.photo_slots)) {
      if (Array.isArray(urls)) {
        for (const u of urls) photoSlotByUrl.set(u, slotKey);
      }
    }
  }

  const formatGrade = (g?: ComponentGrade) =>
    g && g !== 'not_specified' ? t.inspection.grades[g] || t.inspection.notSpecified : t.inspection.notSpecified;
  const formatYnu = (v?: YesNoUnknown) =>
    v && v !== 'unknown' ? t.inspection.yesNoUnknown[v] || t.inspection.notSpecified : t.inspection.notSpecified;
  const gradeTone = (g?: ComponentGrade) => {
    if (g === 'excellent') return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (g === 'good') return 'text-blue-700 bg-blue-50 border-blue-200';
    if (g === 'needs_repair') return 'text-red-700 bg-red-50 border-red-200';
    return 'text-slate-500 bg-slate-100 border-slate-200';
  };

  const telHref = listing.seller_phone ? `tel:${listing.seller_phone.replace(/\s+/g, '')}` : undefined;
  const telegramUrl = listing.seller_telegram
    ? `https://t.me/${listing.seller_telegram}`
    : `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(listing.title)}`;

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Compact Sticky Mobile Detail Action Header (52px) */}
      <div className="sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-5xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F172A] hover:text-blue-600 cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{t.nav.mobileHome}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(listing.id)}
              aria-label={t.catalog.addToCompare}
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:border-blue-400'
              }`}
            >
              <Scale className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyShare}
              aria-label={t.detail.share}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-50 border border-slate-200/80 text-slate-600 hover:border-blue-400 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(listing.id)}
              aria-label={isFavorite ? t.detail.favoriteRemove : t.detail.favoriteAdd}
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-violet-50 text-violet-600 border-violet-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:text-violet-600'
              }`}
            >
              <Heart className={`w-4.5 h-4.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-5 space-y-6">
        {/* Large Swipeable / Step-through Photo Gallery */}
        <div className="relative bg-slate-100 rounded-2xl overflow-hidden border border-slate-200/70">
          <div className="aspect-[4/3] sm:aspect-[16/10]">
            <VehicleImage
              src={photos[activePhotoIndex]}
              alt={listing.title}
              categorySlug={listing.category_slug}
              bodyType={listing.body_type}
              color={listing.color}
              brand={listing.brand}
              model={listing.model}
            />
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActivePhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#0F172A] shadow-md flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActivePhotoIndex((i) => (i + 1) % photos.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#0F172A] shadow-md flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/70 text-white text-xs font-mono tabular-nums">
                {activePhotoIndex + 1} / {photos.length}
              </span>
              {photos[activePhotoIndex] && photoSlotByUrl.get(photos[activePhotoIndex]!) && (
                <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[11px] font-semibold">
                  {t.inspection.photoSlots[
                    photoSlotByUrl.get(photos[activePhotoIndex]!) as keyof typeof t.inspection.photoSlots
                  ] || photoSlotByUrl.get(photos[activePhotoIndex]!)}
                </span>
              )}
            </>
          )}
        </div>

        {listing.images.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mt-3">
            {listing.images.map((imgUrl, idx) => {
              const slotKey = photoSlotByUrl.get(imgUrl);
              const slotLabel = slotKey
                ? t.inspection.photoSlots[slotKey as keyof typeof t.inspection.photoSlots]
                : undefined;
              return (
                <button
                  key={imgUrl + idx}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activePhotoIndex === idx ? 'border-blue-600' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <VehicleImage src={imgUrl} alt={`${listing.title} ${idx + 1}`} categorySlug={listing.category_slug} />
                  {slotLabel && (
                    <span className="absolute inset-x-0 bottom-0 bg-slate-950/70 text-white text-[9px] font-semibold px-1 py-0.5 truncate">
                      {slotLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Info, Specs & Description */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {cityName ? `${listing.region}, ${cityName}` : listing.region} ·{' '}
                  {formatRelativeTime(listing.created_at, lang)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {listing.views_count}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] text-balance leading-tight">
                {listing.title}
              </h1>

              <p className="mt-2 font-display tabular-nums text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600">
                {formatUzs(listing.price_uzs, lang)}
              </p>
            </div>

            {/* Transparency Banner */}
            <div
              className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs ${
                insp?.independent_verified
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50/90 border-amber-200 text-amber-900'
              }`}
            >
              {insp?.independent_verified ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold">
                  {insp?.independent_verified ? t.inspection.verifiedBadge : t.inspection.sellerDeclaredBadge}
                </p>
                {!insp?.independent_verified && <p className="mt-0.5 text-amber-800">{t.inspection.sellerDeclaredNotice}</p>}
              </div>
            </div>

            {/* Complete Specifications */}
            <section className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
              <h2 className="font-display text-base font-bold text-[#0F172A] mb-3">{t.detail.specsTitle}</h2>
              <div className="divide-y divide-slate-200/70">
                {specsRows.map((s) => (
                  <div key={s.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-slate-500">{s.label}</span>
                    <span className="font-semibold text-[#0F172A] font-mono tabular-nums text-right">{s.value}</span>
                  </div>
                ))}
                {listing.vin && (
                  <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-slate-500">{t.detail.vin}</span>
                    <span className="font-mono font-semibold text-[#0F172A] tracking-wider">{listing.vin}</span>
                  </div>
                )}
              </div>
            </section>

            {/* Optional Condition & Inspection Report (only rendered when seller provided details) */}
            {insp && hasAnyInspectionDetails && (
              <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-5">
                <h2 className="font-display text-base font-bold text-[#0F172A]">{t.inspection.summarySectionTitle}</h2>

                {/* Engine & Gearbox */}
                {hasEngineGearbox && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-600">{t.inspection.engineCondition}</span>
                      <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(insp.engine_gearbox?.engine_condition)}`}>
                        {formatGrade(insp.engine_gearbox?.engine_condition)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-600">{t.inspection.gearboxCondition}</span>
                      <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(insp.engine_gearbox?.gearbox_condition)}`}>
                        {formatGrade(insp.engine_gearbox?.gearbox_condition)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Body & Paint Summary (+ Read-Only Diagram only when populated) */}
                {(hasPaintCondition || (listing.category_slug === 'passenger' && (hasLegacyBodyBool || hasBodyDiagramParts))) && (
                  <div className="pt-4 first:pt-0 first:border-t-0 border-t border-slate-100 space-y-4">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{t.inspection.bodyPaintTitle}</h3>
                    {hasPaintCondition && paintCondition && paintCondition !== 'not_specified' && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                        <span className="text-slate-600">{t.sell.paintConditionLabel}</span>
                        <span className="font-bold text-[#0F172A]">
                          {t.sell.paintOptions[paintCondition as keyof typeof t.sell.paintOptions]}
                        </span>
                      </div>
                    )}
                    {hasLegacyBodyBool && insp.body_paint && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {[
                          [t.inspection.qRepainted, insp.body_paint.has_been_repainted],
                          [t.inspection.qOriginalPaint, insp.body_paint.original_paint_preserved],
                          [t.inspection.qRepaintedPanels, insp.body_paint.has_repainted_panels],
                          [t.inspection.qReplacedPanels, insp.body_paint.has_replaced_panels],
                          [t.inspection.qPutty, insp.body_paint.has_putty],
                          [t.inspection.qRust, insp.body_paint.has_rust_corrosion],
                        ].map(([qLabel, qVal]) => (
                          <div key={String(qLabel)} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                            <span className="text-slate-600">{qLabel}</span>
                            <span className="font-bold text-[#0F172A]">{formatYnu(qVal as YesNoUnknown)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {hasBodyDiagramParts && insp.body_paint?.parts && (
                      <BodyDiagram value={insp.body_paint.parts} readOnly />
                    )}
                  </div>
                )}

                {/* Accident History */}
                {(hasAccidentStatus || hasDetailedAccident) && insp.accident_history && (
                  <div className="pt-4 first:pt-0 first:border-t-0 border-t border-slate-100 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{t.inspection.accidentTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {hasAccidentStatus && insp.accident_history.accident_status && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                          <span className="text-slate-600">{t.inspection.accidentStatus}</span>
                          <span className="font-bold text-[#0F172A]">
                            {t.inspection.accidentOptions[insp.accident_history.accident_status]}
                          </span>
                        </div>
                      )}
                      {hasDetailedAccident && (
                        <>
                          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                            <span className="text-slate-600">{t.inspection.qChassisDamaged}</span>
                            <span className="font-bold text-[#0F172A]">{formatYnu(insp.accident_history.chassis_damaged)}</span>
                          </div>
                          {listing.category_slug === 'passenger' && (
                            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                              <span className="text-slate-600">{t.inspection.qAirbagsDeployed}</span>
                              <span className="font-bold text-[#0F172A]">{formatYnu(insp.accident_history.airbags_deployed)}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                            <span className="text-slate-600">{t.inspection.qMajorRepairs}</span>
                            <span className="font-bold text-[#0F172A]">{formatYnu(insp.accident_history.major_repairs)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 sm:col-span-2">
                            <span className="text-slate-600">{t.inspection.qCurrentIssues}</span>
                            <span className="font-bold text-[#0F172A]">
                              {formatYnu(insp.accident_history.current_technical_issues)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                    {insp.accident_history.issues_note && (
                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
                        {insp.accident_history.issues_note}
                      </p>
                    )}
                  </div>
                )}

                {/* Technical Condition Grid */}
                {hasTechnical && insp.technical && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{t.inspection.technicalTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {(
                        [
                          ['suspension', insp.technical.suspension],
                          ['brakes', insp.technical.brakes],
                          ['steering', insp.technical.steering],
                          ['electrical', insp.technical.electrical],
                          ['air_conditioning', insp.technical.air_conditioning],
                          ['tires', insp.technical.tires],
                          ['battery', insp.technical.battery],
                        ] as const
                      ).map(([fieldKey, val]) => (
                        <div key={fieldKey} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                          <span className="text-slate-600">{t.inspection.technicalFields[fieldKey]}</span>
                          <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(val)}`}>{formatGrade(val)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Interior Condition (Passenger) */}
                {listing.category_slug === 'passenger' && hasInterior && insp.interior && (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{t.inspection.interiorTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.interiorFields.seats}</span>
                        <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(insp.interior.seats)}`}>
                          {formatGrade(insp.interior.seats)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.interiorFields.dashboard}</span>
                        <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(insp.interior.dashboard)}`}>
                          {formatGrade(insp.interior.dashboard)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.interiorFields.steering_wheel}</span>
                        <span className={`px-2 py-0.5 rounded-md border font-bold ${gradeTone(insp.interior.steering_wheel)}`}>
                          {formatGrade(insp.interior.steering_wheel)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.interiorFields.cleanliness}</span>
                        <span className="font-bold text-[#0F172A]">
                          {insp.interior.cleanliness && insp.interior.cleanliness !== 'not_specified'
                            ? t.inspection.cleanlinessOptions[insp.interior.cleanliness]
                            : t.inspection.notSpecified}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 sm:col-span-2">
                        <span className="text-slate-600">{t.inspection.interiorFields.smoking}</span>
                        <span className="font-bold text-[#0F172A]">
                          {insp.interior.smoking && insp.interior.smoking !== 'unknown'
                            ? t.inspection.smokingOptions[insp.interior.smoking]
                            : t.inspection.notSpecified}
                        </span>
                      </div>
                    </div>

                    {insp.interior.equipment && insp.interior.equipment.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {insp.interior.equipment.map((eq) => (
                          <span
                            key={eq}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-semibold"
                          >
                            {t.inspection.equipmentOptions[eq as keyof typeof t.inspection.equipmentOptions] || eq}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Additional / Deal & Legal Info */}
                {hasAdditional && insp.additional && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{t.inspection.additionalTitle}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.qRegistered}</span>
                        <span className="font-bold text-[#0F172A]">{formatYnu(insp.additional.registered)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.qPledged}</span>
                        <span className="font-bold text-[#0F172A]">{formatYnu(insp.additional.pledged_or_loan)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.qNegotiable}</span>
                        <span className="font-bold text-[#0F172A]">{formatYnu(insp.additional.negotiable)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-slate-600">{t.inspection.qExchange}</span>
                        <span className="font-bold text-[#0F172A]">{formatYnu(insp.additional.exchange_possible)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Optional Video */}
                {hasVideo && insp.media?.video_url && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <h3 className="font-display text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-violet-600" />
                      Video
                    </h3>
                    {insp.media.video_url.startsWith('/uploads/') || /\.(mp4|webm)$/i.test(insp.media.video_url) ? (
                      <video controls className="w-full rounded-xl border border-slate-200 bg-black max-h-80">
                        <source src={resolveApiUrl(insp.media.video_url)} />
                      </video>
                    ) : (
                      <a
                        href={insp.media.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0F172A]"
                      >
                        <ExternalLink className="w-4 h-4 text-blue-600" />
                        <span>{insp.media.video_url}</span>
                      </a>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Seller Comment */}
            <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5">
              <h2 className="font-display text-base font-bold text-[#0F172A] mb-2">{t.detail.descriptionTitle}</h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {lang === 'uz' ? listing.description_uz : listing.description_ru || listing.description_uz}
              </p>
            </section>
          </div>

          {/* Seller Profile & Contact Column */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                {t.detail.sellerTitle}
              </p>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                  {(listing.seller_name || 'H').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-bold text-[#0F172A] truncate">{listing.seller_name}</span>
                    {listing.seller_verified === 1 && <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500">
                    {listing.seller_type === 'dealer' ? t.catalog.dealer : t.catalog.privateSeller} ·{' '}
                    {listing.seller_region || listing.region}
                  </p>
                </div>
              </div>

              {/* Desktop / Tablet Direct Call + Telegram Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {phoneVisible && listing.seller_phone ? (
                  <a
                    href={telHref}
                    className="py-3 px-3 bg-[#0F172A] text-white font-mono text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">{listing.seller_phone}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhoneVisible(true)}
                    className="py-3 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{t.mobile.callSeller}</span>
                  </button>
                )}

                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{t.mobile.writeTelegram}</span>
                </a>
              </div>

              {user?.id !== listing.seller_id && (
                <form onSubmit={handleSendMessage} className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
                  <label className="block text-xs font-bold text-[#0F172A]">{t.detail.sendMessage}</label>
                  <textarea
                    rows={3}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={t.detail.messagePlaceholder}
                    required
                    minLength={2}
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
                  />
                  {messageError && <p className="text-xs text-red-600">{messageError}</p>}
                  {messageSent && <p className="text-xs font-semibold text-emerald-700">{t.detail.messageSent}</p>}
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="w-full py-2.5 px-4 bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{token ? t.detail.sendMessage : t.detail.signInToMessage}</span>
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Vehicles */}
        {similar.length > 0 && (
          <section className="pt-4 border-t border-slate-100">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] mb-3.5">
              {t.detail.similarTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fixed Bottom Call + Telegram Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-[64px] flex items-center gap-2.5">
          {phoneVisible && listing.seller_phone ? (
            <a
              href={telHref}
              className="flex-1 h-11 bg-[#0F172A] text-white font-mono text-sm font-bold rounded-xl flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-blue-400" />
              <span className="truncate">{listing.seller_phone}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setPhoneVisible(true)}
              className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>{t.mobile.callSeller}</span>
            </button>
          )}

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 h-11 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.mobile.writeTelegram}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
