import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { appendLog, updateCmsDb } from "@/lib/cms-store";
import type { CmsMessage } from "@/lib/cms-types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<CmsMessage>;
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const messageBody = String(body.body || "").trim();

    if (!name || !email || !email.includes("@") || !messageBody) {
      return NextResponse.json(
        { error: "Name, valid email, and message details are required." },
        { status: 400 }
      );
    }

    const { result } = await updateCmsDb((db) => {
      const nowStr = new Date().toLocaleTimeString("en-US", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
      });
      const entry: CmsMessage = {
        id: Date.now(),
        name,
        company: String(body.company || "Direct Enquiry").trim(),
        email,
        phone: String(body.phone || "N/A").trim(),
        date: `Today, ${nowStr} IST`,
        status: "New",
        source: body.source || "contact",
        body: messageBody,
        replies: [],
      };
      db.messages.unshift(entry);
      const lastBar = db.monthlyInquiries[db.monthlyInquiries.length - 1];
      if (lastBar) {
        lastBar.count += 1;
      }
      appendLog(db, "Website Visitor", "INQUIRY", `${entry.name} (${entry.company})`);
      return entry;
    });

    revalidatePath("/admin");
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid message payload" }, { status: 400 });
  }
}
