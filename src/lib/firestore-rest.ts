import type {
  CmsActivityLog,
  CmsAdminUser,
  CmsDatabase,
  CmsFaq,
  CmsMediaItem,
  CmsMessage,
  CmsProject,
  CmsService,
  CmsTeamMember,
  CmsTechnology,
  CmsTestimonial,
  VisitorAnalytics,
  WebsiteContent,
  WebsiteSettings,
} from "./cms-types";
import { firebaseConfig } from "./firebase";

const FIRESTORE_BASE = firebaseConfig.projectId
  ? `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`
  : "";
const REQUEST_TIMEOUT_MS = 4000;

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

export function toFirestoreDocId(raw: string | number): string {
  return String(raw).replace(/[/#?]+/g, "_");
}

function encodeValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === "boolean") {
    return { booleanValue: val };
  }
  if (typeof val === "number") {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === "string") {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => encodeValue(item)) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function decodeValue(val: FirestoreValue): unknown {
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return val.stringValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map((item) => decodeValue(item));
  }
  if ("mapValue" in val) {
    return decodeFields(val.mapValue.fields || {});
  }
  return null;
}

function decodeFields(
  fields: Record<string, FirestoreValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v);
  }
  return out;
}

function encodeDocument(obj: Record<string, unknown>): {
  fields: Record<string, FirestoreValue>;
} {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = encodeValue(v);
    }
  }
  return { fields };
}

function buildHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  return headers;
}

export async function fsListCollection<T>(
  collection: string,
  idToken?: string
): Promise<{ items: T[]; ok: boolean }> {
  if (!FIRESTORE_BASE) return { items: [], ok: false };
  try {
    const items: T[] = [];
    let pageToken: string | undefined;

    do {
      const qs = new URLSearchParams({ pageSize: "300" });
      if (pageToken) qs.set("pageToken", pageToken);
      const res = await fetch(
        `${FIRESTORE_BASE}/${encodeURIComponent(collection)}?${qs.toString()}`,
        {
          headers: buildHeaders(idToken),
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );
      if (!res.ok) {
        return { items: [], ok: false };
      }
      const data = (await res.json()) as {
        documents?: FirestoreDocument[];
        nextPageToken?: string;
      };
      for (const doc of data.documents || []) {
        if (doc.fields) {
          items.push(decodeFields(doc.fields) as unknown as T);
        }
      }
      pageToken = data.nextPageToken;
    } while (pageToken);

    return { items, ok: true };
  } catch {
    return { items: [], ok: false };
  }
}

export async function fsGetDoc<T>(
  collection: string,
  docId: string,
  idToken?: string
): Promise<{ data: T | null; ok: boolean }> {
  if (!FIRESTORE_BASE) return { data: null, ok: false };
  try {
    const res = await fetch(
      `${FIRESTORE_BASE}/${encodeURIComponent(collection)}/${encodeURIComponent(
        toFirestoreDocId(docId)
      )}`,
      {
        headers: buildHeaders(idToken),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    if (res.status === 404) {
      return { data: null, ok: true };
    }
    if (!res.ok) {
      return { data: null, ok: false };
    }
    const doc = (await res.json()) as FirestoreDocument;
    if (!doc.fields) return { data: null, ok: true };
    return { data: decodeFields(doc.fields) as unknown as T, ok: true };
  } catch {
    return { data: null, ok: false };
  }
}

export async function fsSetDoc(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken?: string
): Promise<boolean> {
  if (!FIRESTORE_BASE) return false;
  try {
    const res = await fetch(
      `${FIRESTORE_BASE}/${encodeURIComponent(collection)}/${encodeURIComponent(
        toFirestoreDocId(docId)
      )}`,
      {
        method: "PATCH",
        headers: buildHeaders(idToken),
        body: JSON.stringify(encodeDocument(data)),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fsDeleteDoc(
  collection: string,
  docId: string,
  idToken?: string
): Promise<boolean> {
  if (!FIRESTORE_BASE) return false;
  try {
    const res = await fetch(
      `${FIRESTORE_BASE}/${encodeURIComponent(collection)}/${encodeURIComponent(
        toFirestoreDocId(docId)
      )}`,
      {
        method: "DELETE",
        headers: buildHeaders(idToken),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

function sortCmsCollections(partial: Partial<CmsDatabase>): Partial<CmsDatabase> {
  if (partial.services) {
    partial.services.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }
  if (partial.projects) {
    partial.projects.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }
  if (partial.technologies) {
    partial.technologies.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }
  if (partial.team) {
    partial.team.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }
  if (partial.faqs) {
    partial.faqs.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }
  if (partial.testimonials) {
    partial.testimonials.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }
  if (partial.messages) {
    partial.messages.sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }
  if (partial.logs) {
    partial.logs.sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }
  if (partial.admins) {
    partial.admins.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }
  if (partial.media) {
    partial.media.sort((a, b) => {
      const aCloud = a.source === "cloudinary" ? 0 : 1;
      const bCloud = b.source === "cloudinary" ? 0 : 1;
      if (aCloud !== bCloud) return aCloud - bCloud;
      return String(b.id).localeCompare(String(a.id));
    });
  }
  return partial;
}

export async function readPublicFirestoreData(): Promise<{
  seeded: boolean;
  data: Partial<CmsDatabase>;
}> {
  const [
    servicesRes,
    projectsRes,
    techRes,
    teamRes,
    faqsRes,
    testimonialsRes,
    contentRes,
    settingsRes,
  ] = await Promise.all([
    fsListCollection<CmsService>("services"),
    fsListCollection<CmsProject>("projects"),
    fsListCollection<CmsTechnology>("technologies"),
    fsListCollection<CmsTeamMember>("team"),
    fsListCollection<CmsFaq>("faqs"),
    fsListCollection<CmsTestimonial>("testimonials"),
    fsGetDoc<WebsiteContent>("content", "main"),
    fsGetDoc<WebsiteSettings>("settings", "main"),
  ]);

  const seeded = Boolean(contentRes.ok && contentRes.data !== null);
  if (!seeded) {
    return { seeded: false, data: {} };
  }

  const partial: Partial<CmsDatabase> = {};
  if (servicesRes.ok) partial.services = servicesRes.items;
  if (projectsRes.ok) partial.projects = projectsRes.items;
  if (techRes.ok) partial.technologies = techRes.items;
  if (teamRes.ok) partial.team = teamRes.items;
  if (faqsRes.ok) partial.faqs = faqsRes.items;
  if (testimonialsRes.ok) partial.testimonials = testimonialsRes.items;
  if (contentRes.ok && contentRes.data) partial.content = contentRes.data;
  if (settingsRes.ok && settingsRes.data) partial.settings = settingsRes.data;

  return { seeded: true, data: sortCmsCollections(partial) };
}

export async function readFullFirestoreData(idToken: string): Promise<{
  seeded: boolean;
  data: Partial<CmsDatabase>;
}> {
  const [
    servicesRes,
    projectsRes,
    techRes,
    teamRes,
    faqsRes,
    testimonialsRes,
    messagesRes,
    mediaRes,
    adminsRes,
    logsRes,
    contentRes,
    settingsRes,
    analyticsRes,
  ] = await Promise.all([
    fsListCollection<CmsService>("services", idToken),
    fsListCollection<CmsProject>("projects", idToken),
    fsListCollection<CmsTechnology>("technologies", idToken),
    fsListCollection<CmsTeamMember>("team", idToken),
    fsListCollection<CmsFaq>("faqs", idToken),
    fsListCollection<CmsTestimonial>("testimonials", idToken),
    fsListCollection<CmsMessage>("messages", idToken),
    fsListCollection<CmsMediaItem>("media", idToken),
    fsListCollection<CmsAdminUser>("admins", idToken),
    fsListCollection<CmsActivityLog>("logs", idToken),
    fsGetDoc<WebsiteContent>("content", "main", idToken),
    fsGetDoc<WebsiteSettings>("settings", "main", idToken),
    fsGetDoc<VisitorAnalytics>("visitorAnalytics", "summary", idToken),
  ]);

  const seeded = Boolean(contentRes.ok && contentRes.data !== null);
  if (!seeded) {
    return { seeded: false, data: {} };
  }

  const partial: Partial<CmsDatabase> = {};
  if (servicesRes.ok) partial.services = servicesRes.items;
  if (projectsRes.ok) partial.projects = projectsRes.items;
  if (techRes.ok) partial.technologies = techRes.items;
  if (teamRes.ok) partial.team = teamRes.items;
  if (faqsRes.ok) partial.faqs = faqsRes.items;
  if (testimonialsRes.ok) partial.testimonials = testimonialsRes.items;
  if (messagesRes.ok) partial.messages = messagesRes.items;
  if (mediaRes.ok) partial.media = mediaRes.items;
  if (adminsRes.ok) partial.admins = adminsRes.items;
  if (logsRes.ok) partial.logs = logsRes.items;
  if (contentRes.ok && contentRes.data) partial.content = contentRes.data;
  if (settingsRes.ok && settingsRes.data) partial.settings = settingsRes.data;
  if (analyticsRes.ok && analyticsRes.data) {
    partial.visitorAnalytics = analyticsRes.data;
  }

  return { seeded: true, data: sortCmsCollections(partial) };
}

async function runBatched(
  tasks: Array<() => Promise<boolean>>,
  concurrency = 10
): Promise<{ uploaded: number; failed: number }> {
  let uploaded = 0;
  let failed = 0;
  for (let i = 0; i < tasks.length; i += concurrency) {
    const batch = tasks.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((fn) => fn()));
    for (const ok of results) {
      if (ok) uploaded += 1;
      else failed += 1;
    }
  }
  return { uploaded, failed };
}

export async function syncWholeDbToFirestore(
  db: CmsDatabase,
  idToken: string
): Promise<{ uploaded: number; failed: number }> {
  const tasks: Array<() => Promise<boolean>> = [];

  for (const s of db.services) {
    tasks.push(() => fsSetDoc("services", s.id, s as unknown as Record<string, unknown>, idToken));
  }
  for (const p of db.projects) {
    tasks.push(() => fsSetDoc("projects", String(p.id), p as unknown as Record<string, unknown>, idToken));
  }
  for (const t of db.technologies) {
    tasks.push(() => fsSetDoc("technologies", String(t.id), t as unknown as Record<string, unknown>, idToken));
  }
  for (const m of db.team) {
    tasks.push(() => fsSetDoc("team", String(m.id), m as unknown as Record<string, unknown>, idToken));
  }
  for (const f of db.faqs) {
    tasks.push(() => fsSetDoc("faqs", String(f.id), f as unknown as Record<string, unknown>, idToken));
  }
  for (const ts of db.testimonials) {
    tasks.push(() => fsSetDoc("testimonials", String(ts.id), ts as unknown as Record<string, unknown>, idToken));
  }
  for (const med of db.media) {
    tasks.push(() => fsSetDoc("media", med.id, med as unknown as Record<string, unknown>, idToken));
  }
  for (const msg of db.messages) {
    tasks.push(() => fsSetDoc("messages", String(msg.id), msg as unknown as Record<string, unknown>, idToken));
  }
  for (const adm of db.admins) {
    tasks.push(() => fsSetDoc("admins", String(adm.id), adm as unknown as Record<string, unknown>, idToken));
  }
  for (const log of db.logs) {
    tasks.push(() => fsSetDoc("logs", String(log.id), log as unknown as Record<string, unknown>, idToken));
  }

  tasks.push(() => fsSetDoc("content", "main", db.content as unknown as Record<string, unknown>, idToken));
  tasks.push(() => fsSetDoc("settings", "main", db.settings as unknown as Record<string, unknown>, idToken));
  tasks.push(() =>
    fsSetDoc(
      "visitorAnalytics",
      "summary",
      db.visitorAnalytics as unknown as Record<string, unknown>,
      idToken
    )
  );

  return runBatched(tasks, 12);
}

const ARRAY_COLLECTIONS: Array<
  "services" | "projects" | "technologies" | "team" | "faqs" | "testimonials" | "messages" | "media" | "admins" | "logs"
> = [
  "services",
  "projects",
  "technologies",
  "team",
  "faqs",
  "testimonials",
  "messages",
  "media",
  "admins",
  "logs",
];

export async function syncDiffToFirestore(
  before: CmsDatabase,
  after: CmsDatabase,
  idToken?: string
): Promise<void> {
  const tasks: Array<() => Promise<boolean>> = [];

  for (const col of ARRAY_COLLECTIONS) {
    // Public requests without idToken may only create messages & update visitorAnalytics
    if (!idToken && col !== "messages") continue;

    const beforeMap = new Map<string, string>();
    const beforeItems = before[col] as Array<{ id: string | number }>;
    for (const item of beforeItems) {
      beforeMap.set(toFirestoreDocId(item.id), JSON.stringify(item));
    }

    const afterIds = new Set<string>();
    const afterItems = after[col] as Array<{ id: string | number }>;
    for (const item of afterItems) {
      const docId = toFirestoreDocId(item.id);
      afterIds.add(docId);
      const serialized = JSON.stringify(item);
      if (beforeMap.get(docId) !== serialized) {
        tasks.push(() =>
          fsSetDoc(col, docId, item as unknown as Record<string, unknown>, idToken)
        );
      }
    }

    if (idToken) {
      for (const oldId of beforeMap.keys()) {
        if (!afterIds.has(oldId)) {
          tasks.push(() => fsDeleteDoc(col, oldId, idToken));
        }
      }
    }
  }

  if (idToken) {
    if (JSON.stringify(before.content) !== JSON.stringify(after.content)) {
      tasks.push(() =>
        fsSetDoc("content", "main", after.content as unknown as Record<string, unknown>, idToken)
      );
    }
    if (JSON.stringify(before.settings) !== JSON.stringify(after.settings)) {
      tasks.push(() =>
        fsSetDoc("settings", "main", after.settings as unknown as Record<string, unknown>, idToken)
      );
    }
  }

  if (JSON.stringify(before.visitorAnalytics) !== JSON.stringify(after.visitorAnalytics)) {
    tasks.push(() =>
      fsSetDoc(
        "visitorAnalytics",
        "summary",
        after.visitorAnalytics as unknown as Record<string, unknown>,
        idToken
      )
    );
  }

  if (tasks.length > 0) {
    await runBatched(tasks, 10);
  }
}
