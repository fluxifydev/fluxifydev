import { NextResponse } from "next/server";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readCmsDb();
  return NextResponse.json(db);
}
