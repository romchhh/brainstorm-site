import fs from 'fs';
import path from 'path';
import type BetterSqlite3 from 'better-sqlite3';
import { SEED_BIRD_SPECIES, SEED_SCHOOLS, SEED_WATER_PARAMS } from './seed';
import type {
  BirdObservation,
  BirdSpecies,
  EcoAuthToken,
  EcoAuthTokenType,
  EcoSchool,
  EcoUser,
  WaterParam,
  WaterSample,
} from './types';

// demo seed is applied lazily after schema to avoid circular imports at module init
let demoSeeded = false;

const DATA_DIR = process.env.CMS_DATA_DIR || path.join(process.cwd(), 'cms-data');
const SQLITE_FILE = path.join(DATA_DIR, 'brainstorm.sqlite');

type SqliteDatabase = BetterSqlite3.Database;

declare global {
  // eslint-disable-next-line no-var
  var __brainstormEcoReady: boolean | undefined;
}

function loadSqlite(): typeof BetterSqlite3 {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('better-sqlite3') as typeof BetterSqlite3;
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function isBuildPhase() {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

export function ecoUid(prefix = 'eco') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getRawDb(): SqliteDatabase {
  if (isBuildPhase()) {
    throw new Error('SQLite disabled during production build');
  }
  ensureDir();
  const Database = loadSqlite();
  // Reuse CMS connection if present
  const existing = (globalThis as { __brainstormSqlite?: SqliteDatabase }).__brainstormSqlite;
  if (existing) return existing;
  const db = new Database(SQLITE_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  (globalThis as { __brainstormSqlite?: SqliteDatabase }).__brainstormSqlite = db;
  return db;
}

function ensureEcoSchema(db: SqliteDatabase) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS eco_schools (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS eco_users (
      id TEXT PRIMARY KEY,
      google_id TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_eco_users_email ON eco_users(email);
    CREATE TABLE IF NOT EXISTS eco_bird_species (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS eco_bird_observations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      species_id TEXT NOT NULL,
      observed_at TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_eco_birds_user ON eco_bird_observations(user_id);
    CREATE INDEX IF NOT EXISTS idx_eco_birds_date ON eco_bird_observations(observed_at);
    CREATE TABLE IF NOT EXISTS eco_water_params (
      id TEXT PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS eco_water_samples (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      sampled_at TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_eco_water_user ON eco_water_samples(user_id);
    CREATE INDEX IF NOT EXISTS idx_eco_water_date ON eco_water_samples(sampled_at);
    CREATE TABLE IF NOT EXISTS eco_auth_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_eco_auth_tokens_hash ON eco_auth_tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_eco_auth_tokens_user ON eco_auth_tokens(user_id);
  `);

  if (globalThis.__brainstormEcoReady) return;

  const schoolCount = (db.prepare('SELECT COUNT(*) AS c FROM eco_schools').get() as { c: number }).c;
  if (schoolCount === 0) {
    const now = new Date().toISOString();
    const insert = db.prepare('INSERT INTO eco_schools (id, data, updated_at) VALUES (?, ?, ?)');
    for (const school of SEED_SCHOOLS) {
      insert.run(school.id, JSON.stringify(school), now);
    }
  }

  const speciesCount = (db.prepare('SELECT COUNT(*) AS c FROM eco_bird_species').get() as { c: number }).c;
  const now = new Date().toISOString();
  if (speciesCount === 0) {
    const insert = db.prepare('INSERT INTO eco_bird_species (id, data, updated_at) VALUES (?, ?, ?)');
    for (const species of SEED_BIRD_SPECIES) {
      insert.run(species.id, JSON.stringify(species), now);
    }
  } else {
    // Soft-migrate seed fields (photo etc.) onto existing catalog rows
    const upsert = db.prepare(
      `INSERT INTO eco_bird_species (id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    );
    const read = db.prepare('SELECT data FROM eco_bird_species WHERE id = ?');
    for (const species of SEED_BIRD_SPECIES) {
      const row = read.get(species.id) as { data: string } | undefined;
      const existing = row ? (JSON.parse(row.data) as BirdSpecies) : null;
      if (
        !existing ||
        existing.photo !== species.photo ||
        existing.descriptionUk !== species.descriptionUk ||
        existing.rangeUk !== species.rangeUk
      ) {
        upsert.run(species.id, JSON.stringify({ ...(existing || {}), ...species }), now);
      }
    }
  }

  const paramCount = (db.prepare('SELECT COUNT(*) AS c FROM eco_water_params').get() as { c: number }).c;
  if (paramCount === 0) {
    const now = new Date().toISOString();
    const insert = db.prepare('INSERT INTO eco_water_params (id, key, data, updated_at) VALUES (?, ?, ?, ?)');
    for (const param of SEED_WATER_PARAMS) {
      insert.run(param.id, param.key, JSON.stringify(param), now);
    }
  }

  globalThis.__brainstormEcoReady = true;
}

export function getEcoDb() {
  const db = getRawDb();
  ensureEcoSchema(db);
  if (!demoSeeded && !isBuildPhase()) {
    demoSeeded = true;
    try {
      // Lazy require keeps schema creation first
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('./demoSeed').ensureEcoDemoData();
    } catch {
      // ignore during cold edge cases
    }
  }
  return db;
}

function parseRow<T>(data: string): T {
  return JSON.parse(data) as T;
}

function normalizeUser(user: EcoUser): EcoUser {
  return {
    ...user,
    image: user.image || '',
    passwordHash: user.passwordHash || '',
    emailVerified: user.emailVerified ?? Boolean(user.googleId && !user.googleId.startsWith('local_')),
  };
}

export function listSchools(): EcoSchool[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_schools ORDER BY id')
    .all()
    .map((row) => parseRow<EcoSchool>((row as { data: string }).data));
}

export function getSchool(id: string): EcoSchool | undefined {
  return listSchools().find((s) => s.id === id);
}

function withSpeciesPhoto(species: BirdSpecies): BirdSpecies {
  const seed = SEED_BIRD_SPECIES.find((item) => item.id === species.id);
  return {
    ...species,
    photo: species.photo || seed?.photo || '',
    descriptionUk: species.descriptionUk || seed?.descriptionUk || '',
    rangeUk: species.rangeUk || seed?.rangeUk || '',
  };
}

export function listSpecies(locale: 'uk' | 'en' = 'uk'): BirdSpecies[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_bird_species')
    .all()
    .map((row) => withSpeciesPhoto(parseRow<BirdSpecies>((row as { data: string }).data)))
    .filter((s) => s.published)
    .sort((a, b) => (locale === 'en' ? a.nameEn : a.nameUk).localeCompare(locale === 'en' ? b.nameEn : b.nameUk, locale));
}

export function getSpecies(id: string): BirdSpecies | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_bird_species WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? withSpeciesPhoto(parseRow<BirdSpecies>(row.data)) : undefined;
}

export function listWaterParams(): WaterParam[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_water_params')
    .all()
    .map((row) => parseRow<WaterParam>((row as { data: string }).data))
    .filter((p) => p.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function upsertWaterParam(param: WaterParam) {
  const db = getEcoDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO eco_water_params (id, key, data, updated_at) VALUES (@id, @key, @data, @updated_at)
     ON CONFLICT(id) DO UPDATE SET key = excluded.key, data = excluded.data, updated_at = excluded.updated_at`,
  ).run({ id: param.id, key: param.key, data: JSON.stringify(param), updated_at: now });
}

export function findUserByGoogleId(googleId: string): EcoUser | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_users WHERE google_id = ?').get(googleId) as { data: string } | undefined;
  return row ? normalizeUser(parseRow<EcoUser>(row.data)) : undefined;
}

export function findUserById(id: string): EcoUser | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_users WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? normalizeUser(parseRow<EcoUser>(row.data)) : undefined;
}

export function findUserByEmail(email: string): EcoUser | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_users WHERE email = ?').get(email.toLowerCase()) as
    | { data: string }
    | undefined;
  return row ? normalizeUser(parseRow<EcoUser>(row.data)) : undefined;
}

export function upsertEcoUser(user: EcoUser) {
  const db = getEcoDb();
  const normalized = normalizeUser(user);
  db.prepare(
    `INSERT INTO eco_users (id, google_id, email, data, updated_at)
     VALUES (@id, @google_id, @email, @data, @updated_at)
     ON CONFLICT(id) DO UPDATE SET
       google_id = excluded.google_id,
       email = excluded.email,
       data = excluded.data,
       updated_at = excluded.updated_at`,
  ).run({
    id: normalized.id,
    google_id: normalized.googleId,
    email: normalized.email.toLowerCase(),
    data: JSON.stringify(normalized),
    updated_at: normalized.updatedAt,
  });
}

export function listUsers(): EcoUser[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_users')
    .all()
    .map((row) => normalizeUser(parseRow<EcoUser>((row as { data: string }).data)));
}

export function deleteBirdObservation(id: string) {
  const db = getEcoDb();
  db.prepare('DELETE FROM eco_bird_observations WHERE id = ?').run(id);
}

export function deleteWaterSample(id: string) {
  const db = getEcoDb();
  db.prepare('DELETE FROM eco_water_samples WHERE id = ?').run(id);
}

export function deleteWaterParam(id: string) {
  const db = getEcoDb();
  db.prepare('DELETE FROM eco_water_params WHERE id = ?').run(id);
}

/** Permanently removes a user and all their eco records / auth tokens. */
export function deleteEcoUser(id: string) {
  const db = getEcoDb();
  const run = db.transaction((userId: string) => {
    db.prepare('DELETE FROM eco_bird_observations WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM eco_water_samples WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM eco_auth_tokens WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM eco_users WHERE id = ?').run(userId);
  });
  run(id);
}

export function createAuthToken(userId: string, type: EcoAuthTokenType, tokenHash: string, expiresAt: string) {
  const db = getEcoDb();
  const token: EcoAuthToken = {
    id: ecoUid('tok'),
    userId,
    type,
    tokenHash,
    expiresAt,
    usedAt: null,
    createdAt: new Date().toISOString(),
  };
  // Invalidate older unused tokens of the same type for this user
  db.prepare(
    `UPDATE eco_auth_tokens SET used_at = @used_at
     WHERE user_id = @user_id AND type = @type AND used_at IS NULL`,
  ).run({ used_at: token.createdAt, user_id: userId, type });

  db.prepare(
    `INSERT INTO eco_auth_tokens (id, user_id, type, token_hash, expires_at, used_at, created_at)
     VALUES (@id, @user_id, @type, @token_hash, @expires_at, @used_at, @created_at)`,
  ).run({
    id: token.id,
    user_id: token.userId,
    type: token.type,
    token_hash: token.tokenHash,
    expires_at: token.expiresAt,
    used_at: null,
    created_at: token.createdAt,
  });
  return token;
}

export function findAuthToken(tokenHash: string, type: EcoAuthTokenType): EcoAuthToken | undefined {
  const db = getEcoDb();
  const row = db
    .prepare(
      `SELECT id, user_id, type, token_hash, expires_at, used_at, created_at
       FROM eco_auth_tokens WHERE token_hash = ? AND type = ? LIMIT 1`,
    )
    .get(tokenHash, type) as
    | {
        id: string;
        user_id: string;
        type: EcoAuthTokenType;
        token_hash: string;
        expires_at: string;
        used_at: string | null;
        created_at: string;
      }
    | undefined;
  if (!row) return undefined;
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    tokenHash: row.token_hash,
    expiresAt: row.expires_at,
    usedAt: row.used_at,
    createdAt: row.created_at,
  };
}

export function markAuthTokenUsed(id: string) {
  const db = getEcoDb();
  db.prepare(`UPDATE eco_auth_tokens SET used_at = ? WHERE id = ?`).run(new Date().toISOString(), id);
}

export function insertBirdObservation(item: BirdObservation) {
  const db = getEcoDb();
  db.prepare(
    `INSERT INTO eco_bird_observations (id, user_id, species_id, observed_at, data, created_at, updated_at)
     VALUES (@id, @user_id, @species_id, @observed_at, @data, @created_at, @updated_at)`,
  ).run({
    id: item.id,
    user_id: item.userId,
    species_id: item.speciesId,
    observed_at: item.observedAt,
    data: JSON.stringify(item),
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  });
}

export function updateBirdObservation(item: BirdObservation) {
  const db = getEcoDb();
  db.prepare(
    `UPDATE eco_bird_observations
     SET user_id = @user_id, species_id = @species_id, observed_at = @observed_at, data = @data, updated_at = @updated_at
     WHERE id = @id`,
  ).run({
    id: item.id,
    user_id: item.userId,
    species_id: item.speciesId,
    observed_at: item.observedAt,
    data: JSON.stringify(item),
    updated_at: item.updatedAt,
  });
}

export function getBirdObservation(id: string): BirdObservation | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_bird_observations WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? parseRow<BirdObservation>(row.data) : undefined;
}

export function listBirdObservations(): BirdObservation[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_bird_observations ORDER BY observed_at DESC')
    .all()
    .map((row) => parseRow<BirdObservation>((row as { data: string }).data));
}

export function insertWaterSample(item: WaterSample) {
  const db = getEcoDb();
  db.prepare(
    `INSERT INTO eco_water_samples (id, user_id, sampled_at, data, created_at, updated_at)
     VALUES (@id, @user_id, @sampled_at, @data, @created_at, @updated_at)`,
  ).run({
    id: item.id,
    user_id: item.userId,
    sampled_at: item.sampledAt,
    data: JSON.stringify(item),
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  });
}

export function updateWaterSample(item: WaterSample) {
  const db = getEcoDb();
  db.prepare(
    `UPDATE eco_water_samples
     SET user_id = @user_id, sampled_at = @sampled_at, data = @data, updated_at = @updated_at
     WHERE id = @id`,
  ).run({
    id: item.id,
    user_id: item.userId,
    sampled_at: item.sampledAt,
    data: JSON.stringify(item),
    updated_at: item.updatedAt,
  });
}

export function getWaterSample(id: string): WaterSample | undefined {
  const db = getEcoDb();
  const row = db.prepare('SELECT data FROM eco_water_samples WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? parseRow<WaterSample>(row.data) : undefined;
}

export function listWaterSamples(): WaterSample[] {
  const db = getEcoDb();
  return db
    .prepare('SELECT data FROM eco_water_samples ORDER BY sampled_at DESC')
    .all()
    .map((row) => parseRow<WaterSample>((row as { data: string }).data));
}
