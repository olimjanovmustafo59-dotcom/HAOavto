import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Brand, CategorySpec, Language, PageRoute, User, VehicleCategory } from '../types';
import { apiFetch } from '../services/apiClient';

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
  listingsVersion: number;
  bumpListingsVersion: () => void;
}

const STORAGE_KEYS = {
  lang: 'haoavto_lang',
  region: 'haoavto_region',
  token: 'haoavto_token',
  user: 'haoavto_user',
  adminToken: 'haoavto_admin_token',
  favorites: 'haoavto_favorites',
  compare: 'haoavto_compare',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // ignore storage errors
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.lang, 'uz');
    return saved === 'ru' ? 'ru' : 'uz';
  });
  const [route, setRoute] = useState<PageRoute>({ name: 'home' });
  const [selectedRegion, setSelectedRegionState] = useState<string>(() => readStorage<string>(STORAGE_KEYS.region, ''));
  const [token, setToken] = useState<string | null>(() => readStorage<string | null>(STORAGE_KEYS.token, null));
  const [user, setUser] = useState<User | null>(() => readStorage<User | null>(STORAGE_KEYS.user, null));
  const [adminToken, setAdminTokenState] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.adminToken, null)
  );
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [specifications, setSpecifications] = useState<CategorySpec[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => readStorage<number[]>(STORAGE_KEYS.favorites, []));
  const [compareIds, setCompareIds] = useState<number[]>(() => readStorage<number[]>(STORAGE_KEYS.compare, []));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [listingsVersion, setListingsVersion] = useState(0);

  const bumpListingsVersion = useCallback(() => {
    setListingsVersion((v) => v + 1);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    writeStorage(STORAGE_KEYS.lang, next);
    document.documentElement.lang = next;
  }, []);

  const setSelectedRegion = useCallback((reg: string) => {
    setSelectedRegionState(reg);
    writeStorage(STORAGE_KEYS.region, reg);
  }, []);

  const setAdminToken = useCallback((t: string | null) => {
    setAdminTokenState(t);
    writeStorage(STORAGE_KEYS.adminToken, t);
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshCatalogMeta = useCallback(async () => {
    try {
      const res = await apiFetch('/api/catalog-meta');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
        setBrands(data.brands || []);
        setSpecifications(data.specifications || []);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  const fetchFavorites = useCallback(async (authToken: string, guestIds: number[] = []) => {
    try {
      for (const gid of guestIds) {
        await apiFetch(`/api/favorites/${gid}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
      const res = await apiFetch('/api/favorites', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const ids = data.ids || [];
        setFavoriteIds(ids);
        writeStorage(STORAGE_KEYS.favorites, ids);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    refreshCatalogMeta();
  }, [refreshCatalogMeta, lang]);

  useEffect(() => {
    let lastSync = Date.now();
    const syncIfStale = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSync > 8000) {
        lastSync = now;
        refreshCatalogMeta();
        bumpListingsVersion();
      }
    };
    window.addEventListener('focus', syncIfStale);
    document.addEventListener('visibilitychange', syncIfStale);
    return () => {
      window.removeEventListener('focus', syncIfStale);
      document.removeEventListener('visibilitychange', syncIfStale);
    };
  }, [refreshCatalogMeta, bumpListingsVersion]);

  // Revalidate saved session cleanly on startup
  useEffect(() => {
    if (!token) return;
    apiFetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          setToken(null);
          setUser(null);
          writeStorage(STORAGE_KEYS.token, null);
          writeStorage(STORAGE_KEYS.user, null);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setUser(data.user);
            writeStorage(STORAGE_KEYS.user, data.user);
            fetchFavorites(token);
          }
        }
      })
      .catch(() => {});
  }, []);

  const loginSession = useCallback(
    (newToken: string, newUser: User) => {
      setToken(newToken);
      setUser(newUser);
      writeStorage(STORAGE_KEYS.token, newToken);
      writeStorage(STORAGE_KEYS.user, newUser);
      setAuthModalOpen(false);
      fetchFavorites(newToken, favoriteIds);
    },
    [fetchFavorites, favoriteIds]
  );

  const logoutSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setFavoriteIds([]);
    writeStorage(STORAGE_KEYS.token, null);
    writeStorage(STORAGE_KEYS.user, null);
    writeStorage(STORAGE_KEYS.favorites, []);
    if (route.name === 'account') {
      setRoute({ name: 'home' });
    }
  }, [route.name]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          writeStorage(STORAGE_KEYS.user, data.user);
        }
      }
    } catch {
      // ignore
    }
  }, [token]);

  const toggleFavorite = useCallback(
    async (listingId: number) => {
      const isFav = favoriteIds.includes(listingId);
      const next = isFav ? favoriteIds.filter((id) => id !== listingId) : [...favoriteIds, listingId];
      setFavoriteIds(next);
      writeStorage(STORAGE_KEYS.favorites, next);
      if (!token) return;
      try {
        await apiFetch(`/api/favorites/${listingId}`, {
          method: isFav ? 'DELETE' : 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        setFavoriteIds(favoriteIds);
        writeStorage(STORAGE_KEYS.favorites, favoriteIds);
      }
    },
    [token, favoriteIds]
  );

  const toggleCompare = useCallback((listingId: number) => {
    setCompareIds((prev) => {
      let next: number[];
      if (prev.includes(listingId)) {
        next = prev.filter((id) => id !== listingId);
      } else if (prev.length >= 3) {
        next = [...prev.slice(1), listingId];
      } else {
        next = [...prev, listingId];
      }
      writeStorage(STORAGE_KEYS.compare, next);
      return next;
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
        listingsVersion,
        bumpListingsVersion,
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
