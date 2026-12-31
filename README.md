# FormReady

Check and fix your photo, signature and documents before you upload them to an exam or job application form.

**Live app: https://formready-ten.vercel.app**

Built for HackMas 2026.

## The problem

Indian exam and job application forms set strict rules for uploaded files: the format, the size in KB and often the exact pixel dimensions. The rules are written inside long notices and differ from form to form. A photo that is a few KB too large, or a few pixels off, may not be accepted.

## What FormReady does

- Turns the upload instructions of a notice into a checklist of rules, using AI.
- Checks each file's format, size and pixel dimensions, and says what is wrong. The format is read from the file's contents, not its name.
- Fixes images: crop, resize to the required pixels and save as a JPEG within the size limits. The result is checked again before it can be downloaded.
- Downloads all passing files as one ZIP, named after the rules.

You can edit, add and delete rules. The starting Photo and Signature rules are **samples**, not the rules of any real form.

## How it works in 3 steps

1. **Paste the notice.** Paste the upload instructions and press "Make my checklist". To try it without a notice of your own, press "Try sample notice" first. The sample is made up, and while it is unchanged the app shows a saved result without calling the AI.
2. **Check your files.** Add a file to each card. If an image fails, press "Fix it", choose what to keep and make the fixed file.
3. **Download.** Press "Download all as ZIP". Only files that pass go in.

Always compare the rules with your official notice. AI can make mistakes.

## Privacy

- **Your files stay in your browser.** Reading, checking, fixing and zipping all happen on your device. The app never uploads them.
- **Only the notice text is sent to AI.** It goes to the app's server (`/api/rules`), which sends it to Groq. Leave personal details out of it.
- The Groq API key stays on the server.
- There is no database and no login.

As a check on the AI, numbers and source sentences that are not found in your notice are removed from its answer.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4
- Groq API, model `openai/gpt-oss-120b`, with a strict JSON schema
- Image resizing (Lanczos) and ZIP building written for this project, with the browser canvas to read and save JPEGs
- Node's built-in test runner

## Run it locally

You need [Node.js](https://nodejs.org) 22.18 or newer.

1. Get the code and install the packages (Windows PowerShell):

       git clone https://github.com/sarenya-samapika/formready.git
       cd formready
       npm.cmd install

2. For the notice parser, create a file named `.env.local` in the project folder with your own key from https://console.groq.com:

       GROQ_API_KEY=your-key-here

   Git ignores this file. Without a key, everything else still works, including the unchanged sample notice.

3. Start the app, then open http://localhost:3000

       npm.cmd run dev

On macOS or Linux, type `npm` instead of `npm.cmd`.

Other commands:

    npm.cmd test
    npm.cmd run lint
    npm.cmd run build

## Known limits

**Checks**

- Only format, file size and pixel dimensions are checked. Background colour, face position, DPI and how recent a photo is are not.
- Sizes given only in cm, mm or inches are not converted to pixels.
- Damaged or cut-off PDFs are not detected.
- For files over 30 MB, pixel dimensions are not read.
- 1 KB is counted as 1024 bytes.

**Fixing**

- "Fix it" works only on images your browser can open, and only makes JPEG files.
- Documents are checked for format and size only.
- The crop box has no pinch zoom. Use the slider.

**Notice parser**

- Up to 8000 characters and 12 uploads per notice.
- Limited to 5 requests a minute per visitor, and 10 a minute and 100 a day for everyone together. The counts are kept in the server's memory, so on a hosted copy they are approximate.

**General**

- Nothing is saved. Reloading the page clears your rules and files.
- The current image resizing has not yet been confirmed on a real iPhone or in Safari. Firefox has not been tried.

## Built with Claude Code

FormReady was built with help from [Claude Code](https://claude.com/claude-code).
