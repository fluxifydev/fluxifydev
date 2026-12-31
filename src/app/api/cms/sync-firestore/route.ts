import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  formatTimestampIST,
  readCmsDb,
  readLocalCmsDb,
  writeLocalCmsDb,
} from "@/lib/cms-store";
import type { WebsiteContent } from "@/lib/cms-types";
import { fsGetDoc, fsSetDoc, syncWholeDbToFirestore } from "@/lib/firestore-rest";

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

  await writeLocalCmsDb(freshDb);
  return NextResponse.json({
    synced: true,
    seeded: false,
    uploaded: schemaUpdates.length,
    failed: 0,
    db: freshDb,
  });
}
