import "server-only";

import { AwsClient } from "aws4fetch";

import { ATTACHMENT_STORAGE } from "@/constants/attachment/attachment.constants";
import {
  decryptAttachment,
  encryptAttachment,
  parseAttachmentKey,
} from "@/lib/attachment/attachment-crypto";

const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } =
  process.env;

const encryptionKey = parseAttachmentKey(process.env.ATTACHMENT_ENCRYPTION_KEY);

const client =
  encryptionKey &&
  R2_ENDPOINT &&
  R2_BUCKET &&
  R2_ACCESS_KEY_ID &&
  R2_SECRET_ACCESS_KEY
    ? new AwsClient({
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
        region: ATTACHMENT_STORAGE.region,
        service: ATTACHMENT_STORAGE.service,
      })
    : null;

export const canStoreAttachments = client !== null;

async function send(
  method: "GET" | "PUT" | "DELETE",
  userId: string,
  id: string,
  body?: Uint8Array<ArrayBuffer>,
) {
  if (!client) {
    throw new Error("Attachment storage isn't set up.");
  }

  const url = `${R2_ENDPOINT?.replace(/\/+$/, "")}/${R2_BUCKET}/${userId}/${ATTACHMENT_STORAGE.folder}/${id}`;
  let status: number | string = "no response";

  for (let attempt = 0; attempt < ATTACHMENT_STORAGE.attempts; attempt += 1) {
    const { headers } = await client.sign(url, {
      method,
      headers: body
        ? { "Content-Type": "application/octet-stream" }
        : undefined,
    });
    const response = await fetch(url, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(ATTACHMENT_STORAGE.timeoutMs),
    }).catch(() => null);

    if (response?.ok) {
      return response;
    }

    status = response?.status ?? "no response";

    if (response && response.status < 500 && response.status !== 429) {
      break;
    }
  }

  throw new Error(`Attachment storage ${method} failed with ${status}`);
}

function toOwner(userId: string, id: string) {
  return `${userId}/${id}`;
}

function getKey() {
  if (!encryptionKey) {
    throw new Error("Attachment storage isn't set up.");
  }

  return encryptionKey;
}

export function putAttachmentFile(
  userId: string,
  id: string,
  body: Uint8Array,
) {
  return send(
    "PUT",
    userId,
    id,
    encryptAttachment(getKey(), toOwner(userId, id), body),
  );
}

export async function getAttachmentFile(userId: string, id: string) {
  const response = await send("GET", userId, id);
  return decryptAttachment(
    getKey(),
    toOwner(userId, id),
    new Uint8Array(await response.arrayBuffer()),
  );
}

export function deleteAttachmentFile(userId: string, id: string) {
  return send("DELETE", userId, id);
}
