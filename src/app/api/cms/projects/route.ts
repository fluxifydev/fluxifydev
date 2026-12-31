import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { CmsProject } from "@/lib/cms-types";

export async function POST(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const body = (await req.json()) as Partial<CmsProject>;
    const title = String(body.title || "").trim();
    const category = String(body.category || "").trim();

    if (!title || !category) {
      return NextResponse.json(
        { error: "Project title and category are required." },
        { status: 400 }
      );
    }

    const { result } = await updateCmsDb((db) => {
      const actor = resolveAdminActor(db, actorHeaders);
      if (body.id) {
        const idx = db.projects.findIndex((p) => p.id === Number(body.id));
        if (idx !== -1) {
          db.projects[idx] = {
            ...db.projects[idx],
            ...body,
            title,
            category,
          };
          appendLog(db, actor, "UPDATED", `Project: ${title}`);
          return db.projects[idx];
        }
      }

      const nextProject: CmsProject = {
        id: Date.now(),
        order: Number(body.order) || db.projects.length + 1,
        title,
        category,
        description:
          String(body.description || "").trim() ||
          `${category} digital experience crafted with kinetic precision and conversion-focused UI.`,
        tech: String(body.tech || "Next.js, Tailwind CSS").trim(),
        url: String(body.url || "https://fluxifydev.com").trim(),
        thumb: body.thumb || "/images/project_core_comet.png",
        featured: Boolean(body.featured),
        status: body.status === "Draft" ? "Draft" : "Published",
      };
      db.projects.push(nextProject);
      appendLog(db, actor, "CREATED", `Project: ${title}`);
      return nextProject;
    });

    revalidatePath("/");
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid project payload" }, { status: 400 });
  }
}
