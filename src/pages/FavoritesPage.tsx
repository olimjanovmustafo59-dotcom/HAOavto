import { useEffect, useState } from 'react';
import { AlertCircle, Heart, RotateCcw, Scale } from 'lucide-react';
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
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (favoriteIds.length === 0) {
      setListings([]);
      setFetchError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setFetchError(null);
    apiFetch(`/api/listings?ids=${favoriteIds.join(',')}`, { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error(
            typeof data?.error === 'string' && data.error
              ? data.error
              : lang === 'uz'
                ? "Sevimli e'lonlarni yuklashda xatolik yuz berdi."
                : 'Ошибка загрузки избранных объявлений.'
          );
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const fetched = (data.listings || []) as Listing[];
        // Preserve favorite order (newest saved first)
        const byId = new Map(fetched.map((item) => [item.id, item]));
        const ordered = [...favoriteIds]
          .reverse()
          .map((id) => byId.get(id))
          .filter((item): item is Listing => Boolean(item));
        setListings(ordered);
        setFetchError(null);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setListings([]);
          setFetchError(
            err instanceof Error && err.message
              ? err.message
              : lang === 'uz'
                ? "Serverga ulanib bo'lmadi."
                : 'Не удалось подключиться к серверу.'
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [favoriteIds, listingsVersion, retryNonce, lang]);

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
      ) : fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3 mt-4">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-red-900">{fetchError}</p>
          <button
            type="button"
            onClick={() => setRetryNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'uz' ? 'Qayta urinish' : 'Повторить'}</span>
          </button>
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
