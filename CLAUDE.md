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
- `src/components/`: `Checker` (state, counter), `RuleCard`, `RuleEditor`
- `src/app/page.tsx`: the page

### Commands
`npm.cmd run dev` (http://localhost:3000), `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`

### Finished (Part 1)
Editable sample rules, a card per rule (drag-and-drop, picker, preview), pass/fail
checks, ready counter, handling of corrupt and unsupported files.

### Left to build
- Fixer: make a failing file meet its rule, in the browser
- Notice parser using Groq: turn a form's notice into rules. Send only the notice,
  never the user's photo or signature. Keep the API key server-side in `.env.local`.
- ZIP download of the ready files, created in the browser
- Polish
