// Pure checking logic: no DOM, no React, so it can be tested with Node.
import type { Rule } from "./rules.ts";

export type DetectedFormat = "jpeg" | "png" | "gif" | "webp" | "bmp" | "tiff" | "pdf" | "heic";

export type FileInfo = {
  sizeBytes: number;
  /** Read from the file's bytes. null if not recognised. */
  format: DetectedFormat | null;
  /** True if the file is damaged or cut off. */
  corrupt: boolean;
  /** Missing when the image could not be decoded. */
  width?: number;
  height?: number;
};

export type Check = {
  name: "File" | "Format" | "Size" | "Dimensions";
  passed: boolean;
  message: string;
};

export const FORMAT_NAMES: Record<DetectedFormat, string> = {
  jpeg: "JPEG",
  png: "PNG",
  gif: "GIF",
  webp: "WebP",
  bmp: "BMP",
  tiff: "TIFF",
  pdf: "PDF",
  heic: "HEIC",
};

function matches(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((value, i) => bytes[offset + i] === value);
}

const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0));

/** Identify a file by its first bytes. The name and extension are ignored. */
export function detectFormat(bytes: Uint8Array): DetectedFormat | null {
  if (matches(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (matches(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (matches(bytes, ascii("GIF87a")) || matches(bytes, ascii("GIF89a"))) return "gif";
  if (matches(bytes, ascii("RIFF")) && matches(bytes, ascii("WEBP"), 8)) return "webp";
  if (matches(bytes, ascii("%PDF-"))) return "pdf";
  if (matches(bytes, [0x49, 0x49, 0x2a, 0x00]) || matches(bytes, [0x4d, 0x4d, 0x00, 0x2a])) return "tiff";
  if (matches(bytes, ascii("ftyp"), 4)) {
    const brand = String.fromCharCode(...bytes.subarray(8, 12));
    if (["heic", "heix", "heif", "mif1", "msf1"].includes(brand)) return "heic";
  }
  if (matches(bytes, ascii("BM"))) return "bmp";
  return null;
}

/**
 * Browsers often display a half-downloaded JPEG or PNG without any error,
 * so look for the end-of-file marker ourselves. Needs the whole file.
 */
export function isTruncated(bytes: Uint8Array, format: DetectedFormat | null): boolean {
  if (format === "png") {
    for (let i = bytes.length - 8; i >= 8; i--) {
      if (matches(bytes, ascii("IEND"), i)) return false;
    }
    return true;
  }
  if (format === "jpeg") {
    // Skip over header segments (an EXIF thumbnail has its own end marker).
    let i = 2;
    while (i + 3 < bytes.length && bytes[i] === 0xff) {
      const marker = bytes[i + 1];
      if (marker === 0xff) {
        i += 1; // padding
        continue;
      }
      if (marker === 0xda) {
        // Image data starts here; the end marker must appear after it.
        for (let j = i + 2; j + 1 < bytes.length; j++) {
          if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) return false;
        }
        return true;
      }
      i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
    }
    return true;
  }
  return false;
}

/**
 * One decimal place. `round` is chosen so a file just over a limit never
 * displays as equal to it (50.01 KB shows as 50.1 KB, not 50 KB).
 */
export function formatKB(bytes: number, round: (n: number) => number = Math.round): string {
  if (bytes < 1024) return `${bytes} bytes`;
  return `${round((bytes / 1024) * 10) / 10} KB`;
}

export function sizeRequirement({ minKB, maxKB }: Rule): string | null {
  if (minKB !== undefined && maxKB !== undefined) return `${minKB}-${maxKB} KB`;
  if (minKB !== undefined) return `at least ${minKB} KB`;
  if (maxKB !== undefined) return `${maxKB} KB or less`;
  return null;
}

export function dimensionRequirement({ type, widthPx, heightPx }: Rule): string | null {
  if (type === "document") return null;
  if (widthPx !== undefined && heightPx !== undefined) return `${widthPx}x${heightPx} px`;
  if (widthPx !== undefined) return `${widthPx} px wide`;
  if (heightPx !== undefined) return `${heightPx} px tall`;
  return null;
}

function checkFormat(rule: Rule, info: FileInfo): Check | null {
  const actual = info.format ? FORMAT_NAMES[info.format] : "an unrecognised type";
  if (!rule.formats?.length) {
    return info.format ? null : { name: "Format", passed: false, message: "Unrecognised file type." };
  }
  const required = rule.formats.map((f) => FORMAT_NAMES[f]).join(" or ");
  const passed = rule.formats.some((f) => f === info.format);
  return {
    name: "Format",
    passed,
    message: passed ? `${actual}. Must be ${required}.` : `Wrong format: ${actual}. Must be ${required}.`,
  };
}

function checkSize(rule: Rule, { sizeBytes }: FileInfo): Check | null {
  const required = sizeRequirement(rule);
  if (required === null) return null;
  const tooSmall = rule.minKB !== undefined && sizeBytes < rule.minKB * 1024;
  const tooLarge = rule.maxKB !== undefined && sizeBytes > rule.maxKB * 1024;
  let message = `${formatKB(sizeBytes)}. Must be ${required}.`;
  if (tooSmall) message = `Too small: ${formatKB(sizeBytes, Math.floor)}. Must be ${required}.`;
  if (tooLarge) message = `Too large: ${formatKB(sizeBytes, Math.ceil)}. Must be ${required}.`;
  return { name: "Size", passed: !tooSmall && !tooLarge, message };
}

function checkDimensions(rule: Rule, { width, height }: FileInfo): Check | null {
  const required = dimensionRequirement(rule);
  if (required === null) return null;
  if (width === undefined || height === undefined) {
    return { name: "Dimensions", passed: false, message: `Could not read dimensions. Must be ${required}.` };
  }
  const passed =
    (rule.widthPx === undefined || width === rule.widthPx) &&
    (rule.heightPx === undefined || height === rule.heightPx);
  const actual = `${width}x${height} px`;
  return {
    name: "Dimensions",
    passed,
    message: passed ? `${actual}. Must be ${required}.` : `Wrong dimensions: ${actual}. Must be ${required}.`,
  };
}

/** A file is ready only if every returned check passed. */
export function checkFile(rule: Rule, info: FileInfo): Check[] {
  const checks: (Check | null)[] = [
    info.sizeBytes === 0
      ? { name: "File", passed: false, message: "This file is empty." }
      : info.corrupt
        ? { name: "File", passed: false, message: "This file is damaged or incomplete. Choose another copy." }
        : null,
    checkFormat(rule, info),
    checkSize(rule, info),
    checkDimensions(rule, info),
  ];
  return checks.filter((check) => check !== null);
}
