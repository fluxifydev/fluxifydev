import fs from "fs/promises";
import { headers } from "next/headers";
import os from "os";
import path from "path";
import { CMS_SEED } from "./cms-seed";
import type { CmsDatabase } from "./cms-types";
import {
  readFullFirestoreData,
  readPublicFirestoreData,
  syncDiffToFirestore,
} from "./firestore-rest";

const BUNDLED_DB_PATH = path.join(process.cwd(), "data", "cms-db.json");
const TMP_DB_PATH = path.join(os.tmpdir(), "fluxifydev-cms-db.json");
const IS_READONLY_FS = Boolean(process.env.VERCEL);

let writeQueue: Promise<unknown> = Promise.resolve();

async function getReadableDbPath(): Promise<string | null> {
  const candidates = IS_READONLY_FS
    ? [TMP_DB_PATH, BUNDLED_DB_PATH]
    : [BUNDLED_DB_PATH, TMP_DB_PATH];
  for (const p of candidates) {
    try {
      await fs.access(p);
      return p;
    } catch {
      // try next location
    }
  }
  return null;
}

async function getOptionalRequestToken(explicitToken?: string): Promise<string | undefined> {
  if (explicitToken) return explicitToken;
  try {
    const hdrs = await headers();
    const auth = hdrs.get("authorization") || hdrs.get("Authorization");
    if (auth && /^Bearer\s+/i.test(auth)) {
      return auth.replace(/^Bearer\s+/i, "").trim() || undefined;
    }
  } catch {
    // Outside an HTTP request context
  }
  return undefined;
}

export async function getRequestActorHeaders(): Promise<{
  email?: string;
  name?: string;
}> {
  try {
    const hdrs = await headers();
    const email = hdrs.get("x-admin-email")?.trim() || undefined;
    const name = hdrs.get("x-admin-name")?.trim() || undefined;
    return { email, name };
  } catch {
    return {};
  }
}

export function resolveAdminActor(
  db: CmsDatabase,
  actorHeaders?: { email?: string; name?: string },
  fallback = "Admin"
): string {
  if (actorHeaders?.email) {
    const found = db.admins.find(
      (a) => a.email.toLowerCase() === actorHeaders.email!.toLowerCase()
    );
    if (found?.name?.trim()) return found.name.trim();
  }
  if (actorHeaders?.name?.trim()) {
    return actorHeaders.name.trim();
  }
  if (actorHeaders?.email) {
    return actorHeaders.email.split("@")[0] || fallback;
  }
  return fallback;
}

function normalizeDbShape(parsed: Partial<CmsDatabase>): CmsDatabase {
  return {
    ...CMS_SEED,
    ...parsed,
    content: { ...CMS_SEED.content, ...(parsed.content || {}) },
    settings: { ...CMS_SEED.settings, ...(parsed.settings || {}) },
    visitorAnalytics: {
      ...CMS_SEED.visitorAnalytics,
      ...(parsed.visitorAnalytics || {}),
      knownVisitorIds: Array.isArray(parsed.visitorAnalytics?.knownVisitorIds)
        ? parsed.visitorAnalytics.knownVisitorIds
        : [],
      monthly: Array.isArray(parsed.visitorAnalytics?.monthly)
        ? parsed.visitorAnalytics.monthly
        : [],
      pageCounts: parsed.visitorAnalytics?.pageCounts || {},
    },
  };
}

export async function readLocalCmsDb(): Promise<CmsDatabase> {
  const foundPath = await getReadableDbPath();
  if (!foundPath) {
    await writeLocalCmsDb(structuredClone(CMS_SEED)).catch(() => undefined);
    return structuredClone(CMS_SEED);
  }
  try {
    const raw = await fs.readFile(foundPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    return normalizeDbShape(parsed);
  } catch {
    return structuredClone(CMS_SEED);
  }
}

export async function writeLocalCmsDb(db: CmsDatabase): Promise<void> {
  const targetPath = IS_READONLY_FS ? TMP_DB_PATH : BUNDLED_DB_PATH;
  const serialized = JSON.stringify(db, null, 2);
  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.tmp`;
    await fs.writeFile(tmpPath, serialized, "utf8");
    await fs.rename(tmpPath, targetPath);
  } catch {
    if (targetPath !== TMP_DB_PATH) {
      await fs.mkdir(path.dirname(TMP_DB_PATH), { recursive: true }).catch(() => undefined);
      await fs.writeFile(TMP_DB_PATH, serialized, "utf8").catch(() => undefined);
    }
  }
}

export async function readCmsDb(explicitToken?: string): Promise<CmsDatabase> {
  const localDb = await readLocalCmsDb();
  const idToken = await getOptionalRequestToken(explicitToken);

  try {
    const remote = idToken
      ? await readFullFirestoreData(idToken)
      : await readPublicFirestoreData();

    if (remote.seeded) {
      const merged = normalizeDbShape({
        ...localDb,
        ...remote.data,
        content: { ...localDb.content, ...(remote.data.content || {}) },
        settings: { ...localDb.settings, ...(remote.data.settings || {}) },
        visitorAnalytics: remote.data.visitorAnalytics
          ? {
              ...localDb.visitorAnalytics,
              ...remote.data.visitorAnalytics,
            }
          : localDb.visitorAnalytics,
      });
      return merged;
    }
  } catch {
    // Fallback cleanly to local snapshot when offline/unreachable
  }

  return localDb;
}

export async function updateCmsDb<T>(
  mutator: (db: CmsDatabase) => T | Promise<T>,
  explicitToken?: string
): Promise<{ db: CmsDatabase; result: T }> {
  const idToken = await getOptionalRequestToken(explicitToken);
  const op = writeQueue.then(async () => {
    const db = await readCmsDb(idToken);
    const before = structuredClone(db);
    const result = await mutator(db);
    await writeLocalCmsDb(db);
    await syncDiffToFirestore(before, db, idToken).catch(() => undefined);
    return { db, result };
  });
  writeQueue = op.catch(() => undefined);
  return op;
}

export function formatTimestampIST(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hh = lookup.hour === "24" ? "00" : lookup.hour;
  return `${lookup.year}-${lookup.month}-${lookup.day} ${hh}:${lookup.minute} IST`;
}

export function formatNowTimestamp(): string {
  return formatTimestampIST(new Date());
}

export function formatShortDate(): string {
  return new Date().toLocaleDateString("en-US", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function appendLog(
  db: CmsDatabase,
  admin: string,
  action: string,
  entity: string
): void {
  db.logs.unshift({
    id: Date.now(),
    time: formatNowTimestamp(),
    admin,
    action,
    entity,
    ip: "127.0.0.1",
  });
  if (db.logs.length > 50) {
    db.logs = db.logs.slice(0, 50);
  }
}
