import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  formatShortDate,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { CmsService } from "@/lib/cms-types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorHeaders = await getRequestActorHeaders();
  const { id } = await context.params;
  const patch = (await req.json()) as Partial<CmsService>;

  const { result } = await updateCmsDb((db) => {
    const idx = db.services.findIndex((s) => s.id === id);
    if (idx === -1) return null;

    const current = db.services[idx];
    const nextStatus =
      patch.status ||
      (patch.isPublished !== undefined
        ? patch.isPublished
          ? "Published"
          : "Unpublished"
        : current.status);

    const updated: CmsService = {
      ...current,
      ...patch,
      id: current.id,
      status: nextStatus,
      isPublished: nextStatus === "Published",
      updatedAt: formatShortDate(),
    };
    db.services[idx] = updated;
    appendLog(
      db,
      resolveAdminActor(db, actorHeaders),
      updated.isPublished ? "PUBLISHED" : "UPDATED",
      `Service: ${updated.name}`
    );
    return updated;
  });

  if (!result) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath(`/services/${result.slug}`);
  return NextResponse.json(result);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorHeaders = await getRequestActorHeaders();
  const { id } = await context.params;

  const { result } = await updateCmsDb((db) => {
    const target = db.services.find((s) => s.id === id);
    if (!target) return null;
    db.services = db.services.filter((s) => s.id !== id);
    appendLog(
      db,
      resolveAdminActor(db, actorHeaders),
      "DELETED",
      `Service: ${target.name}`
    );
    return target;
  });

  if (!result) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath(`/services/${result.slug}`);
  return NextResponse.json({ ok: true });
}
