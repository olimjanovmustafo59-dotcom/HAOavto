import { Heart, Scale, ShieldCheck } from 'lucide-react';
import { Listing } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatUzs, getPrimaryListingSubtitle, useTranslations } from '../i18n/translations';
import { VehicleImage } from './VehicleImage';

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { lang, navigate, favoriteIds, toggleFavorite, compareIds, toggleCompare } = useApp();
  const t = useTranslations(lang);

  const isFavorite = favoriteIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);

  const categoryName = lang === 'uz' ? listing.category_name_uz : listing.category_name_ru;
  const primaryMetric =
    listing.category_slug === 'special' && listing.specs?.working_hours !== undefined
      ? `${new Intl.NumberFormat('ru-RU').format(Number(listing.specs.working_hours))} ${lang === 'uz' ? 'soat' : 'м/ч'}`
      : formatKm(listing.mileage_km, lang);

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-blue-300 flex flex-col">
      {/* Image Container: ~68% visual anchor on neutral backdrop */}
      <div
        onClick={() => navigate({ name: 'detail', id: listing.id })}
        className="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
      >
        <VehicleImage
          src={listing.images[0]}
          alt={listing.title}
          categorySlug={listing.category_slug}
          bodyType={listing.body_type}
          color={listing.color}
          brand={listing.brand}
          model={listing.model}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Favorite button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(listing.id);
          }}
          aria-label={isFavorite ? t.detail.favoriteRemove : t.detail.favoriteAdd}
          className={`absolute top-3 right-3 w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isFavorite
              ? 'bg-blue-700 text-white'
              : 'bg-white/90 text-slate-700 hover:text-blue-700 border border-slate-200/80'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content Block: unboxed metadata, identical field order */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
            <span className="truncate">
              {categoryName ? `${categoryName} · ` : ''}
              {listing.year} · {primaryMetric} · {listing.region}
            </span>
            {listing.is_premium === 1 && (
              <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider shrink-0">
                {t.catalog.premiumTag}
              </span>
            )}
          </div>

          <h3
            onClick={() => navigate({ name: 'detail', id: listing.id })}
            className="font-display text-base font-semibold text-[#0B192C] truncate cursor-pointer group-hover:text-blue-700 transition-colors"
          >
            {listing.title}
          </h3>

          <p className="mt-1 text-xs text-slate-500 truncate">
            {getPrimaryListingSubtitle(listing, lang)}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="font-mono tabular-nums text-base font-bold text-[#0B192C]">
              {formatUzs(listing.price_uzs, lang)}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
              {listing.seller_verified === 1 && <ShieldCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
              <span className="truncate max-w-[140px]">
                {listing.seller_name || (listing.seller_type === 'dealer' ? t.catalog.dealer : t.catalog.privateSeller)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleCompare(listing.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCompared
                ? 'bg-[#0B192C] text-white border-[#0B192C]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-600 hover:text-blue-700'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{isCompared ? t.catalog.inCompare : t.catalog.addToCompare}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
