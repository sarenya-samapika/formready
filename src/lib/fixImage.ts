// Browser-only. Crops and re-encodes on this device; nothing is sent anywhere.
import { makeJpeg, outputSize, type Crop, type FixResult, type Size } from "./fix.ts";
import { resize, sharpen } from "./resize.ts";
import type { Rule } from "./rules.ts";

/** How much to sharpen after shrinking. */
const SHARPEN = 0.3;

function context2d(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas");
  return context;
}

/** The crop of the original at this pixel size, on a new canvas. */
function scaled(image: HTMLImageElement, crop: Crop, size: Size): HTMLCanvasElement {
  // The whole source pixels the crop touches, copied 1:1 a strip at a time.
  const left = Math.floor(crop.x);
  const top = Math.floor(crop.y);
  const region = { width: Math.ceil(crop.x + crop.width) - left, height: Math.ceil(crop.y + crop.height) - top };
  const strip = document.createElement("canvas");
  strip.width = region.width;
  const read = (y: number, count: number) => {
    strip.height = count;
    const context = context2d(strip);
    // JPEG has no transparency, and the crop may reach past the image: both are white.
    context.fillStyle = "white";
    context.fillRect(0, 0, region.width, count);
    context.drawImage(image, -left, -(top + y));
    return context.getImageData(0, 0, region.width, count).data;
  };

  let pixels = resize(region, { ...crop, x: crop.x - left, y: crop.y - top }, size, read);
  if (crop.width > size.width * 1.5) pixels = sharpen(pixels, size, SHARPEN);
  strip.width = strip.height = 0; // iOS is slow to free canvas memory

  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  context2d(canvas).putImageData(new ImageData(pixels, size.width, size.height), 0, 0);
  return canvas;
}

/**
 * `url` is the preview URL of the chosen file: the original's own bytes, so
 * nothing is compressed twice. An <img> applies EXIF rotation, so the crop box
 * and the canvas both see the picture the right way up.
 */
export async function fixImage(url: string, rule: Rule, crop: Crop): Promise<FixResult> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // Lets the page show "Working…" before the pixel work starts.
    await new Promise((done) => setTimeout(done, 30));

    // Trying another quality reuses the resized picture.
    let canvas: HTMLCanvasElement | undefined;
    const encode = async (size: Size, quality: number) => {
      if (canvas?.width !== size.width || canvas.height !== size.height) canvas = scaled(image, crop, size);
      const blob = await new Promise<Blob | null>((done) => canvas!.toBlob(done, "image/jpeg", quality));
      if (!blob) throw new Error("could not encode");
      return new Uint8Array(await blob.arrayBuffer());
    };

    return await makeJpeg(rule, outputSize(rule, crop), encode);
  } catch {
    return { ok: false, reason: "Your browser could not process this image. It may be too large for this device." };
  }
}
