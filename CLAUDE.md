@AGENTS.md

## FormReady

Hackathon web app that checks whether files meet the upload rules of Indian exam
and job application forms (format, size in KB, pixel dimensions).

### Rules
- Photos and signatures never leave the browser. No uploading, logging or sending them to any API.
- The user is a beginner on Windows (PowerShell). Explain steps simply.
- Use `npm.cmd` and `npx.cmd`.

### Stack
Next.js App Router, TypeScript, Tailwind. No database or login.

### Key files
- `src/lib/rules.ts`: `Rule` type and the two editable sample rules
- `src/lib/check.ts`: pure checking logic (1 KB = 1024 bytes)
- `src/lib/check.test.ts`: tests for it
- `src/lib/readFile.ts`: reads a file in the browser (format from bytes, dimensions)
- `src/lib/fix.ts`: pure fixer logic (crop box, quality search, JPEG padding, rules that
  can't be met), tested in `src/lib/fix.test.ts`
- `src/lib/fixImage.ts`: draws the crop on a canvas and encodes it in the browser
- `src/lib/notice.ts`: server-side notice parser (Groq call, schema, reply validation,
  rate limiter), tested with a mocked reply in `src/lib/notice.test.ts`
- `src/lib/sampleNotice.ts`: the made-up sample notice and the length limit
- `src/lib/sampleResult.ts`: saved AI result for the unchanged sample notice
- `src/lib/zip.ts`: pure ZIP builder and file naming, tested in `src/lib/zip.test.ts`
- `src/app/api/rules/route.ts`: POST route that reads `GROQ_API_KEY` and calls the parser
- `src/components/`: `Checker` (state, counter), `RuleCard`, `RuleEditor`,
  `FixPanel` (crop box), `FixedResult` (before/after, Download), `NoticeBox`,
  `DownloadAll` (ZIP button, not-ready list, all-ready panel), `CardMenu` (Edit and Delete),
  `Step` (numbered section)
- `src/app/page.tsx`: hero and footer; `layout.tsx`: title, description, fonts;
  `globals.css`: colours, button and stamp classes; `icon.svg`: favicon

### Commands
`npm.cmd run dev` (http://localhost:3000), `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`

### Finished (Part 1)
Editable sample rules, a card per rule (drag-and-drop, picker, preview), pass/fail
checks, ready counter, handling of corrupt and unsupported files.

### Finished (Part 2: fixer)
"Fix it" on failed image cards: crop box locked to the rule's shape (drag, zoom, keys),
exact pixel size, JPEG quality search, padding with JPEG comment segments when under the
minimum KB, white background, EXIF rotation. The result is read back and re-checked; Download
appears only if it passes. Without required dimensions, a too-large image is also shrunk.
The box can zoom out past the image to "Fit whole image", with white borders. Rules with
`fitWholeImage` (the sample signature) start that way; others start cropped. The notice
parser should set `fitWholeImage` on signature rules. Rules without it count as photo rules:
they warn when the result has white bars. Before/After previews have a grey border.

### Finished (Part 3: notice parser)
"Paste your notice" box with a made-up sample. Only the notice text goes to `/api/rules`,
which calls Groq (`openai/gpt-oss-120b`, a production model, strict JSON schema; check
https://console.groq.com/docs/models before changing). The key is in `.env.local`
(gitignored): never open, print or commit it. MB is converted to KB in code. Numbers and
source sentences not found in the notice are dropped; cm-only sizes leave px empty with a
note. Rules have a `type`: photo (starts on Fill box), signature (Fit whole image) or
document (PDF allowed, format and size only, no Fix it). Rules can be added and deleted.
Limits: 8000 characters; 5 requests a minute per client, 10 a minute and 100 a day overall
(in memory). On any AI error the existing rules stay.

### Finished (Part 4: ZIP and sample)
"Download all as ZIP" is built in the browser (no library, files stored uncompressed). It
holds passing files only, using the fixed version if there is one. Names come from the rule
label (`photo.jpg`, repeats get `-2`); the extension follows the real format. Rules that
aren't ready are listed with the reason. The status bar turns green: "All files ready".
The unchanged sample notice uses `SAMPLE_RESULT` (no server call), labelled "Saved sample
result". If the sample text, prompt or parser changes, update the saved result.

### Finished (Part 5: redesign)
"Calm exam desk" look. A passing card gets an animated rubber stamp "READY" (no animation
with reduced motion). Three steps: Paste notice, Add files, Download. Sticky progress bar.
Cards show name, rules, status, then failed checks and "Fix it"; passed checks and notice
sentences are collapsed; Edit and Delete are in the "..." menu. Checking, fixing, parsing
and ZIP code (`src/lib`) were not changed.

### Design rules
- Colours are tokens in `globals.css`: paper background, white cards, navy `ink`.
- Green only for ready, red only for failed or errors. Warnings and notes use the navy
  `.note` style; the Sample badge uses `.tag`.
- Fonts via `next/font`: Fraunces (headings), Atkinson Hyperlegible Next (body).
- No purple gradients, glass effects or emoji.
- Must work at 375 px and 1440 px, by keyboard, with readable contrast.

### Left to build
- Nothing planned

### Known limits
- Crop box has no pinch zoom (slider only)
- Damaged or cut-off PDFs are not detected
- Not yet tried on a real phone, Safari or Firefox
