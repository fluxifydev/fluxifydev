import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { readCmsDb, readLocalCmsDb, writeLocalCmsDb } from "@/lib/cms-store";
import type { WebsiteContent } from "@/lib/cms-types";
import { fsGetDoc, syncWholeDbToFirestore } from "@/lib/firestore-rest";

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

  const freshDb = await readCmsDb(idToken);
  await writeLocalCmsDb(freshDb);
  return NextResponse.json({
    synced: true,
    seeded: false,
    uploaded: 0,
    failed: 0,
    db: freshDb,
  });
}
