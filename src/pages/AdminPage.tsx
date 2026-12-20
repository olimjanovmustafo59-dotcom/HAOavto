import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Check,
  Database,
  LogOut,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Listing, User } from '../types';
import { useApp } from '../context/AppContext';
import { formatUzs, useTranslations } from '../i18n/translations';
import { VehicleImage } from '../components/VehicleImage';
import { BrandDropdown, CategoryDropdown, ModelDropdown } from '../components/BrandModelSelector';
import {
  adminUpdateListing,
  adminUpdateUser,
  deleteListingDoc,
  fetchAdminListings,
  fetchAdminUsers,
} from '../services/firebaseMarketplace';
import { ADMIN_EMAIL, formatFirestoreErrorMessage } from '../firebase';

export function AdminPage() {
  const {
    lang,
    firebaseUser,
    authReady,
    isAdmin,
    logoutSession,
    categories,
    brands,
    navigate,
    setAuthModalOpen,
    bumpListingsVersion,
  } = useApp();
  const t = useTranslations(lang);

  const [tab, setTab] = useState<'overview' | 'listings' | 'users' | 'catalog'>('overview');
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const [filterModel, setFilterModel] = useState('');

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    setAdminError(null);
    try {
      const [lList, uList] = await Promise.all([fetchAdminListings(), fetchAdminUsers()]);
      setListings(lList);
      setUsers(uList);
    } catch (err) {
      setAdminError(formatFirestoreErrorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin]);

  const overview = useMemo(() => {
    const byCat = new Map<string, { slug: string; name_uz: string; name_ru: string; count: number }>();
    for (const c of categories) {
      byCat.set(c.slug, { slug: c.slug, name_uz: c.name_uz, name_ru: c.name_ru, count: 0 });
    }
    const byRegion = new Map<string, number>();
    const byBrand = new Map<string, { count: number; totalPrice: number }>();

    let approved = 0;
    let pending = 0;
    let rejected = 0;
    let premium = 0;
    let totalViews = 0;

    for (const item of listings) {
      if (item.status === 'approved') approved++;
      else if (item.status === 'pending') pending++;
      else if (item.status === 'rejected') rejected++;
      if (item.is_premium === 1) premium++;
      totalViews += item.views_count || 0;

      const catRow = byCat.get(item.category_slug);
      if (catRow) catRow.count++;
      byRegion.set(item.region, (byRegion.get(item.region) || 0) + 1);
      const bRow = byBrand.get(item.brand) || { count: 0, totalPrice: 0 };
      bRow.count++;
      bRow.totalPrice += item.price_uzs || 0;
      byBrand.set(item.brand, bRow);
    }

    return {
      stats: {
        total_listings: listings.length,
        approved_listings: approved,
        pending_listings: pending,
        rejected_listings: rejected,
        premium_listings: premium,
        total_views: totalViews,
      },
      userStats: {
        total_users: users.length,
      },
      byCategory: Array.from(byCat.values()).sort((a, b) => b.count - a.count),
      byRegion: Array.from(byRegion.entries())
        .map(([region, count]) => ({ region, count }))
        .sort((a, b) => b.count - a.count),
      byBrand: Array.from(byBrand.entries())
        .map(([brand, info]) => ({
          brand,
          count: info.count,
          avg_price: info.count > 0 ? Math.round(info.totalPrice / info.count) : 0,
        }))
        .sort((a, b) => b.count - a.count),
    };
  }, [listings, users, categories]);

  const userListingCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of listings) {
      counts.set(item.seller_id, (counts.get(item.seller_id) || 0) + 1);
    }
    return counts;
  }, [listings]);

  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200/70 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-3.5 pt-8 pb-24">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">{t.admin.loginTitle}</h1>
          <p className="text-sm text-slate-500">
            {lang === 'uz'
              ? `Admin panelga kirish uchun administrator Google hisobi (${ADMIN_EMAIL}) bilan kiring.`
              : `Для входа в админ-панель авторизуйтесь через Google аккаунт администратора (${ADMIN_EMAIL}).`}
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
          >
            {lang === 'uz' ? 'Google bilan kirish' : 'Войти через Google'}
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-3.5 pt-8 pb-24">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-red-950">
            {lang === 'uz' ? 'Ruxsat berilmagan' : 'Доступ запрещён'}
          </h1>
          <p className="text-sm text-red-800">
            {lang === 'uz'
              ? `Siz (${firebaseUser.email}) administrator emassiz.`
              : `Аккаунт (${firebaseUser.email}) не имеет прав администратора.`}
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#0F172A] rounded-xl cursor-pointer"
          >
            {t.mobile.goFeed}
          </button>
        </div>
      </div>
    );
  }

  const handleUpdateListing = async (
    id: string,
    patch: { status?: 'pending' | 'approved' | 'rejected' | 'sold'; is_premium?: boolean; is_recommended?: boolean }
  ) => {
    setAdminError(null);
    try {
      await adminUpdateListing(id, patch);
      bumpListingsVersion();
      await loadAdminData();
    } catch (err) {
      setAdminError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleDeleteListing = async (id: string) => {
    setAdminError(null);
    try {
      await deleteListingDoc(id);
      bumpListingsVersion();
      await loadAdminData();
    } catch (err) {
      setAdminError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleUpdateUser = async (uid: string, patch: { verified?: boolean; banned?: boolean }) => {
    setAdminError(null);
    try {
      await adminUpdateUser(uid, patch);
      await loadAdminData();
    } catch (err) {
      setAdminError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const maxCategoryCount = Math.max(...overview.byCategory.map((c) => c.count), 1);
  const maxBrandCount = Math.max(...overview.byBrand.map((b) => b.count), 1);
  const maxRegionCount = Math.max(...overview.byRegion.map((r) => r.count), 1);

  const filteredListings = listings.filter(
    (item) =>
      (!filterCategory || item.category_slug === filterCategory) &&
      (!filterBrand || item.brand === filterBrand) &&
      (!filterModel || item.model === filterModel)
  );

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">{t.admin.title}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{firebaseUser.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAdminData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'uz' ? 'Yangilash' : 'Обновить'}</span>
          </button>
          <button
            type="button"
            onClick={logoutSession}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:border-red-400 hover:text-red-700 rounded-xl cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.account.logout}</span>
          </button>
        </div>
      </div>

      {adminError && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-2 text-xs sm:text-sm text-red-800">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{adminError}</span>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'overview' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{t.admin.overviewTab}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('listings')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'listings' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>
            {t.admin.listingsTab} ({overview.stats.total_listings})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'users' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>
            {t.admin.usersTab} ({users.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'catalog' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>{t.admin.brandsTab}</span>
        </button>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="h-64 bg-slate-100 rounded-2xl animate-pulse" />
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: t.admin.totalListings, value: overview.stats.total_listings },
                    { label: t.admin.pendingListings, value: overview.stats.pending_listings },
                    { label: t.admin.approvedListings, value: overview.stats.approved_listings },
                    { label: t.admin.premiumListings, value: overview.stats.premium_listings },
                    { label: t.admin.totalUsers, value: overview.userStats.total_users },
                    { label: t.admin.totalViews, value: overview.stats.total_views },
                  ].map((kpi) => (
                    <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                      <p className="text-xs text-slate-500 truncate">{kpi.label}</p>
                      <p className="font-mono tabular-nums text-2xl font-bold text-[#0B192C] mt-1">{kpi.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-lg font-bold text-[#0B192C] mb-4">{t.admin.categoryDistribution}</h2>
                    <div className="space-y-3">
                      {overview.byCategory.map((row) => (
                        <div key={row.slug}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-[#0B192C] truncate">
                              {lang === 'uz' ? row.name_uz : row.name_ru}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500">{row.count}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${Math.round((row.count / maxCategoryCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-lg font-bold text-[#0B192C] mb-4">{t.admin.brandDistribution}</h2>
                    <div className="space-y-3">
                      {overview.byBrand.slice(0, 8).map((row) => (
                        <div key={row.brand}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-[#0B192C]">{row.brand}</span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {row.count} · {formatUzs(row.avg_price, lang)}
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 rounded-full"
                              style={{ width: `${Math.round((row.count / maxBrandCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="font-display text-lg font-bold text-[#0B192C] mb-4">{t.admin.regionDistribution}</h2>
                    <div className="space-y-3">
                      {overview.byRegion.slice(0, 8).map((row) => (
                        <div key={row.region}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-[#0B192C]">{row.region}</span>
                            <span className="font-mono tabular-nums text-slate-500">{row.count}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0B192C] rounded-full"
                              style={{ width: `${Math.round((row.count / maxRegionCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'listings' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <CategoryDropdown
                    value={filterCategory}
                    onChange={(nextSlug) => {
                      setFilterCategory(nextSlug);
                      setFilterBrand('');
                      setFilterModel('');
                    }}
                    categories={categories}
                    allowAll
                    variant="compact"
                  />
                  <BrandDropdown
                    value={filterBrand}
                    category={filterCategory}
                    onChange={(nextBrand) => {
                      setFilterBrand(nextBrand);
                      setFilterModel('');
                    }}
                    brands={brands}
                    allowAll
                    variant="compact"
                  />
                  <ModelDropdown
                    brand={filterBrand}
                    category={filterCategory}
                    value={filterModel}
                    onChange={(nextModel) => setFilterModel(nextModel)}
                    allowAll
                    variant="compact"
                  />
                  <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500 font-mono">
                    <span>
                      {filteredListings.length} {t.home.listingsCount}
                    </span>
                    {(filterCategory || filterBrand || filterModel) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterCategory('');
                          setFilterBrand('');
                          setFilterModel('');
                        }}
                        className="text-blue-700 font-semibold hover:underline cursor-pointer"
                      >
                        {t.catalog.resetFilters}
                      </button>
                    )}
                  </div>
                </div>

                {filteredListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        onClick={() => navigate({ name: 'detail', id: item.id })}
                        className="w-24 h-18 rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-pointer"
                      >
                        <VehicleImage
                          src={item.images[0]}
                          alt={item.title}
                          categorySlug={item.category_slug}
                          bodyType={item.body_type}
                          color={item.color}
                          brand={item.brand}
                          model={item.model}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-semibold uppercase tracking-wider ${
                              item.status === 'approved'
                                ? 'text-emerald-700'
                                : item.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {item.status}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-blue-700 font-medium">
                            {lang === 'uz' ? item.category_name_uz : item.category_name_ru}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500">{item.seller_name}</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500">{item.region}</span>
                        </div>
                        <h3
                          onClick={() => navigate({ name: 'detail', id: item.id })}
                          className="font-display font-bold text-[#0B192C] truncate cursor-pointer hover:text-blue-700 mt-0.5"
                        >
                          {item.title}
                        </h3>
                        <p className="font-mono tabular-nums text-xs text-slate-600 mt-0.5">
                          {formatUzs(item.price_uzs, lang)} · {item.year}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {item.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateListing(item.id, { status: 'approved' })}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.admin.approve}</span>
                        </button>
                      )}
                      {item.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateListing(item.id, { status: 'rejected' })}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.admin.reject}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUpdateListing(item.id, { is_premium: item.is_premium !== 1 })}
                        className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                          item.is_premium === 1
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>{t.admin.togglePremium}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateListing(item.id, { is_recommended: item.is_recommended !== 1 })
                        }
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                          item.is_recommended === 1
                            ? 'bg-[#0B192C] text-white border-[#0B192C]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {t.admin.toggleRecommended}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-2 text-red-600 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label={t.account.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'users' && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="p-4">{t.account.name}</th>
                      <th className="p-4">{t.account.email}</th>
                      <th className="p-4">{t.account.phone}</th>
                      <th className="p-4">{t.account.region}</th>
                      <th className="p-4">{t.account.listingsTab}</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="p-4 font-semibold text-[#0B192C]">
                          <div className="flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {u.verified === 1 && <ShieldCheck className="w-4 h-4 text-blue-700" />}
                          </div>
                          <span className="text-xs font-normal text-slate-500">{u.account_type}</span>
                        </td>
                        <td className="p-4 text-slate-600">{u.email}</td>
                        <td className="p-4 font-mono text-xs text-slate-600">{u.phone || '—'}</td>
                        <td className="p-4 text-slate-600">{u.region}</td>
                        <td className="p-4 font-mono tabular-nums">{userListingCounts.get(u.id) || 0}</td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleUpdateUser(u.id, { verified: u.verified !== 1 })}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                              u.verified === 1
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            {t.admin.verifyUser}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateUser(u.id, { banned: u.banned !== 1 })}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                              u.banned === 1
                                ? 'bg-red-700 text-white border-red-700'
                                : 'bg-white text-red-700 border-red-200'
                            }`}
                          >
                            {u.banned === 1 ? t.admin.unbanUser : t.admin.banUser}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'catalog' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">
                  {lang === 'uz' ? 'Katalog tarkibi' : 'Состав каталога'}
                </h2>
                <p className="text-sm text-slate-600">
                  {lang === 'uz'
                    ? `${categories.length} ta toifa, ${brands.length} ta marka va ${brands.reduce((acc, b) => acc + b.models.length, 0)} ta model o'rnatilgan (Firestore read limitini tejash uchun ilova ichida saqlanadi).`
                    : `Встроено ${categories.length} категорий, ${brands.length} марок и ${brands.reduce((acc, b) => acc + b.models.length, 0)} моделей (хранятся локально для экономии квоты Firestore).`}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categories.map((cat) => {
                    const catBrands = brands.filter((b) => b.category_slug === cat.slug);
                    const modelCount = catBrands.reduce((acc, b) => acc + b.models.length, 0);
                    return (
                      <div key={cat.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                        <p className="font-display font-bold text-[#0B192C]">
                          {lang === 'uz' ? cat.name_uz : cat.name_ru}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 font-mono">
                          {catBrands.length} marka · {modelCount} model · {cat.listing_count} e&apos;lon
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
