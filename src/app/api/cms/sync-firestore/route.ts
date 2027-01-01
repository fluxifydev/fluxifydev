import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  formatBytes,
  getCloudinaryConfig,
  listCloudinaryResources,
} from "@/lib/cloudinary";
import {
  formatTimestampIST,
  readCmsDb,
  readLocalCmsDb,
  writeLocalCmsDb,
} from "@/lib/cms-store";
import type { CmsMediaItem, WebsiteContent } from "@/lib/cms-types";
import { fsDeleteDoc, fsGetDoc, fsSetDoc, syncWholeDbToFirestore } from "@/lib/firestore-rest";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const authHeader =
    req.headers.get("authorization") || req.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!idToken) {
    return NextResponse.json(
      { error: "Missing Firebase Authorization token." },
      { status: 401 }
    );
  }

  let mode: "seed-if-empty" | "push-all" = "seed-if-empty";
  try {
    const body = (await req.json()) as { mode?: string };
    if (body?.mode === "push-all") {
      mode = "push-all";
    }
  } catch {
    // Empty body defaults to seed-if-empty
  }

  const localDb = await readLocalCmsDb();
  const contentCheck = await fsGetDoc<WebsiteContent>(
    "content",
    "main",
    idToken
  );

  if (mode === "push-all" || !contentCheck.ok || contentCheck.data === null) {
    const result = await syncWholeDbToFirestore(localDb, idToken);
    if (result.uploaded === 0 && result.failed > 0) {
      return NextResponse.json(
        {
          error:
            "Firestore write rejected. Check Firebase Console -> Firestore Database -> Rules and make sure Firestore is created.",
          ...result,
        },
        { status: 403 }
      );
    }

    const freshDb = await readCmsDb(idToken);
    await writeLocalCmsDb(freshDb);
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/start-project");
    revalidatePath("/admin");

    return NextResponse.json({
      synced: true,
      seeded: true,
      ...result,
      db: freshDb,
    });
  }

  // Ensure existing Firestore technology records get explicit fontType if missing
  // and team records omit deprecated social handle field
  const freshDb = await readCmsDb(idToken);
  const schemaUpdates: Array<Promise<boolean>> = [];

  for (const t of freshDb.technologies) {
    if (!t.fontType) {
      const nextFontType: "display" | "headline" =
        t.row === 2
          ? t.order === 5 || t.id === 5
            ? "display"
            : t.accent
            ? "display"
            : "headline"
          : t.accent
          ? "display"
          : "headline";
      t.fontType = nextFontType;
      schemaUpdates.push(
        fsSetDoc(
          "technologies",
          String(t.id),
          { ...t } as unknown as Record<string, unknown>,
          idToken
        )
      );
    }
  }

  for (const m of freshDb.team) {
    if ("social" in m && m.social !== undefined) {
      delete m.social;
      schemaUpdates.push(
        fsSetDoc(
          "team",
          String(m.id),
          { ...m } as unknown as Record<string, unknown>,
          idToken
        )
      );
    }
  }

  for (const l of freshDb.logs) {
    if (!String(l.time || "").endsWith("IST")) {
      const converted =
        l.id > 1_000_000_000_000
          ? formatTimestampIST(new Date(l.id))
          : `${l.time} IST`;
      l.time = converted;
      schemaUpdates.push(
        fsSetDoc(
          "logs",
          String(l.id),
          { ...l } as unknown as Record<string, unknown>,
          idToken
        )
      );
    }
  }

  if (schemaUpdates.length > 0) {
    await Promise.all(schemaUpdates);
  }

  // Reconcile Cloudinary resources with Firestore media collection if Cloudinary env is configured
  const cfg = getCloudinaryConfig();
  if (cfg) {
    try {
      const resources = await listCloudinaryResources(200);
      const liveIds = new Set<string>();
      const localItems = freshDb.media.filter((m) => m.source !== "cloudinary");
      const prevMap = new Map(freshDb.media.map((m) => [m.publicId || m.path, m]));
      const reconciledCloud: CmsMediaItem[] = resources.map((r) => {
        const prev = prevMap.get(r.public_id) || prevMap.get(r.secure_url);
        const id =
          prev?.id || `cld-${r.public_id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
        liveIds.add(id);
        const lower = r.public_id.toLowerCase();
        const type: CmsMediaItem["type"] =
          prev?.type ||
          (lower.includes("team")
            ? "team"
            : lower.includes("project")
            ? "project"
            : "general");
        const baseName = r.public_id.split("/").pop() || r.public_id;
        return {
          id,
          name: prev?.name || `${baseName}.${r.format || "png"}`,
          type,
          path: r.secure_url,
          size: formatBytes(r.bytes),
          publicId: r.public_id,
          source: "cloudinary",
        };
      });

      const deletedFromCloud = freshDb.media.filter(
        (m) => m.source === "cloudinary" && !liveIds.has(m.id)
      );
      const addedToCloud = reconciledCloud.filter(
        (c) => !freshDb.media.some((m) => m.id === c.id && m.path === c.path)
      );

      if (deletedFromCloud.length > 0 || addedToCloud.length > 0) {
        await Promise.all([
          ...deletedFromCloud.map((d) => fsDeleteDoc("media", d.id, idToken)),
          ...addedToCloud.map((a) =>
            fsSetDoc("media", a.id, a as unknown as Record<string, unknown>, idToken)
          ),
        ]);
        freshDb.media = [...reconciledCloud, ...localItems];
      }
    } catch {
      // Non-fatal if Cloudinary API temporarily unavailable
    }
  }

  await writeLocalCmsDb(freshDb);
  return NextResponse.json({
    synced: true,
    seeded: false,
    uploaded: schemaUpdates.length,
    failed: 0,
    db: freshDb,
  });
}
