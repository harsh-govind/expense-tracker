import "server-only";

import { AwsClient } from "aws4fetch";

import { RECEIPT_STORAGE } from "@/constants/receipt/receipt.constants";

const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } =
  process.env;

const client =
  R2_ENDPOINT && R2_BUCKET && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY
    ? new AwsClient({
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
        region: RECEIPT_STORAGE.region,
        service: RECEIPT_STORAGE.service,
      })
    : null;

export const canStoreReceipts = client !== null;

async function send(
  method: "GET" | "PUT" | "DELETE",
  userId: string,
  id: string,
  body?: Uint8Array<ArrayBuffer>,
) {
  if (!client) {
    throw new Error("Receipt storage isn't set up.");
  }

  const url = `${R2_ENDPOINT?.replace(/\/+$/, "")}/${R2_BUCKET}/${RECEIPT_STORAGE.prefix}/${userId}/${id}`;
  let status: number | string = "no response";

  for (let attempt = 0; attempt < RECEIPT_STORAGE.attempts; attempt += 1) {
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
      signal: AbortSignal.timeout(RECEIPT_STORAGE.timeoutMs),
    }).catch(() => null);

    if (response?.ok) {
      return response;
    }

    status = response?.status ?? "no response";

    if (response && response.status < 500 && response.status !== 429) {
      break;
    }
  }

  throw new Error(`Receipt storage ${method} failed with ${status}`);
}

export function putReceiptFile(
  userId: string,
  id: string,
  body: Uint8Array<ArrayBuffer>,
) {
  return send("PUT", userId, id, body);
}

export function getReceiptFile(userId: string, id: string) {
  return send("GET", userId, id);
}

export function deleteReceiptFile(userId: string, id: string) {
  return send("DELETE", userId, id);
}
