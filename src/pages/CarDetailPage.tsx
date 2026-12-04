import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Send,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Listing } from '../types';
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
import { apiFetch } from '../services/apiClient';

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
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [messageError, setMessageError] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    setActivePhotoIndex(0);
    setPhoneVisible(false);
    setMessageSent(false);
    setMessageError('');

    apiFetch(`/api/listings/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.listing) {
          setListing(data.listing);
          setSimilar(data.similar || []);
          recordViewed(data.listing.id);
          document.title = `${data.listing.title} — ${formatUzs(data.listing.price_uzs, lang)} | HAOavto`;
        } else {
          setListing(null);
        }
      })
      .finally(() => setLoading(false));
  }, [id, token, lang, recordViewed]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="h-72 sm:h-96 bg-slate-100 rounded-2xl animate-pulse" />
        <div className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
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
    specsRows.push(
      { label: t.detail.engine, value: listing.engine_volume },
      { label: t.detail.horsepower, value: `${listing.horsepower} ${t.detail.hpUnit}` },
      {
        label: t.detail.fuel,
        value: t.labels.fuel[listing.fuel_type as keyof typeof t.labels.fuel] || listing.fuel_type,
      },
      {
        label: t.detail.transmission,
        value: t.labels.transmission[listing.transmission as keyof typeof t.labels.transmission] || listing.transmission,
      },
      { label: t.detail.drivetrain, value: listing.drivetrain },
      {
        label: t.detail.body,
        value: t.labels.body[listing.body_type as keyof typeof t.labels.body] || listing.body_type,
      }
    );
  }

  specsRows.push(
    {
      label: t.detail.color,
      value: t.labels.color[listing.color as keyof typeof t.labels.color] || listing.color,
    },
    { label: t.detail.condition, value: t.labels.condition[listing.condition] },
    { label: t.detail.owners, value: String(listing.owners_count) },
    { label: t.detail.region, value: listing.region }
  );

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
            </>
          )}
        </div>

        {listing.images.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mt-3">
            {listing.images.map((imgUrl, idx) => (
              <button
                key={imgUrl + idx}
                type="button"
                onClick={() => setActivePhotoIndex(idx)}
                className={`w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                  activePhotoIndex === idx ? 'border-blue-600' : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                <VehicleImage src={imgUrl} alt={`${listing.title} ${idx + 1}`} categorySlug={listing.category_slug} />
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Info, Specs & Description */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {listing.region} · {formatRelativeTime(listing.created_at, lang)}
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
