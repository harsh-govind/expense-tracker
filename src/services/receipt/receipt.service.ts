import "server-only";

import {
  RECEIPT_KEEP_DAYS,
  RECEIPT_MAX_BYTES,
  RECEIPT_NAME_LENGTH,
} from "@/constants/receipt/receipt.constants";
import { prisma } from "@/lib/database/prisma";
import { addDays, fromDateKey } from "@/lib/date/date";
import { parseText } from "@/lib/input/input";
import { detectReceiptType } from "@/lib/receipt/receipt-type";
import {
  deleteReceiptFile,
  putReceiptFile,
} from "@/services/receipt/receipt-storage";
import type { ReceiptView } from "@/types/receipt/receipt.types";

const PURGE_BATCH = 50;

export async function addReceipt(
  userId: string,
  file: File,
): Promise<{ ok: true; receipt: ReceiptView } | { ok: false; error: string }> {
  if (file.size > RECEIPT_MAX_BYTES) {
    return { ok: false, error: "That file is over 10 MB." };
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const type = detectReceiptType(data);

  if (!type) {
    return { ok: false, error: "Use a photo or a PDF." };
  }

  const receipt = await prisma.receipt.create({
    data: {
      userId,
      type,
      size: data.byteLength,
      name: parseText(file.name, RECEIPT_NAME_LENGTH) || "Receipt",
    },
    select: { id: true, name: true, type: true },
  });

  try {
    await putReceiptFile(userId, receipt.id, data);
  } catch (error) {
    console.error(error);
    await prisma.receipt.delete({ where: { id: receipt.id } });
    return { ok: false, error: "Couldn't upload it. Please try again." };
  }

  return { ok: true, receipt };
}

export function findReceipt(userId: string, id: string) {
  return prisma.receipt.findFirst({ where: { id, userId } });
}

export async function setEntryReceipts(
  userId: string,
  entryId: string,
  ids: string[],
) {
  await prisma.$transaction([
    prisma.receipt.updateMany({
      where: { userId, entryId, id: { notIn: ids } },
      data: { entryId: null, detachedAt: new Date() },
    }),
    prisma.receipt.updateMany({
      where: { userId, entryId: null, id: { in: ids } },
      data: { entryId, detachedAt: null },
    }),
  ]);
}

export async function purgeReceipts(today: string) {
  const old = await prisma.receipt.findMany({
    where: {
      entryId: null,
      detachedAt: { lt: fromDateKey(addDays(today, -RECEIPT_KEEP_DAYS)) },
    },
    take: PURGE_BATCH,
    select: { id: true, userId: true },
  });

  for (const { id, userId } of old) {
    await deleteReceiptFile(userId, id);
    await prisma.receipt.deleteMany({ where: { id, entryId: null } });
  }
}
