// Pure ZIP building: no DOM, no React, so it can be tested with Node.
// Files are stored without compression, because JPEG, PNG and PDF are already compressed.
import type { DetectedFormat } from "./check.ts";

export type ZipEntry = { name: string; bytes: Uint8Array };

const EXTENSIONS: Record<DetectedFormat, string> = {
  jpeg: "jpg",
  png: "png",
  pdf: "pdf",
  gif: "gif",
  webp: "webp",
  bmp: "bmp",
  tiff: "tif",
  heic: "heic",
};

/** Names Windows will not let you save, whatever the extension. */
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/;

/**
 * One file name per item, made from its label: "Photo" becomes "photo.jpg".
 * Repeats get a number, so no two names are the same.
 */
export function zipNames(items: { label: string; format: DetectedFormat | null }[]): string[] {
  const used = new Set<string>();
  return items.map(({ label, format }) => {
    let base =
      label
        .toLowerCase()
        // Marks are kept, because Indian scripts need them.
        .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
        .slice(0, 60)
        .replace(/^-+|-+$/g, "") || "file";
    if (RESERVED.test(base)) base += "-file";
    const extension = format ? `.${EXTENSIONS[format]}` : "";
    let name = base + extension;
    for (let n = 2; used.has(name); n++) name = `${base}-${n}${extension}`;
    used.add(name);
    return name;
  });
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Little-endian 16 and 32 bit numbers, as the ZIP format wants them. */
function record(...fields: [2 | 4, number][]): Uint8Array {
  const out = new Uint8Array(fields.reduce((sum, [width]) => sum + width, 0));
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [width, value] of fields) {
    if (width === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += width;
  }
  return out;
}

function join(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function makeZip(entries: ZipEntry[], now = new Date()): Uint8Array<ArrayBuffer> {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const UTF8_NAMES = 0x0800;

  const files: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const { name, bytes } of entries) {
    const encoded = new TextEncoder().encode(name);
    // Shared by both headers: version, flags, method (stored), time, date, checksum, sizes, name length, extra.
    const common: [2 | 4, number][] = [
      [2, 20], [2, UTF8_NAMES], [2, 0], [2, time], [2, date],
      [4, crc32(bytes)], [4, bytes.length], [4, bytes.length], [2, encoded.length], [2, 0],
    ];
    const local = record([4, 0x04034b50], ...common);
    files.push(local, encoded, bytes);
    directory.push(
      record([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]),
      encoded,
    );
    offset += local.length + encoded.length + bytes.length;
  }

  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(
    [4, 0x06054b50], [2, 0], [2, 0], [2, entries.length], [2, entries.length], [4, size], [4, offset], [2, 0],
  );
  return join([...files, ...directory, end]);
}
