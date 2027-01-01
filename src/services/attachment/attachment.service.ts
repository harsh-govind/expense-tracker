import "server-only";

import {
  ATTACHMENT_KEEP_DAYS,
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_NAME_LENGTH,
} from "@/constants/attachment/attachment.constants";
import { prisma } from "@/lib/database/prisma";
import { addDays, fromDateKey } from "@/lib/date/date";
import { parseText } from "@/lib/input/input";
import { detectAttachmentType } from "@/lib/attachment/attachment-type";
import {
  deleteAttachmentFile,
  putAttachmentFile,
} from "@/services/attachment/attachment-storage";
import { track } from "@/services/history/history-recorder";
import type {
  AttachmentLink,
  AttachmentView,
} from "@/types/attachment/attachment.types";

const PURGE_BATCH = 50;

export async function addAttachment(
  userId: string,
  file: File,
): Promise<
  { ok: true; attachment: AttachmentView } | { ok: false; error: string }
> {
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return { ok: false, error: "That file is over 10 MB." };
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const type = detectAttachmentType(data);

  if (!type) {
    return { ok: false, error: "Use a photo or a PDF." };
  }

  const attachment = await prisma.attachment.create({
    data: {
      userId,
      type,
      size: data.byteLength,
      name: parseText(file.name, ATTACHMENT_NAME_LENGTH) || "Attachment",
    },
    select: { id: true, name: true, type: true, kind: true },
  });

  try {
    await putAttachmentFile(userId, attachment.id, data);
  } catch (error) {
    console.error(error);
    await prisma.attachment.delete({ where: { id: attachment.id } });
    return { ok: false, error: "Couldn't upload it. Please try again." };
  }

  return { ok: true, attachment };
}

export function findAttachment(userId: string, id: string) {
  return prisma.attachment.findFirst({ where: { id, userId } });
}

export async function setEntryAttachments(
  userId: string,
  entryId: string,
  links: AttachmentLink[],
) {
  await prisma.$transaction([
    prisma.attachment.updateMany({
      where: { userId, entryId, id: { notIn: links.map(({ id }) => id) } },
      data: { entryId: null, detachedAt: new Date() },
    }),
    ...links.map(({ id, kind }) =>
      prisma.attachment.updateMany({
        where: { id, userId, OR: [{ entryId: null }, { entryId }] },
        data: { entryId, kind, detachedAt: null },
      }),
    ),
  ]);
}

export async function purgeAttachments(today: string) {
  const old = await prisma.attachment.findMany({
    where: {
      entryId: null,
      detachedAt: { lt: fromDateKey(addDays(today, -ATTACHMENT_KEEP_DAYS)) },
    },
    take: PURGE_BATCH,
    select: { id: true, userId: true },
  });

  for (const { id, userId } of old) {
    await deleteAttachmentFile(userId, id);
    await prisma.attachment.deleteMany({ where: { id, entryId: null } });
  }
}

export async function updateAttachment(
  userId: string,
  id: string,
  change: { kind: string } | { entryId: null },
) {
  const attachment = await prisma.attachment.findFirst({
    where: { id, userId, entryId: { not: null } },
    select: { entryId: true },
  });

  if (!attachment?.entryId) {
    return { ok: false as const, error: "That attachment no longer exists." };
  }

  return track(userId, "ENTRY", attachment.entryId, async () => {
    await prisma.attachment.updateMany({
      where: { id, userId },
      data:
        "kind" in change ? change : { entryId: null, detachedAt: new Date() },
    });
    return { ok: true as const };
  });
}

export function attachToEntry(
  userId: string,
  entryId: string,
  { id, kind }: AttachmentLink,
) {
  return track(userId, "ENTRY", entryId, async () => {
    const count = await prisma.entry.count({ where: { id: entryId, userId } });

    if (!count) {
      return { ok: false as const, error: "That entry no longer exists." };
    }

    await prisma.attachment.updateMany({
      where: { id, userId, entryId: null },
      data: { entryId, kind, detachedAt: null },
    });
    return { ok: true as const };
  });
}
