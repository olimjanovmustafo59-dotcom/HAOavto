import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Trash2, ShieldCheck } from 'lucide-react';
import { CategorySpec, Listing } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatSpecValue, formatUzs, useTranslations } from '../i18n/translations';
import { VehicleImage } from '../components/VehicleImage';
import { fetchListingsByIds } from '../services/firebaseMarketplace';

export function ComparePage() {
  const { lang, categories, specifications, compareIds, toggleCompare, navigate } = useApp();
  const t = useTranslations(lang);
  const [vehicles, setVehicles] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareIds.length === 0) {
      setVehicles([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchListingsByIds(compareIds)
      .then((res) => {
        if (cancelled) return;
        const byId = new Map(res.map((x) => [x.id, x]));
        setVehicles(compareIds.map((id) => byId.get(id)).filter((x): x is Listing => Boolean(x)));
      })
      .catch(() => {
        if (!cancelled) setVehicles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [compareIds]);

  const minPrice = vehicles.length > 0 ? Math.min(...vehicles.map((v) => v.price_uzs)) : 0;

  // Union of dynamic specification rows relevant to the compared vehicles
  const relevantSpecs = useMemo(() => {
    const categoryIds = new Set(vehicles.map((v) => v.category_id));
    const seenKeys = new Map<string, CategorySpec>();
    for (const spec of specifications) {
      if (categoryIds.has(spec.category_id) && !seenKeys.has(spec.field_key)) {
        seenKeys.set(spec.field_key, spec);
      }
    }
    return Array.from(seenKeys.values());
  }, [vehicles, specifications]);

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
      <button
        type="button"
        onClick={() => navigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0F172A] mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.nav.mobileHome}</span>
      </button>

      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">{t.compare.title}</h1>
      <p className="text-xs sm:text-sm text-slate-500 mt-1">{t.compare.subtitle}</p>

      {loading ? (
        <div className="mt-8 h-64 bg-slate-100 rounded-2xl animate-pulse" />
      ) : vehicles.length === 0 ? (
        <div className="mt-8 bg-slate-50 border border-slate-200/80 rounded-2xl p-10 text-center">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">{t.compare.emptyTitle}</h2>
          <p className="text-sm text-slate-500 mt-2">{t.compare.emptyDesc}</p>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="mt-6 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
          >
            {t.mobile.goFeed}
          </button>
        </div>
      ) : (
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="p-5 w-48 text-xs font-semibold uppercase tracking-wider text-slate-500 align-bottom">
                  {t.compare.spec}
                </th>
                {vehicles.map((v) => (
                  <th key={v.id} className="p-5 align-top min-w-[220px]">
                    <div
                      onClick={() => navigate({ name: 'detail', id: v.id })}
                      className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 mb-3 cursor-pointer"
                    >
                      <VehicleImage
                        src={v.images[0]}
                        alt={v.title}
                        categorySlug={v.category_slug}
                        bodyType={v.body_type}
                        color={v.color}
                        brand={v.brand}
                        model={v.model}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'detail', id: v.id })}
                      className="font-display text-base font-bold text-[#0B192C] hover:text-blue-700 text-left cursor-pointer"
                    >
                      {v.title}
                    </button>
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(v.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.compare.remove}</span>
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="p-4 font-medium text-slate-500">UZS</td>
                {vehicles.map((v) => (
                  <td
                    key={v.id}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      vehicles.length > 1 && v.price_uzs === minPrice ? 'text-blue-700' : 'text-[#0B192C]'
                    }`}
                  >
                    {formatUzs(v.price_uzs, lang)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">{t.detail.category}</td>
                {vehicles.map((v) => {
                  const cat = categories.find((c) => c.id === v.category_id || c.slug === v.category_slug);
                  return (
                    <td key={v.id} className="p-4 text-slate-800">
                      {(lang === 'uz' ? v.category_name_uz || cat?.name_uz : v.category_name_ru || cat?.name_ru) || '—'}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">{t.detail.year}</td>
                {vehicles.map((v) => (
                  <td key={v.id} className="p-4 font-mono tabular-nums text-slate-800">
                    {v.year}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">{t.detail.mileage}</td>
                {vehicles.map((v) => (
                  <td key={v.id} className="p-4 font-mono tabular-nums text-slate-800">
                    {v.category_slug === 'special' && v.specs?.working_hours !== undefined
                      ? `${new Intl.NumberFormat('ru-RU').format(Number(v.specs.working_hours))} ${lang === 'uz' ? 'soat' : 'м/ч'}`
                      : formatKm(v.mileage_km, lang)}
                  </td>
                ))}
              </tr>

              {relevantSpecs.map((spec) => (
                <tr key={spec.field_key}>
                  <td className="p-4 font-medium text-slate-500">
                    {lang === 'uz' ? spec.label_uz : spec.label_ru}
                  </td>
                  {vehicles.map((v) => {
                    const vehicleSpec =
                      specifications.find((s) => s.category_id === v.category_id && s.field_key === spec.field_key) ||
                      spec;
                    return (
                      <td key={v.id} className="p-4 font-mono tabular-nums text-slate-800">
                        {formatSpecValue(vehicleSpec, v.specs?.[spec.field_key], lang)}
                      </td>
                    );
                  })}
                </tr>
              ))}

              <tr>
                <td className="p-4 font-medium text-slate-500">{t.detail.region}</td>
                {vehicles.map((v) => (
                  <td key={v.id} className="p-4 text-slate-800">
                    {v.region}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">{t.detail.sellerTitle}</td>
                {vehicles.map((v) => (
                  <td key={v.id} className="p-4 text-slate-800">
                    <span className="inline-flex items-center gap-1.5">
                      {v.seller_verified === 1 && <ShieldCheck className="w-4 h-4 text-blue-700" />}
                      <span>{v.seller_name}</span>
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
