import { getCurrentSession } from "@/services/auth/session.service";
import { getAttachmentFile } from "@/services/attachment/attachment-storage";
import { findAttachment } from "@/services/attachment/attachment.service";
import type { AttachmentRouteContext } from "@/types/attachment/attachment.types";

export async function GET(
  _request: Request,
  { params }: AttachmentRouteContext,
) {
  const [{ attachmentId }, session] = await Promise.all([
    params,
    getCurrentSession(),
  ]);
  const attachment = session
    ? await findAttachment(session.user.id, attachmentId)
    : null;

  if (!attachment) {
    return new Response("Not found", { status: 404 });
  }

  const file = await getAttachmentFile(attachment.userId, attachment.id).catch(
    (error) => {
      console.error(error);
      return null;
    },
  );

  if (!file) {
    return new Response("Couldn't open this attachment. Please try again.", {
      status: 502,
    });
  }

  return new Response(file, {
    headers: {
      "Content-Type": attachment.type,
      "Content-Length": String(attachment.size),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(attachment.name)}`,
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'",
      "Cache-Control": "private, no-store",
    },
  });
}
