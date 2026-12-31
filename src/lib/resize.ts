// Pure resizing: no DOM, no React, so it can be tested with Node.
// Done here instead of by the browser, because canvas scaling differs between
// browsers: a large photo shrunk in one drawImage() call can come out jagged.
import type { Crop, Size } from "./fix.ts";

/** Returns `count` rows of RGBA pixels of the source, starting at row `y`. */
export type ReadRows = (y: number, count: number) => Uint8ClampedArray;

const STRIP_ROWS = 256;
const LOBES = 3;

function lanczos(x: number): number {
  if (x === 0) return 1;
  if (Math.abs(x) >= LOBES) return 0;
  const a = Math.PI * x;
  return (LOBES * Math.sin(a) * Math.sin(a / LOBES)) / (a * a);
}

type Taps = { first: number; weights: Float32Array };

/** For each output pixel along one side: which source pixels make it, and how much of each. */
function taps(start: number, length: number, out: number, source: number): Taps[] {
  const step = length / out;
  const stretch = Math.max(1, step); // when shrinking, every source pixel must count
  return Array.from({ length: out }, (_, i) => {
    const centre = start + (i + 0.5) * step - 0.5;
    const from = Math.ceil(centre - LOBES * stretch);
    const to = Math.floor(centre + LOBES * stretch);
    const first = Math.min(Math.max(from, 0), source - 1);
    const last = Math.min(Math.max(to, 0), source - 1);
    const weights = new Float32Array(last - first + 1);
    let total = 0;
    for (let s = from; s <= to; s++) {
      const weight = lanczos((s - centre) / stretch);
      // Past an edge, the edge pixel is repeated.
      weights[Math.min(Math.max(s, first), last) - first] += weight;
      total += weight;
    }
    for (let k = 0; k < weights.length; k++) weights[k] /= total;
    return { first, weights };
  });
}

/**
 * Lanczos resampling of the `box` part of a source image to `out` pixels.
 * The source is read a strip at a time, so a large photo needs little memory.
 */
export function resize(source: Size, box: Crop, out: Size, read: ReadRows): Uint8ClampedArray<ArrayBuffer> {
  const across = taps(box.x, box.width, out.width, source.width);
  const down = taps(box.y, box.height, out.height, source.height);
  const result = new Uint8ClampedArray(out.width * out.height * 4);

  // Source rows already narrowed to the output width, kept only while needed.
  const rows = new Map<number, Float32Array>();
  let next = down[0].first;

  down.forEach(({ first, weights }, y) => {
    const end = first + weights.length;
    while (next < end) {
      const count = Math.min(STRIP_ROWS, source.height - next);
      const pixels = read(next, count);
      for (let r = 0; r < count; r++) {
        if (next + r < first) continue;
        const row = new Float32Array(out.width * 3);
        for (let x = 0; x < out.width; x++) {
          const tap = across[x];
          let at = (r * source.width + tap.first) * 4;
          let red = 0;
          let green = 0;
          let blue = 0;
          for (let k = 0; k < tap.weights.length; k++, at += 4) {
            const w = tap.weights[k];
            red += pixels[at] * w;
            green += pixels[at + 1] * w;
            blue += pixels[at + 2] * w;
          }
          row[x * 3] = red;
          row[x * 3 + 1] = green;
          row[x * 3 + 2] = blue;
        }
        rows.set(next + r, row);
      }
      next += count;
    }
    for (const key of rows.keys()) if (key < first) rows.delete(key);

    const sum = new Float32Array(out.width * 3);
    for (let k = 0; k < weights.length; k++) {
      const row = rows.get(first + k)!;
      const w = weights[k];
      for (let i = 0; i < sum.length; i++) sum[i] += row[i] * w;
    }
    for (let x = 0; x < out.width; x++) {
      const at = (y * out.width + x) * 4;
      result[at] = sum[x * 3];
      result[at + 1] = sum[x * 3 + 1];
      result[at + 2] = sum[x * 3 + 2];
      result[at + 3] = 255;
    }
  });
  return result;
}

/**
 * Light unsharp mask on brightness. No pixel is pushed past the darkest or
 * lightest of its neighbours, so edges cannot get halos.
 */
export function sharpen(pixels: Uint8ClampedArray, { width, height }: Size, amount: number): Uint8ClampedArray<ArrayBuffer> {
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) {
    light[i] = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
  }
  const out = new Uint8ClampedArray(pixels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let blur = 0;
      let low = 255;
      let high = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const value = light[Math.min(Math.max(y + dy, 0), height - 1) * width + Math.min(Math.max(x + dx, 0), width - 1)];
          blur += value * (2 - Math.abs(dx)) * (2 - Math.abs(dy));
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
      }
      const here = light[y * width + x];
      const change = Math.min(Math.max(here + amount * (here - blur / 16), low), high) - here;
      const at = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) out[at + c] = pixels[at + c] + change;
    }
  }
  return out;
}
