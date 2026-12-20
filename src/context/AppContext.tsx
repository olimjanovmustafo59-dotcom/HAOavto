import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Brand, CategorySpec, Language, Listing, PageRoute, User, VehicleCategory } from '../types';
import { auth, formatFirestoreErrorMessage, googleProvider } from '../firebase';
import {
  addFavorite,
  checkIsAdmin,
  computeCatalogWithCounts,
  ensureUserProfile,
  fetchFavoriteIds,
  fetchUserProfile,
  getStaticCatalog,
  removeFavorite,
  subscribeApprovedListings,
} from '../services/firebaseMarketplace';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (input: { name: string; phone: string; email: string; password: string }) => Promise<User>;
  logoutSession: () => Promise<void>;
  refreshUser: () => Promise<void>;
  categories: VehicleCategory[];
  brands: Brand[];
  specifications: CategorySpec[];
  approvedListings: Listing[];
  listingsLoading: boolean;
  listingsError: string | null;
  retryListingsSubscription: () => void;
  favoriteIds: string[];
  toggleFavorite: (listingId: string) => Promise<void>;
  compareIds: string[];
  toggleCompare: (listingId: string) => void;
  recentlyViewedIds: string[];
  recordViewed: (listingId: string) => void;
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
  favorites: 'haoavto_guest_favorites',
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
  const [selectedRegion, setSelectedRegionState] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.region, '')
  );

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [approvedListings, setApprovedListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [subNonce, setSubNonce] = useState(0);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    const saved = readStorage<unknown[]>(STORAGE_KEYS.favorites, []);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  });
  const [compareIds, setCompareIds] = useState<string[]>(() => {
    const saved = readStorage<unknown[]>(STORAGE_KEYS.compare, []);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  });
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [listingsVersion, setListingsVersion] = useState(0);
  const pendingProfileRef = useRef<{ name: string; phone: string } | null>(null);

  const bumpListingsVersion = useCallback(() => {
    setListingsVersion((v) => v + 1);
  }, []);

  const retryListingsSubscription = useCallback(() => {
    setSubNonce((n) => n + 1);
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

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Derive catalog metadata with live counts directly from the shared Firestore snapshot (0 extra reads)
  const { categories, brands, specifications } = useMemo(() => {
    if (approvedListings.length === 0) return getStaticCatalog();
    return computeCatalogWithCounts(approvedListings);
  }, [approvedListings]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Real-time public marketplace subscription (visible to guests, Account A, Account B, Vercel & Preview)
  useEffect(() => {
    setListingsLoading(true);
    setListingsError(null);
    const unsubscribe = subscribeApprovedListings(
      (items) => {
        setApprovedListings(items);
        setListingsError(null);
        setListingsLoading(false);
      },
      (err) => {
        setListingsError(formatFirestoreErrorMessage(err, lang));
        setListingsLoading(false);
      },
      100
    );
    return () => unsubscribe();
  }, [subNonce, lang]);

  // Firebase Auth state listener (Google Sign-In only)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUser(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const pendingExtra = pendingProfileRef.current || undefined;
        pendingProfileRef.current = null;
        const [profile, adminFlag] = await Promise.all([
          ensureUserProfile(fbUser, pendingExtra),
          checkIsAdmin(fbUser),
        ]);
        setUser(profile);
        setIsAdmin(adminFlag);

        // Merge any guest favorites saved before sign-in
        const guestIds = readStorage<string[]>(STORAGE_KEYS.favorites, []).filter(
          (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
        );
        for (const gid of guestIds) {
          try {
            await addFavorite(fbUser.uid, gid);
          } catch {
            // ignore missing/deleted listing favorites during merge
          }
        }
        const serverFavIds = await fetchFavoriteIds(fbUser.uid);
        setFavoriteIds(serverFavIds);
        writeStorage(STORAGE_KEYS.favorites, []);
      } catch (err) {
        console.error('Failed to sync signed-in user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const [profile, adminFlag] = await Promise.all([
      ensureUserProfile(cred.user),
      checkIsAdmin(cred.user),
    ]);
    setFirebaseUser(cred.user);
    setUser(profile);
    setIsAdmin(adminFlag);
    setAuthModalOpen(false);
    return profile;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const [profile, adminFlag] = await Promise.all([
      ensureUserProfile(cred.user),
      checkIsAdmin(cred.user),
    ]);
    setFirebaseUser(cred.user);
    setUser(profile);
    setIsAdmin(adminFlag);
    setAuthModalOpen(false);
    return profile;
  }, []);

  const registerWithEmail = useCallback(
    async (input: { name: string; phone: string; email: string; password: string }): Promise<User> => {
      const cleanName = input.name.trim();
      const cleanPhone = input.phone.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      pendingProfileRef.current = { name: cleanName, phone: cleanPhone };
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
        try {
          await updateProfile(cred.user, { displayName: cleanName });
        } catch {
          // non-critical displayName update
        }
        const [profile, adminFlag] = await Promise.all([
          ensureUserProfile(cred.user, { name: cleanName, phone: cleanPhone }),
          checkIsAdmin(cred.user),
        ]);
        setFirebaseUser(cred.user);
        setUser(profile);
        setIsAdmin(adminFlag);
        setAuthModalOpen(false);
        return profile;
      } catch (err) {
        pendingProfileRef.current = null;
        throw err;
      }
    },
    []
  );

  const logoutSession = useCallback(async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setUser(null);
    setIsAdmin(false);
    setFavoriteIds([]);
    writeStorage(STORAGE_KEYS.favorites, []);
    if (route.name === 'account') {
      setRoute({ name: 'home' });
    }
  }, [route.name]);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const profile = await fetchUserProfile(auth.currentUser.uid);
      if (profile) setUser(profile);
    } catch {
      // ignore transient error
    }
  }, []);

  const toggleFavorite = useCallback(
    async (listingId: string) => {
      const isFav = favoriteIds.includes(listingId);
      const next = isFav ? favoriteIds.filter((id) => id !== listingId) : [...favoriteIds, listingId];
      setFavoriteIds(next);

      if (!firebaseUser) {
        writeStorage(STORAGE_KEYS.favorites, next);
        return;
      }

      try {
        if (isFav) {
          await removeFavorite(firebaseUser.uid, listingId);
        } else {
          await addFavorite(firebaseUser.uid, listingId);
        }
      } catch (err) {
        console.error('Failed to update favorite:', err);
        setFavoriteIds(favoriteIds);
      }
    },
    [firebaseUser, favoriteIds]
  );

  const toggleCompare = useCallback((listingId: string) => {
    setCompareIds((prev) => {
      let next: string[];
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

  const recordViewed = useCallback((listingId: string) => {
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
        firebaseUser,
        authReady,
        user,
        isAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        logoutSession,
        refreshUser,
        categories,
        brands,
        specifications,
        approvedListings,
        listingsLoading,
        listingsError,
        retryListingsSubscription,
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
