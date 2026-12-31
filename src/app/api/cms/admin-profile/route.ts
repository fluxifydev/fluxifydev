import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { appendLog, updateCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

function decodeJwtEmail(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson) as { email?: unknown };
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

async function resolveVerifiedEmail(idToken: string): Promise<{
  email: string | null;
  invalid: boolean;
}> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (apiKey) {
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          users?: Array<{ email?: string }>;
        };
        const verified = data.users?.[0]?.email?.trim() || null;
        return { email: verified, invalid: !verified };
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { email: null, invalid: true };
      }
    } catch {
      // Fallback if offline
    }
  }
  return { email: decodeJwtEmail(idToken), invalid: false };
}

export async function PATCH(req: Request) {
  const authHeader =
    req.headers.get("authorization") || req.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!idToken) {
    return NextResponse.json(
      { error: "Missing Firebase Authorization token." },
      { status: 401 }
    );
  }

  const { email, invalid } = await resolveVerifiedEmail(idToken);
  if (invalid || !email) {
    return NextResponse.json(
      { error: "Invalid or unauthenticated Firebase session." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { name?: string };
    const nextName = String(body.name || "").trim();
    if (!nextName) {
      return NextResponse.json(
        { error: "Administrator name cannot be empty." },
        { status: 400 }
      );
    }

    const { result } = await updateCmsDb((db) => {
      const idx = db.admins.findIndex(
        (a) => a.email.toLowerCase() === email.toLowerCase()
      );
      if (idx >= 0) {
        db.admins[idx] = {
          ...db.admins[idx],
          name: nextName,
          lastActive: "Just now",
        };
        appendLog(
          db,
          nextName,
          "UPDATED PROFILE",
          `Admin: ${nextName} (${email})`
        );
        return db.admins[idx];
      }

      const created = {
        id: Date.now(),
        name: nextName,
        email,
        role: "ADMIN",
        permissions: "Full CMS Access",
        twoFactor: true,
        lastActive: "Just now",
      };
      db.admins.push(created);
      appendLog(
        db,
        nextName,
        "UPDATED PROFILE",
        `Admin: ${nextName} (${email})`
      );
      return created;
    }, idToken);

    revalidatePath("/admin");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Invalid admin profile payload" },
      { status: 400 }
    );
  }
}
