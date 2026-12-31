import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFile, detectFormat, isTruncated } from "./check.ts";
import { centredView, cropAspect, cropRect, defaultView, fitZoom, makeJpeg, outputSize, padJpeg, ruleProblem, whiteBarsWarning, type Encode } from "./fix.ts";
import { SAMPLE_RULES, type Rule } from "./rules.ts";

const photo = SAMPLE_RULES[0];
const source = { width: 4000, height: 3000 };

/** A minimal JPEG layout of the given length: SOI, APP0, scan, end marker. */
function jpeg(length: number): Uint8Array {
  const bytes = new Uint8Array(length).fill(0x11);
  bytes.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xda, 0x00, 0x02]);
  bytes.set([0xff, 0xd9], length - 2);
  return bytes;
}

/** Pretend encoder: the file grows with quality and pixel count. */
const encoder = (bytesPerPixel: number): Encode => async ({ width, height }, quality) =>
  jpeg(Math.max(20, Math.round(width * height * bytesPerPixel * quality)));

test("the default crop is centred, largest, and locked to the rule's shape", () => {
  const crop = cropRect(source, cropAspect(photo, source), centredView(source));
  assert.equal(crop.height, 3000);
  assert.ok(Math.abs(crop.width / crop.height - 200 / 230) < 1e-9);
  assert.ok(Math.abs(crop.x + crop.width / 2 - 2000) < 1e-9);
  assert.equal(crop.y, 0);
});

test("zooming shrinks the box and dragging cannot leave the image", () => {
  const crop = cropRect(source, 1, { zoom: 2, cx: -500, cy: 99999 });
  assert.deepEqual(crop, { x: 0, y: 1500, width: 1500, height: 1500 });
});

test("zooming out fits the whole image, centred, with room for white borders", () => {
  // Box wider than the image's shape: borders left and right.
  const wide = cropRect(source, 2, { ...centredView(source), zoom: 0 });
  assert.deepEqual(wide, { x: -1000, y: 0, width: 6000, height: 3000 });
  // Box taller than the image's shape: borders above and below.
  const tall = cropRect(source, 1, { zoom: fitZoom(source, 1), cx: 0, cy: 0 });
  assert.deepEqual(tall, { x: 0, y: -500, width: 4000, height: 4000 });
  assert.equal(fitZoom(source, 4000 / 3000), 1);
});

test("part-way out, the image is centred on the short side and slides on the long one", () => {
  // A square box 3750 px across: taller than the image, narrower than it.
  const crop = cropRect(source, 1, { zoom: 0.8, cx: 0, cy: 0 });
  assert.deepEqual(crop, { x: 0, y: -375, width: 3750, height: 3750 });
});

test("signatures start fitted and photos start cropped", () => {
  const [photoRule, signatureRule] = SAMPLE_RULES;
  assert.equal(defaultView(photoRule, source).zoom, 1);
  const crop = cropRect(source, cropAspect(signatureRule, source), defaultView(signatureRule, source));
  assert.ok(crop.x <= 0 && crop.y <= 0);
  assert.ok(crop.x + crop.width >= source.width && crop.y + crop.height >= source.height);
});

test("photo rules always start on Fill box, whatever the image's shape", () => {
  for (const shape of [source, { width: 3000, height: 4000 }, { width: 5000, height: 500 }]) {
    const crop = cropRect(shape, cropAspect(photo, shape), defaultView(photo, shape));
    assert.equal(defaultView(photo, shape).zoom, 1);
    assert.equal(whiteBarsWarning(photo, shape, crop, outputSize(photo, crop)), undefined);
  }
});

test("warns about white bars on photos, but not on signatures", () => {
  const [photoRule, signatureRule] = SAMPLE_RULES;
  const warn = (rule: Rule, zoom: number) => {
    const crop = cropRect(source, cropAspect(rule, source), { ...centredView(source), zoom });
    return whiteBarsWarning(rule, source, crop, outputSize(rule, crop));
  };
  assert.match(warn(photoRule, 0)!, /white bars/);
  assert.equal(warn(photoRule, 1), undefined);
  assert.equal(warn(photoRule, 2), undefined);
  assert.equal(warn(photoRule, 0.999), undefined); // too thin to see
  assert.equal(warn(signatureRule, 0), undefined);
});

test("the output size is exact, or follows the crop's shape", () => {
  assert.deepEqual(outputSize(photo, { width: 2608.7, height: 3000 }), { width: 200, height: 230 });
  const anyRule: Rule = { id: "x", label: "Any" };
  assert.deepEqual(outputSize({ ...anyRule, widthPx: 400 }, source), { width: 400, height: 300 });
  assert.deepEqual(outputSize({ ...anyRule, heightPx: 300 }, source), { width: 400, height: 300 });
  assert.deepEqual(outputSize(anyRule, { width: 800, height: 600 }), { width: 800, height: 600 });
});

test("padding keeps a valid JPEG of the requested size", () => {
  const original = jpeg(100);
  for (const target of [104, 500, 65637, 65638, 65640, 200_000]) {
    const out = padJpeg(original, target);
    assert.equal(out.length, target);
    assert.equal(detectFormat(out), "jpeg");
    assert.equal(isTruncated(out, "jpeg"), false);
    // Removing the comment segments gives back the original bytes.
    let at = 8; // after SOI and APP0
    while (out[at + 1] === 0xfe) at += 2 + ((out[at + 2] << 8) | out[at + 3]);
    assert.deepEqual([...out.subarray(0, 8), ...out.subarray(at)], [...original]);
  }
  assert.equal(padJpeg(original, 101).length, 104);
  assert.equal(padJpeg(original, 50).length, 100);
});

async function fixAndCheck(rule: Rule, bytesPerPixel: number) {
  const result = await makeJpeg(rule, outputSize(rule, source), encoder(bytesPerPixel));
  assert.ok(result.ok);
  const info = { sizeBytes: result.bytes.length, format: detectFormat(result.bytes), corrupt: false, ...result.size };
  assert.deepEqual(checkFile(rule, info).filter((c) => !c.passed), []);
  return result;
}

test("lowers quality to get under the maximum", async () => {
  const result = await fixAndCheck(photo, 2); // about 90 KB at full quality
  assert.ok(result.quality < 1);
  assert.equal(result.padded, false);
});

test("picks the highest quality that fits, not the middle of the range", async () => {
  const size = { width: 200, height: 230 };
  const result = await makeJpeg(photo, size, encoder(2));
  assert.ok(result.ok);
  const next = await encoder(2)(size, result.quality + 0.01);
  assert.ok(next.length > photo.maxKB! * 1024);
});

test("pads a result that is under the minimum", async () => {
  const result = await fixAndCheck(photo, 0.1); // about 4.5 KB at full quality
  assert.equal(result.quality, 1);
  assert.equal(result.padded, true);
});

test("shrinks the image only when the rule sets no dimensions", async () => {
  const result = await fixAndCheck({ id: "x", label: "Any", maxKB: 100 }, 0.5);
  assert.ok(result.size.width < 4000);
});

test("explains rules that cannot be met", async () => {
  assert.match(ruleProblem({ ...photo, formats: ["png"] })!, /only make JPEG/);
  assert.match(ruleProblem({ ...photo, minKB: 60 })!, /minimum size is larger/);
  assert.match(ruleProblem({ ...photo, widthPx: 10_000, heightPx: 10_000 })!, /too large/);
  assert.equal(ruleProblem(photo), null);

  const tooSmall = await makeJpeg({ ...photo, minKB: 1, maxKB: 2 }, { width: 200, height: 230 }, encoder(2));
  assert.ok(!tooSmall.ok);
  assert.match(tooSmall.reason, /larger than 2 KB/);
});
