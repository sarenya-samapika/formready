// Pure fixing logic: no DOM, no React, so it can be tested with Node.
import type { Rule } from "./rules.ts";

export type Size = { width: number; height: number };
/** A rectangle in the original image's pixels. It may reach past the image; that part is white. */
export type Crop = Size & { x: number; y: number };
/** What the user controls: zoom (1 fills the box from the image) and the centre of the box. */
export type CropView = { zoom: number; cx: number; cy: number };

export const MAX_ZOOM = 8;
const MIN_QUALITY = 10;
const MAX_PIXELS = 16_000_000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Width divided by height. Keeps the image's own shape unless the rule sets both sides. */
export function cropAspect(rule: Rule, source: Size): number {
  return rule.widthPx && rule.heightPx ? rule.widthPx / rule.heightPx : source.width / source.height;
}

export function centredView(source: Size): CropView {
  return { zoom: 1, cx: source.width / 2, cy: source.height / 2 };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The zoom (1 or less) at which the whole image is just inside the box. */
export function fitZoom(source: Size, aspect: number): number {
  const scaledHeight = source.height * aspect;
  return Math.min(source.width, scaledHeight) / Math.max(source.width, scaledHeight);
}

export function defaultView(rule: Rule, source: Size): CropView {
  const view = centredView(source);
  return rule.fitWholeImage ? { ...view, zoom: fitZoom(source, cropAspect(rule, source)) } : view;
}

/**
 * The crop box: the given shape, at any zoom from "whole image" to MAX_ZOOM.
 * Along a side where the image is bigger than the box, the box stays inside the
 * image. Where the box is bigger, the image is centred in it.
 */
export function cropRect(source: Size, aspect: number, view: CropView): Crop {
  const zoom = clamp(view.zoom, fitZoom(source, aspect), MAX_ZOOM);
  const width = Math.min(source.width, source.height * aspect) / zoom;
  const height = width / aspect;
  const place = (centre: number, box: number, image: number) =>
    box > image ? (image - box) / 2 : clamp(centre - box / 2, 0, image - box);
  return {
    x: place(view.cx, width, source.width),
    y: place(view.cy, height, source.height),
    width,
    height,
  };
}

/** Pixel size of the fixed file. */
export function outputSize({ widthPx, heightPx }: Rule, crop: Size): Size {
  const ratio = crop.width / crop.height;
  if (widthPx && heightPx) return { width: widthPx, height: heightPx };
  if (widthPx) return { width: widthPx, height: Math.max(1, Math.round(widthPx / ratio)) };
  if (heightPx) return { width: Math.max(1, Math.round(heightPx * ratio)), height: heightPx };
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (crop.width * crop.height)));
  return {
    width: Math.max(1, Math.floor(crop.width * scale)),
    height: Math.max(1, Math.floor(crop.height * scale)),
  };
}

/**
 * A gentle warning when a photo rule's result has white bars. Judged from where
 * the crop box is, so a photo taken against a white wall is not flagged.
 */
export function whiteBarsWarning(rule: Rule, source: Size, crop: Crop, output: Size): string | undefined {
  if (rule.fitWholeImage) return; // signatures are meant to be padded
  const widest = (past: number, box: number, pixels: number) => (Math.max(0, past) / box) * pixels;
  const bar = Math.max(
    widest(-crop.x, crop.width, output.width),
    widest(crop.x + crop.width - source.width, crop.width, output.width),
    widest(-crop.y, crop.height, output.height),
    widest(crop.y + crop.height - source.height, crop.height, output.height),
  );
  // Under half a pixel would not be visible.
  if (bar >= 0.5) return "This photo has white bars. Use Fill box for passport-style photos.";
}

/** Why no image could ever be fixed to meet this rule, or null if it can be tried. */
export function ruleProblem(rule: Rule): string | null {
  const { formats, minKB, maxKB, widthPx, heightPx } = rule;
  if (formats?.length && !formats.includes("jpeg")) {
    return "Fix it can only make JPEG files, but this rule does not allow JPEG.";
  }
  if (minKB !== undefined && maxKB !== undefined && minKB > maxKB) {
    return "The minimum size is larger than the maximum size. Edit the rule.";
  }
  if (minKB !== undefined && minKB * 1024 > MAX_FILE_BYTES) {
    return "The minimum size is over 20 MB, which is too large to make here. Check the rule.";
  }
  if ((widthPx ?? 1) % 1 !== 0 || (heightPx ?? 1) % 1 !== 0) {
    return "Width and height must be whole numbers of pixels. Edit the rule.";
  }
  if ((widthPx ?? 1) * (heightPx ?? 1) > MAX_PIXELS) {
    return "The required pixel size is too large to make in a browser. Check the rule.";
  }
  return null;
}

/**
 * Make a JPEG bigger without touching the picture, by adding comment (COM)
 * segments, which every JPEG reader skips. Adds at least 4 bytes, the size of
 * an empty segment.
 */
export function padJpeg(bytes: Uint8Array, targetBytes: number): Uint8Array<ArrayBuffer> {
  let extra = targetBytes - bytes.length;
  if (extra <= 0) return new Uint8Array(bytes);
  extra = Math.max(extra, 4);

  // Insert after the APPn headers, because JFIF and EXIF must come first.
  let at = 2;
  while (at + 3 < bytes.length && bytes[at] === 0xff && bytes[at + 1] >= 0xe0 && bytes[at + 1] <= 0xef) {
    at += 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
  }

  const out = new Uint8Array(bytes.length + extra);
  out.set(bytes.subarray(0, at));
  let pos = at;
  while (extra > 0) {
    let segment = Math.min(extra, 65537); // marker (2) + length (2) + up to 65533
    if (extra - segment > 0 && extra - segment < 4) segment -= 4; // leave room for the last one
    const length = segment - 2;
    out.set([0xff, 0xfe, length >> 8, length & 0xff], pos);
    pos += segment; // the comment itself stays as zeros
    extra -= segment;
  }
  out.set(bytes.subarray(at), pos);
  return out;
}

/** Makes a JPEG of the cropped image at this pixel size. `quality` is 0 to 1. */
export type Encode = (size: Size, quality: number) => Promise<Uint8Array>;

export type FixResult =
  | { ok: true; bytes: Uint8Array<ArrayBuffer>; size: Size; quality: number; padded: boolean }
  | { ok: false; reason: string };

/** Find the best quality that fits under the maximum, then pad up to the minimum. */
export async function makeJpeg(rule: Rule, startSize: Size, encode: Encode): Promise<FixResult> {
  const problem = ruleProblem(rule);
  if (problem) return { ok: false, reason: problem };

  const minBytes = rule.minKB === undefined ? 0 : Math.ceil(rule.minKB * 1024);
  const maxBytes = rule.maxKB === undefined ? Infinity : Math.floor(rule.maxKB * 1024);
  // With no required pixel size, the image may be shrunk to get under the maximum.
  const canShrink = !rule.widthPx && !rule.heightPx;

  let size = startSize;
  let quality = 100;
  let bytes = await encode(size, 1);

  if (bytes.length > maxBytes) {
    quality = MIN_QUALITY;
    bytes = await encode(size, quality / 100);
    while (bytes.length > maxBytes && canShrink && Math.min(size.width, size.height) > 50) {
      size = { width: Math.round(size.width * 0.8), height: Math.round(size.height * 0.8) };
      bytes = await encode(size, quality / 100);
    }
    if (bytes.length > maxBytes) {
      return {
        ok: false,
        reason:
          `Even at very low quality, a ${size.width}x${size.height} px image is larger than ${rule.maxKB} KB. ` +
          "Zoom in on a plainer area, or check the maximum size and dimensions in the rule.",
      };
    }
    let low = MIN_QUALITY + 1;
    let high = 99;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const attempt = await encode(size, middle / 100);
      if (attempt.length <= maxBytes) {
        bytes = attempt;
        quality = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
  }

  const padded = bytes.length < minBytes;
  // Aim a little above the minimum, but no more than halfway to the maximum.
  const target = minBytes + Math.min(1024, Math.floor((maxBytes - minBytes) / 2));
  const out = padded ? padJpeg(bytes, target) : new Uint8Array(bytes);
  if (out.length > maxBytes) {
    return { ok: false, reason: "The size range in this rule is too narrow to hit. Widen it by at least 1 KB." };
  }
  return { ok: true, bytes: out, size, quality: quality / 100, padded };
}
