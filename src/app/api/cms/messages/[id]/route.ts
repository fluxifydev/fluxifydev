import { NextResponse } from "next/server";
import {
  appendLog,
  formatNowTimestamp,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { MessageStatus } from "@/lib/cms-types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorHeaders = await getRequestActorHeaders();
  const { id } = await context.params;
  const numId = Number(id);
  const body = (await req.json()) as {
    status?: MessageStatus;
    replyText?: string;
  };

  const { result } = await updateCmsDb((db) => {
    const actor = resolveAdminActor(db, actorHeaders);
    const msg = db.messages.find((m) => m.id === numId);
    if (!msg) return null;

    if (body.replyText && body.replyText.trim()) {
      msg.replies = msg.replies || [];
      msg.replies.push({
        text: body.replyText.trim(),
        sentAt: formatNowTimestamp(),
        by: actor,
      });
      msg.status = "Replied";
      appendLog(db, actor, "REPLIED", `Message #${msg.id} (${msg.name})`);
    } else if (body.status) {
      msg.status = body.status;
      appendLog(db, actor, "STATUS", `Message #${msg.id} -> ${body.status}`);
    }

    return msg;
  });

  if (!result) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  return NextResponse.json(result);
}
