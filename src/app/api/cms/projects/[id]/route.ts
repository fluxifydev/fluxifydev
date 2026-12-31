import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { CmsProject } from "@/lib/cms-types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorHeaders = await getRequestActorHeaders();
  const { id } = await context.params;
  const patch = (await req.json()) as Partial<CmsProject>;
  const numId = Number(id);

  const { result } = await updateCmsDb((db) => {
    const idx = db.projects.findIndex((p) => p.id === numId);
    if (idx === -1) return null;
    db.projects[idx] = { ...db.projects[idx], ...patch, id: numId };
    appendLog(
      db,
      resolveAdminActor(db, actorHeaders),
      "UPDATED",
      `Project: ${db.projects[idx].title}`
    );
    return db.projects[idx];
  });

  if (!result) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json(result);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorHeaders = await getRequestActorHeaders();
  const { id } = await context.params;
  const numId = Number(id);

  const { result } = await updateCmsDb((db) => {
    const target = db.projects.find((p) => p.id === numId);
    if (!target) return null;
    db.projects = db.projects.filter((p) => p.id !== numId);
    appendLog(
      db,
      resolveAdminActor(db, actorHeaders),
      "DELETED",
      `Project: ${target.title}`
    );
    return target;
  });

  if (!result) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
