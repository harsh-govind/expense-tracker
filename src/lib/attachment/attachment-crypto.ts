import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";

const VERSION = 1;

const KEY_BYTES = 32;

const IV_BYTES = 12;

const TAG_BYTES = 16;

const HEADER_BYTES = 1 + IV_BYTES + TAG_BYTES;

export function parseAttachmentKey(value: string | undefined) {
  const key = Buffer.from(value ?? "", "base64");
  return key.length === KEY_BYTES ? key : null;
}

export function encryptAttachment(
  key: Buffer,
  owner: string,
  data: Uint8Array,
) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: TAG_BYTES,
  });
  cipher.setAAD(Buffer.from(owner));
  const body = Buffer.concat([cipher.update(data), cipher.final()]);

  return new Uint8Array(
    Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), body]),
  );
}

export function decryptAttachment(
  key: Buffer,
  owner: string,
  file: Uint8Array,
) {
  const data = Buffer.from(file);

  if (data.length < HEADER_BYTES || data[0] !== VERSION) {
    throw new Error("Unknown attachment format");
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    data.subarray(1, 1 + IV_BYTES),
    { authTagLength: TAG_BYTES },
  );
  decipher.setAAD(Buffer.from(owner));
  decipher.setAuthTag(data.subarray(1 + IV_BYTES, HEADER_BYTES));

  return new Uint8Array(
    Buffer.concat([
      decipher.update(data.subarray(HEADER_BYTES)),
      decipher.final(),
    ]),
  );
}
