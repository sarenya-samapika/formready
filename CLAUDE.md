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
- `src/components/`: `Checker` (state, counter), `RuleCard`, `RuleEditor`,
  `FixPanel` (crop box), `FixedResult` (before/after, Download)
- `src/app/page.tsx`: the page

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

### Left to build
- Notice parser using Groq: turn a form's notice into rules. Send only the notice,
  never the user's photo or signature. Keep the API key server-side in `.env.local`.
- ZIP download of the ready files, created in the browser
- Polish
