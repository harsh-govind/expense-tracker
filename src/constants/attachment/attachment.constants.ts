export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export const ATTACHMENT_MAX_COUNT = 10;

export const ATTACHMENT_NAME_LENGTH = 100;

export const ATTACHMENT_KEEP_DAYS = 30;

export const ATTACHMENT_IMAGE_SIZE = 2000;

export const ATTACHMENT_ACCEPT = "image/*,application/pdf";

export const ATTACHMENT_STORAGE = {
  region: "auto",
  service: "s3",
  folder: "attachments",
  attempts: 3,
  timeoutMs: 20_000,
} as const;

export const ATTACHMENT_KINDS = [
  "Receipt",
  "Bill",
  "Warranty",
  "Ticket",
  "Photo",
] as const;

export const ATTACHMENT_KIND_LENGTH = 30;
