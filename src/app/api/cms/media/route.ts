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

  if (sync && cfg) {
    try {
      const resources = await listCloudinaryResources(50);
      const { db } = await updateCmsDb((curr) => {
        const existingUrls = new Set(curr.media.map((m) => m.path));
        const existingIds = new Set(curr.media.map((m) => m.publicId).filter(Boolean));
        let added = 0;

        for (const r of resources) {
          if (existingIds.has(r.public_id) || existingUrls.has(r.secure_url)) continue;
          const lower = r.public_id.toLowerCase();
          const inferredType: CmsMediaItem["type"] = lower.includes("team")
            ? "team"
            : lower.includes("project")
            ? "project"
            : "general";
          const baseName = r.public_id.split("/").pop() || r.public_id;
          curr.media.unshift({
            id: `cld-${r.public_id.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
            name: `${baseName}.${r.format || "png"}`,
            type: inferredType,
            path: r.secure_url,
            size: formatBytes(r.bytes),
            publicId: r.public_id,
            source: "cloudinary",
          });
          added++;
        }

        if (added > 0) {
          appendLog(
            curr,
            resolveAdminActor(curr, actorHeaders),
            "SYNCED",
            `${added} Cloudinary asset(s)`
          );
        }
        return added;
      });

      return NextResponse.json({
        connected: true,
        cloudName: cfg.cloudName,
        media: db.media,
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
