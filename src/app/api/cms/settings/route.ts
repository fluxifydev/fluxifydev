import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { appendLog, updateCmsDb } from "@/lib/cms-store";
import type { WebsiteSettings } from "@/lib/cms-types";

export async function PUT(req: Request) {
  try {
    const body = (await req.json()) as Partial<WebsiteSettings>;
    const { result } = await updateCmsDb((db) => {
      db.settings = {
        ...db.settings,
        ...body,
      };
      appendLog(db, "Abdul Latheef", "UPDATED", "Website Settings");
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
