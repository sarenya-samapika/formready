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
- `src/lib/fixImage.ts`: reads the crop's pixels from the original, resizes and encodes
- `src/lib/resize.ts`: pure Lanczos resize and light sharpening, tested in `src/lib/resize.test.ts`
- `src/lib/notice.ts`: server-side notice parser (Groq call, schema, reply validation,
  rate limiter), tested with a mocked reply in `src/lib/notice.test.ts`
- `src/lib/sampleNotice.ts`: the made-up sample notice and the length limit
- `src/lib/sampleResult.ts`: saved AI result for the unchanged sample notice
- `src/lib/zip.ts`: pure ZIP builder and file naming, tested in `src/lib/zip.test.ts`
- `src/app/api/rules/route.ts`: POST route that reads `GROQ_API_KEY` and calls the parser
- `src/components/`: `Checker` (state, header, headline, three columns), `Tracker`
  (3 steps), `Column`, `RuleRow` (rule in column 1: Edit, Delete, source sentences),
  `RuleCard` (file card), `RuleEditor`, `FixPanel` (crop box), `FixedResult`
  (before/after, Download), `NoticeBox`, `DownloadAll` (summary ring, file list, ZIP
  button), `CardMenu` (the "..." menu), `Icon` (line-icon set)
- `src/app/page.tsx`: footer; `layout.tsx`: title, description, fonts;
  `globals.css`: colours, shadows, panel, button and stamp classes; `icon.svg`: favicon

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

### Finished (Part 5 and 6: redesigns)
Part 6 replaced the Part 5 look, following `C:\projects\mockup.jpeg` (outside the repo).
Header (logo, privacy badge, Try sample notice), headline, a step tracker that follows
real progress (notice read, all ready, ZIP downloaded), then three columns from 1024 px
(one column below): notice and rules, file cards, download summary. A passing file gets a
tilted "PASS" stamp on its thumbnail or After picture (no animation with reduced motion).
Edit, Delete, Add rule and source sentences are in column 1; rule notes show on the file
card. Checking, fixing, parsing and ZIP code (`src/lib`) were not changed.
The mockup's invented claims (rule count, "100% client-side", "zero server uploads",
version number, validation report) were left out on purpose; don't add them.
Git tags: `working-before-redesign` (before Part 5), `working-before-mockup-redesign`.

### Finished (Part 7: heading and README)
The summary panel is headed "Your progress" until every file passes, then "Ready for
submission". `README.md` is written for hackathon judges (live link
https://formready-ten.vercel.app). It states limits and behaviour taken from the code, so
update it when those change.

### Finished (Part 8: sharp fixed photos)
Fixed photos were jagged in Safari (iPhone). Cause: one `drawImage` from full size to
200 px with `imageSmoothingQuality = "high"`, which WebKit reportedly draws like "low"
when shrinking (https://github.com/assistant-ui/Alto/pull/5691). Never let the canvas
scale photos: `drawImage` only at 1:1, resizing in `resize.ts`, always from the original.
Sharpening (0.3, only when shrinking by more than 1.5x) is clamped to neighbouring
pixels, so no halos. The JPEG quality search already took the highest that fits (now
tested). The After picture is shown at one image pixel per CSS px, never larger.
Playwright's WebKit is blocked by Windows on this PC; the user confirmed it on an iPhone 17.

### Design rules
- Colours are tokens in `globals.css`: cream `paper`, off-white `card`, `ink`, `blue`.
- 3px ink borders, rounded corners, hard offset shadows with no blur. Buttons press down.
- Blue for main buttons and the current step. Green only for pass, red only for problems.
  Notes use `.note`; the Sample badge uses `.tag`.
- Fonts via `next/font`: Fraunces (logo, headline, big count), IBM Plex Mono (the rest).
- One line-icon set (`Icon.tsx`). No emoji, gradients or glass effects. No made-up data.
- Keep "Only the notice text is sent to AI". Footer: "Built for HackMas 2026".
- Must work at 375, 768 and 1440 px, by keyboard, with readable contrast.

### Left to build
- Nothing planned

### Known limits
- Crop box has no pinch zoom (slider only)
- Damaged or cut-off PDFs are not detected
- Firefox, Android and Mac Safari are untested (the full flow works on an iPhone 17 in Safari)
