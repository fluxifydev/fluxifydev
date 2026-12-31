import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { WebsiteContent } from "@/lib/cms-types";

export async function PUT(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const body = (await req.json()) as Partial<WebsiteContent>;
    const { result } = await updateCmsDb((db) => {
      db.content = {
        ...db.content,
        ...body,
      };
      appendLog(
        db,
        resolveAdminActor(db, actorHeaders),
        body.status === "Draft" ? "SAVED DRAFT" : "PUBLISHED",
        "Website Content"
      );
      return db.content;
    });

    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/services");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid content payload" }, { status: 400 });
  }
}
