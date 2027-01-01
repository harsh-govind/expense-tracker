import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";

import {
  decryptAttachment,
  encryptAttachment,
  parseAttachmentKey,
} from "@/lib/attachment/attachment-crypto";

const key = randomBytes(32);

const data = new TextEncoder().encode("%PDF- a private bill");

test("only the right key and owner can open a file", () => {
  const file = encryptAttachment(key, "user/one", data);
  assert.deepEqual(decryptAttachment(key, "user/one", file), data);
  assert.equal(Buffer.from(file).includes("private bill"), false);
  assert.throws(() => decryptAttachment(randomBytes(32), "user/one", file));
  assert.throws(() => decryptAttachment(key, "user/two", file));
});

test("a changed file is refused", () => {
  const file = encryptAttachment(key, "user/one", data);
  file[file.length - 1] ^= 1;
  assert.throws(() => decryptAttachment(key, "user/one", file));
  assert.throws(() => decryptAttachment(key, "user/one", data));
});

test("the key has to be 32 bytes", () => {
  assert.equal(parseAttachmentKey(key.toString("base64"))?.length, 32);
  assert.equal(parseAttachmentKey("short"), null);
  assert.equal(parseAttachmentKey(undefined), null);
});
