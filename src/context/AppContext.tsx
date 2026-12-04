import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Brand, CategorySpec, Language, PageRoute, User, VehicleCategory } from '../types';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  user: User | null;
  token: string | null;
  adminToken: string | null;
  setAdminToken: (t: string | null) => void;
  loginSession: (token: string, user: User) => void;
  logoutSession: () => void;
  refreshUser: () => Promise<void>;
  categories: VehicleCategory[];
  brands: Brand[];
  specifications: CategorySpec[];
  refreshCatalogMeta: () => Promise<void>;
  refreshBrands: () => Promise<void>;
  favoriteIds: number[];
  toggleFavorite: (listingId: number) => Promise<void>;
  compareIds: number[];
  toggleCompare: (listingId: number) => void;
  recentlyViewedIds: number[];
  recordViewed: (listingId: number) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('uz');
  const [route, setRoute] = useState<PageRoute>({ name: 'home' });
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [specifications, setSpecifications] = useState<CategorySpec[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshCatalogMeta = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog-meta');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
        setBrands(data.brands || []);
        setSpecifications(data.specifications || []);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  const fetchFavorites = useCallback(async (authToken: string, guestIds: number[] = []) => {
    try {
      for (const gid of guestIds) {
        await fetch(`/api/favorites/${gid}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
      const res = await fetch('/api/favorites', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFavoriteIds(data.ids || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshCatalogMeta();
  }, [refreshCatalogMeta]);

  const loginSession = useCallback(
    (newToken: string, newUser: User) => {
      setToken(newToken);
      setUser(newUser);
      setAuthModalOpen(false);
      fetchFavorites(newToken, favoriteIds);
    },
    [fetchFavorites, favoriteIds]
  );

  const logoutSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setFavoriteIds([]);
    if (route.name === 'account') {
      setRoute({ name: 'home' });
    }
  }, [route.name]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setUser(data.user);
      }
    } catch {
      // ignore
    }
  }, [token]);

  const toggleFavorite = useCallback(
    async (listingId: number) => {
      const isFav = favoriteIds.includes(listingId);
      setFavoriteIds((prev) => (isFav ? prev.filter((id) => id !== listingId) : [...prev, listingId]));
      if (!token) return;
      try {
        await fetch(`/api/favorites/${listingId}`, {
          method: isFav ? 'DELETE' : 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        setFavoriteIds((prev) => (isFav ? [...prev, listingId] : prev.filter((id) => id !== listingId)));
      }
    },
    [token, favoriteIds]
  );

  const toggleCompare = useCallback((listingId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(listingId)) {
        return prev.filter((id) => id !== listingId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), listingId];
      }
      return [...prev, listingId];
    });
  }, []);

  const recordViewed = useCallback((listingId: number) => {
    setRecentlyViewedIds((prev) => [listingId, ...prev.filter((id) => id !== listingId)].slice(0, 6));
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        route,
        navigate,
        selectedRegion,
        setSelectedRegion,
        user,
        token,
        adminToken,
        setAdminToken,
        loginSession,
        logoutSession,
        refreshUser,
        categories,
        brands,
        specifications,
        refreshCatalogMeta,
        refreshBrands: refreshCatalogMeta,
        favoriteIds,
        toggleFavorite,
        compareIds,
        toggleCompare,
        recentlyViewedIds,
        recordViewed,
        authModalOpen,
        setAuthModalOpen,
        authModalMode,
        setAuthModalMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
