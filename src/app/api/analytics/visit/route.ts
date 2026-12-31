import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readCmsDb, updateCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

const BOT_PATTERN =
  /googlebot|bingbot|baiduspider|yandexbot|duckduckbot|slurp|facebot|ia_archiver/i;

function getMonthInfo(date = new Date()): { monthKey: string; label: string } {
  const year = date.getFullYear();
  const monthIdx = date.getMonth();
  const monthKey = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
  const label = date
    .toLocaleString("en-US", { month: "short" })
    .toUpperCase();
  return { monthKey, label };
}

export async function GET() {
  const db = await readCmsDb();
  const { totalUniqueVisitors, totalPageViews, monthly, pageCounts } =
    db.visitorAnalytics;
  return NextResponse.json({
    totalUniqueVisitors,
    totalPageViews,
    monthly,
    pageCounts,
  });
}

export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (BOT_PATTERN.test(ua)) {
      return NextResponse.json({ ignored: true });
    }

    const body = (await req.json().catch(() => ({}))) as { path?: string };
    const rawPath = String(body.path || "/").split("?")[0] || "/";
    if (rawPath.startsWith("/admin") || rawPath.startsWith("/api")) {
      return NextResponse.json({ ignored: true });
    }

    const cookieStore = await cookies();
    let visitorId = cookieStore.get("fluxify_vid")?.value;
    let isNewCookie = false;
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      isNewCookie = true;
    }

    const { monthKey, label } = getMonthInfo();
    const visitKey = `${monthKey}:${visitorId}`;

    const { result } = await updateCmsDb((db) => {
      const va = db.visitorAnalytics;
      let monthEntry = va.monthly.find((m) => m.monthKey === monthKey);
      if (!monthEntry) {
        monthEntry = {
          monthKey,
          label,
          uniqueVisitors: 0,
          pageViews: 0,
        };
        va.monthly.push(monthEntry);
        va.monthly.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
        if (va.monthly.length > 12) {
          va.monthly = va.monthly.slice(-12);
        }
      }

      const alreadyCountedOverall = va.knownVisitorIds.some((id) =>
        id.endsWith(`:${visitorId}`)
      );
      const alreadyCountedThisMonth = va.knownVisitorIds.includes(visitKey);

      if (!alreadyCountedThisMonth) {
        monthEntry.uniqueVisitors += 1;
        va.knownVisitorIds.push(visitKey);
        if (va.knownVisitorIds.length > 5000) {
          va.knownVisitorIds = va.knownVisitorIds.slice(-5000);
        }
      }

      if (!alreadyCountedOverall) {
        va.totalUniqueVisitors += 1;
      }

      monthEntry.pageViews += 1;
      va.totalPageViews += 1;
      va.pageCounts[rawPath] = (va.pageCounts[rawPath] || 0) + 1;

      return {
        totalUniqueVisitors: va.totalUniqueVisitors,
        totalPageViews: va.totalPageViews,
        month: monthEntry,
      };
    });

    const res = NextResponse.json({ ok: true, ...result });
    if (isNewCookie) {
      res.cookies.set("fluxify_vid", visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to record visit" },
      { status: 500 }
    );
  }
}
