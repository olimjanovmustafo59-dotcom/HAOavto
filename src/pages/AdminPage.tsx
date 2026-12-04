import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Database,
  Layers,
  LogOut,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Brand, BrandModel, CategorySpec, Listing, SpecOption, User, VehicleCategory } from '../types';
import { useApp } from '../context/AppContext';
import { formatUzs, useTranslations } from '../i18n/translations';
import { VehicleImage } from '../components/VehicleImage';
import { apiFetch } from '../services/apiClient';
import { BrandLogo } from '../components/BrandLogo';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandDropdown, CategoryDropdown, ModelDropdown } from '../components/BrandModelSelector';

interface AdminOverviewData {
  stats: {
    total_listings: number;
    approved_listings: number;
    pending_listings: number;
    rejected_listings: number;
    premium_listings: number;
    total_views: number;
  };
  userStats: {
    total_users: number;
    verified_users: number;
    dealers: number;
  };
  byCategory: { slug: string; name_uz: string; name_ru: string; count: number }[];
  byRegion: { region: string; count: number }[];
  byBrand: { brand: string; count: number; avg_price: number }[];
}

const ICON_OPTIONS = ['car', 'tractor', 'bike', 'truck', 'bus', 'zap'] as const;

function parseOptionsInput(raw: string): SpecOption[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const segs = part.split('|').map((s) => s.trim());
      if (segs.length >= 3) {
        return { value: segs[0], label_uz: segs[1], label_ru: segs[2] };
      }
      if (segs.length === 2) {
        return {
          value: segs[0].toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
          label_uz: segs[0],
          label_ru: segs[1],
        };
      }
      return {
        value: part.toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
        label_uz: part,
        label_ru: part,
      };
    })
    .filter((o) => o.value && o.label_uz);
}

function serializeOptionsInput(options: SpecOption[]): string {
  return options.map((o) => `${o.value}|${o.label_uz}|${o.label_ru}`).join(', ');
}

export function AdminPage() {
  const {
    lang,
    adminToken,
    setAdminToken,
    categories,
    brands,
    specifications,
    refreshCatalogMeta,
    navigate,
  } = useApp();
  const t = useTranslations(lang);

  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<'overview' | 'listings' | 'users' | 'categories' | 'brands' | 'specs'>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<(User & { listing_count: number })[]>([]);

  // Admin listings filter state
  const [filterCategory, setFilterCategory] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const [filterModel, setFilterModel] = useState('');

  // Categories CRUD state
  const [newCatNameUz, setNewCatNameUz] = useState('');
  const [newCatNameRu, setNewCatNameRu] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<string>('car');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editCatNameUz, setEditCatNameUz] = useState('');
  const [editCatNameRu, setEditCatNameRu] = useState('');
  const [editCatIcon, setEditCatIcon] = useState('car');
  const [catMsg, setCatMsg] = useState('');

  // Brand/Model form state
  const [brandCategoryFilter, setBrandCategoryFilter] = useState('');
  const [newBrandCategoryId, setNewBrandCategoryId] = useState<number>(categories[0]?.id || 1);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandCountry, setNewBrandCountry] = useState('');
  const [newBrandPopular, setNewBrandPopular] = useState(true);
  const [selectedBrandId, setSelectedBrandId] = useState<number>(brands[0]?.id || 1);
  const [newModelName, setNewModelName] = useState('');
  const [newModelBody, setNewModelBody] = useState<string>('sedan');
  const [brandMsg, setBrandMsg] = useState('');

  // Edit brand/model state
  const [editingBrandId, setEditingBrandId] = useState<number | null>(null);
  const [editBrandCategoryId, setEditBrandCategoryId] = useState<number>(1);
  const [editBrandName, setEditBrandName] = useState('');
  const [editBrandCountry, setEditBrandCountry] = useState('');
  const [editBrandPopular, setEditBrandPopular] = useState(true);

  const [editingModelId, setEditingModelId] = useState<number | null>(null);
  const [editModelName, setEditModelName] = useState('');
  const [editModelBody, setEditModelBody] = useState('sedan');

  // Specifications CRUD state
  const [specCategorySlug, setSpecCategorySlug] = useState(categories[0]?.slug || 'passenger');
  const [newSpecLabelUz, setNewSpecLabelUz] = useState('');
  const [newSpecLabelRu, setNewSpecLabelRu] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecType, setNewSpecType] = useState<'number' | 'text' | 'select'>('text');
  const [newSpecUnitUz, setNewSpecUnitUz] = useState('');
  const [newSpecUnitRu, setNewSpecUnitRu] = useState('');
  const [newSpecOptionsRaw, setNewSpecOptionsRaw] = useState('');
  const [newSpecRequired, setNewSpecRequired] = useState(false);
  const [newSpecFilterable, setNewSpecFilterable] = useState(true);
  const [specMsg, setSpecMsg] = useState('');

  const [editingSpecId, setEditingSpecId] = useState<number | null>(null);
  const [editSpecLabelUz, setEditSpecLabelUz] = useState('');
  const [editSpecLabelRu, setEditSpecLabelRu] = useState('');
  const [editSpecType, setEditSpecType] = useState<'number' | 'text' | 'select'>('text');
  const [editSpecUnitUz, setEditSpecUnitUz] = useState('');
  const [editSpecUnitRu, setEditSpecUnitRu] = useState('');
  const [editSpecOptionsRaw, setEditSpecOptionsRaw] = useState('');
  const [editSpecRequired, setEditSpecRequired] = useState(false);
  const [editSpecFilterable, setEditSpecFilterable] = useState(true);

  const allBodyTypes = useMemo(() => Object.keys(t.labels.body), [t.labels.body]);

  useEffect(() => {
    apiFetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => setConfigured(Boolean(d.configured)))
      .finally(() => setStatusLoading(false));
  }, []);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === newBrandCategoryId)) {
      setNewBrandCategoryId(categories[0].id);
    }
    if (categories.length > 0 && !categories.some((c) => c.slug === specCategorySlug)) {
      setSpecCategorySlug(categories[0].slug);
    }
  }, [categories, newBrandCategoryId, specCategorySlug]);

  useEffect(() => {
    const visibleBrands = brandCategoryFilter
      ? brands.filter((b) => b.category_slug === brandCategoryFilter)
      : brands;
    if (visibleBrands.length > 0 && !visibleBrands.some((b) => b.id === selectedBrandId)) {
      setSelectedBrandId(visibleBrands[0].id);
    }
  }, [brands, brandCategoryFilter, selectedBrandId]);

  const loadAdminData = async (tok: string) => {
    const headers = { Authorization: `Bearer ${tok}` };
    const [oRes, lRes, uRes] = await Promise.all([
      apiFetch('/api/admin/overview', { headers }),
      apiFetch('/api/admin/listings', { headers }),
      apiFetch('/api/admin/users', { headers }),
    ]);
    if (oRes.status === 401 || oRes.status === 403) {
      setAdminToken(null);
      return;
    }
    const [oData, lData, uData] = await Promise.all([oRes.json(), lRes.json(), uRes.json()]);
    setOverview(oData);
    setListings(lData.listings || []);
    setUsers(uData.users || []);
  };

  useEffect(() => {
    if (adminToken) {
      loadAdminData(adminToken);
    }
  }, [adminToken]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/claim';
      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
      } else {
        setConfigured(true);
        setAdminToken(data.token);
        setPasscode('');
      }
    } catch {
      setAuthError('Server error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const updateListingAdmin = async (
    id: number,
    patch: { status?: string; is_premium?: boolean; is_recommended?: boolean }
  ) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/listings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(patch),
    });
    loadAdminData(adminToken);
  };

  const deleteListingAdmin = async (id: number) => {
    if (!adminToken) return;
    await apiFetch(`/api/listings/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await refreshCatalogMeta();
    loadAdminData(adminToken);
  };

  const updateUserAdmin = async (id: number, patch: { verified?: boolean; banned?: boolean }) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(patch),
    });
    loadAdminData(adminToken);
  };

  // ==================== CATEGORY HANDLERS ====================

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newCatNameUz.trim()) return;
    setCatMsg('');
    const res = await apiFetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name_uz: newCatNameUz.trim(),
        name_ru: newCatNameRu.trim() || newCatNameUz.trim(),
        slug: newCatSlug.trim(),
        icon: newCatIcon,
      }),
    });
    if (res.ok) {
      setNewCatNameUz('');
      setNewCatNameRu('');
      setNewCatSlug('');
      await refreshCatalogMeta();
      loadAdminData(adminToken);
      setCatMsg(lang === 'uz' ? "Toifa qo'shildi" : 'Категория добавлена');
    } else {
      const err = await res.json();
      setCatMsg(err.error || 'Error');
    }
  };

  const startEditCategory = (cat: VehicleCategory) => {
    setEditingCatId(cat.id);
    setEditCatNameUz(cat.name_uz);
    setEditCatNameRu(cat.name_ru);
    setEditCatIcon(cat.icon);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingCatId) return;
    const res = await apiFetch(`/api/admin/categories/${editingCatId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name_uz: editCatNameUz.trim(),
        name_ru: editCatNameRu.trim(),
        icon: editCatIcon,
      }),
    });
    if (res.ok) {
      setEditingCatId(null);
      await refreshCatalogMeta();
      loadAdminData(adminToken);
      setCatMsg(lang === 'uz' ? 'Toifa yangilandi' : 'Категория обновлена');
    }
  };

  const handleToggleCategoryActive = async (cat: VehicleCategory) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ is_active: cat.is_active !== 1 }),
    });
    await refreshCatalogMeta();
  };

  const handleDeleteCategory = async (id: number) => {
    if (!adminToken) return;
    const res = await apiFetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await refreshCatalogMeta();
      loadAdminData(adminToken);
    }
  };

  // ==================== BRAND & MODEL HANDLERS ====================

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newBrandName.trim()) return;
    setBrandMsg('');
    const res = await apiFetch('/api/admin/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        categoryId: newBrandCategoryId,
        name: newBrandName.trim(),
        country: newBrandCountry.trim() || 'International',
        popular: newBrandPopular,
      }),
    });
    if (res.ok) {
      setNewBrandName('');
      setNewBrandCountry('');
      await refreshCatalogMeta();
      setBrandMsg(lang === 'uz' ? "Marka qo'shildi" : 'Марка добавлена');
    } else {
      const err = await res.json();
      setBrandMsg(err.error || 'Error');
    }
  };

  const handleDeleteBrand = async (id: number) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/brands/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await refreshCatalogMeta();
  };

  const handleAddModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newModelName.trim()) return;
    setBrandMsg('');
    const res = await apiFetch('/api/admin/models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ brandId: selectedBrandId, name: newModelName.trim(), bodyType: newModelBody }),
    });
    if (res.ok) {
      setNewModelName('');
      await refreshCatalogMeta();
      setBrandMsg(lang === 'uz' ? "Model qo'shildi" : 'Модель добавлена');
    } else {
      const err = await res.json();
      setBrandMsg(err.error || 'Error');
    }
  };

  const handleDeleteModel = async (id: number) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/models/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await refreshCatalogMeta();
  };

  const startEditBrand = (b: Brand) => {
    setEditingBrandId(b.id);
    setEditBrandCategoryId(b.category_id);
    setEditBrandName(b.name);
    setEditBrandCountry(b.country);
    setEditBrandPopular(b.popular === 1);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingBrandId || !editBrandName.trim()) return;
    setBrandMsg('');
    const res = await apiFetch(`/api/admin/brands/${editingBrandId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        categoryId: editBrandCategoryId,
        name: editBrandName.trim(),
        country: editBrandCountry.trim() || 'International',
        popular: editBrandPopular,
      }),
    });
    if (res.ok) {
      setEditingBrandId(null);
      await refreshCatalogMeta();
      loadAdminData(adminToken);
      setBrandMsg(lang === 'uz' ? 'Marka yangilandi' : 'Марка обновлена');
    }
  };

  const startEditModel = (m: BrandModel) => {
    setEditingModelId(m.id);
    setEditModelName(m.name);
    setEditModelBody(m.body_type);
  };

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingModelId || !editModelName.trim()) return;
    setBrandMsg('');
    const res = await apiFetch(`/api/admin/models/${editingModelId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: editModelName.trim(), bodyType: editModelBody }),
    });
    if (res.ok) {
      setEditingModelId(null);
      await refreshCatalogMeta();
      loadAdminData(adminToken);
      setBrandMsg(lang === 'uz' ? 'Model yangilandi' : 'Модель обновлена');
    }
  };

  // ==================== SPECIFICATIONS HANDLERS ====================

  const selectedSpecCategory = categories.find((c) => c.slug === specCategorySlug) || categories[0];
  const categorySpecsList = useMemo(() => {
    if (!selectedSpecCategory) return [];
    return specifications.filter((s) => s.category_id === selectedSpecCategory.id);
  }, [specifications, selectedSpecCategory]);

  const handleAddSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !selectedSpecCategory || !newSpecLabelUz.trim()) return;
    setSpecMsg('');
    const res = await apiFetch('/api/admin/specifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        categoryId: selectedSpecCategory.id,
        label_uz: newSpecLabelUz.trim(),
        label_ru: newSpecLabelRu.trim() || newSpecLabelUz.trim(),
        field_key: newSpecKey.trim(),
        field_type: newSpecType,
        unit_uz: newSpecUnitUz.trim(),
        unit_ru: newSpecUnitRu.trim() || newSpecUnitUz.trim(),
        options: newSpecType === 'select' ? parseOptionsInput(newSpecOptionsRaw) : [],
        is_required: newSpecRequired,
        is_filterable: newSpecFilterable,
      }),
    });
    if (res.ok) {
      setNewSpecLabelUz('');
      setNewSpecLabelRu('');
      setNewSpecKey('');
      setNewSpecUnitUz('');
      setNewSpecUnitRu('');
      setNewSpecOptionsRaw('');
      await refreshCatalogMeta();
      setSpecMsg(lang === 'uz' ? "Parametr qo'shildi" : 'Параметр добавлен');
    } else {
      const err = await res.json();
      setSpecMsg(err.error || 'Error');
    }
  };

  const startEditSpec = (s: CategorySpec) => {
    setEditingSpecId(s.id);
    setEditSpecLabelUz(s.label_uz);
    setEditSpecLabelRu(s.label_ru);
    setEditSpecType(s.field_type);
    setEditSpecUnitUz(s.unit_uz);
    setEditSpecUnitRu(s.unit_ru);
    setEditSpecOptionsRaw(serializeOptionsInput(s.options));
    setEditSpecRequired(s.is_required === 1);
    setEditSpecFilterable(s.is_filterable === 1);
  };

  const handleSaveSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingSpecId) return;
    const res = await apiFetch(`/api/admin/specifications/${editingSpecId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        label_uz: editSpecLabelUz.trim(),
        label_ru: editSpecLabelRu.trim(),
        field_type: editSpecType,
        unit_uz: editSpecUnitUz.trim(),
        unit_ru: editSpecUnitRu.trim(),
        options: editSpecType === 'select' ? parseOptionsInput(editSpecOptionsRaw) : [],
        is_required: editSpecRequired,
        is_filterable: editSpecFilterable,
      }),
    });
    if (res.ok) {
      setEditingSpecId(null);
      await refreshCatalogMeta();
      setSpecMsg(lang === 'uz' ? 'Parametr yangilandi' : 'Параметр обновлён');
    }
  };

  const handleDeleteSpec = async (id: number) => {
    if (!adminToken) return;
    await apiFetch(`/api/admin/specifications/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await refreshCatalogMeta();
  };

  if (statusLoading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200/70 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-3.5 pt-6 pb-24">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            {configured ? t.admin.loginTitle : t.admin.setupTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">{configured ? t.admin.loginDesc : t.admin.setupDesc}</p>

          {authError && (
            <div className="mt-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">{authError}</div>
          )}

          <form onSubmit={handleAdminAuth} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.admin.passcodeLabel}</label>
              <input
                type="password"
                required
                minLength={configured ? 1 : 8}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-all cursor-pointer disabled:opacity-60"
            >
              {authSubmitting ? '...' : configured ? t.admin.loginBtn : t.admin.claimBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const maxCategoryCount = Math.max(...(overview?.byCategory?.map((c) => c.count) || [1]), 1);
  const maxBrandCount = Math.max(...(overview?.byBrand.map((b) => b.count) || [1]), 1);
  const maxRegionCount = Math.max(...(overview?.byRegion.map((r) => r.count) || [1]), 1);

  const displayedBrands = brandCategoryFilter
    ? brands.filter((b) => b.category_slug === brandCategoryFilter)
    : brands;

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
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{t.admin.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setAdminToken(null)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 hover:border-red-400 hover:text-red-700 rounded-xl cursor-pointer w-fit"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.account.logout}</span>
        </button>
      </div>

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
            {t.admin.listingsTab} ({overview?.stats.pending_listings ?? 0})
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
          onClick={() => setTab('categories')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'categories' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>
            {t.admin.categoriesTab} ({categories.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('brands')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'brands' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>{t.admin.brandsTab}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('specs')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'specs' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{t.admin.specsTab}</span>
        </button>
      </div>

      {/* Tab Views */}
      <div className="mt-8">
        {tab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: t.admin.totalListings, value: overview.stats.total_listings },
                { label: t.admin.pendingListings, value: overview.stats.pending_listings },
                { label: t.admin.approvedListings, value: overview.stats.approved_listings },
                { label: t.admin.premiumListings, value: overview.stats.premium_listings },
                { label: t.admin.totalUsers, value: overview.userStats.total_users },
                { label: t.admin.totalViews, value: overview.stats.total_views || 0 },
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
                  {(overview.byCategory || []).map((row) => (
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
                      onClick={() => updateListingAdmin(item.id, { status: 'approved' })}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.admin.approve}</span>
                    </button>
                  )}
                  {item.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => updateListingAdmin(item.id, { status: 'rejected' })}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.admin.reject}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateListingAdmin(item.id, { is_premium: item.is_premium !== 1 })}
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
                    onClick={() => updateListingAdmin(item.id, { is_recommended: item.is_recommended !== 1 })}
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
                    onClick={() => deleteListingAdmin(item.id)}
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
                    <td className="p-4 font-mono text-xs text-slate-600">{u.phone}</td>
                    <td className="p-4 text-slate-600">{u.region}</td>
                    <td className="p-4 font-mono tabular-nums">{u.listing_count}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => updateUserAdmin(u.id, { verified: u.verified !== 1 })}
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
                        onClick={() => updateUserAdmin(u.id, { banned: u.banned !== 1 })}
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

        {/* Categories Management Tab */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-4">
              {catMsg && (
                <div className="p-3 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
                  {catMsg}
                </div>
              )}
              <form onSubmit={handleAddCategory} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">{t.admin.addCategory}</h2>
                <input
                  type="text"
                  required
                  value={newCatNameUz}
                  onChange={(e) => setNewCatNameUz(e.target.value)}
                  placeholder="Nomi (O'zbekcha)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  required
                  value={newCatNameRu}
                  onChange={(e) => setNewCatNameRu(e.target.value)}
                  placeholder="Название (Русский)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  placeholder="slug (e.g. trailers)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
                <div className="grid grid-cols-6 gap-2">
                  {ICON_OPTIONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setNewCatIcon(ic)}
                      className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer ${
                        newCatIcon === ic ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <CategoryIcon icon={ic} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.addCategory}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  {editingCatId === cat.id ? (
                    <form onSubmit={handleSaveCategory} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={editCatNameUz}
                          onChange={(e) => setEditCatNameUz(e.target.value)}
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          required
                          value={editCatNameRu}
                          onChange={(e) => setEditCatNameRu(e.target.value)}
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex gap-1.5">
                          {ICON_OPTIONS.map((ic) => (
                            <button
                              key={ic}
                              type="button"
                              onClick={() => setEditCatIcon(ic)}
                              className={`p-2 rounded-lg border cursor-pointer ${
                                editCatIcon === ic ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              <CategoryIcon icon={ic} className="w-4 h-4" />
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">
                            {t.selectors.save}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                          >
                            {t.selectors.cancel}
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                          <CategoryIcon icon={cat.icon} className="w-5 h-5 text-blue-700" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-[#0B192C] truncate">
                            {cat.name_uz} / {cat.name_ru}
                          </h3>
                          <p className="text-xs font-mono text-slate-500">
                            slug: {cat.slug} · {cat.listing_count} {t.home.listingsCount}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCategoryActive(cat)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                            cat.is_active === 1
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          {cat.is_active === 1 ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCategory(cat)}
                          className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Brands & Models Tab */}
        {tab === 'brands' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              {brandMsg && (
                <div className="p-3 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
                  {brandMsg}
                </div>
              )}

              <form onSubmit={handleAddBrand} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">{t.admin.addBrand}</h2>
                <select
                  value={newBrandCategoryId}
                  onChange={(e) => setNewBrandCategoryId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'uz' ? c.name_uz : c.name_ru}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="Brand name (e.g. Zeekr)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  value={newBrandCountry}
                  onChange={(e) => setNewBrandCountry(e.target.value)}
                  placeholder="Country (e.g. China)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={newBrandPopular}
                    onChange={(e) => setNewBrandPopular(e.target.checked)}
                  />
                  <span>{t.home.popularBrands}</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.addBrand}</span>
                </button>
              </form>

              <form onSubmit={handleAddModel} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">{t.admin.addModel}</h2>
                <select
                  value={selectedBrandId}
                  onChange={(e) => setSelectedBrandId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {displayedBrands.map((b) => {
                    const cat = categories.find((c) => c.id === b.category_id);
                    return (
                      <option key={b.id} value={b.id}>
                        {b.name} ({cat ? (lang === 'uz' ? cat.name_uz : cat.name_ru) : b.category_slug})
                      </option>
                    );
                  })}
                </select>
                <input
                  type="text"
                  required
                  value={newModelName}
                  onChange={(e) => setNewModelName(e.target.value)}
                  placeholder="Model name"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <select
                  value={newModelBody}
                  onChange={(e) => setNewModelBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {allBodyTypes.map((bt) => (
                    <option key={bt} value={bt}>
                      {t.labels.body[bt as keyof typeof t.labels.body]}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#132845] rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.addModel}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="w-full sm:w-72">
                  <CategoryDropdown
                    value={brandCategoryFilter}
                    onChange={(slug) => setBrandCategoryFilter(slug)}
                    categories={categories}
                    allowAll
                    variant="compact"
                  />
                </div>
                <span className="text-xs font-mono text-slate-500">{displayedBrands.length} brands</span>
              </div>

              {displayedBrands.map((b) => {
                const cat = categories.find((c) => c.id === b.category_id);
                return (
                  <div key={b.id} className="bg-white border border-slate-200 rounded-2xl p-5">
                    {editingBrandId === b.id ? (
                      <form onSubmit={handleSaveBrand} className="space-y-3 pb-3 border-b border-slate-100">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <select
                            value={editBrandCategoryId}
                            onChange={(e) => setEditBrandCategoryId(Number(e.target.value))}
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {lang === 'uz' ? c.name_uz : c.name_ru}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            required
                            value={editBrandName}
                            onChange={(e) => setEditBrandName(e.target.value)}
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={editBrandCountry}
                            onChange={(e) => setEditBrandCountry(e.target.value)}
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-xs text-slate-700">
                            <input
                              type="checkbox"
                              checked={editBrandPopular}
                              onChange={(e) => setEditBrandPopular(e.target.checked)}
                            />
                            <span>{t.home.popularBrands}</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer"
                            >
                              {t.selectors.save}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBrandId(null)}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                            >
                              {t.selectors.cancel}
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <BrandLogo brand={b.name} size="md" />
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-[#0B192C] truncate">{b.name}</h3>
                            <p className="text-xs text-slate-500">
                              {cat ? (lang === 'uz' ? cat.name_uz : cat.name_ru) : b.category_slug} · {b.country} ·{' '}
                              {b.models.length} {t.selectors.modelsCount}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditBrand(b)}
                            className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                            aria-label={`Edit ${b.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBrand(b.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            aria-label={`Delete ${b.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {b.models.map((m) =>
                        editingModelId === m.id ? (
                          <form
                            key={m.id}
                            onSubmit={handleSaveModel}
                            className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-blue-50/60 border border-blue-300 rounded-lg"
                          >
                            <input
                              type="text"
                              required
                              value={editModelName}
                              onChange={(e) => setEditModelName(e.target.value)}
                              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded w-28"
                            />
                            <select
                              value={editModelBody}
                              onChange={(e) => setEditModelBody(e.target.value)}
                              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                            >
                              {allBodyTypes.map((bt) => (
                                <option key={bt} value={bt}>
                                  {t.labels.body[bt as keyof typeof t.labels.body]}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="p-1 text-emerald-700 hover:bg-emerald-100 rounded cursor-pointer"
                              aria-label={t.selectors.save}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingModelId(null)}
                              className="p-1 text-slate-500 hover:bg-slate-200 rounded cursor-pointer"
                              aria-label={t.selectors.cancel}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        ) : (
                          <div
                            key={m.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                          >
                            <span className="font-medium text-[#0B192C]">{m.name}</span>
                            <button
                              type="button"
                              onClick={() => startEditModel(m)}
                              className="text-slate-400 hover:text-blue-700 cursor-pointer"
                              aria-label={`Edit ${m.name}`}
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteModel(m.id)}
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label={`Delete ${m.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Specifications Builder Tab */}
        {tab === 'specs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              {specMsg && (
                <div className="p-3 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
                  {specMsg}
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <label className="block text-xs font-semibold text-slate-700 mb-2">{t.catalog.category}</label>
                <CategoryDropdown
                  value={specCategorySlug}
                  onChange={(slug) => setSpecCategorySlug(slug)}
                  categories={categories}
                  allowAll={false}
                />
              </div>

              <form onSubmit={handleAddSpec} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">{t.admin.addSpec}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newSpecLabelUz}
                    onChange={(e) => setNewSpecLabelUz(e.target.value)}
                    placeholder="Nomi (O'zbekcha)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <input
                    type="text"
                    required
                    value={newSpecLabelRu}
                    onChange={(e) => setNewSpecLabelRu(e.target.value)}
                    placeholder="Название (Русский)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newSpecKey}
                    onChange={(e) => setNewSpecKey(e.target.value)}
                    placeholder="field_key (e.g. battery_kwh)"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                  <select
                    value={newSpecType}
                    onChange={(e) => setNewSpecType(e.target.value as 'number' | 'text' | 'select')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="select">Select Dropdown</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newSpecUnitUz}
                    onChange={(e) => setNewSpecUnitUz(e.target.value)}
                    placeholder="Birlik UZ (e.g. kWh)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <input
                    type="text"
                    value={newSpecUnitRu}
                    onChange={(e) => setNewSpecUnitRu(e.target.value)}
                    placeholder="Ед. RU (e.g. кВт·ч)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                {newSpecType === 'select' && (
                  <textarea
                    rows={3}
                    value={newSpecOptionsRaw}
                    onChange={(e) => setNewSpecOptionsRaw(e.target.value)}
                    placeholder="value|UZ|RU, value2|UZ2|RU2"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
                  />
                )}
                <div className="flex items-center gap-5 text-xs text-slate-700">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newSpecRequired}
                      onChange={(e) => setNewSpecRequired(e.target.checked)}
                    />
                    <span>Required</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newSpecFilterable}
                      onChange={(e) => setNewSpecFilterable(e.target.checked)}
                    />
                    <span>Show in Catalog Filters</span>
                  </label>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.addSpec}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {categorySpecsList.map((spec) => (
                <div key={spec.id} className="bg-white border border-slate-200 rounded-2xl p-5">
                  {editingSpecId === spec.id ? (
                    <form onSubmit={handleSaveSpec} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={editSpecLabelUz}
                          onChange={(e) => setEditSpecLabelUz(e.target.value)}
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          required
                          value={editSpecLabelRu}
                          onChange={(e) => setEditSpecLabelRu(e.target.value)}
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <select
                          value={editSpecType}
                          onChange={(e) => setEditSpecType(e.target.value as 'number' | 'text' | 'select')}
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="text">Text</option>
                          <option value="number">Number</option>
                          <option value="select">Select</option>
                        </select>
                        <input
                          type="text"
                          value={editSpecUnitUz}
                          onChange={(e) => setEditSpecUnitUz(e.target.value)}
                          placeholder="Unit UZ"
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editSpecUnitRu}
                          onChange={(e) => setEditSpecUnitRu(e.target.value)}
                          placeholder="Unit RU"
                          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      {editSpecType === 'select' && (
                        <textarea
                          rows={2}
                          value={editSpecOptionsRaw}
                          onChange={(e) => setEditSpecOptionsRaw(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-4 text-xs">
                          <label className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editSpecRequired}
                              onChange={(e) => setEditSpecRequired(e.target.checked)}
                            />
                            <span>Required</span>
                          </label>
                          <label className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editSpecFilterable}
                              onChange={(e) => setEditSpecFilterable(e.target.checked)}
                            />
                            <span>Filterable</span>
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">
                            {t.selectors.save}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSpecId(null)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                          >
                            {t.selectors.cancel}
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-[#0B192C]">
                          {spec.label_uz} / {spec.label_ru}
                        </h3>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          key: {spec.field_key} · type: {spec.field_type}
                          {spec.unit_uz ? ` · unit: ${spec.unit_uz}` : ''}
                          {spec.is_required === 1 ? ' · required' : ''}
                          {spec.is_filterable === 1 ? ' · filterable' : ''}
                        </p>
                        {spec.options.length > 0 && (
                          <p className="text-xs text-slate-600 mt-1.5">
                            {spec.options.map((o) => (lang === 'uz' ? o.label_uz : o.label_ru)).join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditSpec(spec)}
                          className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSpec(spec.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
