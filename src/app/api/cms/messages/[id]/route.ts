import { NextResponse } from "next/server";
import { appendLog, formatNowTimestamp, updateCmsDb } from "@/lib/cms-store";
import type { MessageStatus } from "@/lib/cms-types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  const body = (await req.json()) as {
    status?: MessageStatus;
    replyText?: string;
  };

  const { result } = await updateCmsDb((db) => {
    const msg = db.messages.find((m) => m.id === numId);
    if (!msg) return null;

    if (body.replyText && body.replyText.trim()) {
      msg.replies = msg.replies || [];
      msg.replies.push({
        text: body.replyText.trim(),
        sentAt: formatNowTimestamp(),
        by: "Abdul Manaf",
      });
      msg.status = "Replied";
      appendLog(db, "Abdul Manaf", "REPLIED", `Message #${msg.id} (${msg.name})`);
    } else if (body.status) {
      msg.status = body.status;
      appendLog(db, "Abdul Manaf", "STATUS", `Message #${msg.id} -> ${body.status}`);
    }

    return msg;
  });

  if (!result) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  return NextResponse.json(result);
}
