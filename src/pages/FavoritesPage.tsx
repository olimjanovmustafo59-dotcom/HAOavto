import { useEffect, useState } from 'react';
import { Heart, Scale } from 'lucide-react';
import { Listing } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { ListingCard } from '../components/ListingCard';
import { apiFetch } from '../services/apiClient';

export function FavoritesPage() {
  const { lang, favoriteIds, compareIds, navigate, listingsVersion } = useApp();
  const t = useTranslations(lang);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (favoriteIds.length === 0) {
      setListings([]);
      return;
    }
    setLoading(true);
    apiFetch(`/api/listings?ids=${favoriteIds.join(',')}`)
      .then((r) => (r.ok ? r.json() : { listings: [] }))
      .then((data) => {
        const fetched = (data.listings || []) as Listing[];
        // Preserve favorite order (newest saved first)
        const byId = new Map(fetched.map((item) => [item.id, item]));
        const ordered = [...favoriteIds]
          .reverse()
          .map((id) => byId.get(id))
          .filter((item): item is Listing => Boolean(item));
        setListings(ordered);
      })
      .finally(() => setLoading(false));
  }, [favoriteIds, listingsVersion]);

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 pb-24">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {t.mobile.favoritesTitle}
          </h1>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
            {favoriteIds.length} {t.home.listingsCount}
          </p>
        </div>

        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={() => navigate({ name: 'compare' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0F172A] rounded-xl cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>
              {t.nav.compare} ({compareIds.length})
            </span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 bg-slate-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-10 text-center space-y-3 mt-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">{t.mobile.favoritesEmpty}</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">{t.mobile.favoritesEmptyDesc}</p>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="mt-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
          >
            {t.mobile.goFeed}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
          {listings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </div>
  );
}
