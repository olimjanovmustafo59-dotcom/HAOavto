import { MULTI_CATEGORY_CATALOG, SpecOptionSeed } from '../constants/catalogData';
import { DEMO_LISTINGS_SEED, DEMO_USERS_SEED } from '../constants/demoData';
import {
  Brand,
  BrandModel,
  CategorySpec,
  Listing,
  MessageItem,
  NotificationItem,
  User,
  VehicleCategory,
  VehicleInspectionData,
} from '../types';

const STORAGE_KEY = 'haoavto_fallback_store_v6';

interface StoredUser extends User {
  password?: string;
  banned: number;
}

interface StoredListing {
  id: number;
  seller_id: number;
  category_id: number;
  category_slug: string;
  brand_id: number | null;
  model_id: number | null;
  title: string;
  brand: string;
  model: string;
  year: number;
  price_uzs: number;
  mileage_km: number;
  region: string;
  city?: string;
  contact_phone?: string;
  fuel_type: string;
  transmission: string;
  body_type: string;
  color: string;
  engine_volume: string;
  horsepower: number;
  drivetrain: string;
  condition: Listing['condition'];
  owners_count: number;
  vin: string;
  specs: Record<string, string | number>;
  inspection?: VehicleInspectionData;
  description_uz: string;
  description_ru: string;
  images: string[];
  status: Listing['status'];
  is_premium: number;
  is_recommended: number;
  views_count: number;
  created_at: string;
  updated_at: string;
}

interface StoredBrand {
  id: number;
  category_id: number;
  category_slug: string;
  name: string;
  country: string;
  popular: number;
}

interface StoredFavorite {
  user_id: number;
  listing_id: number;
  created_at: string;
}

type StoredMessage = MessageItem;

interface FallbackStore {
  nextUserId: number;
  nextCategoryId: number;
  nextBrandId: number;
  nextModelId: number;
  nextSpecId: number;
  nextListingId: number;
  nextMessageId: number;
  nextNotifId: number;
  adminPasscode: string | null;
  users: StoredUser[];
  categories: Omit<VehicleCategory, 'listing_count'>[];
  brands: StoredBrand[];
  models: BrandModel[];
  specifications: (Omit<CategorySpec, 'options'> & { options: SpecOptionSeed[] })[];
  listings: StoredListing[];
  favorites: StoredFavorite[];
  messages: StoredMessage[];
  notifications: NotificationItem[];
}

function createInitialStore(): FallbackStore {
  const now = new Date().toISOString();
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const users: StoredUser[] = DEMO_USERS_SEED.map((u, idx) => ({
    id: idx + 1,
    name: u.name,
    email: u.email,
    phone: u.phone,
    telegram: u.telegram,
    role: 'user',
    account_type: u.account_type,
    region: u.region,
    verified: u.verified,
    banned: 0,
    created_at: now,
  }));

  const categories: Omit<VehicleCategory, 'listing_count'>[] = [];
  const brands: StoredBrand[] = [];
  const models: BrandModel[] = [];
  const specifications: (Omit<CategorySpec, 'options'> & { options: SpecOptionSeed[] })[] = [];

  let catId = 1;
  let brandId = 1;
  let modelId = 1;
  let specId = 1;

  for (const cat of MULTI_CATEGORY_CATALOG) {
    const currentCatId = catId++;
    categories.push({
      id: currentCatId,
      slug: cat.slug,
      name_uz: cat.name_uz,
      name_ru: cat.name_ru,
      icon: cat.icon,
      sort_order: cat.sort_order,
      is_active: 1,
    });

    for (const sp of cat.specs) {
      specifications.push({
        id: specId++,
        category_id: currentCatId,
        field_key: sp.field_key,
        label_uz: sp.label_uz,
        label_ru: sp.label_ru,
        field_type: sp.field_type,
        unit_uz: sp.unit_uz || '',
        unit_ru: sp.unit_ru || '',
        options: sp.options || [],
        is_required: sp.is_required ?? 0,
        is_filterable: sp.is_filterable ?? 1,
        sort_order: sp.sort_order,
      });
    }

    for (const b of cat.brands) {
      const currentBrandId = brandId++;
      brands.push({
        id: currentBrandId,
        category_id: currentCatId,
        category_slug: cat.slug,
        name: b.name,
        country: b.country,
        popular: b.popular,
      });

      for (const m of b.models) {
        models.push({
          id: modelId++,
          brand_id: currentBrandId,
          name: m.name,
          body_type: m.subtype,
        });
      }
    }
  }

  let listingId = 1;
  const listings: StoredListing[] = DEMO_LISTINGS_SEED.map((item) => {
    const cat = categories.find((c) => c.slug === item.category_slug);
    const b = cat ? brands.find((br) => br.category_id === cat.id && br.name === item.brand) : undefined;
    const m = b ? models.find((mo) => mo.brand_id === b.id && mo.name === item.model) : undefined;
    const createdAt = hoursAgo(item.hoursAgoOffset);
    const seller = users[item.sellerIndex] ?? users[0];

    return {
      id: listingId++,
      seller_id: seller.id,
      category_id: cat?.id ?? 1,
      category_slug: item.category_slug,
      brand_id: b?.id ?? null,
      model_id: m?.id ?? null,
      title: item.title,
      brand: item.brand,
      model: item.model,
      year: item.year,
      price_uzs: item.price_uzs,
      mileage_km: item.mileage_km,
      region: item.region,
      fuel_type: item.fuel_type,
      transmission: item.transmission,
      body_type: m?.body_type || item.body_type,
      color: item.color,
      engine_volume: item.engine_volume,
      horsepower: item.horsepower,
      drivetrain: item.drivetrain,
      condition: item.condition as Listing['condition'],
      owners_count: 1,
      vin: item.vin,
      specs: { ...item.specs },
      description_uz: item.description_uz,
      description_ru: item.description_ru,
      images: [...item.images],
      status: 'approved',
      is_premium: item.is_premium,
      is_recommended: item.is_recommended,
      views_count: item.views_count,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });

  return {
    nextUserId: users.length + 1,
    nextCategoryId: catId,
    nextBrandId: brandId,
    nextModelId: modelId,
    nextSpecId: specId,
    nextListingId: listingId,
    nextMessageId: 1,
    nextNotifId: 1,
    adminPasscode: null,
    users,
    categories,
    brands,
    models,
    specifications,
    listings,
    favorites: [],
    messages: [],
    notifications: [],
  };
}

let memoryFallbackStore: FallbackStore | null = null;

function loadStore(): FallbackStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FallbackStore;
      if (parsed && Array.isArray(parsed.listings) && Array.isArray(parsed.categories) && parsed.listings.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  if (!memoryFallbackStore) {
    memoryFallbackStore = createInitialStore();
    saveStore(memoryFallbackStore);
  }
  return memoryFallbackStore;
}

function saveStore(store: FallbackStore): void {
  memoryFallbackStore = store;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota error
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Haoavto-Mode': 'browser-fallback',
    },
  });
}

function sanitizeTelegramHandle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^@+/, '').replace(/^https?:\/\/t\.me\//i, '');
  if (!cleaned) return '';
  return /^[a-zA-Z0-9_]{3,32}$/.test(cleaned) ? cleaned : '';
}

function sanitizeVideoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 300);
  if (!trimmed) return '';
  if (/^\/uploads\/[a-zA-Z0-9_-]+\.(mp4|webm)$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // ignore
  }
  return '';
}

function sanitizeFallbackInspection(raw: unknown): VehicleInspectionData | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as VehicleInspectionData;
  return {
    ...src,
    media: src.media
      ? {
          photo_slots: src.media.photo_slots || {},
          video_url: sanitizeVideoUrl(src.media.video_url),
        }
      : undefined,
    seller_declared_at: src.seller_declared_at || new Date().toISOString(),
    independent_verified: false,
  };
}

function parseToken(headers?: HeadersInit): { role: 'user' | 'admin'; userId?: number } | null {
  let auth = '';
  if (headers instanceof Headers) {
    auth = headers.get('Authorization') || headers.get('authorization') || '';
  } else if (Array.isArray(headers)) {
    const found = headers.find(([k]) => k.toLowerCase() === 'authorization');
    auth = found ? found[1] : '';
  } else if (headers && typeof headers === 'object') {
    const rec = headers as Record<string, string>;
    auth = rec.Authorization || rec.authorization || '';
  }
  if (!auth.startsWith('Bearer ')) return null;
  const tok = auth.slice(7).trim();
  if (tok === 'local_admin_token') return { role: 'admin' };
  if (tok.startsWith('local_user_')) {
    const uid = Number(tok.slice('local_user_'.length));
    if (Number.isInteger(uid) && uid > 0) return { role: 'user', userId: uid };
  }
  return null;
}

async function parseJsonBody(init?: RequestInit): Promise<Record<string, unknown>> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    const parsed = JSON.parse(init.body);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

function buildCatalogMeta(store: FallbackStore) {
  const approved = store.listings.filter((l) => l.status === 'approved');
  const categories: VehicleCategory[] = [...store.categories]
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map((c) => ({
      ...c,
      listing_count: approved.filter((l) => l.category_id === c.id).length,
    }));

  const brands: Brand[] = [...store.brands]
    .sort((a, b) => {
      if (b.popular !== a.popular) return b.popular - a.popular;
      const aOther = a.name === 'Other brands' ? 1 : 0;
      const bOther = b.name === 'Other brands' ? 1 : 0;
      if (aOther !== bOther) return aOther - bOther;
      return a.name.localeCompare(b.name);
    })
    .map((b) => ({
      ...b,
      listing_count: approved.filter((l) => l.category_id === b.category_id && l.brand === b.name).length,
      models: store.models.filter((m) => m.brand_id === b.id).sort((a, b2) => a.name.localeCompare(b2.name)),
    }));

  const specifications: CategorySpec[] = [...store.specifications].sort(
    (a, b) => a.sort_order - b.sort_order || a.id - b.id
  );

  return { categories, brands, specifications };
}

function hydrateListing(store: FallbackStore, l: StoredListing, includeSellerContact = false): Listing {
  const seller = store.users.find((u) => u.id === l.seller_id);
  const cat = store.categories.find((c) => c.id === l.category_id);
  return {
    ...l,
    category_name_uz: cat?.name_uz,
    category_name_ru: cat?.name_ru,
    seller_name: seller?.name || 'HAOavto Seller',
    seller_type: seller?.account_type || 'private',
    seller_verified: seller?.verified ?? 0,
    seller_region: seller?.region || l.region,
    ...(includeSellerContact
      ? {
          seller_phone: l.contact_phone || seller?.phone || '',
          seller_telegram: seller?.telegram || '',
          seller_joined_at: seller?.created_at || l.created_at,
        }
      : {}),
  };
}

function safeUser(u: StoredUser): User {
  const { password: _p, banned: _b, ...rest } = u;
  return rest;
}

export async function handleLocalFallbackApi(urlString: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const parsed = new URL(urlString, window.location.origin);
  const path = parsed.pathname;
  const query = parsed.searchParams;
  const store = loadStore();
  const auth = parseToken(init?.headers);

  // 1. Auth routes
  if (path === '/api/auth/register' && method === 'POST') {
    const body = await parseJsonBody(init);
    const cleanName = String(body.name || '').trim();
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const cleanPhone = String(body.phone || '').trim();
    const cleanTelegram = sanitizeTelegramHandle(body.telegram);
    const cleanRegion = String(body.region || '').trim();
    const password = String(body.password || '');
    const cleanAccountType = body.accountType === 'dealer' ? 'dealer' : 'private';

    if (cleanName.length < 2 || cleanName.length > 80) {
      return jsonResponse({ error: 'Name must be between 2 and 80 characters' }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return jsonResponse({ error: 'Invalid email address' }, 400);
    }
    if (cleanPhone.length < 9 || cleanPhone.length > 24) {
      return jsonResponse({ error: 'Invalid phone number' }, 400);
    }
    if (password.length < 6 || password.length > 128) {
      return jsonResponse({ error: 'Password must be at least 6 characters' }, 400);
    }
    if (store.users.some((u) => u.email === cleanEmail)) {
      return jsonResponse({ error: 'An account with this email already exists' }, 409);
    }

    const now = new Date().toISOString();
    const userId = store.nextUserId++;
    const newUser: StoredUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      telegram: cleanTelegram,
      password,
      role: 'user',
      account_type: cleanAccountType,
      region: cleanRegion || 'Toshkent shahri',
      verified: 0,
      banned: 0,
      created_at: now,
    };
    store.users.push(newUser);
    store.notifications.unshift({
      id: store.nextNotifId++,
      user_id: userId,
      type: 'system',
      title_uz: 'HAOavto platformasiga xush kelibsiz!',
      title_ru: 'Добро пожаловать на HAOavto!',
      body_uz: "Hisobingiz muvaffaqiyatli yaratildi. Endi istalgan turdagi transport e'lonlarini joylashingiz mumkin.",
      body_ru: 'Ваш аккаунт успешно создан. Теперь вы можете размещать объявления о любых транспортных средствах.',
      is_read: 0,
      created_at: now,
    });
    saveStore(store);

    return jsonResponse({ token: `local_user_${userId}`, user: safeUser(newUser) }, 201);
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const body = await parseJsonBody(init);
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !user.password || user.password !== password) {
      return jsonResponse({ error: 'Invalid email or password' }, 401);
    }
    if (user.banned === 1) {
      return jsonResponse({ error: 'This account has been suspended by an administrator' }, 403);
    }
    return jsonResponse({ token: `local_user_${user.id}`, user: safeUser(user) });
  }

  if (path === '/api/auth/me' && method === 'GET') {
    if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
    if (auth.role === 'admin') {
      return jsonResponse({ user: { id: 0, name: 'HAOavto Admin', email: 'admin@haoavto.uz', role: 'admin', verified: 1 } });
    }
    const user = store.users.find((u) => u.id === auth.userId);
    if (!user || user.banned === 1) return jsonResponse({ error: 'User not found' }, 404);
    return jsonResponse({ user: safeUser(user) });
  }

  if (path === '/api/auth/me' && method === 'PATCH') {
    if (!auth?.userId) return jsonResponse({ error: 'Authentication required' }, 401);
    const user = store.users.find((u) => u.id === auth.userId);
    if (!user) return jsonResponse({ error: 'User not found' }, 404);
    const body = await parseJsonBody(init);
    const cleanName = String(body.name || '').trim();
    const cleanPhone = String(body.phone || '').trim();
    const cleanTelegram = sanitizeTelegramHandle(body.telegram);
    const cleanRegion = String(body.region || '').trim();
    const cleanType = body.account_type === 'dealer' ? 'dealer' : 'private';
    if (cleanName.length < 2 || cleanPhone.length < 9 || cleanRegion.length < 2) {
      return jsonResponse({ error: 'Valid name, phone, and region are required' }, 400);
    }
    user.name = cleanName;
    user.phone = cleanPhone;
    user.telegram = cleanTelegram;
    user.region = cleanRegion;
    user.account_type = cleanType;
    saveStore(store);
    return jsonResponse({ user: safeUser(user) });
  }

  // 2. Upload
  if (path === '/api/upload' && method === 'POST') {
    if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
    if (init?.body instanceof FormData) {
      const files = init.body.getAll('photos').filter((f): f is File => f instanceof File);
      if (files.length === 0) return jsonResponse({ error: 'No image files uploaded' }, 400);
      const urls = await Promise.all(files.slice(0, 8).map(fileToCompressedDataUrl));
      return jsonResponse({ urls }, 201);
    }
    return jsonResponse({ error: 'No image files uploaded' }, 400);
  }
  if (path === '/api/upload-video' && method === 'POST') {
    if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
    return jsonResponse(
      { error: 'Video file upload requires the backend server; please paste an HTTPS video link instead.' },
      400
    );
  }

  // 3. Catalog metadata
  if (path === '/api/catalog-meta' && method === 'GET') {
    return jsonResponse(buildCatalogMeta(store));
  }
  if (path === '/api/categories' && method === 'GET') {
    return jsonResponse({ categories: buildCatalogMeta(store).categories });
  }
  if (path === '/api/specifications' && method === 'GET') {
    const categoryId = Number(query.get('categoryId') || 0);
    const categorySlug = (query.get('categorySlug') || '').trim();
    let specs = buildCatalogMeta(store).specifications;
    if (categoryId > 0) {
      specs = specs.filter((s) => s.category_id === categoryId);
    } else if (categorySlug) {
      const cat = store.categories.find((c) => c.slug === categorySlug);
      specs = cat ? specs.filter((s) => s.category_id === cat.id) : [];
    }
    return jsonResponse({ specifications: specs });
  }
  if (path === '/api/brands' && method === 'GET') {
    const categoryId = Number(query.get('categoryId') || 0);
    const categorySlug = (query.get('categorySlug') || '').trim();
    let brands = buildCatalogMeta(store).brands;
    if (categoryId > 0) brands = brands.filter((b) => b.category_id === categoryId);
    else if (categorySlug) brands = brands.filter((b) => b.category_slug === categorySlug);
    return jsonResponse({ brands });
  }
  if (path === '/api/models' && method === 'GET') {
    const brand = (query.get('brand') || '').trim();
    const brandId = Number(query.get('brandId') || 0);
    const categoryId = Number(query.get('categoryId') || 0);
    const categorySlug = (query.get('categorySlug') || '').trim();

    if (brandId > 0) {
      return jsonResponse({
        models: store.models.filter((m) => m.brand_id === brandId).sort((a, b) => a.name.localeCompare(b.name)),
      });
    }
    if (brand) {
      const matchingBrands = store.brands.filter((b) => {
        if (b.name !== brand) return false;
        if (categoryId > 0 && b.category_id !== categoryId) return false;
        if (categorySlug && b.category_slug !== categorySlug) return false;
        return true;
      });
      const brandIds = new Set(matchingBrands.map((b) => b.id));
      return jsonResponse({
        models: store.models.filter((m) => brandIds.has(m.brand_id)).sort((a, b) => a.name.localeCompare(b.name)),
      });
    }
    return jsonResponse({ models: store.models });
  }
  if (path === '/api/regions/stats' && method === 'GET') {
    const counts = new Map<string, number>();
    for (const l of store.listings) {
      if (l.status !== 'approved') continue;
      counts.set(l.region, (counts.get(l.region) || 0) + 1);
    }
    const regions = Array.from(counts.entries())
      .map(([region, count]) => ({ region, count }))
      .sort((a, b) => b.count - a.count);
    return jsonResponse({ regions });
  }

  // 4. Listings search & detail
  if (path === '/api/listings' && method === 'GET') {
    let items = store.listings.filter((l) => l.status === 'approved');

    const idsParam = (query.get('ids') || '').trim();
    if (idsParam) {
      const idSet = new Set(
        idsParam
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n > 0)
      );
      items = items.filter((l) => idSet.has(l.id));
    }

    const category = (query.get('category') || '').trim();
    if (category) {
      if (/^\d+$/.test(category)) {
        items = items.filter((l) => l.category_id === Number(category));
      } else {
        items = items.filter((l) => l.category_slug === category);
      }
    }

    const condFilter = query.get('conditionFilter');
    if (condFilter === 'new') {
      items = items.filter((l) => l.condition === 'new' || l.mileage_km <= 500);
    } else if (condFilter === 'used') {
      items = items.filter((l) => l.condition !== 'new' && l.mileage_km > 0);
    }

    const q = (query.get('q') || '').trim().toLowerCase();
    if (q) {
      items = items.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.brand.toLowerCase().includes(q) ||
          l.model.toLowerCase().includes(q) ||
          l.region.toLowerCase().includes(q)
      );
    }

    const brandId = Number(query.get('brandId') || 0);
    const brand = (query.get('brand') || '').trim();
    if (brandId > 0) items = items.filter((l) => l.brand_id === brandId);
    else if (brand) items = items.filter((l) => l.brand === brand);

    const modelId = Number(query.get('modelId') || 0);
    const model = (query.get('model') || '').trim();
    if (modelId > 0) items = items.filter((l) => l.model_id === modelId);
    else if (model) items = items.filter((l) => l.model === model);

    const minPrice = query.get('minPrice');
    const maxPrice = query.get('maxPrice');
    const minYear = query.get('minYear');
    const maxYear = query.get('maxYear');
    const maxMileage = query.get('maxMileage');
    if (minPrice && !Number.isNaN(Number(minPrice))) items = items.filter((l) => l.price_uzs >= Number(minPrice));
    if (maxPrice && !Number.isNaN(Number(maxPrice))) items = items.filter((l) => l.price_uzs <= Number(maxPrice));
    if (minYear && !Number.isNaN(Number(minYear))) items = items.filter((l) => l.year >= Number(minYear));
    if (maxYear && !Number.isNaN(Number(maxYear))) items = items.filter((l) => l.year <= Number(maxYear));
    if (maxMileage && !Number.isNaN(Number(maxMileage))) items = items.filter((l) => l.mileage_km <= Number(maxMileage));

    const region = (query.get('region') || '').trim();
    const fuelType = (query.get('fuelType') || '').trim();
    const transmission = (query.get('transmission') || '').trim();
    const bodyType = (query.get('bodyType') || '').trim();
    const color = (query.get('color') || '').trim();
    if (region) items = items.filter((l) => l.region === region);
    if (fuelType) items = items.filter((l) => l.fuel_type === fuelType);
    if (transmission) items = items.filter((l) => l.transmission === transmission);
    if (bodyType) items = items.filter((l) => l.body_type === bodyType);
    if (color) items = items.filter((l) => l.color === color);
    if (query.get('premium') === 'true') items = items.filter((l) => l.is_premium === 1);
    if (query.get('recommended') === 'true') items = items.filter((l) => l.is_recommended === 1);

    const specsParam = (query.get('specs') || '').trim();
    if (specsParam) {
      try {
        const parsedSpecs = JSON.parse(specsParam) as Record<string, string>;
        for (const [k, v] of Object.entries(parsedSpecs)) {
          const val = String(v ?? '').trim();
          if (!val) continue;
          if (k.endsWith('_min') && !Number.isNaN(Number(val))) {
            const base = k.slice(0, -4);
            items = items.filter((l) => Number(l.specs?.[base]) >= Number(val));
          } else if (k.endsWith('_max') && !Number.isNaN(Number(val))) {
            const base = k.slice(0, -4);
            items = items.filter((l) => Number(l.specs?.[base]) <= Number(val));
          } else {
            items = items.filter((l) => String(l.specs?.[k] ?? '').toLowerCase().includes(val.toLowerCase()));
          }
        }
      } catch {
        // ignore invalid json
      }
    }

    const sort = query.get('sort') || 'featured';
    items = [...items].sort((a, b) => {
      switch (sort) {
        case 'price_asc':
          return a.price_uzs - b.price_uzs;
        case 'price_desc':
          return b.price_uzs - a.price_uzs;
        case 'year_desc':
          return b.year - a.year || b.created_at.localeCompare(a.created_at);
        case 'mileage_asc':
          return a.mileage_km - b.mileage_km;
        case 'newest':
          return b.created_at.localeCompare(a.created_at);
        default:
          return b.is_premium - a.is_premium || b.created_at.localeCompare(a.created_at);
      }
    });

    const lim = Math.min(Math.max(Number(query.get('limit')) || 40, 1), 100);
    const off = Math.max(Number(query.get('offset')) || 0, 0);
    const paged = items.slice(off, off + lim).map((l) => hydrateListing(store, l));
    return jsonResponse({ total: items.length, listings: paged });
  }

  if (path === '/api/my/listings' && method === 'GET') {
    if (!auth?.userId) return jsonResponse({ listings: [] });
    const rows = store.listings
      .filter((l) => l.seller_id === auth.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((l) => hydrateListing(store, l));
    return jsonResponse({ listings: rows });
  }

  if (path === '/api/listings' && method === 'POST') {
    if (!auth?.userId) return jsonResponse({ error: 'Must be signed in as a user to create a listing' }, 403);
    const body = await parseJsonBody(init);
    const categoryIdReq = Number(body.category_id || 0);
    const categorySlugReq = String(body.category_slug || '').trim();
    const cat =
      categoryIdReq > 0
        ? store.categories.find((c) => c.id === categoryIdReq)
        : categorySlugReq
          ? store.categories.find((c) => c.slug === categorySlugReq)
          : store.categories.find((c) => c.slug === 'passenger');

    if (!cat) return jsonResponse({ error: 'Invalid vehicle category selected' }, 400);

    const brandIdReq = Number(body.brand_id || 0);
    const brandNameReq = String(body.brand || '').trim();
    const brandRow =
      brandIdReq > 0
        ? store.brands.find((b) => b.id === brandIdReq && b.category_id === cat.id)
        : store.brands.find((b) => b.name === brandNameReq && b.category_id === cat.id);
    if (!brandRow) return jsonResponse({ error: 'Selected brand does not belong to the selected category' }, 400);

    const modelIdReq = Number(body.model_id || 0);
    const modelNameReq = String(body.model || '').trim();
    const modelRow =
      modelIdReq > 0
        ? store.models.find((m) => m.id === modelIdReq && m.brand_id === brandRow.id)
        : store.models.find((m) => m.name === modelNameReq && m.brand_id === brandRow.id);
    if (!modelRow) return jsonResponse({ error: 'Selected model does not belong to the selected brand' }, 400);

    const year = Number(body.year);
    const priceUzs = Number(body.price_uzs);
    const mileageKm = Number(body.mileage_km ?? 0);
    const region = String(body.region || '').trim();
    const city = String(body.city || '').trim();
    const seller = store.users.find((u) => u.id === auth.userId);
    const contactPhone = String(body.contact_phone || seller?.phone || '').trim();
    const descriptionUz = String(body.description_uz || '').trim();
    const descriptionRu = String(body.description_ru || descriptionUz).trim();
    const images = Array.isArray(body.images) ? body.images.filter((x): x is string => typeof x === 'string').slice(0, 16) : [];
    if (!Number.isInteger(year) || year < 1970 || year > 2027 || priceUzs < 1000000 || mileageKm < 0 || region.length < 2 || descriptionUz.length < 10) {
      return jsonResponse({ error: 'Please complete year, price, region, and description accurately' }, 400);
    }
    if (contactPhone.length < 9) {
      return jsonResponse({ error: 'Please enter a valid contact phone number' }, 400);
    }
    if (images.length < 1) {
      return jsonResponse({ error: 'Please upload at least 1 vehicle photo' }, 400);
    }

    const specs = (body.specs && typeof body.specs === 'object' ? body.specs : {}) as Record<string, string | number>;
    const fuelType = String(specs.fuel_type || specs.fuel_or_battery || (cat.slug === 'electric' ? 'electric' : ''));
    const transmission = String(specs.transmission || (cat.slug === 'electric' ? 'automatic' : ''));
    const bodyType = String(
      specs.body_type || specs.equipment_type || specs.moto_type || specs.truck_type || specs.bus_type || specs.ev_type || modelRow.body_type || 'other'
    );
    const engineVolume = String(
      specs.engine_capacity || specs.engine || (specs.battery_kwh ? `${specs.battery_kwh} kWh` : '') || ''
    );
    const horsepower = Number(specs.horsepower || specs.engine_power || specs.power_kw || 0);
    const drivetrain = String(specs.drivetrain || specs.axle_config || '');
    const inspection = sanitizeFallbackInspection(body.inspection);
    const now = new Date().toISOString();

    const newListing: StoredListing = {
      id: store.nextListingId++,
      seller_id: auth.userId,
      category_id: cat.id,
      category_slug: cat.slug,
      brand_id: brandRow.id,
      model_id: modelRow.id,
      title: `${brandRow.name} ${modelRow.name} ${year}`.trim().slice(0, 120),
      brand: brandRow.name,
      model: modelRow.name,
      year,
      price_uzs: Math.round(priceUzs),
      mileage_km: Math.round(mileageKm),
      region,
      city,
      contact_phone: contactPhone,
      fuel_type: fuelType,
      transmission,
      body_type: bodyType,
      color: String(body.color || 'white'),
      engine_volume: engineVolume,
      horsepower: Math.round(horsepower),
      drivetrain,
      condition: (['new', 'excellent', 'good', 'fair', 'not_specified'].includes(String(body.condition))
        ? String(body.condition)
        : 'not_specified') as Listing['condition'],
      owners_count: Math.min(Math.max(Number(body.owners_count) || 1, 1), 10),
      vin: String(body.vin || '').trim().slice(0, 24),
      specs,
      ...(inspection ? { inspection } : {}),
      description_uz: descriptionUz,
      description_ru: descriptionRu,
      images,
      status: 'approved',
      is_premium: 0,
      is_recommended: 0,
      views_count: 1,
      created_at: now,
      updated_at: now,
    };

    store.listings.unshift(newListing);
    saveStore(store);
    return jsonResponse({ listing: hydrateListing(store, newListing, true) }, 201);
  }

  const listingIdMatch = path.match(/^\/api\/listings\/(\d+)$/);
  if (listingIdMatch) {
    const id = Number(listingIdMatch[1]);
    const item = store.listings.find((l) => l.id === id);
    if (method === 'GET') {
      if (!item) return jsonResponse({ error: 'Listing not found' }, 404);
      const isOwnerOrAdmin = auth?.role === 'admin' || (auth?.userId !== undefined && auth.userId === item.seller_id);
      if (item.status !== 'approved' && !isOwnerOrAdmin) {
        return jsonResponse({ error: 'Listing not available' }, 404);
      }
      item.views_count += 1;
      saveStore(store);
      const similar = store.listings
        .filter((l) => l.status === 'approved' && l.id !== id && l.category_id === item.category_id)
        .sort((a, b) => (a.brand === item.brand ? 0 : 1) - (b.brand === item.brand ? 0 : 1) || b.is_premium - a.is_premium)
        .slice(0, 3)
        .map((l) => hydrateListing(store, l));
      return jsonResponse({ listing: hydrateListing(store, item, true), similar });
    }
    if (method === 'PATCH') {
      if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
      if (!item) return jsonResponse({ error: 'Listing not found' }, 404);
      const isOwner = auth.userId !== undefined && item.seller_id === auth.userId;
      if (!isOwner && auth.role !== 'admin') return jsonResponse({ error: 'Not authorized' }, 403);
      const body = await parseJsonBody(init);
      if (body.price_uzs !== undefined) item.price_uzs = Math.round(Number(body.price_uzs));
      if (body.mileage_km !== undefined) item.mileage_km = Math.round(Number(body.mileage_km));
      if (typeof body.region === 'string' && body.region.trim()) item.region = body.region.trim();
      if (typeof body.city === 'string') item.city = body.city.trim();
      if (typeof body.contact_phone === 'string' && body.contact_phone.trim()) item.contact_phone = body.contact_phone.trim();
      if (typeof body.color === 'string' && body.color.trim()) item.color = body.color.trim();
      if (['new', 'excellent', 'good', 'fair', 'not_specified'].includes(String(body.condition))) {
        item.condition = String(body.condition) as Listing['condition'];
      }
      if (body.owners_count !== undefined) item.owners_count = Math.min(Math.max(Number(body.owners_count) || 1, 1), 10);
      if (typeof body.vin === 'string') item.vin = body.vin.trim().slice(0, 24);
      if (typeof body.title === 'string' && body.title.trim()) item.title = body.title.trim();
      if (typeof body.description_uz === 'string' && body.description_uz.trim()) item.description_uz = body.description_uz.trim();
      if (typeof body.description_ru === 'string' && body.description_ru.trim()) item.description_ru = body.description_ru.trim();
      if (body.specs && typeof body.specs === 'object') {
        item.specs = body.specs as Record<string, string | number>;
        item.fuel_type = String(item.specs.fuel_type ?? item.specs.fuel_or_battery ?? '');
        item.transmission = String(item.specs.transmission ?? '');
      }
      if (body.inspection && typeof body.inspection === 'object') {
        item.inspection = sanitizeFallbackInspection(body.inspection);
      }
      if (Array.isArray(body.images)) {
        item.images = body.images.filter((x): x is string => typeof x === 'string').slice(0, 16);
      }
      if (body.status === 'sold' && isOwner) item.status = 'sold';
      else if (auth.role === 'admin' && ['pending', 'approved', 'rejected', 'sold'].includes(String(body.status))) {
        item.status = String(body.status) as Listing['status'];
      }
      item.updated_at = new Date().toISOString();
      saveStore(store);
      return jsonResponse({ listing: hydrateListing(store, item, true) });
    }
    if (method === 'DELETE') {
      if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
      if (!item) return jsonResponse({ error: 'Listing not found' }, 404);
      const isOwner = auth.userId !== undefined && item.seller_id === auth.userId;
      if (!isOwner && auth.role !== 'admin') return jsonResponse({ error: 'Not authorized' }, 403);
      store.listings = store.listings.filter((l) => l.id !== id);
      saveStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 5. Favorites
  if (path === '/api/favorites' && method === 'GET') {
    if (!auth?.userId) return jsonResponse({ listings: [], ids: [] });
    const favs = store.favorites.filter((f) => f.user_id === auth.userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const listings = favs
      .map((f) => store.listings.find((l) => l.id === f.listing_id))
      .filter((l): l is StoredListing => Boolean(l))
      .map((l) => hydrateListing(store, l));
    return jsonResponse({ listings, ids: listings.map((l) => l.id) });
  }
  const favMatch = path.match(/^\/api\/favorites\/(\d+)$/);
  if (favMatch) {
    if (!auth?.userId) return jsonResponse({ error: 'Sign in required' }, 403);
    const listingId = Number(favMatch[1]);
    if (method === 'POST') {
      if (!store.favorites.some((f) => f.user_id === auth.userId && f.listing_id === listingId)) {
        store.favorites.push({ user_id: auth.userId, listing_id: listingId, created_at: new Date().toISOString() });
        saveStore(store);
      }
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      store.favorites = store.favorites.filter((f) => !(f.user_id === auth.userId && f.listing_id === listingId));
      saveStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 6. Messages & Notifications
  if (path === '/api/messages' && method === 'GET') {
    if (!auth?.userId) return jsonResponse({ messages: [] });
    const msgs = store.messages
      .filter((m) => m.sender_id === auth.userId || m.receiver_id === auth.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return jsonResponse({ messages: msgs });
  }
  if (path === '/api/messages' && method === 'POST') {
    if (!auth?.userId) return jsonResponse({ error: 'Sign in to contact the seller' }, 403);
    const body = await parseJsonBody(init);
    const listingId = Number(body.listingId);
    const text = String(body.body || '').trim();
    const listing = store.listings.find((l) => l.id === listingId);
    if (!listing) return jsonResponse({ error: 'Listing not found' }, 404);
    if (text.length < 2) return jsonResponse({ error: 'Please write a valid message' }, 400);
    const receiverId = body.receiverId && Number(body.receiverId) !== auth.userId ? Number(body.receiverId) : listing.seller_id;
    if (receiverId === auth.userId) return jsonResponse({ error: 'Cannot send a message to yourself' }, 400);

    const sender = store.users.find((u) => u.id === auth.userId);
    const receiver = store.users.find((u) => u.id === receiverId);
    const now = new Date().toISOString();
    const msg: StoredMessage = {
      id: store.nextMessageId++,
      listing_id: listingId,
      sender_id: auth.userId,
      receiver_id: receiverId,
      body: text,
      is_read: 0,
      created_at: now,
      listing_title: listing.title,
      listing_price: listing.price_uzs,
      sender_name: sender?.name || 'User',
      receiver_name: receiver?.name || 'Seller',
    };
    store.messages.unshift(msg);
    store.notifications.unshift({
      id: store.nextNotifId++,
      user_id: receiverId,
      type: 'new_message',
      title_uz: 'Yangi xabar keldi',
      title_ru: 'Новое сообщение',
      body_uz: `"${listing.title}" e'loni bo'yicha yangi xabar: ${text.slice(0, 80)}`,
      body_ru: `Новое сообщение по объявлению "${listing.title}": ${text.slice(0, 80)}`,
      is_read: 0,
      created_at: now,
    });
    saveStore(store);
    return jsonResponse({ message: msg }, 201);
  }
  if (path === '/api/notifications' && method === 'GET') {
    if (!auth?.userId) return jsonResponse({ notifications: [] });
    return jsonResponse({ notifications: store.notifications.filter((n) => n.user_id === auth.userId).slice(0, 30) });
  }
  if (path === '/api/notifications/read' && method === 'PATCH') {
    if (auth?.userId) {
      store.notifications.forEach((n) => {
        if (n.user_id === auth.userId) n.is_read = 1;
      });
      saveStore(store);
    }
    return jsonResponse({ ok: true });
  }

  // 7. Admin routes
  if (path === '/api/admin/status' && method === 'GET') {
    return jsonResponse({ configured: Boolean(store.adminPasscode), envControlled: false });
  }
  if (path === '/api/admin/claim' && method === 'POST') {
    const body = await parseJsonBody(init);
    const passcode = String(body.passcode || '');
    if (passcode.length < 8) return jsonResponse({ error: 'Passcode must be at least 8 characters' }, 400);
    if (store.adminPasscode) return jsonResponse({ error: 'Admin passcode already configured' }, 409);
    store.adminPasscode = passcode;
    saveStore(store);
    return jsonResponse({ token: 'local_admin_token' }, 201);
  }
  if (path === '/api/admin/login' && method === 'POST') {
    const body = await parseJsonBody(init);
    const passcode = String(body.passcode || '');
    if (!store.adminPasscode || passcode !== store.adminPasscode) {
      return jsonResponse({ error: 'Invalid admin passcode' }, 401);
    }
    return jsonResponse({ token: 'local_admin_token' });
  }

  if (path.startsWith('/api/admin/')) {
    if (auth?.role !== 'admin') return jsonResponse({ error: 'Administrator privileges required' }, 403);

    if (path === '/api/admin/overview' && method === 'GET') {
      const counts = new Map<string, number>();
      for (const l of store.listings) counts.set(l.region, (counts.get(l.region) || 0) + 1);
      return jsonResponse({
        stats: {
          totalUsers: store.users.length,
          totalListings: store.listings.length,
          pendingListings: store.listings.filter((l) => l.status === 'pending').length,
          approvedListings: store.listings.filter((l) => l.status === 'approved').length,
          totalCategories: store.categories.length,
          totalBrands: store.brands.length,
          totalModels: store.models.length,
          totalMessages: store.messages.length,
        },
        byRegion: Array.from(counts.entries()).map(([region, count]) => ({ region, count })),
      });
    }
    if (path === '/api/admin/listings' && method === 'GET') {
      return jsonResponse({
        listings: [...store.listings]
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((l) => hydrateListing(store, l)),
      });
    }
    const adminListingMatch = path.match(/^\/api\/admin\/listings\/(\d+)$/);
    if (adminListingMatch && method === 'PATCH') {
      const id = Number(adminListingMatch[1]);
      const item = store.listings.find((l) => l.id === id);
      if (!item) return jsonResponse({ error: 'Listing not found' }, 404);
      const body = await parseJsonBody(init);
      if (['pending', 'approved', 'rejected', 'sold'].includes(String(body.status))) {
        item.status = String(body.status) as Listing['status'];
      }
      if (typeof body.is_premium === 'boolean') item.is_premium = body.is_premium ? 1 : 0;
      if (typeof body.is_recommended === 'boolean') item.is_recommended = body.is_recommended ? 1 : 0;
      item.updated_at = new Date().toISOString();
      saveStore(store);
      return jsonResponse({ ok: true });
    }
    if (path === '/api/admin/users' && method === 'GET') {
      return jsonResponse({
        users: store.users.map((u) => ({ ...safeUser(u), banned: u.banned })),
      });
    }
    const adminUserMatch = path.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch && method === 'PATCH') {
      const id = Number(adminUserMatch[1]);
      const u = store.users.find((usr) => usr.id === id);
      if (!u) return jsonResponse({ error: 'User not found' }, 404);
      const body = await parseJsonBody(init);
      if (typeof body.verified === 'boolean') u.verified = body.verified ? 1 : 0;
      if (typeof body.banned === 'boolean') u.banned = body.banned ? 1 : 0;
      saveStore(store);
      return jsonResponse({ ok: true });
    }
    if (path === '/api/admin/categories' && method === 'POST') {
      const body = await parseJsonBody(init);
      const nameUz = String(body.name_uz || '').trim();
      const nameRu = String(body.name_ru || nameUz).trim();
      if (nameUz.length < 2) return jsonResponse({ error: 'Category name is required' }, 400);
      const slug =
        String(body.slug || nameUz)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || `cat_${Date.now()}`;
      const cat = {
        id: store.nextCategoryId++,
        slug,
        name_uz: nameUz,
        name_ru: nameRu,
        icon: String(body.icon || 'car'),
        sort_order: store.categories.length + 1,
        is_active: 1,
      };
      store.categories.push(cat);
      saveStore(store);
      return jsonResponse(cat, 201);
    }
    const adminCatMatch = path.match(/^\/api\/admin\/categories\/(\d+)$/);
    if (adminCatMatch) {
      const id = Number(adminCatMatch[1]);
      const cat = store.categories.find((c) => c.id === id);
      if (!cat) return jsonResponse({ error: 'Category not found' }, 404);
      if (method === 'PATCH') {
        const body = await parseJsonBody(init);
        if (typeof body.name_uz === 'string' && body.name_uz.trim()) cat.name_uz = body.name_uz.trim();
        if (typeof body.name_ru === 'string' && body.name_ru.trim()) cat.name_ru = body.name_ru.trim();
        if (typeof body.icon === 'string' && body.icon.trim()) cat.icon = body.icon.trim();
        if (typeof body.is_active === 'boolean') cat.is_active = body.is_active ? 1 : 0;
        saveStore(store);
        return jsonResponse({ ok: true });
      }
      if (method === 'DELETE') {
        store.categories = store.categories.filter((c) => c.id !== id);
        saveStore(store);
        return jsonResponse({ ok: true });
      }
    }
    if (path === '/api/admin/brands' && method === 'POST') {
      const body = await parseJsonBody(init);
      const categoryId = Number(body.categoryId || 1);
      const cat = store.categories.find((c) => c.id === categoryId);
      const name = String(body.name || '').trim();
      if (!cat || name.length < 2) return jsonResponse({ error: 'Valid category and brand name are required' }, 400);
      const b: StoredBrand = {
        id: store.nextBrandId++,
        category_id: categoryId,
        category_slug: cat.slug,
        name,
        country: String(body.country || 'International'),
        popular: body.popular ? 1 : 0,
      };
      store.brands.push(b);
      saveStore(store);
      return jsonResponse(b, 201);
    }
    const adminBrandMatch = path.match(/^\/api\/admin\/brands\/(\d+)$/);
    if (adminBrandMatch) {
      const id = Number(adminBrandMatch[1]);
      if (method === 'PATCH') {
        const b = store.brands.find((br) => br.id === id);
        if (!b) return jsonResponse({ error: 'Brand not found' }, 404);
        const body = await parseJsonBody(init);
        if (typeof body.name === 'string' && body.name.trim()) b.name = body.name.trim();
        if (typeof body.country === 'string' && body.country.trim()) b.country = body.country.trim();
        if (typeof body.popular === 'boolean') b.popular = body.popular ? 1 : 0;
        saveStore(store);
        return jsonResponse(b);
      }
      if (method === 'DELETE') {
        store.brands = store.brands.filter((b) => b.id !== id);
        store.models = store.models.filter((m) => m.brand_id !== id);
        saveStore(store);
        return jsonResponse({ ok: true });
      }
    }
    if (path === '/api/admin/models' && method === 'POST') {
      const body = await parseJsonBody(init);
      const brandId = Number(body.brandId);
      const name = String(body.name || '').trim();
      const bodyType = String(body.bodyType || 'standard').trim();
      if (!brandId || !name) return jsonResponse({ error: 'Brand and model name are required' }, 400);
      const m: BrandModel = { id: store.nextModelId++, brand_id: brandId, name, body_type: bodyType };
      store.models.push(m);
      saveStore(store);
      return jsonResponse(m, 201);
    }
    const adminModelMatch = path.match(/^\/api\/admin\/models\/(\d+)$/);
    if (adminModelMatch) {
      const id = Number(adminModelMatch[1]);
      if (method === 'PATCH') {
        const m = store.models.find((mo) => mo.id === id);
        if (!m) return jsonResponse({ error: 'Model not found' }, 404);
        const body = await parseJsonBody(init);
        if (typeof body.name === 'string' && body.name.trim()) m.name = body.name.trim();
        if (typeof body.bodyType === 'string' && body.bodyType.trim()) m.body_type = body.bodyType.trim();
        saveStore(store);
        return jsonResponse(m);
      }
      if (method === 'DELETE') {
        store.models = store.models.filter((m) => m.id !== id);
        saveStore(store);
        return jsonResponse({ ok: true });
      }
    }
  }

  return jsonResponse({ error: 'Endpoint not found' }, 404);
}
