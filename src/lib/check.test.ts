import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFile, detectFormat, isTruncated, type FileInfo } from "./check.ts";
import { SAMPLE_RULES, type Rule } from "./rules.ts";

const photo = SAMPLE_RULES[0];
const good: FileInfo = { sizeBytes: 30 * 1024, format: "jpeg", corrupt: false, width: 200, height: 230 };

const failures = (rule: Rule, info: FileInfo) =>
  checkFile(rule, info).filter((c) => !c.passed).map((c) => c.message);

test("detects the format from bytes", () => {
  assert.equal(detectFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "jpeg");
  assert.equal(detectFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "png");
  assert.equal(detectFormat(new TextEncoder().encode("%PDF-1.7")), "pdf");
  assert.equal(detectFormat(new TextEncoder().encode("hello")), null);
  assert.equal(detectFormat(new Uint8Array()), null);
});

test("detects cut-off JPEG and PNG files", () => {
  // Start, APP1 holding a thumbnail end marker, start of scan, data.
  const cut = [0xff, 0xd8, 0xff, 0xe1, 0x00, 0x04, 0xff, 0xd9, 0xff, 0xda, 0x00, 0x02, 0x11, 0x22];
  assert.equal(isTruncated(new Uint8Array(cut), "jpeg"), true);
  assert.equal(isTruncated(new Uint8Array([...cut, 0xff, 0xd9]), "jpeg"), false);
  assert.equal(isTruncated(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "png"), true);
});

test("a file meeting every rule passes all checks", () => {
  assert.equal(checkFile(photo, good).length, 3);
  assert.deepEqual(failures(photo, good), []);
});

test("size limits are inclusive and use 1 KB = 1024 bytes", () => {
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 20 * 1024 }), []);
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 50 * 1024 }), []);
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 412 * 1024 }), ["Too large: 412 KB. Must be 20-50 KB."]);
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 50 * 1024 + 1 }), ["Too large: 50.1 KB. Must be 20-50 KB."]);
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 20 * 1024 - 1 }), ["Too small: 19.9 KB. Must be 20-50 KB."]);
});

test("reports wrong format and wrong dimensions", () => {
  assert.deepEqual(failures(photo, { ...good, format: "png", width: 201 }), [
    "Wrong format: PNG. Must be JPEG.",
    "Wrong dimensions: 201x230 px. Must be 200x230 px.",
  ]);
});

test("corrupt, empty and unknown files fail", () => {
  assert.equal(failures(photo, { ...good, corrupt: true }).length, 1);
  assert.equal(failures({ id: "x", label: "Any" }, { sizeBytes: 0, format: null, corrupt: false }).length, 2);
});

test("limits that are not set are not checked", () => {
  const anyRule: Rule = { id: "x", label: "Any" };
  assert.deepEqual(checkFile(anyRule, good), []);
});

test("files under 1 KB are shown in bytes", () => {
  assert.deepEqual(failures(photo, { ...good, sizeBytes: 7 }), ["Too small: 7 bytes. Must be 20-50 KB."]);
});
