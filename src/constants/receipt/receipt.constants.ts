export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;

export const RECEIPT_MAX_COUNT = 10;

export const RECEIPT_NAME_LENGTH = 100;

export const RECEIPT_KEEP_DAYS = 30;

export const RECEIPT_IMAGE_SIZE = 2000;

export const RECEIPT_ACCEPT = "image/*,application/pdf";

export const RECEIPT_STORAGE = {
  region: "auto",
  service: "s3",
  prefix: "receipts",
  attempts: 3,
  timeoutMs: 20_000,
} as const;
