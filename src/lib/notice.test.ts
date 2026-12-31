import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFile } from "./check.ts";
import { createLimiter, handleNotice, parseReply, GROQ_MODEL } from "./notice.ts";
import { MAX_NOTICE_CHARS, SAMPLE_NOTICE } from "./sampleNotice.ts";
import { SAMPLE_RESULT } from "./sampleResult.ts";

const empty = {
  formats: [], otherFormats: [], minSize: null, minSizeUnit: null, maxSize: null, maxSizeUnit: null,
  widthPx: null, heightPx: null, physicalSize: null, otherRequirements: null, sourceSentences: [],
};
const upload = (fields: object) => ({ ...empty, label: "Photo", type: "photo", ...fields });
const reply = (...uploads: object[]) => JSON.stringify({ uploads });
const one = (fields: object, notice = SAMPLE_NOTICE) => parseReply(reply(upload(fields)), notice)[0];

const signatureSentence =
  "Upload your signature in black ink on white paper, in JPEG format, between 10 KB and 20 KB, with dimensions of 140 x 60 pixels.";

test("reads a signature: fits whole image, keeps the source sentence", () => {
  const rule = one({
    label: "Signature", type: "signature", formats: ["jpeg"], minSize: 10, minSizeUnit: "KB",
    maxSize: 20, maxSizeUnit: "KB", widthPx: 140, heightPx: 60, sourceSentences: [signatureSentence],
  });
  assert.deepEqual(rule, {
    label: "Signature", type: "signature", fitWholeImage: true, formats: ["jpeg"],
    minKB: 10, maxKB: 20, widthPx: 140, heightPx: 60, source: [signatureSentence],
  });
  assert.equal(one({}).fitWholeImage, false); // photos start on Fill box
});

test("converts MB to KB, and documents ignore pixels", () => {
  const rule = one({ type: "document", formats: ["pdf"], maxSize: 1, maxSizeUnit: "MB", widthPx: 200 });
  assert.equal(rule.maxKB, 1024);
  assert.equal(rule.widthPx, undefined);
  const pdf = { sizeBytes: 500 * 1024, format: "pdf" as const, corrupt: false };
  const checks = checkFile({ ...rule, id: "d", widthPx: 200 }, pdf);
  assert.deepEqual(checks.map((c) => [c.name, c.passed]), [["Format", true], ["Size", true]]);
});

test("cm only: pixels stay empty and a note is added", () => {
  const rule = one({ physicalSize: "10 cm x 15 cm" });
  assert.equal(rule.widthPx, undefined);
  assert.match(rule.notes!.join(" "), /10 cm x 15 cm, not in pixels/);
});

test("values and sentences that are not in the notice are dropped", () => {
  const rule = one({ maxSize: 77, maxSizeUnit: "KB", widthPx: 413, sourceSentences: ["Made-up sentence."] });
  assert.equal(rule.maxKB, undefined);
  assert.equal(rule.widthPx, undefined);
  assert.equal(rule.source, undefined);
  assert.equal(rule.notes?.length, 3);
});

test("rejects replies of the wrong shape", () => {
  for (const bad of ["not json", "{}", '{"uploads":[1]}', reply(upload({ type: "video" }))]) {
    assert.throws(() => parseReply(bad, SAMPLE_NOTICE));
  }
});

const request = (notice: unknown, type = "application/json") =>
  new Request("http://localhost/api/rules", {
    method: "POST",
    headers: { "Content-Type": type },
    body: JSON.stringify({ notice }),
  });

/** A stand-in for Groq that records what it was sent. */
function groq(content: string, status = 200) {
  const sent: { body: string; auth: string }[] = [];
  const mock = (async (_url: unknown, init: RequestInit) => {
    sent.push({ body: String(init.body), auth: (init.headers as Record<string, string>).Authorization });
    return Response.json({ choices: [{ message: { content } }] }, { status });
  }) as typeof fetch;
  return { sent, options: { apiKey: "test-key", allow: () => true, fetch: mock } };
}

test("sends only the notice to Groq and returns rules", async () => {
  const { sent, options } = groq(reply(upload({ formats: ["jpeg"] })));
  const response = await handleNotice(request(SAMPLE_NOTICE), options);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).rules[0].label, "Photo");
  const body = JSON.parse(sent[0].body);
  assert.equal(body.model, GROQ_MODEL);
  assert.equal(body.response_format.json_schema.strict, true);
  assert.equal(body.messages[1].content, `<notice>\n${SAMPLE_NOTICE}\n</notice>`);
  assert.equal(sent[0].auth, "Bearer test-key");
});

test("bad input and a missing key never reach Groq", async () => {
  const { sent, options } = groq(reply());
  const status = async (req: Request, extra = {}) => (await handleNotice(req, { ...options, ...extra })).status;
  assert.equal(await status(request("short")), 400);
  assert.equal(await status(request(42)), 400);
  assert.equal(await status(request("x".repeat(MAX_NOTICE_CHARS + 1))), 413);
  assert.equal(await status(request(SAMPLE_NOTICE, "text/plain")), 415);
  assert.equal(await status(request(SAMPLE_NOTICE), { apiKey: undefined }), 503);
  assert.equal(await status(request(SAMPLE_NOTICE), { allow: () => false }), 429);
  assert.equal(sent.length, 0);
});

test("AI failures give friendly errors without leaking details", async () => {
  for (const [content, groqStatus, expected] of [["", 500, 502], ["oops", 200, 502], ["", 429, 429], [reply(), 200, 422]] as const) {
    const response = await handleNotice(request(SAMPLE_NOTICE), groq(content, groqStatus).options);
    assert.equal(response.status, expected);
    assert.doesNotMatch(await response.text(), /test-key|oops/);
  }
  const offline = (async () => {
    throw new Error("secret detail");
  }) as typeof fetch;
  const response = await handleNotice(request(SAMPLE_NOTICE), { apiKey: "k", allow: () => true, fetch: offline });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /secret/);
});

test("rate limits per client and overall, then recovers", () => {
  const allow = createLimiter([
    { max: 2, windowMs: 1000, perClient: true },
    { max: 3, windowMs: 1000, perClient: false },
  ]);
  assert.deepEqual([allow("a", 0), allow("a", 1), allow("a", 2)], [true, true, false]);
  assert.deepEqual([allow("b", 3), allow("c", 4)], [true, false]);
  assert.equal(allow("a", 1001), true);
});

test("the saved sample result is what the parser makes from the sample notice", () => {
  // Turn each saved rule back into a model reply; parsing it must give the same rule.
  const uploads = SAMPLE_RESULT.map((rule) =>
    upload({
      label: rule.label,
      type: rule.type,
      formats: rule.formats,
      minSize: rule.minKB ?? null,
      minSizeUnit: rule.minKB === undefined ? null : "KB",
      // The certificate's limit is written as 1 MB in the notice.
      maxSize: rule.maxKB === 1024 ? 1 : (rule.maxKB ?? null),
      maxSizeUnit: rule.maxKB === 1024 ? "MB" : "KB",
      widthPx: rule.widthPx ?? null,
      heightPx: rule.heightPx ?? null,
      physicalSize: rule.notes ? "10 cm x 15 cm" : null,
      sourceSentences: rule.source,
    }),
  );
  assert.deepEqual(parseReply(reply(...uploads), SAMPLE_NOTICE), SAMPLE_RESULT);
});
