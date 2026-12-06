import { Heart, Scale, ShieldCheck } from 'lucide-react';
import { Listing } from '../types';
import { useApp } from '../context/AppContext';
import {
  formatKm,
  formatRelativeTime,
  formatUzs,
  getPrimaryListingSubtitle,
  useTranslations,
} from '../i18n/translations';
import { VehicleImage } from './VehicleImage';

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { lang, navigate, favoriteIds, toggleFavorite, compareIds, toggleCompare } = useApp();
  const t = useTranslations(lang);

  const isFavorite = favoriteIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);

  const primaryMetric =
    listing.category_slug === 'special' && listing.specs?.working_hours !== undefined
      ? `${new Intl.NumberFormat('ru-RU').format(Number(listing.specs.working_hours))} ${lang === 'uz' ? 'moto-soat' : 'м/ч'}`
      : formatKm(listing.mileage_km, lang);

  const displayTitle =
    listing.brand && listing.model
      ? `${listing.brand} ${listing.model}, ${listing.year}`
      : `${listing.title}, ${listing.year}`;

  const specSummary = [primaryMetric, getPrimaryListingSubtitle(listing, lang)].filter(Boolean).join(' · ');
  const hasMultiPhotos = listing.images.length >= 2;

  return (
    <article className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_22px_rgba(37,99,235,0.09)] hover:border-blue-200 transition-all duration-200 flex flex-col gap-2.5">
      {/* Row 1: Title + Heart Icon */}
      <div className="flex items-start justify-between gap-2">
        <div
          onClick={() => navigate({ name: 'detail', id: listing.id })}
          className="min-w-0 flex-1 cursor-pointer"
        >
          <h3 className="font-display text-[15px] sm:text-base font-bold text-[#0F172A] leading-snug truncate hover:text-blue-700 transition-colors">
            {displayTitle}
          </h3>
          {listing.title && listing.title !== `${listing.brand} ${listing.model} ${listing.year}` && (
            <p className="text-xs text-slate-500 truncate mt-0.5">{listing.title}</p>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(listing.id);
          }}
          aria-label={isFavorite ? t.detail.favoriteRemove : t.detail.favoriteAdd}
          className={`w-10 h-10 -mr-1.5 -mt-1.5 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            isFavorite
              ? 'text-violet-600 bg-violet-50'
              : 'text-slate-600 hover:text-violet-600 hover:bg-slate-50'
          }`}
        >
          <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Row 2: Price in UZS */}
      <div
        onClick={() => navigate({ name: 'detail', id: listing.id })}
        className="flex items-baseline justify-between gap-2 cursor-pointer"
      >
        <p className="font-display tabular-nums text-[19px] sm:text-xl font-extrabold tracking-tight text-[#0F172A]">
          {formatUzs(listing.price_uzs, lang)}
        </p>
        {listing.is_premium === 1 && (
          <span className="text-[11px] font-bold text-violet-600 uppercase tracking-wider shrink-0">
            TOP
          </span>
        )}
      </div>

      {/* Row 3: Multi-photo Horizontal Gallery Strip (Uzum Avto signature card) */}
      <div
        onClick={() => navigate({ name: 'detail', id: listing.id })}
        className="relative cursor-pointer"
      >
        {hasMultiPhotos ? (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar snap-x rounded-xl">
            {listing.images.slice(0, 5).map((imgUrl, idx) => (
              <div
                key={imgUrl + idx}
                className={`snap-start shrink-0 h-40 sm:h-44 rounded-xl overflow-hidden bg-slate-100 ${
                  idx === 0 ? 'w-[68%]' : 'w-[44%]'
                }`}
              >
                <VehicleImage
                  src={imgUrl}
                  alt={`${displayTitle} ${idx + 1}`}
                  categorySlug={listing.category_slug}
                  bodyType={listing.body_type}
                  color={listing.color}
                  brand={listing.brand}
                  model={listing.model}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
            <VehicleImage
              src={listing.images[0]}
              alt={displayTitle}
              categorySlug={listing.category_slug}
              bodyType={listing.body_type}
              color={listing.color}
              brand={listing.brand}
              model={listing.model}
            />
          </div>
        )}

        {listing.images.length > 1 && (
          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/65 text-white text-[11px] font-mono tabular-nums backdrop-blur-xs">
            {listing.images.length} foto
          </span>
        )}
      </div>

      {/* Row 4: Concise Spec Summary + Unboxed Location & Date */}
      <div className="space-y-1 pt-0.5">
        <p className="text-xs font-medium text-slate-600 truncate tabular-nums">{specSummary}</p>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 min-w-0">
            {listing.seller_verified === 1 && <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
            <span className="truncate">
              {listing.city ? `${listing.region}, ${listing.city}` : listing.region},{' '}
              {formatRelativeTime(listing.created_at, lang)}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(listing.id);
            }}
            aria-label={t.catalog.addToCompare}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
              isCompared
                ? 'bg-[#0F172A] text-white'
                : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
            <Scale className="w-3 h-3" />
            <span>{isCompared ? t.catalog.inCompare : t.catalog.addToCompare}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
