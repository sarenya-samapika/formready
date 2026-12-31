import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32 as nodeCrc32 } from "node:zlib";
import { crc32, makeZip, zipNames } from "./zip.ts";

const jpeg = (label: string) => ({ label, format: "jpeg" as const });

test("names come from labels, with the extension of the real format", () => {
  assert.deepEqual(zipNames([jpeg("Photo"), jpeg("Signature"), { label: "Category certificate", format: "pdf" }]), [
    "photo.jpg",
    "signature.jpg",
    "category-certificate.pdf",
  ]);
  assert.deepEqual(zipNames([jpeg("../a\\b: c?"), jpeg("  "), jpeg("CON"), jpeg("फोटो")]), [
    "a-b-c.jpg",
    "file.jpg",
    "con-file.jpg",
    "फोटो.jpg",
  ]);
});

test("no two names are the same, ignoring case", () => {
  const names = zipNames([jpeg("Photo"), jpeg("photo"), jpeg("Photo 2"), jpeg("PHOTO!")]);
  assert.deepEqual(names, ["photo.jpg", "photo-2.jpg", "photo-2-2.jpg", "photo-3.jpg"]);
});

test("the checksum matches Node's", () => {
  const bytes = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) % 256);
  assert.equal(crc32(bytes), nodeCrc32(bytes));
  assert.equal(crc32(new Uint8Array()), 0);
});

test("the ZIP lists every file and holds its bytes unchanged", () => {
  const entries = [
    { name: "photo.jpg", bytes: new Uint8Array([1, 2, 3]) },
    { name: "फोटो.pdf", bytes: new Uint8Array([4, 5]) },
  ];
  const zip = makeZip(entries);
  const view = new DataView(zip.buffer);
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), entries.length);

  // Follow the central directory to each file, as an unzip program does.
  let at = view.getUint32(end + 16, true);
  for (const { name, bytes } of entries) {
    assert.equal(view.getUint32(at, true), 0x02014b50);
    const nameLength = view.getUint16(at + 28, true);
    assert.equal(new TextDecoder().decode(zip.subarray(at + 46, at + 46 + nameLength)), name);
    const local = view.getUint32(at + 42, true);
    assert.equal(view.getUint32(local, true), 0x04034b50);
    const start = local + 30 + view.getUint16(local + 26, true);
    assert.deepEqual(zip.subarray(start, start + view.getUint32(at + 24, true)), bytes);
    assert.equal(view.getUint32(at + 16, true), nodeCrc32(bytes));
    at += 46 + nameLength;
  }
});
