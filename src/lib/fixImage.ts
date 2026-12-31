// Browser-only. Crops and re-encodes on this device; nothing is sent anywhere.
import { makeJpeg, outputSize, type Crop, type FixResult, type Size } from "./fix.ts";
import type { Rule } from "./rules.ts";

/**
 * `url` is the preview URL of the chosen file. An <img> applies EXIF rotation,
 * so the crop box and the canvas both see the picture the right way up.
 */
export async function fixImage(url: string, rule: Rule, crop: Crop): Promise<FixResult> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");

    const encode = async ({ width, height }: Size, quality: number) => {
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no canvas");
      // JPEG has no transparency; without this, clear areas turn black.
      context.fillStyle = "white";
      context.fillRect(0, 0, width, height);
      context.imageSmoothingQuality = "high";
      context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (!blob) throw new Error("could not encode");
      return new Uint8Array(await blob.arrayBuffer());
    };

    return await makeJpeg(rule, outputSize(rule, crop), encode);
  } catch {
    return { ok: false, reason: "Your browser could not process this image. It may be too large for this device." };
  }
}
