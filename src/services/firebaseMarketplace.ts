import { User as FirebaseUser } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  storage,
} from '../firebase';
import { MULTI_CATEGORY_CATALOG } from '../data/catalogSeed';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import {
  Brand,
  BrandModel,
  CategorySpec,
  Listing,
  ListingFilters,
  MessageItem,
  NotificationItem,
  User,
  VehicleCategory,
  VehicleInspectionData,
} from '../types';

// ==================== STATIC CATALOG (0 Firestore Reads) ====================

const BUILT_CATALOG = (() => {
  const categories: VehicleCategory[] = [];
  const specifications: CategorySpec[] = [];
  const brands: Brand[] = [];
  let specIdCounter = 1;
  let brandIdCounter = 1;
  let modelIdCounter = 1;

  MULTI_CATEGORY_CATALOG.forEach((cat, idx) => {
    const categoryId = idx + 1;
    categories.push({
      id: categoryId,
      slug: cat.slug,
      name_uz: cat.name_uz,
      name_ru: cat.name_ru,
      icon: cat.icon,
      sort_order: cat.sort_order,
      is_active: 1,
      listing_count: 0,
    });

    for (const spec of cat.specs) {
      specifications.push({
        id: specIdCounter++,
        category_id: categoryId,
        field_key: spec.field_key,
        label_uz: spec.label_uz,
        label_ru: spec.label_ru,
        field_type: spec.field_type,
        unit_uz: spec.unit_uz || '',
        unit_ru: spec.unit_ru || '',
        options: spec.options || [],
        is_required: spec.is_required ?? 0,
        is_filterable: spec.is_filterable ?? 1,
        sort_order: spec.sort_order,
      });
    }

    for (const brand of cat.brands) {
      const brandId = brandIdCounter++;
      const models: BrandModel[] = brand.models.map((m) => ({
        id: modelIdCounter++,
        brand_id: brandId,
        name: m.name,
        body_type: m.subtype,
      }));
      brands.push({
        id: brandId,
        category_id: categoryId,
        category_slug: cat.slug,
        name: brand.name,
        country: brand.country,
        popular: brand.popular,
        listing_count: 0,
        models,
      });
    }
  });

  return { categories, specifications, brands };
})();

export function getStaticCatalog(): {
  categories: VehicleCategory[];
  brands: Brand[];
  specifications: CategorySpec[];
} {
  return BUILT_CATALOG;
}

export function computeCatalogWithCounts(approvedListings: Listing[]): {
  categories: VehicleCategory[];
  brands: Brand[];
  specifications: CategorySpec[];
} {
  const catCounts = new Map<string, number>();
  const brandCatCounts = new Map<string, number>();

  for (const item of approvedListings) {
    catCounts.set(item.category_slug, (catCounts.get(item.category_slug) || 0) + 1);
    const bcKey = `${item.category_slug}::${item.brand}`;
    brandCatCounts.set(bcKey, (brandCatCounts.get(bcKey) || 0) + 1);
  }

  return {
    categories: BUILT_CATALOG.categories.map((c) => ({
      ...c,
      listing_count: catCounts.get(c.slug) || 0,
    })),
    brands: BUILT_CATALOG.brands.map((b) => ({
      ...b,
      listing_count: brandCatCounts.get(`${b.category_slug}::${b.name}`) || 0,
    })),
    specifications: BUILT_CATALOG.specifications,
  };
}

// ==================== HELPERS ====================

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value) return value;
  return new Date().toISOString();
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampInt(val: unknown, minVal: number, maxVal: number, fallback = minVal): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(minVal, Math.min(maxVal, n));
}

function mapUserDoc(uid: string, data: Record<string, unknown>): User {
  return {
    id: uid,
    name: typeof data.name === 'string' ? data.name : 'Foydalanuvchi',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    telegram: typeof data.telegram === 'string' ? data.telegram : '',
    role: data.role === 'admin' ? 'admin' : 'user',
    account_type: data.account_type === 'dealer' ? 'dealer' : 'private',
    region: typeof data.region === 'string' ? data.region : UZBEKISTAN_REGIONS[0],
    verified: data.verified === 1 ? 1 : 0,
    banned: data.banned === 1 ? 1 : 0,
    created_at: tsToIso(data.createdAt),
  };
}

function mapListingDoc(id: string, data: Record<string, unknown>): Listing {
  const rawImages = Array.isArray(data.images)
    ? data.images.filter((u): u is string => typeof u === 'string' && u.length > 0)
    : [];
  const rawSpecs =
    data.specs && typeof data.specs === 'object' && !Array.isArray(data.specs)
      ? (data.specs as Record<string, string | number>)
      : {};
  const contactPhone = typeof data.contact_phone === 'string' ? data.contact_phone : '';
  const sellerUid = typeof data.sellerUid === 'string' ? data.sellerUid : '';

  return {
    id,
    seller_id: sellerUid,
    category_id: Number(data.category_id) || 1,
    category_slug: typeof data.category_slug === 'string' ? data.category_slug : 'passenger',
    category_name_uz: typeof data.category_name_uz === 'string' ? data.category_name_uz : '',
    category_name_ru: typeof data.category_name_ru === 'string' ? data.category_name_ru : '',
    brand_id: typeof data.brand_id === 'number' ? data.brand_id : null,
    model_id: typeof data.model_id === 'number' ? data.model_id : null,
    title: typeof data.title === 'string' ? data.title : '',
    brand: typeof data.brand === 'string' ? data.brand : '',
    model: typeof data.model === 'string' ? data.model : '',
    year: Number(data.year) || 2024,
    price_uzs: Number(data.price_uzs) || 0,
    mileage_km: Number(data.mileage_km) || 0,
    region: typeof data.region === 'string' ? data.region : UZBEKISTAN_REGIONS[0],
    city: typeof data.city === 'string' ? data.city : '',
    contact_phone: contactPhone,
    seller_phone: contactPhone,
    fuel_type: typeof data.fuel_type === 'string' ? data.fuel_type : '',
    transmission: typeof data.transmission === 'string' ? data.transmission : '',
    body_type: typeof data.body_type === 'string' ? data.body_type : '',
    color: typeof data.color === 'string' ? data.color : '',
    engine_volume: typeof data.engine_volume === 'string' ? data.engine_volume : '',
    horsepower: Number(data.horsepower) || 0,
    drivetrain: typeof data.drivetrain === 'string' ? data.drivetrain : '',
    condition:
      data.condition === 'new' ||
      data.condition === 'excellent' ||
      data.condition === 'good' ||
      data.condition === 'fair'
        ? data.condition
        : 'not_specified',
    owners_count: Number(data.owners_count) || 1,
    vin: typeof data.vin === 'string' ? data.vin : '',
    specs: rawSpecs,
    inspection:
      data.inspection && typeof data.inspection === 'object'
        ? (data.inspection as VehicleInspectionData)
        : undefined,
    description_uz: typeof data.description_uz === 'string' ? data.description_uz : '',
    description_ru: typeof data.description_ru === 'string' ? data.description_ru : '',
    images: rawImages,
    status:
      data.status === 'pending' ||
      data.status === 'approved' ||
      data.status === 'rejected' ||
      data.status === 'sold'
        ? data.status
        : 'approved',
    is_premium: data.is_premium === 1 ? 1 : 0,
    is_recommended: data.is_recommended === 1 ? 1 : 0,
    views_count: Number(data.views_count) || 0,
    created_at: tsToIso(data.createdAt),
    updated_at: tsToIso(data.updatedAt),
    seller_name: typeof data.seller_name === 'string' ? data.seller_name : 'HAOavto',
    seller_telegram: typeof data.seller_telegram === 'string' ? data.seller_telegram : '',
    seller_type: data.seller_type === 'dealer' ? 'dealer' : 'private',
    seller_verified: data.seller_verified === 1 ? 1 : 0,
    seller_region: typeof data.seller_region === 'string' ? data.seller_region : '',
  };
}

function mapMessageDoc(id: string, data: Record<string, unknown>): MessageItem {
  return {
    id,
    listing_id: typeof data.listing_id === 'string' ? data.listing_id : '',
    sender_id: typeof data.senderUid === 'string' ? data.senderUid : '',
    receiver_id: typeof data.receiverUid === 'string' ? data.receiverUid : '',
    body: typeof data.body === 'string' ? data.body : '',
    is_read: data.is_read === 1 ? 1 : 0,
    created_at: tsToIso(data.createdAt),
    listing_title: typeof data.listing_title === 'string' ? data.listing_title : '',
    sender_name: typeof data.sender_name === 'string' ? data.sender_name : '',
    receiver_name: typeof data.receiver_name === 'string' ? data.receiver_name : '',
  };
}

function mapNotificationDoc(id: string, data: Record<string, unknown>): NotificationItem {
  return {
    id,
    user_id: typeof data.userId === 'string' ? data.userId : '',
    type: typeof data.type === 'string' ? data.type : 'system',
    title_uz: typeof data.title_uz === 'string' ? data.title_uz : '',
    title_ru: typeof data.title_ru === 'string' ? data.title_ru : '',
    body_uz: typeof data.body_uz === 'string' ? data.body_uz : '',
    body_ru: typeof data.body_ru === 'string' ? data.body_ru : '',
    is_read: data.is_read === 1 ? 1 : 0,
    created_at: tsToIso(data.createdAt),
  };
}

function sortByCreatedDesc<T extends { created_at: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tb = Date.parse(b.created_at) || 0;
    const ta = Date.parse(a.created_at) || 0;
    return tb - ta;
  });
}

function sanitizeSpecsMap(rawSpecs: Record<string, string | number> | undefined): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (!rawSpecs) return out;
  const entries = Object.entries(rawSpecs).slice(0, 25);
  for (const [key, val] of entries) {
    const cleanKey = key.trim().slice(0, 48);
    if (!cleanKey) continue;
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[cleanKey] = val;
    } else if (typeof val === 'string' && val.trim() !== '') {
      out[cleanKey] = val.trim().slice(0, 120);
    }
  }
  return out;
}

function sanitizeInspection(raw?: VehicleInspectionData): Record<string, unknown> | undefined {
  if (!raw) return undefined;
  // Strip undefined recursively so Firestore accepts the object cleanly.
  const cleaned = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  // Enforce <= 12 top-level keys per firestore.rules
  const keys = Object.keys(cleaned).slice(0, 12);
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = cleaned[k];
  return out;
}

function isValidImageUrl(url: string): boolean {
  return (
    url.length >= 8 &&
    url.length <= 1000 &&
    (url.startsWith('https://') || url.startsWith('/src/assets/images/'))
  );
}

// ==================== AUTH & USERS ====================

export async function checkIsAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser) return false;
  if (fbUser.email?.toLowerCase() === ADMIN_EMAIL && fbUser.emailVerified) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  fbUser: FirebaseUser,
  extra?: { name?: string; phone?: string }
): Promise<User> {
  const path = `users/${fbUser.uid}`;
  const refDoc = doc(db, 'users', fbUser.uid);
  try {
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      const existing = snap.data() as Record<string, unknown>;
      // If user just registered with email/password and phone/name were provided before profile synced, update them cleanly.
      const patch: Record<string, unknown> = {};
      if (extra?.name && clampStr(extra.name, 80) && (!existing.name || existing.name === 'HAOavto User')) {
        patch.name = clampStr(extra.name, 80);
      }
      if (extra?.phone && clampStr(extra.phone, 32) && !existing.phone) {
        patch.phone = clampStr(extra.phone, 32);
      }
      if (Object.keys(patch).length > 0) {
        patch.updatedAt = serverTimestamp();
        await updateDoc(refDoc, patch);
        return mapUserDoc(fbUser.uid, { ...existing, ...patch });
      }
      return mapUserDoc(fbUser.uid, existing);
    }

    const email = clampStr(fbUser.email || '', 120);
    const fallbackName = email.includes('@') ? email.split('@')[0] : 'HAOavto User';
    const name = clampStr(extra?.name || fbUser.displayName || fallbackName, 80) || 'HAOavto User';
    const phone = clampStr(extra?.phone || '', 32);

    const newUserPayload = {
      uid: fbUser.uid,
      name,
      email,
      phone,
      telegram: '',
      role: 'user',
      account_type: 'private',
      region: UZBEKISTAN_REGIONS[0],
      verified: 0,
      banned: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(refDoc, newUserPayload);

    // Send a welcome system notification (best-effort)
    try {
      const notifRef = doc(collection(db, 'users', fbUser.uid, 'notifications'));
      await setDoc(notifRef, {
        userId: fbUser.uid,
        senderUid: fbUser.uid,
        type: 'system',
        title_uz: 'HAOavto platformasiga xush kelibsiz!',
        title_ru: 'Добро пожаловать в HAOavto!',
        body_uz: "Endi e'lonlaringiz barcha qurilmalar va foydalanuvchilarga darhol ko'rinadi.",
        body_ru: 'Теперь ваши объявления сразу видны всем пользователям на всех устройствах.',
        is_read: 0,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore non-critical notification write error
    }

    const fresh = await getDoc(refDoc);
    if (fresh.exists()) {
      return mapUserDoc(fbUser.uid, fresh.data() as Record<string, unknown>);
    }
    return mapUserDoc(fbUser.uid, {
      ...newUserPayload,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<User | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return mapUserDoc(uid, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: {
    name: string;
    phone: string;
    telegram: string;
    region: string;
    account_type: 'private' | 'dealer';
  }
): Promise<User> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampStr(patch.name, 80) || 'HAOavto User',
      phone: clampStr(patch.phone, 32),
      telegram: clampStr(patch.telegram.replace(/^@+/, ''), 40),
      region: clampStr(patch.region, 80) || UZBEKISTAN_REGIONS[0],
      account_type: patch.account_type === 'dealer' ? 'dealer' : 'private',
      updatedAt: serverTimestamp(),
    });
    const updated = await fetchUserProfile(uid);
    if (!updated) throw new Error('Profile not found after update');
    return updated;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== LISTINGS (PUBLIC GLOBAL MARKETPLACE) ====================

export function subscribeApprovedListings(
  onData: (listings: Listing[]) => void,
  onError: (error: unknown) => void,
  maxItems = 100
): () => void {
  const path = 'listings';
  // No orderBy with where('status', '==', 'approved') to avoid requiring a composite index
  // on a freshly provisioned Firestore database. Sorting is done client-side newest-first.
  const q = query(collection(db, 'listings'), where('status', '==', 'approved'), limit(maxItems));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>));
      onData(sortByCreatedDesc(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function filterAndSortListings(items: Listing[], filters: ListingFilters): Listing[] {
  const qText = filters.q.trim().toLowerCase();
  const minPrice = filters.minPrice ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minYear = filters.minYear ? Number(filters.minYear) : null;
  const maxYear = filters.maxYear ? Number(filters.maxYear) : null;
  const maxMileage = filters.maxMileage ? Number(filters.maxMileage) : null;

  const nonEmptySpecs = Object.entries(filters.specs || {}).filter(
    ([, val]) => String(val).trim() !== ''
  );

  const filtered = items.filter((item) => {
    if (filters.category && item.category_slug !== filters.category && String(item.category_id) !== filters.category) {
      return false;
    }
    if (filters.brand && item.brand !== filters.brand) return false;
    if (filters.model && item.model !== filters.model) return false;
    if (filters.region && item.region !== filters.region) return false;
    if (filters.color && item.color !== filters.color) return false;
    if (filters.fuelType && item.fuel_type !== filters.fuelType && String(item.specs?.fuel_type || '') !== filters.fuelType) {
      return false;
    }
    if (
      filters.transmission &&
      item.transmission !== filters.transmission &&
      String(item.specs?.transmission || '') !== filters.transmission
    ) {
      return false;
    }
    if (filters.bodyType && item.body_type !== filters.bodyType && String(item.specs?.body_type || '') !== filters.bodyType) {
      return false;
    }

    if (filters.conditionFilter === 'new') {
      if (item.condition !== 'new' && item.mileage_km > 500) return false;
    } else if (filters.conditionFilter === 'used') {
      if (item.condition === 'new' && item.mileage_km === 0) return false;
    }

    if (minPrice !== null && Number.isFinite(minPrice) && item.price_uzs < minPrice) return false;
    if (maxPrice !== null && Number.isFinite(maxPrice) && item.price_uzs > maxPrice) return false;
    if (minYear !== null && Number.isFinite(minYear) && item.year < minYear) return false;
    if (maxYear !== null && Number.isFinite(maxYear) && item.year > maxYear) return false;
    if (maxMileage !== null && Number.isFinite(maxMileage) && item.mileage_km > maxMileage) return false;

    for (const [specKey, specVal] of nonEmptySpecs) {
      const actual = item.specs?.[specKey];
      if (actual === undefined || actual === null) return false;
      if (String(actual).toLowerCase() !== String(specVal).trim().toLowerCase()) return false;
    }

    if (qText) {
      const haystack = `${item.title} ${item.brand} ${item.model} ${item.region} ${item.city || ''} ${item.description_uz}`.toLowerCase();
      if (!haystack.includes(qText)) return false;
    }

    return true;
  });

  switch (filters.sort) {
    case 'price_asc':
      return [...filtered].sort((a, b) => a.price_uzs - b.price_uzs);
    case 'price_desc':
      return [...filtered].sort((a, b) => b.price_uzs - a.price_uzs);
    case 'year_desc':
      return [...filtered].sort((a, b) => b.year - a.year || a.price_uzs - b.price_uzs);
    case 'mileage_asc':
      return [...filtered].sort((a, b) => a.mileage_km - b.mileage_km);
    case 'featured':
      return [...filtered].sort((a, b) => {
        if (b.is_premium !== a.is_premium) return b.is_premium - a.is_premium;
        if (b.is_recommended !== a.is_recommended) return b.is_recommended - a.is_recommended;
        return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
      });
    case 'newest':
    default:
      return sortByCreatedDesc(filtered);
  }
}

export async function fetchListingById(id: string): Promise<Listing | null> {
  if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;
  const path = `listings/${id}`;
  try {
    const snap = await getDoc(doc(db, 'listings', id));
    if (!snap.exists()) return null;
    return mapListingDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    // Missing/non-approved doc for non-owner returns permission-denied; treat cleanly in caller if needed.
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission-denied')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchListingsByIds(ids: string[]): Promise<Listing[]> {
  const validIds = Array.from(new Set(ids.filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))));
  if (validIds.length === 0) return [];
  const results: Listing[] = [];
  // Fetch in chunks of 10 (Firestore `in` limit)
  for (let i = 0; i < validIds.length; i += 10) {
    const chunk = validIds.slice(i, i + 10);
    const path = 'listings';
    try {
      const q = query(
        collection(db, 'listings'),
        where('status', '==', 'approved'),
        where(documentId(), 'in', chunk),
        limit(10)
      );
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        results.push(mapListingDoc(d.id, d.data() as Record<string, unknown>));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return results;
}

export async function fetchMyListings(uid: string): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(collection(db, 'listings'), where('sellerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ListingInputPayload {
  category_id: number;
  category_slug: string;
  category_name_uz: string;
  category_name_ru: string;
  brand_id?: number;
  model_id?: number;
  brand: string;
  model: string;
  year: number;
  price_uzs: number;
  mileage_km: number;
  region: string;
  city: string;
  contact_phone: string;
  condition: 'new' | 'excellent' | 'good' | 'fair' | 'not_specified';
  specs: Record<string, string | number>;
  inspection?: VehicleInspectionData;
  description_uz: string;
  description_ru: string;
  images: string[];
}

export async function createListing(
  fbUser: FirebaseUser,
  user: User,
  input: ListingInputPayload
): Promise<Listing> {
  const refDoc = doc(collection(db, 'listings'));
  const path = `listings/${refDoc.id}`;

  const cleanImages = input.images
    .map((u) => u.trim())
    .filter(isValidImageUrl)
    .slice(0, 8);

  if (cleanImages.length === 0) {
    throw new Error('Kamida 1 ta rasm URL (https://...) yoki yuklangan rasm kerak.');
  }

  const brand = clampStr(input.brand, 60);
  const model = clampStr(input.model, 80);
  const year = clampInt(input.year, 1970, 2027, 2024);
  const title = clampStr(`${brand} ${model} ${year}`, 120);
  const cleanSpecs = sanitizeSpecsMap(input.specs);
  const fuelType = clampStr(cleanSpecs.fuel_type, 40);
  const transmission = clampStr(cleanSpecs.transmission, 40);
  const bodyType = clampStr(cleanSpecs.body_type, 40);
  const cleanInspection = sanitizeInspection(input.inspection);

  const docData: Record<string, unknown> = {
    sellerUid: fbUser.uid,
    category_id: clampInt(input.category_id, 1, 1000, 1),
    category_slug: clampStr(input.category_slug, 40).toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'passenger',
    category_name_uz: clampStr(input.category_name_uz, 80),
    category_name_ru: clampStr(input.category_name_ru, 80),
    brand_id: clampInt(input.brand_id || 0, 0, 1000000, 0),
    model_id: clampInt(input.model_id || 0, 0, 1000000, 0),
    title,
    brand,
    model,
    year,
    price_uzs: clampInt(input.price_uzs, 1000000, 100000000000, 1000000),
    mileage_km: clampInt(input.mileage_km, 0, 5000000, 0),
    region: clampStr(input.region, 80) || UZBEKISTAN_REGIONS[0],
    city: clampStr(input.city, 80),
    contact_phone: clampStr(input.contact_phone, 32),
    fuel_type: fuelType,
    transmission,
    body_type: bodyType,
    color: '',
    engine_volume: clampStr(cleanSpecs.engine_capacity, 40),
    horsepower: 0,
    drivetrain: clampStr(cleanSpecs.drivetrain, 40),
    condition: input.condition || 'not_specified',
    owners_count: 1,
    vin: '',
    specs: cleanSpecs,
    ...(cleanInspection ? { inspection: cleanInspection } : {}),
    description_uz: clampStr(input.description_uz, 3000),
    description_ru: clampStr(input.description_ru || input.description_uz, 3000),
    images: cleanImages,
    status: 'approved',
    is_premium: 0,
    is_recommended: 0,
    views_count: 0,
    seller_name: clampStr(user.name || fbUser.displayName || 'HAOavto User', 80) || 'HAOavto User',
    seller_telegram: clampStr(user.telegram || '', 40),
    seller_type: user.account_type === 'dealer' ? 'dealer' : 'private',
    seller_verified: 0,
    seller_region: clampStr(user.region || input.region, 80),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(refDoc, docData);
    return mapListingDoc(refDoc.id, {
      ...docData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListingOwner(
  listingId: string,
  user: User,
  input: Partial<ListingInputPayload> & { status?: 'approved' | 'sold' }
): Promise<void> {
  const path = `listings/${listingId}`;
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.price_uzs !== undefined) {
    patch.price_uzs = clampInt(input.price_uzs, 1000000, 100000000000, 1000000);
  }
  if (input.mileage_km !== undefined) {
    patch.mileage_km = clampInt(input.mileage_km, 0, 5000000, 0);
  }
  if (input.region !== undefined) {
    patch.region = clampStr(input.region, 80) || UZBEKISTAN_REGIONS[0];
  }
  if (input.city !== undefined) {
    patch.city = clampStr(input.city, 80);
  }
  if (input.contact_phone !== undefined) {
    patch.contact_phone = clampStr(input.contact_phone, 32);
  }
  if (input.condition !== undefined) {
    patch.condition = input.condition || 'not_specified';
  }
  if (input.specs !== undefined) {
    const cleanSpecs = sanitizeSpecsMap(input.specs);
    patch.specs = cleanSpecs;
    patch.fuel_type = clampStr(cleanSpecs.fuel_type, 40);
    patch.transmission = clampStr(cleanSpecs.transmission, 40);
  }
  if (input.inspection !== undefined) {
    const cleanInspection = sanitizeInspection(input.inspection);
    if (cleanInspection) patch.inspection = cleanInspection;
  }
  if (input.description_uz !== undefined) {
    patch.description_uz = clampStr(input.description_uz, 3000);
    patch.description_ru = clampStr(input.description_ru || input.description_uz, 3000);
  }
  if (input.images !== undefined) {
    const cleanImages = input.images
      .map((u) => u.trim())
      .filter(isValidImageUrl)
      .slice(0, 8);
    if (cleanImages.length === 0) {
      throw new Error('Kamida 1 ta rasm kerak.');
    }
    patch.images = cleanImages;
  }
  if (input.status !== undefined) {
    patch.status = input.status;
  }
  patch.seller_name = clampStr(user.name || 'HAOavto User', 80) || 'HAOavto User';
  patch.seller_telegram = clampStr(user.telegram || '', 40);
  patch.seller_type = user.account_type === 'dealer' ? 'dealer' : 'private';
  patch.seller_region = clampStr(user.region, 80);

  try {
    await updateDoc(doc(db, 'listings', listingId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListingDoc(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== PHOTO UPLOAD (FIREBASE STORAGE) ====================

async function compressImageToJpeg(file: File, maxDim = 1400, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'));
    reader.readAsDataURL(file);
  });
}

export async function uploadListingPhoto(uid: string, file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE');
  }
  const compressed = await compressImageToJpeg(file);
  const fileId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const storageRef = ref(storage, `listings/${uid}/${fileId}.jpg`);
  await uploadBytes(storageRef, compressed, { contentType: 'image/jpeg' });
  return getDownloadURL(storageRef);
}

// ==================== FAVORITES ====================

export async function fetchFavoriteIds(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(collection(db, 'users', uid, 'favorites'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addFavorite(uid: string, listingId: string): Promise<void> {
  const path = `users/${uid}/favorites/${listingId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favorites', listingId), {
      userId: uid,
      listingId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFavorite(uid: string, listingId: string): Promise<void> {
  const path = `users/${uid}/favorites/${listingId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== MESSAGES ====================

export async function fetchUserMessages(uid: string): Promise<MessageItem[]> {
  const path = 'messages';
  try {
    const [sentSnap, receivedSnap] = await Promise.all([
      getDocs(query(collection(db, 'messages'), where('senderUid', '==', uid), limit(50))),
      getDocs(query(collection(db, 'messages'), where('receiverUid', '==', uid), limit(50))),
    ]);

    const byId = new Map<string, MessageItem>();
    for (const d of [...sentSnap.docs, ...receivedSnap.docs]) {
      byId.set(d.id, mapMessageDoc(d.id, d.data() as Record<string, unknown>));
    }
    return sortByCreatedDesc(Array.from(byId.values()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendMessage(params: {
  listingId: string;
  listingTitle: string;
  sender: User;
  receiverUid: string;
  receiverName: string;
  body: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');
  if (params.receiverUid === uid) {
    throw new Error('O‘zingizga xabar yuborib bo‘lmaydi.');
  }
  const cleanBody = clampStr(params.body, 1000);
  if (cleanBody.length < 2) {
    throw new Error('Xabar kamida 2 ta belgidan iborat bo‘lishi kerak.');
  }

  const msgRef = doc(collection(db, 'messages'));
  const path = `messages/${msgRef.id}`;
  try {
    await setDoc(msgRef, {
      listing_id: params.listingId,
      listing_title: clampStr(params.listingTitle, 140) || 'HAOavto',
      senderUid: uid,
      receiverUid: params.receiverUid,
      sender_name: clampStr(params.sender.name, 80) || 'User',
      receiver_name: clampStr(params.receiverName, 80) || 'Seller',
      body: cleanBody,
      is_read: 0,
      createdAt: serverTimestamp(),
    });

    // Notify receiver (best-effort)
    try {
      const notifRef = doc(collection(db, 'users', params.receiverUid, 'notifications'));
      await setDoc(notifRef, {
        userId: params.receiverUid,
        senderUid: uid,
        type: 'new_message',
        title_uz: `Yangi xabar: ${clampStr(params.listingTitle, 80)}`,
        title_ru: `Новое сообщение: ${clampStr(params.listingTitle, 80)}`,
        body_uz: clampStr(`${params.sender.name}: ${cleanBody}`, 500),
        body_ru: clampStr(`${params.sender.name}: ${cleanBody}`, 500),
        is_read: 0,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore non-critical notification write
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ==================== NOTIFICATIONS ====================

export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  const path = `users/${uid}/notifications`;
  try {
    const q = query(collection(db, 'users', uid, 'notifications'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => mapNotificationDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markAllNotificationsRead(uid: string): Promise<void> {
  const path = `users/${uid}/notifications`;
  try {
    const q = query(collection(db, 'users', uid, 'notifications'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    let dirty = 0;
    for (const d of snap.docs) {
      if ((d.data() as Record<string, unknown>).is_read === 0) {
        batch.update(d.ref, { is_read: 1 });
        dirty++;
      }
    }
    if (dirty > 0) await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== ADMIN ====================

export async function fetchAdminListings(): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(collection(db, 'listings'), limit(200));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminUsers(): Promise<User[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateListing(
  id: string,
  patch: { status?: 'pending' | 'approved' | 'rejected' | 'sold'; is_premium?: boolean; is_recommended?: boolean }
): Promise<void> {
  const path = `listings/${id}`;
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) updateData.status = patch.status;
  if (patch.is_premium !== undefined) updateData.is_premium = patch.is_premium ? 1 : 0;
  if (patch.is_recommended !== undefined) updateData.is_recommended = patch.is_recommended ? 1 : 0;

  try {
    await updateDoc(doc(db, 'listings', id), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateUser(
  uid: string,
  patch: { verified?: boolean; banned?: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.verified !== undefined) updateData.verified = patch.verified ? 1 : 0;
  if (patch.banned !== undefined) updateData.banned = patch.banned ? 1 : 0;

  try {
    await updateDoc(doc(db, 'users', uid), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
