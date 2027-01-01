import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  deleteFromCloudinary,
  formatBytes,
  getCloudinaryConfig,
  listCloudinaryResources,
  uploadToCloudinary,
} from "@/lib/cloudinary";
import {
  appendLog,
  getRequestActorHeaders,
  readCmsDb,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { CmsMediaItem } from "@/lib/cms-types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const actorHeaders = await getRequestActorHeaders();
  const { searchParams } = new URL(req.url);
  const sync = searchParams.get("sync") === "1";
  const cfg = getCloudinaryConfig();

  if (sync) {
    if (!cfg) {
      return NextResponse.json(
        {
          connected: false,
          cloudName: null,
          error:
            "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.",
        },
        { status: 400 }
      );
    }

    try {
      const resources = await listCloudinaryResources(200);
      const { db, result } = await updateCmsDb((curr) => {
        const previousByUrl = new Map<string, CmsMediaItem>();
        const previousByPublicId = new Map<string, CmsMediaItem>();
        for (const item of curr.media) {
          previousByUrl.set(item.path, item);
          if (item.publicId) previousByPublicId.set(item.publicId, item);
        }

        const localItems = curr.media.filter((m) => m.source !== "cloudinary");
        const syncedCloudItems: CmsMediaItem[] = resources.map((r) => {
          const prev =
            previousByPublicId.get(r.public_id) ||
            previousByUrl.get(r.secure_url);
          const lower = r.public_id.toLowerCase();
          const inferredType: CmsMediaItem["type"] =
            prev?.type ||
            (lower.includes("team")
              ? "team"
              : lower.includes("project")
              ? "project"
              : "general");
          const baseName = r.public_id.split("/").pop() || r.public_id;
          return {
            id:
              prev?.id ||
              `cld-${r.public_id.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
            name: prev?.name || `${baseName}.${r.format || "png"}`,
            type: inferredType,
            path: r.secure_url,
            size: formatBytes(r.bytes),
            publicId: r.public_id,
            source: "cloudinary",
          };
        });

        const addedCount = syncedCloudItems.filter(
          (item) =>
            !previousByPublicId.has(item.publicId || "") &&
            !previousByUrl.has(item.path)
        ).length;
        const removedCount = curr.media.filter(
          (m) =>
            m.source === "cloudinary" &&
            !syncedCloudItems.some(
              (live) =>
                live.publicId === m.publicId || live.path === m.path
            )
        ).length;

        curr.media = [...syncedCloudItems, ...localItems];

        if (addedCount > 0 || removedCount > 0) {
          appendLog(
            curr,
            resolveAdminActor(curr, actorHeaders),
            "SYNCED",
            `Cloudinary (${syncedCloudItems.length} live, +${addedCount}/-${removedCount})`
          );
        }

        return {
          cloudCount: syncedCloudItems.length,
          addedCount,
          removedCount,
        };
      });

      revalidatePath("/admin");
      return NextResponse.json({
        connected: true,
        cloudName: cfg.cloudName,
        media: db.media,
        ...result,
      });
    } catch (err) {
      return NextResponse.json(
        {
          connected: Boolean(cfg),
          cloudName: cfg?.cloudName || null,
          error: err instanceof Error ? err.message : "Failed to sync Cloudinary",
        },
        { status: 500 }
      );
    }
  }

  const db = await readCmsDb();
  return NextResponse.json({
    connected: Boolean(cfg),
    cloudName: cfg?.cloudName || null,
    media: db.media,
  });
}

export async function POST(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const formData = await req.formData();
    const file = formData.get("file");
    const rawType = String(formData.get("type") || "project");
    const mediaType: CmsMediaItem["type"] =
      rawType === "team" ? "team" : rawType === "general" ? "general" : "project";

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    const folder = `fluxifydev/${mediaType}`;
    const uploaded = await uploadToCloudinary(file, folder);

    const { result } = await updateCmsDb((db) => {
      const entry: CmsMediaItem = {
        id: `cld-${Date.now()}`,
        name: file.name || `${uploaded.public_id.split("/").pop()}.${uploaded.format}`,
        type: mediaType,
        path: uploaded.secure_url,
        size: formatBytes(uploaded.bytes),
        publicId: uploaded.public_id,
        source: "cloudinary",
      };
      db.media.unshift(entry);
      appendLog(
        db,
        resolveAdminActor(db, actorHeaders),
        "UPLOADED",
        `${entry.name} (Cloudinary)`
      );
      return entry;
    });

    revalidatePath("/admin");
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const actorHeaders = await getRequestActorHeaders();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing media id" }, { status: 400 });
  }

  const { result } = await updateCmsDb(async (db) => {
    const target = db.media.find((m) => m.id === id);
    if (!target) return null;
    if (target.publicId) {
      try {
        await deleteFromCloudinary(target.publicId);
      } catch {
        // Proceed with removing from CMS catalog even if remote already deleted
      }
    }
    db.media = db.media.filter((m) => m.id !== id);
    appendLog(
      db,
      resolveAdminActor(db, actorHeaders),
      "DELETED",
      `Media: ${target.name}`
    );
    return target;
  });

  if (!result) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}
