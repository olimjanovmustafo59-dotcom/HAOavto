import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import dotenv from 'dotenv';
import { db, initDatabase } from './src/db/database.ts';

dotenv.config();
initDatabase();

function resolveJwtSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const row = db.prepare("SELECT value FROM app_settings WHERE key = 'jwt_secret'").get() as
    | { value: string }
    | undefined;
  if (row?.value) return row.value;
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('jwt_secret', ?)").run(generated);
  return generated;
}

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = resolveJwtSecret();

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const sseClients = new Set<Response>();

function broadcastListingEvent(type: 'created' | 'updated' | 'deleted', listingId?: number): void {
  const payload = `data: ${JSON.stringify({ type, listingId: listingId ?? null, ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>([
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
  ]);
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl && !appUrl.startsWith('MY_')) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  const extra = (process.env.CORS_ORIGINS || '').split(',');
  for (const raw of extra) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      allowed.add(new URL(trimmed).origin);
    } catch {
      // ignore malformed origin
    }
  }
  return allowed;
}

const ALLOWED_ORIGINS = getAllowedOrigins();

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const reqOrigin = req.headers.origin;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const sameHost =
    typeof reqOrigin === 'string' &&
    typeof hostHeader === 'string' &&
    (() => {
      try {
        return new URL(reqOrigin).host === hostHeader.split(',')[0].trim();
      } catch {
        return false;
      }
    })();

  if (typeof reqOrigin === 'string' && (sameHost || ALLOWED_ORIGINS.has(reqOrigin))) {
    res.setHeader('Access-Control-Allow-Origin', reqOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Serve uploaded vehicle photos and videos safely with path confinement
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|mp4|webm)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.sendFile(resolved);
});

interface AuthPayload {
  sub: string;
  userId?: number;
  role: 'user' | 'admin';
}

interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

interface SpecRow {
  id: number;
  category_id: number;
  field_key: string;
  label_uz: string;
  label_ru: string;
  field_type: 'number' | 'text' | 'select';
  unit_uz: string;
  unit_ru: string;
  options_json: string;
  is_required: number;
  is_filterable: number;
  sort_order: number;
}

interface SpecOption {
  value: string;
  label_uz: string;
  label_ru: string;
}

function parseOptions(raw: string): SpecOption[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function authenticateToken(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    if (decoded.role === 'user' && decoded.userId) {
      const user = db.prepare('SELECT id, banned FROM users WHERE id = ?').get(decoded.userId) as
        | { id: number; banned: number }
        | undefined;
      if (!user || user.banned === 1) {
        res.status(403).json({ error: 'Account unavailable' });
        return;
      }
    }
    req.auth = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      req.auth = jwt.verify(token, JWT_SECRET) as AuthPayload;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }
  next();
}

function timingSafeStringMatch(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sanitizeImagePaths(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(
      (item) =>
        /^\/uploads\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(item) ||
        /^\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(item)
    )
    .slice(0, 16);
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
    // invalid URL
  }
  return '';
}

const ALLOWED_GRADES = new Set(['excellent', 'good', 'needs_repair', 'not_specified']);
const ALLOWED_YNU = new Set(['yes', 'no', 'unknown']);
const ALLOWED_ACCIDENT = new Set(['no_accidents', 'had_accident', 'minor', 'major', 'unknown']);
const ALLOWED_PAINT_CONDITION = new Set(['original', 'partially_repainted', 'fully_repainted', 'not_specified']);
const ALLOWED_BODY_PARTS = new Set([
  'front_hood',
  'roof',
  'front_left_fender',
  'front_right_fender',
  'rear_left_fender',
  'rear_right_fender',
  'front_left_door',
  'front_right_door',
  'rear_left_door',
  'rear_right_door',
  'front_bumper',
  'rear_bumper',
  'trunk_lid',
]);
const ALLOWED_PART_CONDITIONS = new Set(['original', 'repainted', 'replaced', 'putty', 'damaged']);
const ALLOWED_CLEANLINESS = new Set(['clean', 'average', 'needs_cleaning', 'not_specified']);
const ALLOWED_SMOKING = new Set(['non_smoking', 'smoking', 'unknown']);
const ALLOWED_PHOTO_SLOTS = new Set([
  'front',
  'rear',
  'left',
  'right',
  'interior',
  'dashboard',
  'engine',
  'damage',
]);
const ALLOWED_EQUIPMENT = new Set([
  'climate_control',
  'leather_seats',
  'heated_seats',
  'sunroof',
  'cruise_control',
  'camera_360',
  'carplay_android',
  'keyless_start',
  'parking_sensors',
  'premium_audio',
]);

function pickEnum(val: unknown, allowed: Set<string>, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return allowed.has(s) ? s : fallback;
}

function sanitizeInspectionData(raw: unknown, existingTimestamp?: string) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const asObj = (k: string): Record<string, unknown> => {
    const v = src[k];
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  };

  const basicSrc = asObj('basic');
  const engineSrc = asObj('engine_gearbox');
  const bodySrc = asObj('body_paint');
  const accSrc = asObj('accident_history');
  const techSrc = asObj('technical');
  const intSrc = asObj('interior');
  const mediaSrc = asObj('media');
  const addSrc = asObj('additional');

  const rawParts =
    bodySrc.parts && typeof bodySrc.parts === 'object' && !Array.isArray(bodySrc.parts)
      ? (bodySrc.parts as Record<string, unknown>)
      : {};
  const cleanParts: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawParts)) {
    if (ALLOWED_BODY_PARTS.has(k) && typeof v === 'string' && ALLOWED_PART_CONDITIONS.has(v)) {
      cleanParts[k] = v;
    }
  }

  const rawSlots =
    mediaSrc.photo_slots && typeof mediaSrc.photo_slots === 'object' && !Array.isArray(mediaSrc.photo_slots)
      ? (mediaSrc.photo_slots as Record<string, unknown>)
      : {};
  const cleanSlots: Record<string, string[]> = {};
  for (const [slotKey, urls] of Object.entries(rawSlots)) {
    if (ALLOWED_PHOTO_SLOTS.has(slotKey)) {
      const cleaned = sanitizeImagePaths(urls).slice(0, 4);
      if (cleaned.length > 0) cleanSlots[slotKey] = cleaned;
    }
  }

  const cleanEquip = Array.isArray(intSrc.equipment)
    ? intSrc.equipment
        .filter((x): x is string => typeof x === 'string' && ALLOWED_EQUIPMENT.has(x))
        .slice(0, 15)
    : [];

  return {
    basic: {
      trim: typeof basicSrc.trim === 'string' ? basicSrc.trim.trim().slice(0, 80) : '',
      city: typeof basicSrc.city === 'string' ? basicSrc.city.trim().slice(0, 80) : '',
    },
    engine_gearbox: {
      engine_condition: pickEnum(engineSrc.engine_condition, ALLOWED_GRADES, 'not_specified'),
      gearbox_condition: pickEnum(engineSrc.gearbox_condition, ALLOWED_GRADES, 'not_specified'),
    },
    body_paint: {
      paint_condition: pickEnum(bodySrc.paint_condition, ALLOWED_PAINT_CONDITION, 'not_specified'),
      has_been_repainted: pickEnum(bodySrc.has_been_repainted, ALLOWED_YNU, 'unknown'),
      original_paint_preserved: pickEnum(bodySrc.original_paint_preserved, ALLOWED_YNU, 'unknown'),
      has_repainted_panels: pickEnum(bodySrc.has_repainted_panels, ALLOWED_YNU, 'unknown'),
      has_replaced_panels: pickEnum(bodySrc.has_replaced_panels, ALLOWED_YNU, 'unknown'),
      has_putty: pickEnum(bodySrc.has_putty, ALLOWED_YNU, 'unknown'),
      has_rust_corrosion: pickEnum(bodySrc.has_rust_corrosion, ALLOWED_YNU, 'unknown'),
      parts: cleanParts,
    },
    accident_history: {
      accident_status: pickEnum(accSrc.accident_status, ALLOWED_ACCIDENT, 'unknown'),
      chassis_damaged: pickEnum(accSrc.chassis_damaged, ALLOWED_YNU, 'unknown'),
      airbags_deployed: pickEnum(accSrc.airbags_deployed, ALLOWED_YNU, 'unknown'),
      major_repairs: pickEnum(accSrc.major_repairs, ALLOWED_YNU, 'unknown'),
      current_technical_issues: pickEnum(accSrc.current_technical_issues, ALLOWED_YNU, 'unknown'),
      issues_note: typeof accSrc.issues_note === 'string' ? accSrc.issues_note.trim().slice(0, 500) : '',
    },
    technical: {
      suspension: pickEnum(techSrc.suspension, ALLOWED_GRADES, 'not_specified'),
      brakes: pickEnum(techSrc.brakes, ALLOWED_GRADES, 'not_specified'),
      steering: pickEnum(techSrc.steering, ALLOWED_GRADES, 'not_specified'),
      electrical: pickEnum(techSrc.electrical, ALLOWED_GRADES, 'not_specified'),
      air_conditioning: pickEnum(techSrc.air_conditioning, ALLOWED_GRADES, 'not_specified'),
      tires: pickEnum(techSrc.tires, ALLOWED_GRADES, 'not_specified'),
      battery: pickEnum(techSrc.battery, ALLOWED_GRADES, 'not_specified'),
    },
    interior: {
      seats: pickEnum(intSrc.seats, ALLOWED_GRADES, 'not_specified'),
      dashboard: pickEnum(intSrc.dashboard, ALLOWED_GRADES, 'not_specified'),
      steering_wheel: pickEnum(intSrc.steering_wheel, ALLOWED_GRADES, 'not_specified'),
      cleanliness: pickEnum(intSrc.cleanliness, ALLOWED_CLEANLINESS, 'not_specified'),
      smoking: pickEnum(intSrc.smoking, ALLOWED_SMOKING, 'unknown'),
      equipment: cleanEquip,
    },
    media: {
      photo_slots: cleanSlots,
      video_url: sanitizeVideoUrl(mediaSrc.video_url),
    },
    additional: {
      registered: pickEnum(addSrc.registered, ALLOWED_YNU, 'unknown'),
      pledged_or_loan: pickEnum(addSrc.pledged_or_loan, ALLOWED_YNU, 'unknown'),
      negotiable: pickEnum(addSrc.negotiable, ALLOWED_YNU, 'unknown'),
      exchange_possible: pickEnum(addSrc.exchange_possible, ALLOWED_YNU, 'unknown'),
    },
    seller_declared_at: existingTimestamp || new Date().toISOString(),
    independent_verified: false,
  };
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png';
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function detectVideoExtension(buffer: Buffer): 'mp4' | 'webm' | null {
  if (buffer.length < 12) return null;
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return 'webm';
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 8,
  },
});

const uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1,
  },
});

function buildCatalogMeta() {
  const categories = db
    .prepare(
      `SELECT c.id, c.slug, c.name_uz, c.name_ru, c.icon, c.sort_order, c.is_active,
              COUNT(CASE WHEN l.status = 'approved' THEN 1 END) as listing_count
       FROM vehicle_categories c
       LEFT JOIN listings l ON l.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();

  const brands = db
    .prepare(
      `SELECT b.id, b.category_id, c.slug as category_slug, b.name, b.country, b.popular
       FROM brands b
       JOIN vehicle_categories c ON b.category_id = c.id
       ORDER BY b.popular DESC, CASE WHEN b.name = 'Other brands' THEN 1 ELSE 0 END ASC, b.name ASC`
    )
    .all() as {
    id: number;
    category_id: number;
    category_slug: string;
    name: string;
    country: string;
    popular: number;
  }[];

  const models = db.prepare('SELECT id, brand_id, name, body_type FROM models ORDER BY name ASC').all() as {
    id: number;
    brand_id: number;
    name: string;
    body_type: string;
  }[];

  const brandCounts = db
    .prepare("SELECT brand_id, brand, category_id, COUNT(*) as count FROM listings WHERE status = 'approved' GROUP BY category_id, brand")
    .all() as { brand_id: number | null; brand: string; category_id: number; count: number }[];

  const countByCatAndName = new Map(brandCounts.map((r) => [`${r.category_id}:${r.brand}`, r.count]));

  const mappedBrands = brands.map((b) => ({
    ...b,
    listing_count: countByCatAndName.get(`${b.category_id}:${b.name}`) ?? 0,
    models: models.filter((m) => m.brand_id === b.id),
  }));

  const specRows = db
    .prepare('SELECT * FROM category_specifications ORDER BY sort_order ASC, id ASC')
    .all() as SpecRow[];

  const specifications = specRows.map((s) => ({
    id: s.id,
    category_id: s.category_id,
    field_key: s.field_key,
    label_uz: s.label_uz,
    label_ru: s.label_ru,
    field_type: s.field_type,
    unit_uz: s.unit_uz,
    unit_ru: s.unit_ru,
    options: parseOptions(s.options_json),
    is_required: s.is_required,
    is_filterable: s.is_filterable,
    sort_order: s.sort_order,
  }));

  return { categories, brands: mappedBrands, specifications };
}

function mapListingRow(row: Record<string, unknown>) {
  let images: string[] = [];
  try {
    images = JSON.parse(String(row.images_json || '[]'));
  } catch {
    images = [];
  }
  let specs: Record<string, string | number> = {};
  try {
    const parsed = JSON.parse(String(row.specs_json || '{}'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      specs = parsed as Record<string, string | number>;
    }
  } catch {
    specs = {};
  }
  let inspection: Record<string, unknown> | undefined = undefined;
  try {
    const parsedInsp = JSON.parse(String(row.inspection_json || '{}'));
    if (parsedInsp && typeof parsedInsp === 'object' && !Array.isArray(parsedInsp) && Object.keys(parsedInsp).length > 0) {
      inspection = parsedInsp as Record<string, unknown>;
    }
  } catch {
    inspection = undefined;
  }
  const { images_json: _ij, specs_json: _sj, inspection_json: _inj, ...rest } = row;
  return { ...rest, images, specs, ...(inspection ? { inspection } : {}) };
}

function validateSpecsForCategory(
  categoryId: number,
  rawSpecs: unknown
): { ok: true; specs: Record<string, string | number> } | { ok: false; error: string } {
  const schemaRows = db
    .prepare('SELECT * FROM category_specifications WHERE category_id = ? ORDER BY sort_order ASC')
    .all(categoryId) as SpecRow[];

  const input =
    rawSpecs && typeof rawSpecs === 'object' && !Array.isArray(rawSpecs)
      ? (rawSpecs as Record<string, unknown>)
      : {};

  const cleanSpecs: Record<string, string | number> = {};

  for (const field of schemaRows) {
    const rawVal = input[field.field_key];
    const hasVal = rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '';

    if (!hasVal) {
      if (field.is_required === 1) {
        return { ok: false, error: `Missing required specification: ${field.label_uz}` };
      }
      continue;
    }

    if (field.field_type === 'number') {
      const num = Number(rawVal);
      if (!Number.isFinite(num) || num < 0) {
        return { ok: false, error: `Invalid numeric value for ${field.label_uz}` };
      }
      cleanSpecs[field.field_key] = num;
    } else if (field.field_type === 'select') {
      const strVal = String(rawVal).trim();
      const opts = parseOptions(field.options_json);
      if (opts.length > 0 && !opts.some((o) => o.value === strVal)) {
        return { ok: false, error: `Invalid option for ${field.label_uz}` };
      }
      cleanSpecs[field.field_key] = strVal;
    } else {
      cleanSpecs[field.field_key] = String(rawVal).trim().slice(0, 120);
    }
  }

  return { ok: true, specs: cleanSpecs };
}

// ==================== AUTH ROUTES ====================

function sanitizeTelegramHandle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^@+/, '').replace(/^https?:\/\/t\.me\//i, '');
  if (!cleaned) return '';
  return /^[a-zA-Z0-9_]{3,32}$/.test(cleaned) ? cleaned : '';
}

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, phone, telegram, password, region, accountType } = req.body ?? {};
  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof phone !== 'string' ||
    typeof password !== 'string'
  ) {
    res.status(400).json({ error: 'All required fields must be provided' });
    return;
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = phone.trim();
  const cleanTelegram = sanitizeTelegramHandle(telegram);
  const cleanRegion = (typeof region === 'string' ? region.trim() : '') || 'Toshkent shahri';
  const cleanAccountType = accountType === 'dealer' ? 'dealer' : 'private';

  if (cleanName.length < 2 || cleanName.length > 80) {
    res.status(400).json({ error: 'Name must be between 2 and 80 characters' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Invalid email address' });
    return;
  }
  if (cleanPhone.replace(/\D/g, '').length < 7 || cleanPhone.length > 32) {
    res.status(400).json({ error: 'Invalid phone number' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO users (name, email, phone, telegram, password_hash, role, account_type, region, verified, banned, created_at)
       VALUES (?, ?, ?, ?, ?, 'user', ?, ?, 0, 0, ?)`
    )
    .run(cleanName, cleanEmail, cleanPhone, cleanTelegram, passwordHash, cleanAccountType, cleanRegion, now);

  const userId = Number(result.lastInsertRowid);

  db.prepare(
    `INSERT INTO notifications (user_id, type, title_uz, title_ru, body_uz, body_ru, is_read, created_at)
     VALUES (?, 'system', ?, ?, ?, ?, 0, ?)`
  ).run(
    userId,
    "HAOavto platformasiga xush kelibsiz!",
    'Добро пожаловать на HAOavto!',
    "Hisobingiz muvaffaqiyatli yaratildi. Endi istalgan turdagi transport e'lonlarini joylashingiz mumkin.",
    'Ваш аккаунт успешно создан. Теперь вы можете размещать объявления о любых транспортных средствах.',
    now
  );

  const user = db
    .prepare('SELECT id, name, email, phone, telegram, role, account_type, region, verified, created_at FROM users WHERE id = ?')
    .get(userId);
  const token = signToken({ sub: String(userId), userId, role: 'user' });
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const user = db
    .prepare(
      'SELECT id, name, email, phone, telegram, password_hash, role, account_type, region, verified, banned, created_at FROM users WHERE email = ?'
    )
    .get(cleanEmail) as
    | {
        id: number;
        name: string;
        email: string;
        phone: string;
        telegram: string;
        password_hash: string | null;
        role: string;
        account_type: string;
        region: string;
        verified: number;
        banned: number;
        created_at: string;
      }
    | undefined;

  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  if (user.banned === 1) {
    res.status(403).json({ error: 'This account has been suspended by an administrator' });
    return;
  }

  const token = signToken({ sub: String(user.id), userId: user.id, role: 'user' });
  const { password_hash: _ph, banned: _b, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (req.auth?.role === 'admin') {
    res.json({ user: { id: 0, name: 'HAOavto Admin', email: 'admin@haoavto.uz', role: 'admin', verified: 1 } });
    return;
  }
  const user = db
    .prepare('SELECT id, name, email, phone, telegram, role, account_type, region, verified, created_at FROM users WHERE id = ?')
    .get(req.auth?.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

app.patch('/api/auth/me', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.status(403).json({ error: 'User account required' });
    return;
  }
  const { name, phone, telegram, region, account_type } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanTelegram = sanitizeTelegramHandle(telegram);
  const cleanRegion = typeof region === 'string' ? region.trim() : '';
  const cleanType = account_type === 'dealer' ? 'dealer' : 'private';

  if (cleanName.length < 2 || cleanPhone.replace(/\D/g, '').length < 7 || cleanRegion.length < 2) {
    res.status(400).json({ error: 'Valid name, phone, and region are required' });
    return;
  }

  db.prepare('UPDATE users SET name = ?, phone = ?, telegram = ?, region = ?, account_type = ? WHERE id = ?').run(
    cleanName,
    cleanPhone,
    cleanTelegram,
    cleanRegion,
    cleanType,
    req.auth.userId
  );

  const updated = db
    .prepare('SELECT id, name, email, phone, telegram, role, account_type, region, verified, created_at FROM users WHERE id = ?')
    .get(req.auth.userId);
  res.json({ user: updated });
});

// ==================== UPLOAD ROUTE ====================

app.post('/api/upload', authenticateToken, upload.array('photos', 8), (req: AuthedRequest, res: Response) => {
  const files = req.files as Express.Multer.File[] | undefined;
  if (!files || files.length === 0) {
    res.status(400).json({ error: 'No image files uploaded' });
    return;
  }

  const savedUrls: string[] = [];
  for (const file of files) {
    const ext = detectImageExtension(file.buffer);
    if (!ext) {
      res.status(400).json({ error: 'Only valid JPG, PNG, or WebP images are permitted' });
      return;
    }
    const safeName = `haoavto_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const dest = path.resolve(uploadsDir, safeName);
    if (!dest.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination' });
      return;
    }
    fs.writeFileSync(dest, file.buffer);
    savedUrls.push(`/uploads/${safeName}`);
  }

  res.status(201).json({ urls: savedUrls });
});

app.post('/api/upload-video', authenticateToken, uploadVideo.single('video'), (req: AuthedRequest, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'No video file uploaded' });
    return;
  }
  const ext = detectVideoExtension(file.buffer);
  if (!ext) {
    res.status(400).json({ error: 'Only valid MP4 or WebM videos up to 20 MB are permitted' });
    return;
  }
  const safeName = `haoavto_vid_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const dest = path.resolve(uploadsDir, safeName);
  if (!dest.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination' });
    return;
  }
  fs.writeFileSync(dest, file.buffer);
  res.status(201).json({ url: `/uploads/${safeName}` });
});

// ==================== CATEGORIES, BRANDS, MODELS & SPECS ====================

app.get('/api/catalog-meta', (_req: Request, res: Response) => {
  res.json(buildCatalogMeta());
});

app.get('/api/categories', (_req: Request, res: Response) => {
  const { categories } = buildCatalogMeta();
  res.json({ categories });
});

app.get('/api/specifications', (req: Request, res: Response) => {
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : 0;
  const categorySlug = typeof req.query.categorySlug === 'string' ? req.query.categorySlug.trim() : '';

  let rows: SpecRow[] = [];
  if (categoryId > 0 && Number.isInteger(categoryId)) {
    rows = db
      .prepare('SELECT * FROM category_specifications WHERE category_id = ? ORDER BY sort_order ASC, id ASC')
      .all(categoryId) as SpecRow[];
  } else if (categorySlug) {
    rows = db
      .prepare(
        `SELECT cs.* FROM category_specifications cs
         JOIN vehicle_categories vc ON cs.category_id = vc.id
         WHERE vc.slug = ?
         ORDER BY cs.sort_order ASC, cs.id ASC`
      )
      .all(categorySlug) as SpecRow[];
  } else {
    rows = db.prepare('SELECT * FROM category_specifications ORDER BY category_id ASC, sort_order ASC').all() as SpecRow[];
  }

  res.json({
    specifications: rows.map((s) => ({
      ...s,
      options: parseOptions(s.options_json),
    })),
  });
});

app.get('/api/brands', (req: Request, res: Response) => {
  const { brands } = buildCatalogMeta();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : 0;
  const categorySlug = typeof req.query.categorySlug === 'string' ? req.query.categorySlug.trim() : '';

  let filtered = brands;
  if (categoryId > 0 && Number.isInteger(categoryId)) {
    filtered = brands.filter((b) => b.category_id === categoryId);
  } else if (categorySlug) {
    filtered = brands.filter((b) => b.category_slug === categorySlug);
  }

  res.json({ brands: filtered });
});

app.get('/api/models', (req: Request, res: Response) => {
  const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
  const brandId = req.query.brandId ? Number(req.query.brandId) : 0;
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : 0;
  const categorySlug = typeof req.query.categorySlug === 'string' ? req.query.categorySlug.trim() : '';

  if (brandId > 0 && Number.isInteger(brandId)) {
    const models = db
      .prepare('SELECT id, brand_id, name, body_type FROM models WHERE brand_id = ? ORDER BY name ASC')
      .all(brandId);
    res.json({ models });
    return;
  }

  if (brand) {
    const conditions: string[] = ['b.name = ?'];
    const params: (string | number)[] = [brand];
    if (categoryId > 0 && Number.isInteger(categoryId)) {
      conditions.push('b.category_id = ?');
      params.push(categoryId);
    } else if (categorySlug) {
      conditions.push('c.slug = ?');
      params.push(categorySlug);
    }

    const models = db
      .prepare(
        `SELECT m.id, m.brand_id, m.name, m.body_type
         FROM models m
         JOIN brands b ON m.brand_id = b.id
         JOIN vehicle_categories c ON b.category_id = c.id
         WHERE ${conditions.join(' AND ')}
         ORDER BY m.name ASC`
      )
      .all(...params);
    res.json({ models });
    return;
  }

  const models = db
    .prepare(
      `SELECT m.id, m.brand_id, b.name as brand_name, b.category_id, m.name, m.body_type
       FROM models m
       JOIN brands b ON m.brand_id = b.id
       ORDER BY b.name ASC, m.name ASC`
    )
    .all();
  res.json({ models });
});

app.get('/api/regions/stats', (_req: Request, res: Response) => {
  const rows = db
    .prepare("SELECT region, COUNT(*) as count FROM listings WHERE status = 'approved' GROUP BY region ORDER BY count DESC")
    .all();
  res.json({ regions: rows });
});

// ==================== PUBLIC LISTINGS & SEARCH ====================

app.get('/api/listings', (req: Request, res: Response) => {
  const {
    q,
    ids,
    category,
    brand,
    brandId,
    model,
    modelId,
    conditionFilter,
    minPrice,
    maxPrice,
    minYear,
    maxYear,
    maxMileage,
    region,
    fuelType,
    transmission,
    bodyType,
    color,
    specs,
    premium,
    recommended,
    sort,
    limit,
    offset,
  } = req.query;

  const conditions: string[] = ["l.status = 'approved'"];
  const params: (string | number)[] = [];

  if (typeof ids === 'string' && ids.trim()) {
    const idList = ids
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 50);
    if (idList.length === 0) {
      res.json({ total: 0, listings: [] });
      return;
    }
    conditions.push(`l.id IN (${idList.map(() => '?').join(',')})`);
    params.push(...idList);
  }

  if (typeof category === 'string' && category.trim()) {
    const catTrim = category.trim();
    if (/^\d+$/.test(catTrim)) {
      conditions.push('l.category_id = ?');
      params.push(Number(catTrim));
    } else {
      conditions.push('l.category_slug = ?');
      params.push(catTrim);
    }
  }

  if (conditionFilter === 'new') {
    conditions.push("(l.condition = 'new' OR l.mileage_km <= 500)");
  } else if (conditionFilter === 'used') {
    conditions.push(
      "l.condition != 'new' AND (l.mileage_km > 0 OR (l.category_slug = 'special' AND CAST(COALESCE(json_extract(l.specs_json, '$.working_hours'), 0) AS REAL) > 0))"
    );
  }

  if (typeof q === 'string' && q.trim()) {
    const pattern = `%${q.trim()}%`;
    conditions.push('(l.title LIKE ? OR l.brand LIKE ? OR l.model LIKE ? OR l.region LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }
  if (brandId && !Number.isNaN(Number(brandId)) && Number(brandId) > 0) {
    conditions.push('l.brand_id = ?');
    params.push(Number(brandId));
  } else if (typeof brand === 'string' && brand.trim()) {
    conditions.push('l.brand = ?');
    params.push(brand.trim());
  }
  if (modelId && !Number.isNaN(Number(modelId)) && Number(modelId) > 0) {
    conditions.push('l.model_id = ?');
    params.push(Number(modelId));
  } else if (typeof model === 'string' && model.trim()) {
    conditions.push('l.model = ?');
    params.push(model.trim());
  }
  if (minPrice && !Number.isNaN(Number(minPrice))) {
    conditions.push('l.price_uzs >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice && !Number.isNaN(Number(maxPrice))) {
    conditions.push('l.price_uzs <= ?');
    params.push(Number(maxPrice));
  }
  if (minYear && !Number.isNaN(Number(minYear))) {
    conditions.push('l.year >= ?');
    params.push(Number(minYear));
  }
  if (maxYear && !Number.isNaN(Number(maxYear))) {
    conditions.push('l.year <= ?');
    params.push(Number(maxYear));
  }
  if (maxMileage && !Number.isNaN(Number(maxMileage))) {
    conditions.push('l.mileage_km <= ?');
    params.push(Number(maxMileage));
  }
  if (typeof region === 'string' && region.trim()) {
    conditions.push('l.region = ?');
    params.push(region.trim());
  }
  if (typeof fuelType === 'string' && fuelType.trim()) {
    conditions.push('l.fuel_type = ?');
    params.push(fuelType.trim());
  }
  if (typeof transmission === 'string' && transmission.trim()) {
    conditions.push('l.transmission = ?');
    params.push(transmission.trim());
  }
  if (typeof bodyType === 'string' && bodyType.trim()) {
    conditions.push('l.body_type = ?');
    params.push(bodyType.trim());
  }
  if (typeof color === 'string' && color.trim()) {
    conditions.push('l.color = ?');
    params.push(color.trim());
  }
  if (premium === 'true') {
    conditions.push('l.is_premium = 1');
  }
  if (recommended === 'true') {
    conditions.push('l.is_recommended = 1');
  }

  // Dynamic category specification filtering (strict allowlist of keys from DB)
  if (typeof specs === 'string' && specs.trim()) {
    try {
      const parsedSpecs = JSON.parse(specs) as Record<string, string>;
      if (parsedSpecs && typeof parsedSpecs === 'object' && !Array.isArray(parsedSpecs)) {
        const validKeys = new Set(
          (db.prepare('SELECT DISTINCT field_key FROM category_specifications').all() as { field_key: string }[]).map(
            (r) => r.field_key
          )
        );
        for (const [rawKey, rawVal] of Object.entries(parsedSpecs)) {
          const valStr = String(rawVal ?? '').trim();
          if (!valStr) continue;

          if (rawKey.endsWith('_min')) {
            const baseKey = rawKey.slice(0, -4);
            if (/^[a-z0-9_]+$/.test(baseKey) && validKeys.has(baseKey) && !Number.isNaN(Number(valStr))) {
              conditions.push(`CAST(json_extract(l.specs_json, ?) AS REAL) >= ?`);
              params.push(`$.${baseKey}`, Number(valStr));
            }
          } else if (rawKey.endsWith('_max')) {
            const baseKey = rawKey.slice(0, -4);
            if (/^[a-z0-9_]+$/.test(baseKey) && validKeys.has(baseKey) && !Number.isNaN(Number(valStr))) {
              conditions.push(`CAST(json_extract(l.specs_json, ?) AS REAL) <= ?`);
              params.push(`$.${baseKey}`, Number(valStr));
            }
          } else if (/^[a-z0-9_]+$/.test(rawKey) && validKeys.has(rawKey)) {
            conditions.push(`LOWER(CAST(json_extract(l.specs_json, ?) AS TEXT)) LIKE ?`);
            params.push(`$.${rawKey}`, `%${valStr.toLowerCase()}%`);
          }
        }
      }
    } catch {
      // ignore malformed spec filter json
    }
  }

  let orderBy = 'l.is_premium DESC, l.created_at DESC, l.id DESC';
  switch (sort) {
    case 'price_asc':
      orderBy = 'l.price_uzs ASC, l.id DESC';
      break;
    case 'price_desc':
      orderBy = 'l.price_uzs DESC, l.id DESC';
      break;
    case 'year_desc':
      orderBy = 'l.year DESC, l.created_at DESC, l.id DESC';
      break;
    case 'mileage_asc':
      orderBy = 'l.mileage_km ASC, l.id DESC';
      break;
    case 'newest':
      orderBy = 'l.created_at DESC, l.id DESC';
      break;
    default:
      orderBy = 'l.is_premium DESC, l.created_at DESC, l.id DESC';
  }

  const lim = Math.min(Math.max(Number(limit) || 40, 1), 100);
  const off = Math.max(Number(offset) || 0, 0);
  const whereClause = conditions.join(' AND ');

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM listings l WHERE ${whereClause}`)
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, u.account_type as seller_type, u.verified as seller_verified, u.region as seller_region
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, lim, off) as Record<string, unknown>[];

  res.json({
    total: totalRow.total,
    listings: rows.map(mapListingRow),
  });
});

app.get('/api/listings/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write(': connected\n\n');

  sseClients.add(res);
  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

app.get('/api/listings/:id', optionalAuth, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid listing ID' });
    return;
  }

  const row = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, COALESCE(NULLIF(l.contact_phone, ''), u.phone) as seller_phone, u.telegram as seller_telegram, u.account_type as seller_type,
              u.verified as seller_verified, u.region as seller_region, u.created_at as seller_joined_at
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE l.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }

  const isOwnerOrAdmin =
    req.auth?.role === 'admin' || (req.auth?.userId !== undefined && req.auth.userId === Number(row.seller_id));

  if (row.status !== 'approved' && !isOwnerOrAdmin) {
    res.status(404).json({ error: 'Listing not available' });
    return;
  }

  db.prepare('UPDATE listings SET views_count = views_count + 1 WHERE id = ?').run(id);

  const similarRows = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, u.account_type as seller_type, u.verified as seller_verified
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE l.status = 'approved' AND l.id != ? AND l.category_id = ?
       ORDER BY CASE WHEN l.brand = ? THEN 0 ELSE 1 END, l.is_premium DESC, l.created_at DESC
       LIMIT 3`
    )
    .all(id, Number(row.category_id || 1), String(row.brand)) as Record<string, unknown>[];

  res.json({
    listing: mapListingRow({ ...row, views_count: Number(row.views_count || 0) + 1 }),
    similar: similarRows.map(mapListingRow),
  });
});

// ==================== USER LISTING CRUD ====================

app.get('/api/my/listings', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.json({ listings: [] });
    return;
  }
  const rows = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, COALESCE(NULLIF(l.contact_phone, ''), u.phone) as seller_phone, u.account_type as seller_type, u.verified as seller_verified
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE l.seller_id = ?
       ORDER BY l.created_at DESC`
    )
    .all(req.auth.userId) as Record<string, unknown>[];
  res.json({ listings: rows.map(mapListingRow) });
});

app.post('/api/listings', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.status(403).json({ error: 'Must be signed in as a user to create a listing' });
    return;
  }

  const body = req.body ?? {};
  const categoryIdReq = Number(body.category_id || 0);
  const categorySlugReq = String(body.category_slug || '').trim();

  const category = (
    categoryIdReq > 0
      ? db.prepare('SELECT id, slug FROM vehicle_categories WHERE id = ?').get(categoryIdReq)
      : categorySlugReq
        ? db.prepare('SELECT id, slug FROM vehicle_categories WHERE slug = ?').get(categorySlugReq)
        : db.prepare("SELECT id, slug FROM vehicle_categories WHERE slug = 'passenger'").get()
  ) as { id: number; slug: string } | undefined;

  if (!category) {
    res.status(400).json({ error: 'Invalid vehicle category selected' });
    return;
  }

  const brandIdReq = Number(body.brand_id || 0);
  const brandNameReq = String(body.brand || '').trim();
  const modelIdReq = Number(body.model_id || 0);
  const modelNameReq = String(body.model || '').trim();

  const brandRow = (
    brandIdReq > 0
      ? db.prepare('SELECT id, name, category_id FROM brands WHERE id = ? AND category_id = ?').get(brandIdReq, category.id)
      : db.prepare('SELECT id, name, category_id FROM brands WHERE name = ? AND category_id = ?').get(brandNameReq, category.id)
  ) as { id: number; name: string; category_id: number } | undefined;

  if (!brandRow) {
    res.status(400).json({ error: 'Selected brand does not belong to the selected category' });
    return;
  }

  const modelRow = (
    modelIdReq > 0
      ? db.prepare('SELECT id, name, body_type FROM models WHERE id = ? AND brand_id = ?').get(modelIdReq, brandRow.id)
      : db.prepare('SELECT id, name, body_type FROM models WHERE name = ? AND brand_id = ?').get(modelNameReq, brandRow.id)
  ) as { id: number; name: string; body_type: string } | undefined;

  if (!modelRow) {
    res.status(400).json({ error: 'Selected model does not belong to the selected brand' });
    return;
  }

  const specCheck = validateSpecsForCategory(category.id, body.specs);
  if (!specCheck.ok) {
    res.status(400).json({ error: specCheck.error });
    return;
  }
  const cleanSpecs = specCheck.specs;

  const year = Number(body.year);
  const priceUzs = Number(body.price_uzs);
  const mileageKm = Number(body.mileage_km ?? 0);
  const region = String(body.region || '').trim();
  const city = String(body.city || body.inspection?.basic?.city || '').trim().slice(0, 80);
  const sellerRow = db.prepare('SELECT phone FROM users WHERE id = ?').get(req.auth.userId) as
    | { phone: string }
    | undefined;
  const contactPhone = String(body.contact_phone || sellerRow?.phone || '').trim().slice(0, 24);
  const color = String(body.color || 'white').trim();
  const condition = ['new', 'excellent', 'good', 'fair', 'not_specified'].includes(String(body.condition))
    ? String(body.condition)
    : 'not_specified';
  const ownersCount = Math.min(Math.max(Number(body.owners_count) || 1, 1), 10);
  const vin = String(body.vin || '')
    .trim()
    .slice(0, 24);
  const descriptionUz = String(body.description_uz || '').trim();
  const descriptionRu = String(body.description_ru || body.description_uz || '').trim();
  const images = sanitizeImagePaths(body.images);

  if (
    !Number.isInteger(year) ||
    year < 1970 ||
    year > 2027 ||
    !Number.isFinite(priceUzs) ||
    priceUzs < 1000000 ||
    !Number.isFinite(mileageKm) ||
    mileageKm < 0 ||
    region.length < 2 ||
    descriptionUz.length < 10
  ) {
    res.status(400).json({ error: 'Please complete year, price, region, and description accurately' });
    return;
  }

  if (contactPhone.replace(/\D/g, '').length < 7) {
    res.status(400).json({ error: 'Please enter a valid contact phone number' });
    return;
  }

  if (images.length < 1) {
    res.status(400).json({ error: 'Please upload at least 1 vehicle photo' });
    return;
  }

  // Keep core summary columns aligned cleanly from optional specs without faking omitted details
  const fuelType = String(cleanSpecs.fuel_type || cleanSpecs.fuel_or_battery || (category.slug === 'electric' ? 'electric' : ''));
  const transmission = String(cleanSpecs.transmission || (category.slug === 'electric' ? 'automatic' : ''));
  const bodyType = String(
    cleanSpecs.body_type ||
      cleanSpecs.equipment_type ||
      cleanSpecs.moto_type ||
      cleanSpecs.truck_type ||
      cleanSpecs.bus_type ||
      cleanSpecs.ev_type ||
      modelRow.body_type ||
      'other'
  );
  const engineVolume = String(
    cleanSpecs.engine_capacity ||
      cleanSpecs.engine ||
      (cleanSpecs.battery_kwh ? `${cleanSpecs.battery_kwh} kWh` : '') ||
      (cleanSpecs.engine_power ? `${cleanSpecs.engine_power} HP` : '') ||
      ''
  );
  const horsepower = Number(cleanSpecs.horsepower || cleanSpecs.engine_power || cleanSpecs.power_kw || 0);
  const drivetrain = String(cleanSpecs.drivetrain || cleanSpecs.axle_config || '');

  const cleanInspection = sanitizeInspectionData({
    ...(body.inspection && typeof body.inspection === 'object' ? body.inspection : {}),
    basic: {
      ...(body.inspection?.basic && typeof body.inspection.basic === 'object' ? body.inspection.basic : {}),
      city,
    },
  });
  const title = `${brandRow.name} ${modelRow.name} ${year}`.trim().slice(0, 120);
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO listings (
        seller_id, category_id, category_slug, brand_id, model_id,
        title, brand, model, year, price_uzs, mileage_km, region, city, contact_phone,
        fuel_type, transmission, body_type, color, engine_volume, horsepower,
        drivetrain, condition, owners_count, vin, specs_json, inspection_json, description_uz, description_ru,
        images_json, status, is_premium, is_recommended, views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 0, 0, 0, ?, ?)`
    )
    .run(
      req.auth.userId,
      category.id,
      category.slug,
      brandRow.id,
      modelRow.id,
      title,
      brandRow.name,
      modelRow.name,
      year,
      Math.round(priceUzs),
      Math.round(mileageKm),
      region,
      city,
      contactPhone,
      fuelType,
      transmission,
      bodyType,
      color,
      engineVolume,
      Math.round(horsepower),
      drivetrain,
      condition,
      ownersCount,
      vin,
      JSON.stringify(cleanSpecs),
      JSON.stringify(cleanInspection),
      descriptionUz,
      descriptionRu,
      JSON.stringify(images),
      now,
      now
    );

  const created = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, COALESCE(NULLIF(l.contact_phone, ''), u.phone) as seller_phone, u.account_type as seller_type, u.verified as seller_verified
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE l.id = ?`
    )
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
  const mapped = mapListingRow(created);
  broadcastListingEvent('created', Number(result.lastInsertRowid));
  res.status(201).json({ listing: mapped });
});

app.patch('/api/listings/:id', authenticateToken, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  const isOwner = req.auth?.userId !== undefined && Number(existing.seller_id) === req.auth.userId;
  const isAdmin = req.auth?.role === 'admin';
  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Not authorized to modify this listing' });
    return;
  }

  const body = req.body ?? {};
  const priceUzs = body.price_uzs !== undefined ? Number(body.price_uzs) : Number(existing.price_uzs);
  const mileageKm = body.mileage_km !== undefined ? Number(body.mileage_km) : Number(existing.mileage_km);
  const region = typeof body.region === 'string' && body.region.trim() ? body.region.trim() : String(existing.region);
  const city =
    typeof body.city === 'string'
      ? body.city.trim().slice(0, 80)
      : String(existing.city || body.inspection?.basic?.city || '');
  const contactPhone =
    typeof body.contact_phone === 'string' && body.contact_phone.trim()
      ? body.contact_phone.trim().slice(0, 24)
      : String(existing.contact_phone || '');
  const color = typeof body.color === 'string' && body.color.trim() ? body.color.trim() : String(existing.color);
  const condition = ['new', 'excellent', 'good', 'fair', 'not_specified'].includes(String(body.condition))
    ? String(body.condition)
    : String(existing.condition);
  const ownersCount =
    body.owners_count !== undefined
      ? Math.min(Math.max(Number(body.owners_count) || 1, 1), 10)
      : Number(existing.owners_count || 1);
  const vin =
    typeof body.vin === 'string' ? body.vin.trim().slice(0, 24) : String(existing.vin || '');
  const descriptionUz =
    typeof body.description_uz === 'string' && body.description_uz.trim()
      ? body.description_uz.trim()
      : String(existing.description_uz);
  const descriptionRu =
    typeof body.description_ru === 'string' && body.description_ru.trim()
      ? body.description_ru.trim()
      : String(existing.description_ru);
  const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : String(existing.title);
  const status =
    body.status === 'sold' && isOwner
      ? 'sold'
      : isAdmin && ['pending', 'approved', 'rejected', 'sold'].includes(String(body.status))
        ? String(body.status)
        : String(existing.status);

  if (!Number.isFinite(priceUzs) || priceUzs < 1000000 || !Number.isFinite(mileageKm) || mileageKm < 0) {
    res.status(400).json({ error: 'Invalid price or mileage' });
    return;
  }

  let nextSpecsJson = String(existing.specs_json || '{}');
  let fuelType = String(existing.fuel_type);
  let transmission = String(existing.transmission);
  let bodyType = String(existing.body_type);
  let engineVolume = String(existing.engine_volume);
  let horsepower = Number(existing.horsepower || 0);
  let drivetrain = String(existing.drivetrain || '');

  if (body.specs && typeof body.specs === 'object') {
    const specCheck = validateSpecsForCategory(Number(existing.category_id || 1), body.specs);
    if (!specCheck.ok) {
      res.status(400).json({ error: specCheck.error });
      return;
    }
    const cleanSpecs = specCheck.specs;
    nextSpecsJson = JSON.stringify(cleanSpecs);
    fuelType = String(cleanSpecs.fuel_type ?? cleanSpecs.fuel_or_battery ?? '');
    transmission = String(cleanSpecs.transmission ?? '');
    bodyType = String(
      cleanSpecs.body_type ||
        cleanSpecs.equipment_type ||
        cleanSpecs.moto_type ||
        cleanSpecs.truck_type ||
        cleanSpecs.bus_type ||
        cleanSpecs.ev_type ||
        bodyType
    );
    engineVolume = String(
      cleanSpecs.engine_capacity ||
        cleanSpecs.engine ||
        (cleanSpecs.battery_kwh ? `${cleanSpecs.battery_kwh} kWh` : '') ||
        (cleanSpecs.engine_power ? `${cleanSpecs.engine_power} HP` : '') ||
        ''
    );
    horsepower = Number(cleanSpecs.horsepower || cleanSpecs.engine_power || cleanSpecs.power_kw || 0);
    drivetrain = String(cleanSpecs.drivetrain || cleanSpecs.axle_config || '');
  }

  let nextInspectionJson = String(existing.inspection_json || '{}');
  if (body.inspection && typeof body.inspection === 'object') {
    nextInspectionJson = JSON.stringify(
      sanitizeInspectionData({
        ...body.inspection,
        basic: {
          ...(body.inspection.basic && typeof body.inspection.basic === 'object' ? body.inspection.basic : {}),
          city,
        },
      })
    );
  }

  let nextImagesJson = String(existing.images_json || '[]');
  if (Array.isArray(body.images)) {
    const cleanedImages = sanitizeImagePaths(body.images);
    if (cleanedImages.length < 1) {
      res.status(400).json({ error: 'Please provide at least 1 vehicle photo' });
      return;
    }
    nextImagesJson = JSON.stringify(cleanedImages);
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE listings SET
      title = ?, price_uzs = ?, mileage_km = ?, region = ?, city = ?, contact_phone = ?, color = ?, condition = ?, owners_count = ?, vin = ?,
      fuel_type = ?, transmission = ?, body_type = ?, engine_volume = ?, horsepower = ?, drivetrain = ?,
      specs_json = ?, inspection_json = ?, images_json = ?, description_uz = ?, description_ru = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    title,
    Math.round(priceUzs),
    Math.round(mileageKm),
    region,
    city,
    contactPhone,
    color,
    condition,
    ownersCount,
    vin,
    fuelType,
    transmission,
    bodyType,
    engineVolume,
    Math.round(horsepower),
    drivetrain,
    nextSpecsJson,
    nextInspectionJson,
    nextImagesJson,
    descriptionUz,
    descriptionRu,
    status,
    now,
    id
  );

  const updated = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, COALESCE(NULLIF(l.contact_phone, ''), u.phone) as seller_phone, u.account_type as seller_type, u.verified as seller_verified
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE l.id = ?`
    )
    .get(id) as Record<string, unknown>;
  broadcastListingEvent('updated', id);
  res.json({ listing: mapListingRow(updated) });
});

app.delete('/api/listings/:id', authenticateToken, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT seller_id FROM listings WHERE id = ?').get(id) as
    | { seller_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  const isOwner = req.auth?.userId !== undefined && existing.seller_id === req.auth.userId;
  const isAdmin = req.auth?.role === 'admin';
  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Not authorized to delete this listing' });
    return;
  }
  db.prepare('DELETE FROM listings WHERE id = ?').run(id);
  broadcastListingEvent('deleted', id);
  res.json({ ok: true });
});

// ==================== FAVORITES ====================

app.get('/api/favorites', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.json({ listings: [], ids: [] });
    return;
  }
  const rows = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, u.account_type as seller_type, u.verified as seller_verified
       FROM favorites f
       JOIN listings l ON f.listing_id = l.id
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(req.auth.userId) as Record<string, unknown>[];

  const mapped = rows.map(mapListingRow);
  res.json({
    listings: mapped,
    ids: rows.map((r) => Number(r.id)),
  });
});

app.post('/api/favorites/:listingId', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.status(403).json({ error: 'Sign in required' });
    return;
  }
  const listingId = Number(req.params.listingId);
  const exists = db.prepare('SELECT id FROM listings WHERE id = ?').get(listingId);
  if (!exists) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, listing_id, created_at) VALUES (?, ?, ?)').run(
    req.auth.userId,
    listingId,
    new Date().toISOString()
  );
  res.json({ ok: true });
});

app.delete('/api/favorites/:listingId', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.status(403).json({ error: 'Sign in required' });
    return;
  }
  const listingId = Number(req.params.listingId);
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND listing_id = ?').run(req.auth.userId, listingId);
  res.json({ ok: true });
});

// ==================== MESSAGES & NOTIFICATIONS ====================

app.get('/api/messages', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.json({ messages: [] });
    return;
  }
  const rows = db
    .prepare(
      `SELECT m.*, l.title as listing_title, l.price_uzs as listing_price,
              su.name as sender_name, ru.name as receiver_name
       FROM messages m
       JOIN listings l ON m.listing_id = l.id
       JOIN users su ON m.sender_id = su.id
       JOIN users ru ON m.receiver_id = ru.id
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.created_at DESC`
    )
    .all(req.auth.userId, req.auth.userId);
  res.json({ messages: rows });
});

app.post('/api/messages', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.status(403).json({ error: 'Sign in to contact the seller' });
    return;
  }
  const listingId = Number(req.body?.listingId);
  const body = String(req.body?.body || '').trim();
  if (!Number.isInteger(listingId) || body.length < 2 || body.length > 1000) {
    res.status(400).json({ error: 'Please write a valid message (2-1000 characters)' });
    return;
  }

  const listing = db.prepare('SELECT id, seller_id, title FROM listings WHERE id = ?').get(listingId) as
    | { id: number; seller_id: number; title: string }
    | undefined;
  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }

  const receiverId =
    req.body?.receiverId && Number(req.body.receiverId) !== req.auth.userId
      ? Number(req.body.receiverId)
      : listing.seller_id;

  if (receiverId === req.auth.userId) {
    res.status(400).json({ error: 'Cannot send a message to yourself' });
    return;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO messages (listing_id, sender_id, receiver_id, body, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    )
    .run(listingId, req.auth.userId, receiverId, body, now);

  db.prepare(
    `INSERT INTO notifications (user_id, type, title_uz, title_ru, body_uz, body_ru, is_read, created_at)
     VALUES (?, 'new_message', ?, ?, ?, ?, 0, ?)`
  ).run(
    receiverId,
    "Yangi xabar keldi",
    'Новое сообщение',
    `"${listing.title}" e'loni bo'yicha yangi xabar: ${body.slice(0, 80)}`,
    `Новое сообщение по объявлению "${listing.title}": ${body.slice(0, 80)}`,
    now
  );

  const message = db
    .prepare(
      `SELECT m.*, l.title as listing_title, su.name as sender_name, ru.name as receiver_name
       FROM messages m
       JOIN listings l ON m.listing_id = l.id
       JOIN users su ON m.sender_id = su.id
       JOIN users ru ON m.receiver_id = ru.id
       WHERE m.id = ?`
    )
    .get(Number(result.lastInsertRowid));

  res.status(201).json({ message });
});

app.get('/api/notifications', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.json({ notifications: [] });
    return;
  }
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.auth.userId);
  res.json({ notifications: rows });
});

app.patch('/api/notifications/read', authenticateToken, (req: AuthedRequest, res: Response) => {
  if (!req.auth?.userId) {
    res.json({ ok: true });
    return;
  }
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.auth.userId);
  res.json({ ok: true });
});

// ==================== ADMIN AUTH & DASHBOARD ====================

app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    res.json({ configured: true, envControlled: true });
    return;
  }
  const row = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  res.json({ configured: Boolean(row?.value), envControlled: false });
});

app.post('/api/admin/claim', (req: Request, res: Response) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    res.status(409).json({ error: 'Admin passcode is managed by environment configuration' });
    return;
  }
  const passcode = String(req.body?.passcode || '');
  if (passcode.length < 8 || passcode.length > 128) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters' });
    return;
  }
  const hash = bcrypt.hashSync(passcode, 10);
  const insertResult = db
    .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('admin_passcode_hash', ?)")
    .run(hash);
  if (insertResult.changes === 0) {
    res.status(409).json({ error: 'Admin access has already been claimed. Please sign in.' });
    return;
  }
  const token = signToken({ sub: 'admin', role: 'admin' });
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const passcode = String(req.body?.passcode || '');
  if (!passcode) {
    res.status(400).json({ error: 'Passcode is required' });
    return;
  }
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    if (!timingSafeStringMatch(passcode, envPass)) {
      res.status(401).json({ error: 'Invalid admin passcode' });
      return;
    }
    const token = signToken({ sub: 'admin', role: 'admin' });
    res.json({ token });
    return;
  }
  const row = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  if (!row || !bcrypt.compareSync(passcode, row.value)) {
    res.status(401).json({ error: 'Invalid admin password' });
    return;
  }
  const token = signToken({ sub: 'admin', role: 'admin' });
  res.json({ token });
});

app.get('/api/admin/overview', authenticateToken, requireAdmin, (_req: AuthedRequest, res: Response) => {
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) as total_listings,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_listings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_listings,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_listings,
        SUM(CASE WHEN is_premium = 1 THEN 1 ELSE 0 END) as premium_listings,
        SUM(views_count) as total_views
       FROM listings`
    )
    .get();
  const userCounts = db
    .prepare(
      `SELECT
        COUNT(*) as total_users,
        SUM(CASE WHEN verified = 1 THEN 1 ELSE 0 END) as verified_users,
        SUM(CASE WHEN account_type = 'dealer' THEN 1 ELSE 0 END) as dealers
       FROM users`
    )
    .get();
  const byCategory = db
    .prepare(
      `SELECT c.slug, c.name_uz, c.name_ru, COUNT(l.id) as count
       FROM vehicle_categories c
       LEFT JOIN listings l ON l.category_id = c.id
       GROUP BY c.id
       ORDER BY count DESC, c.sort_order ASC`
    )
    .all();
  const byRegion = db
    .prepare('SELECT region, COUNT(*) as count FROM listings GROUP BY region ORDER BY count DESC')
    .all();
  const byBrand = db
    .prepare('SELECT brand, COUNT(*) as count, ROUND(AVG(price_uzs)) as avg_price FROM listings GROUP BY brand ORDER BY count DESC')
    .all();

  res.json({ stats: counts, userStats: userCounts, byCategory, byRegion, byBrand });
});

app.get('/api/admin/listings', authenticateToken, requireAdmin, (_req: AuthedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT l.*, c.name_uz as category_name_uz, c.name_ru as category_name_ru,
              u.name as seller_name, u.email as seller_email, u.phone as seller_phone, u.verified as seller_verified
       FROM listings l
       JOIN users u ON l.seller_id = u.id
       LEFT JOIN vehicle_categories c ON l.category_id = c.id
       ORDER BY CASE WHEN l.status = 'pending' THEN 0 ELSE 1 END, l.created_at DESC`
    )
    .all() as Record<string, unknown>[];
  res.json({ listings: rows.map(mapListingRow) });
});

app.patch('/api/admin/listings/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as
    | { id: number; seller_id: number; title: string; status: string; is_premium: number; is_recommended: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }

  const { status, is_premium, is_recommended } = req.body ?? {};
  const nextStatus = ['pending', 'approved', 'rejected', 'sold'].includes(String(status))
    ? String(status)
    : existing.status;
  const nextPremium = typeof is_premium === 'boolean' ? (is_premium ? 1 : 0) : existing.is_premium;
  const nextRecommended =
    typeof is_recommended === 'boolean' ? (is_recommended ? 1 : 0) : existing.is_recommended;
  const now = new Date().toISOString();

  db.prepare('UPDATE listings SET status = ?, is_premium = ?, is_recommended = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    nextPremium,
    nextRecommended,
    now,
    id
  );

  if (nextStatus !== existing.status && (nextStatus === 'approved' || nextStatus === 'rejected')) {
    db.prepare(
      `INSERT INTO notifications (user_id, type, title_uz, title_ru, body_uz, body_ru, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(
      existing.seller_id,
      nextStatus === 'approved' ? 'listing_approved' : 'listing_rejected',
      nextStatus === 'approved' ? "E'loningiz tasdiqlandi" : "E'lon rad etildi",
      nextStatus === 'approved' ? 'Объявление одобрено' : 'Объявление отклонено',
      nextStatus === 'approved'
        ? `"${existing.title}" e'loni HAOavto katalogida chop etildi.`
        : `"${existing.title}" e'loni moderatsiya talablariga mos kelmadi.`,
      nextStatus === 'approved'
        ? `Объявление "${existing.title}" опубликовано в каталоге HAOavto.`
        : `Объявление "${existing.title}" не прошло проверку модерации.`,
      now
    );
  }

  if (nextPremium === 1 && existing.is_premium === 0) {
    db.prepare(
      `INSERT INTO notifications (user_id, type, title_uz, title_ru, body_uz, body_ru, is_read, created_at)
       VALUES (?, 'premium_activated', ?, ?, ?, ?, 0, ?)`
    ).run(
      existing.seller_id,
      'Premium maqom faollashtirildi',
      'Премиум-статус активирован',
      `"${existing.title}" endi bosh sahifada Premium bo'limida ko'rsatiladi.`,
      `Объявление "${existing.title}" теперь отображается в разделе Премиум.`,
      now
    );
  }

  const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as Record<string, unknown>;
  broadcastListingEvent('updated', id);
  res.json({ listing: mapListingRow(updated) });
});

app.get('/api/admin/users', authenticateToken, requireAdmin, (_req: AuthedRequest, res: Response) => {
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.account_type, u.region, u.verified, u.banned, u.created_at,
              COUNT(l.id) as listing_count
       FROM users u
       LEFT JOIN listings l ON l.seller_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all();
  res.json({ users });
});

app.patch('/api/admin/users/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const user = db.prepare('SELECT id, verified, banned FROM users WHERE id = ?').get(id) as
    | { id: number; verified: number; banned: number }
    | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const verified = typeof req.body?.verified === 'boolean' ? (req.body.verified ? 1 : 0) : user.verified;
  const banned = typeof req.body?.banned === 'boolean' ? (req.body.banned ? 1 : 0) : user.banned;
  db.prepare('UPDATE users SET verified = ?, banned = ? WHERE id = ?').run(verified, banned, id);
  res.json({ ok: true, verified, banned });
});

// ==================== ADMIN CATEGORY, BRAND, MODEL & SPEC CRUD ====================

app.post('/api/admin/categories', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const nameUz = String(req.body?.name_uz || '').trim();
  const nameRu = String(req.body?.name_ru || nameUz).trim();
  const icon = String(req.body?.icon || 'car').trim();
  const rawSlug = String(req.body?.slug || nameUz)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const slug = rawSlug || `cat_${Date.now()}`;

  if (nameUz.length < 2) {
    res.status(400).json({ error: 'Category name is required' });
    return;
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM vehicle_categories').get() as { m: number };
  try {
    const result = db
      .prepare('INSERT INTO vehicle_categories (slug, name_uz, name_ru, icon, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)')
      .run(slug, nameUz, nameRu, icon, maxOrder.m + 1);
    res.status(201).json({ id: Number(result.lastInsertRowid), slug, name_uz: nameUz, name_ru: nameRu, icon });
  } catch {
    res.status(409).json({ error: 'Category slug already exists' });
  }
});

app.patch('/api/admin/categories/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM vehicle_categories WHERE id = ?').get(id) as
    | { id: number; slug: string; name_uz: string; name_ru: string; icon: string; sort_order: number; is_active: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const nameUz = typeof req.body?.name_uz === 'string' && req.body.name_uz.trim() ? req.body.name_uz.trim() : existing.name_uz;
  const nameRu = typeof req.body?.name_ru === 'string' && req.body.name_ru.trim() ? req.body.name_ru.trim() : existing.name_ru;
  const icon = typeof req.body?.icon === 'string' && req.body.icon.trim() ? req.body.icon.trim() : existing.icon;
  const isActive = typeof req.body?.is_active === 'boolean' ? (req.body.is_active ? 1 : 0) : existing.is_active;

  db.prepare('UPDATE vehicle_categories SET name_uz = ?, name_ru = ?, icon = ?, is_active = ? WHERE id = ?').run(
    nameUz,
    nameRu,
    icon,
    isActive,
    id
  );
  res.json({ id, slug: existing.slug, name_uz: nameUz, name_ru: nameRu, icon, is_active: isActive });
});

app.delete('/api/admin/categories/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const catCount = db.prepare('SELECT COUNT(*) as cnt FROM vehicle_categories').get() as { cnt: number };
  if (catCount.cnt <= 1) {
    res.status(400).json({ error: 'Cannot delete the last remaining category' });
    return;
  }
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM listings WHERE category_id = ?').run(id);
    db.prepare('DELETE FROM vehicle_categories WHERE id = ?').run(id);
  });
  tx();
  broadcastListingEvent('deleted');
  res.json({ ok: true });
});

app.post('/api/admin/brands', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const categoryId = Number(req.body?.categoryId || 1);
  const name = String(req.body?.name || '').trim();
  const country = String(req.body?.country || 'International').trim();
  const popular = req.body?.popular ? 1 : 0;

  if (!Number.isInteger(categoryId) || name.length < 2 || name.length > 50) {
    res.status(400).json({ error: 'Valid category and brand name are required' });
    return;
  }
  try {
    const result = db
      .prepare('INSERT INTO brands (category_id, name, country, popular) VALUES (?, ?, ?, ?)')
      .run(categoryId, name, country, popular);
    res.status(201).json({ id: Number(result.lastInsertRowid), category_id: categoryId, name, country, popular });
  } catch {
    res.status(409).json({ error: 'Brand already exists in this category' });
  }
});

app.patch('/api/admin/brands/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, category_id, name, country, popular FROM brands WHERE id = ?').get(id) as
    | { id: number; category_id: number; name: string; country: string; popular: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Brand not found' });
    return;
  }
  const categoryId =
    req.body?.categoryId !== undefined && Number.isInteger(Number(req.body.categoryId))
      ? Number(req.body.categoryId)
      : existing.category_id;
  const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : existing.name;
  const country =
    typeof req.body?.country === 'string' && req.body.country.trim() ? req.body.country.trim() : existing.country;
  const popular = typeof req.body?.popular === 'boolean' ? (req.body.popular ? 1 : 0) : existing.popular;
  if (name.length < 2 || name.length > 50) {
    res.status(400).json({ error: 'Invalid brand name' });
    return;
  }
  try {
    const tx = db.transaction(() => {
      db.prepare('UPDATE brands SET category_id = ?, name = ?, country = ?, popular = ? WHERE id = ?').run(
        categoryId,
        name,
        country,
        popular,
        id
      );
      if (name !== existing.name || categoryId !== existing.category_id) {
        db.prepare('UPDATE listings SET brand = ? WHERE brand_id = ? OR (category_id = ? AND brand = ?)').run(
          name,
          id,
          existing.category_id,
          existing.name
        );
      }
    });
    tx();
    broadcastListingEvent('updated');
    res.json({ id, category_id: categoryId, name, country, popular });
  } catch {
    res.status(409).json({ error: 'Brand name already exists in this category' });
  }
});

app.delete('/api/admin/brands/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM brands WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/models', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const brandId = Number(req.body?.brandId);
  const name = String(req.body?.name || '').trim();
  const bodyType = String(req.body?.bodyType || 'standard').trim();
  if (!Number.isInteger(brandId) || name.length < 1) {
    res.status(400).json({ error: 'Brand and model name are required' });
    return;
  }
  try {
    const result = db
      .prepare('INSERT INTO models (brand_id, name, body_type) VALUES (?, ?, ?)')
      .run(brandId, name, bodyType);
    res.status(201).json({ id: Number(result.lastInsertRowid), brand_id: brandId, name, body_type: bodyType });
  } catch {
    res.status(409).json({ error: 'Model already exists for this brand' });
  }
});

app.patch('/api/admin/models/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare(
      `SELECT m.id, m.brand_id, m.name, m.body_type, b.name as brand_name, b.category_id
       FROM models m
       JOIN brands b ON m.brand_id = b.id
       WHERE m.id = ?`
    )
    .get(id) as
    | { id: number; brand_id: number; name: string; body_type: string; brand_name: string; category_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Model not found' });
    return;
  }
  const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : existing.name;
  const bodyType =
    typeof req.body?.bodyType === 'string' && req.body.bodyType.trim() ? req.body.bodyType.trim() : existing.body_type;
  const nextBrandId =
    req.body?.brandId !== undefined && Number.isInteger(Number(req.body.brandId))
      ? Number(req.body.brandId)
      : existing.brand_id;

  const targetBrand = db.prepare('SELECT id, name, category_id FROM brands WHERE id = ?').get(nextBrandId) as
    | { id: number; name: string; category_id: number }
    | undefined;
  if (!targetBrand) {
    res.status(400).json({ error: 'Target brand not found' });
    return;
  }

  try {
    const tx = db.transaction(() => {
      db.prepare('UPDATE models SET brand_id = ?, name = ?, body_type = ? WHERE id = ?').run(
        nextBrandId,
        name,
        bodyType,
        id
      );
      if (name !== existing.name || targetBrand.name !== existing.brand_name) {
        db.prepare(
          'UPDATE listings SET brand = ?, model = ? WHERE model_id = ? OR (category_id = ? AND brand = ? AND model = ?)'
        ).run(targetBrand.name, name, id, existing.category_id, existing.brand_name, existing.name);
      }
    });
    tx();
    broadcastListingEvent('updated');
    res.json({ id, brand_id: nextBrandId, name, body_type: bodyType });
  } catch {
    res.status(409).json({ error: 'Model already exists for this brand' });
  }
});

app.delete('/api/admin/models/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM models WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/specifications', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const categoryId = Number(req.body?.categoryId);
  const labelUz = String(req.body?.label_uz || '').trim();
  const labelRu = String(req.body?.label_ru || labelUz).trim();
  const fieldType = ['number', 'text', 'select'].includes(String(req.body?.field_type))
    ? String(req.body?.field_type)
    : 'text';
  const unitUz = String(req.body?.unit_uz || '').trim();
  const unitRu = String(req.body?.unit_ru || unitUz).trim();
  const isRequired = req.body?.is_required ? 1 : 0;
  const isFilterable = req.body?.is_filterable === false ? 0 : 1;

  const rawKey = String(req.body?.field_key || labelUz)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const fieldKey = /^[a-z][a-z0-9_]*$/.test(rawKey) ? rawKey.slice(0, 40) : `spec_${Date.now()}`;

  const rawOptions = Array.isArray(req.body?.options) ? (req.body.options as unknown[]) : [];
  const options: SpecOption[] = rawOptions
    .filter((o: unknown): o is SpecOption => Boolean(o && typeof o === 'object'))
    .map((o: SpecOption) => ({
      value: String(o.value || o.label_uz || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
      label_uz: String(o.label_uz || o.value || '').trim(),
      label_ru: String(o.label_ru || o.label_uz || o.value || '').trim(),
    }))
    .filter((o: SpecOption) => Boolean(o.value && o.label_uz));

  if (!Number.isInteger(categoryId) || labelUz.length < 2) {
    res.status(400).json({ error: 'Category and specification label are required' });
    return;
  }

  const maxOrder = db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM category_specifications WHERE category_id = ?')
    .get(categoryId) as { m: number };

  try {
    const result = db
      .prepare(
        `INSERT INTO category_specifications (
          category_id, field_key, label_uz, label_ru, field_type, unit_uz, unit_ru, options_json, is_required, is_filterable, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        categoryId,
        fieldKey,
        labelUz,
        labelRu,
        fieldType,
        unitUz,
        unitRu,
        JSON.stringify(options),
        isRequired,
        isFilterable,
        maxOrder.m + 1
      );
    res.status(201).json({
      id: Number(result.lastInsertRowid),
      category_id: categoryId,
      field_key: fieldKey,
      label_uz: labelUz,
      label_ru: labelRu,
      field_type: fieldType,
      unit_uz: unitUz,
      unit_ru: unitRu,
      options,
      is_required: isRequired,
      is_filterable: isFilterable,
    });
  } catch {
    res.status(409).json({ error: 'Specification key already exists for this category' });
  }
});

app.patch('/api/admin/specifications/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM category_specifications WHERE id = ?').get(id) as SpecRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Specification not found' });
    return;
  }

  const labelUz = typeof req.body?.label_uz === 'string' && req.body.label_uz.trim() ? req.body.label_uz.trim() : existing.label_uz;
  const labelRu = typeof req.body?.label_ru === 'string' && req.body.label_ru.trim() ? req.body.label_ru.trim() : existing.label_ru;
  const fieldType = ['number', 'text', 'select'].includes(String(req.body?.field_type))
    ? String(req.body.field_type)
    : existing.field_type;
  const unitUz = typeof req.body?.unit_uz === 'string' ? req.body.unit_uz.trim() : existing.unit_uz;
  const unitRu = typeof req.body?.unit_ru === 'string' ? req.body.unit_ru.trim() : existing.unit_ru;
  const isRequired = typeof req.body?.is_required === 'boolean' ? (req.body.is_required ? 1 : 0) : existing.is_required;
  const isFilterable =
    typeof req.body?.is_filterable === 'boolean' ? (req.body.is_filterable ? 1 : 0) : existing.is_filterable;

  let optionsJson = existing.options_json;
  if (Array.isArray(req.body?.options)) {
    const cleanOpts: SpecOption[] = (req.body.options as unknown[])
      .filter((o: unknown): o is SpecOption => Boolean(o && typeof o === 'object'))
      .map((o: SpecOption) => ({
        value: String(o.value || o.label_uz || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
        label_uz: String(o.label_uz || o.value || '').trim(),
        label_ru: String(o.label_ru || o.label_uz || o.value || '').trim(),
      }))
      .filter((o: SpecOption) => Boolean(o.value && o.label_uz));
    optionsJson = JSON.stringify(cleanOpts);
  }

  db.prepare(
    `UPDATE category_specifications
     SET label_uz = ?, label_ru = ?, field_type = ?, unit_uz = ?, unit_ru = ?, options_json = ?, is_required = ?, is_filterable = ?
     WHERE id = ?`
  ).run(labelUz, labelRu, fieldType, unitUz, unitRu, optionsJson, isRequired, isFilterable, id);

  res.json({ ok: true });
});

app.delete('/api/admin/specifications/:id', authenticateToken, requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM category_specifications WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the maximum allowed size'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'Maximum 8 photos can be uploaded at once'
          : err.message;
    if (!res.headersSent) {
      res.status(400).json({ error: msg });
    }
    return;
  }
  console.error('API Error:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== VITE / PRODUCTION STATIC SERVER ====================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HAOavto server listening on http://localhost:${PORT}`);
  });
}

startServer();
