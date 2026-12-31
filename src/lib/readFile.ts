// Browser-only. Reads a file on this device; nothing is sent anywhere.
import { detectFormat, isTruncated, type FileInfo } from "./check.ts";

/** Larger files are not loaded into memory; only their type and size are checked. */
const MAX_DECODE_BYTES = 30 * 1024 * 1024;

const PREVIEW_TYPES = { jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", bmp: "image/bmp" };

export type LoadedFile = {
  name: string;
  /** The file itself, for the ZIP download. It stays on this device. */
  blob: File;
  info: FileInfo;
  /** Object URL of a decodable image. The caller must revoke it. */
  previewUrl?: string;
};

export async function readFile(file: File): Promise<LoadedFile> {
  const info: FileInfo = { sizeBytes: file.size, format: null, corrupt: false };
  const loaded: LoadedFile = { name: file.name, blob: file, info };
  try {
    const tooBig = file.size > MAX_DECODE_BYTES;
    const bytes = new Uint8Array(await (tooBig ? file.slice(0, 16) : file).arrayBuffer());
    info.format = detectFormat(bytes);
    const format = info.format;
    if (tooBig || format === null || !(format in PREVIEW_TYPES)) return loaded;

    // Use the detected type, so a wrong extension does not matter.
    const type = PREVIEW_TYPES[format as keyof typeof PREVIEW_TYPES];
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      info.width = image.naturalWidth;
      info.height = image.naturalHeight;
      info.corrupt = isTruncated(bytes, format);
      loaded.previewUrl = url;
    } catch {
      URL.revokeObjectURL(url);
      info.corrupt = true;
    }
  } catch {
    // The file could not be read at all (moved, deleted or no permission).
    info.corrupt = true;
  }
  return loaded;
}
