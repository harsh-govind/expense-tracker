import "server-only";

import { prisma } from "@/lib/database/prisma";
import {
  canStoreAttachments,
  deleteAttachmentFile,
} from "@/services/attachment/attachment-storage";
import { defer } from "@/services/notification/notification.service";
import { forgetPushUser } from "@/services/notification/push.service";

export async function removeUser(userId: string) {
  const attachments = await prisma.attachment.findMany({
    where: { userId },
    select: { id: true },
  });
  const where = { userId };

  await prisma.$transaction([
    prisma.settlement.deleteMany({ where }),
    prisma.entry.deleteMany({ where }),
    prisma.moneyAccount.deleteMany({
      where: { userId, linkedAccountId: { not: null } },
    }),
    prisma.moneyAccount.deleteMany({ where }),
    prisma.person.deleteMany({ where }),
    prisma.user.delete({ where: { id: userId } }),
  ]);

  defer(async () => {
    await forgetPushUser(userId).catch((error) =>
      console.error("Couldn't remove the push user", error),
    );

    if (canStoreAttachments) {
      for (const { id } of attachments) {
        await deleteAttachmentFile(userId, id).catch((error) =>
          console.error(`Couldn't delete attachment ${userId}/${id}`, error),
        );
      }
    }
  });
}
