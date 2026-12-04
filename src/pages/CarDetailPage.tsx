import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Heart,
  MapPin,
  Phone,
  Scale,
  Send,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Listing } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatSpecValue, formatUzs, useTranslations } from '../i18n/translations';
import { VehicleImage } from '../components/VehicleImage';
import { ListingCard } from '../components/ListingCard';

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

    fetch(`/api/listings/${id}`, {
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="h-96 bg-slate-200/70 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B192C]">
          {lang === 'uz' ? "E'lon topilmadi" : 'Объявление не найдено'}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ name: 'catalog' })}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg cursor-pointer"
        >
          {t.detail.backToCatalog}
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
      const res = await fetch('/api/messages', {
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        type="button"
        onClick={() => navigate({ name: 'catalog' })}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0B192C] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.detail.backToCatalog}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Gallery + Dynamic Specs + Description */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] bg-slate-100">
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

            {listing.images.length > 1 && (
              <div className="p-3 border-t border-slate-200 flex items-center gap-3 overflow-x-auto">
                {listing.images.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      activePhotoIndex === idx ? 'border-blue-700' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <VehicleImage src={imgUrl} alt={`${listing.title} ${idx + 1}`} categorySlug={listing.category_slug} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#0B192C] mb-5">{t.detail.specsTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {specsRows.map((s) => (
                <div key={s.label} className="flex items-center justify-between py-2.5 border-b border-slate-100 text-sm">
                  <span className="text-slate-500">{s.label}</span>
                  <span className="font-semibold text-[#0B192C] font-mono tabular-nums text-right">{s.value}</span>
                </div>
              ))}
              {listing.vin && (
                <div className="flex items-center justify-between py-2.5 border-b border-slate-100 text-sm sm:col-span-2">
                  <span className="text-slate-500">{t.detail.vin}</span>
                  <span className="font-mono font-semibold text-[#0B192C] tracking-wider">{listing.vin}</span>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#0B192C] mb-3">{t.detail.descriptionTitle}</h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">
              {lang === 'uz' ? listing.description_uz : listing.description_ru || listing.description_uz}
            </p>
          </section>
        </div>

        {/* Right Column: Contiguous Purchase & Contact Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-700" />
                {listing.region}
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Eye className="w-3.5 h-3.5" />
                {listing.views_count} {t.detail.views}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold text-[#0B192C] text-balance">{listing.title}</h1>

            <p className="mt-4 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-blue-700">
              {formatUzs(listing.price_uzs, lang)}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(listing.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-600'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                <span className="truncate">{isFavorite ? t.detail.favoriteRemove : t.detail.favoriteAdd}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(listing.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  isCompared
                    ? 'bg-[#0B192C] text-white border-[#0B192C]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-600'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span className="truncate">{isCompared ? t.catalog.inCompare : t.catalog.addToCompare}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShare}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-blue-600 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span className="truncate">{copied ? t.detail.copied : t.detail.share}</span>
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                {t.detail.sellerTitle}
              </p>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-bold text-[#0B192C]">{listing.seller_name}</span>
                    {listing.seller_verified === 1 && <ShieldCheck className="w-4 h-4 text-blue-700" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {listing.seller_type === 'dealer' ? t.catalog.dealer : t.catalog.privateSeller} ·{' '}
                    {listing.seller_region || listing.region}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                {phoneVisible && listing.seller_phone ? (
                  <a
                    href={`tel:${listing.seller_phone.replace(/\s+/g, '')}`}
                    className="w-full py-3 px-4 bg-[#0B192C] text-white font-mono text-sm font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4 text-blue-400" />
                    <span>{listing.seller_phone}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhoneVisible(true)}
                    className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{t.detail.showPhone}</span>
                  </button>
                )}
              </div>
            </div>

            {user?.id !== listing.seller_id && (
              <form onSubmit={handleSendMessage} className="mt-5 pt-5 border-t border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">{t.detail.sendMessage}</label>
                <textarea
                  rows={3}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t.detail.messagePlaceholder}
                  required
                  minLength={2}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 resize-none"
                />
                {messageError && <p className="text-xs text-red-600">{messageError}</p>}
                {messageSent && <p className="text-xs font-semibold text-emerald-700">{t.detail.messageSent}</p>}
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{token ? t.detail.sendMessage : t.detail.signInToMessage}</span>
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200">
          <h2 className="font-display text-2xl font-bold text-[#0B192C] mb-6">{t.detail.similarTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similar.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
