import "server-only";

import { AwsClient } from "aws4fetch";

import { ATTACHMENT_STORAGE } from "@/constants/attachment/attachment.constants";

const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } =
  process.env;

const client =
  R2_ENDPOINT && R2_BUCKET && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY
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

  const url = `${R2_ENDPOINT?.replace(/\/+$/, "")}/${R2_BUCKET}/${ATTACHMENT_STORAGE.prefix}/${userId}/${id}`;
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

export function putAttachmentFile(
  userId: string,
  id: string,
  body: Uint8Array<ArrayBuffer>,
) {
  return send("PUT", userId, id, body);
}

export function getAttachmentFile(userId: string, id: string) {
  return send("GET", userId, id);
}

export function deleteAttachmentFile(userId: string, id: string) {
  return send("DELETE", userId, id);
}
