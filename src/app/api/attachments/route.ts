import { ATTACHMENT_MAX_BYTES } from "@/constants/attachment/attachment.constants";
import { getCurrentSession } from "@/services/auth/session.service";
import { canStoreAttachments } from "@/services/attachment/attachment-storage";
import { addAttachment } from "@/services/attachment/attachment.service";

const FORM_OVERHEAD = 10_000;

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return Response.json({ error: "Sign in again." }, { status: 401 });
  }

  if (!canStoreAttachments) {
    return Response.json({ error: "Attachments aren't set up." }, { status: 503 });
  }

  const size = Number(request.headers.get("content-length"));

  if (!size || size > ATTACHMENT_MAX_BYTES + FORM_OVERHEAD) {
    return Response.json(
      { error: "That file is over 10 MB." },
      { status: 413 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "Pick a file." }, { status: 400 });
  }

  const result = await addAttachment(session.user.id, file);

  return result.ok
    ? Response.json(result.attachment, { status: 201 })
    : Response.json({ error: result.error }, { status: 400 });
}
