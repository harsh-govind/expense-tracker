const SIGNATURES = [
  { type: "image/jpeg", offset: 0, bytes: [0xff, 0xd8, 0xff] },
  {
    type: "image/png",
    offset: 0,
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
  { type: "image/webp", offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
  { type: "application/pdf", offset: 0, bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
];

export function detectAttachmentType(data: Uint8Array) {
  return (
    SIGNATURES.find(({ offset, bytes }) =>
      bytes.every((byte, index) => data[offset + index] === byte),
    )?.type ?? null
  );
}
