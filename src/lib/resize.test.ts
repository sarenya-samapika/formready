import assert from "node:assert/strict";
import { test } from "node:test";
import { resize, sharpen } from "./resize.ts";

/** A grey image made from a function of x and y. */
function grey(width: number, height: number, value: (x: number, y: number) => number) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) pixels.set([value(x, y), value(x, y), value(x, y), 255], (y * width + x) * 4);
  }
  return pixels;
}
const reader = (pixels: Uint8ClampedArray, width: number) => (y: number, count: number) =>
  pixels.subarray(y * width * 4, (y + count) * width * 4);
const reds = (pixels: Uint8ClampedArray) => [...pixels].filter((_, i) => i % 4 === 0);
const whole = (width: number, height: number) => ({ x: 0, y: 0, width, height });

test("the same size gives back the same pixels", () => {
  const size = { width: 5, height: 600 }; // taller than one strip
  const source = grey(5, 600, (x, y) => (x * 40 + y) % 256);
  assert.deepEqual(resize(size, whole(5, 600), size, reader(source, 5)), source);
});

test("shrinking fine stripes gives even grey, not a false pattern", () => {
  const source = grey(1000, 1000, (x) => (x % 2 ? 255 : 0));
  const out = resize({ width: 1000, height: 1000 }, whole(1000, 1000), { width: 73, height: 73 }, reader(source, 1000));
  // Away from the edges, every pixel is close to the average.
  for (const value of reds(out).filter((_, i) => i % 73 > 3 && i % 73 < 69)) assert.ok(Math.abs(value - 127.5) < 3, `${value}`);
});

test("only the box is used", () => {
  const source = grey(100, 100, (x) => (x < 50 ? 0 : 200));
  const box = { x: 70, y: 10, width: 20, height: 20 };
  const out = resize({ width: 100, height: 100 }, box, { width: 4, height: 4 }, reader(source, 100));
  assert.deepEqual(reds(out), Array(16).fill(200));
});

test("sharpening steepens a soft edge without overshooting it", () => {
  const values = [50, 50, 60, 100, 140, 150, 150];
  const size = { width: values.length, height: 3 };
  const out = reds(sharpen(grey(size.width, 3, (x) => values[x]), size, 0.5)).slice(0, values.length);
  assert.ok(out[2] < 60 && out[4] > 140);
  assert.ok(Math.min(...out) >= 50 && Math.max(...out) <= 150);
});
