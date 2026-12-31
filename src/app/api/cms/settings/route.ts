import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { WebsiteSettings } from "@/lib/cms-types";

export async function PUT(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const body = (await req.json()) as Partial<WebsiteSettings>;
    const { result } = await updateCmsDb((db) => {
      db.settings = {
        ...db.settings,
        ...body,
      };
      appendLog(db, resolveAdminActor(db, actorHeaders), "UPDATED", "Website Settings");
      return db.settings;
    });

    revalidatePath("/");
    revalidatePath("/contact");
    revalidatePath("/about");
    revalidatePath("/services");
    revalidatePath("/start-project");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }
}
