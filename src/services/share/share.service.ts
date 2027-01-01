import "server-only";

import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/database/prisma";
import { recordAccess } from "@/services/history/history-recorder";
import { getPeople, getPersonHistory } from "@/services/person/person.service";
import type { ActionResult } from "@/types/action/action.types";
import type { SharedBalance, ShareResult } from "@/types/share/share.types";

const TOKEN_BYTES = 24;

const TOKEN_PATTERN = /^[\w-]{32}$/;

function toUrl(token: string) {
  return new URL(`/s/${token}`, process.env.BETTER_AUTH_URL).href;
}

export async function getShareUrl(userId: string, personId: string) {
  const link = await prisma.shareLink.findFirst({
    where: { userId, personId },
  });
  return link ? toUrl(link.token) : null;
}

export async function sharePerson(
  userId: string,
  personId: string,
): Promise<ShareResult> {
  const person = await prisma.person.findFirst({
    where: { id: personId, userId },
    select: { name: true, shareLink: true },
  });

  if (!person) {
    return { ok: false, error: "That person no longer exists." };
  }

  if (person.shareLink) {
    return { ok: true, url: toUrl(person.shareLink.token) };
  }

  const { token } = await prisma.shareLink.upsert({
    where: { personId },
    create: {
      userId,
      personId,
      token: randomBytes(TOKEN_BYTES).toString("base64url"),
    },
    update: {},
  });
  await recordAccess(userId, `Shared the balance with ${person.name}`);
  return { ok: true, url: toUrl(token) };
}

export async function stopSharing(
  userId: string,
  personId: string,
): Promise<ActionResult> {
  const person = await prisma.person.findFirst({
    where: { id: personId, userId },
    select: { name: true },
  });
  const { count } = await prisma.shareLink.deleteMany({
    where: { userId, personId },
  });

  if (person && count) {
    await recordAccess(userId, `Stopped sharing with ${person.name}`);
  }

  return { ok: true };
}

export async function getSharedBalance(
  token: string,
): Promise<SharedBalance | null> {
  if (!TOKEN_PATTERN.test(token)) {
    return null;
  }

  const link = await prisma.shareLink.findUnique({
    where: { token },
    select: { userId: true, personId: true, user: { select: { name: true } } },
  });

  if (!link) {
    return null;
  }

  const [people, history] = await Promise.all([
    getPeople(link.userId),
    getPersonHistory(link.userId, link.personId),
  ]);
  const person = people.find(({ id }) => id === link.personId);

  return person
    ? {
        ownerName: link.user.name.split(" ")[0],
        personName: person.name,
        balance: person.balance,
        history: history.map(({ id, kind, title, date, change }) => ({
          id,
          kind,
          title,
          date,
          change,
        })),
      }
    : null;
}
