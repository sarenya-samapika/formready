# FormReady

Checks whether files meet the upload rules of Indian exam and job application forms.
Files are processed only in your browser and are never uploaded.
Paste a form's notice to make a checklist: only the notice text is sent to AI (Groq).

The built-in Photo and Signature rules are **samples**. Edit them to match your form's official notice.

## Run it (Windows PowerShell)

    npm.cmd install
    npm.cmd run dev

Then open http://localhost:3000

The notice parser needs a Groq API key in a file named `.env.local` (ignored by Git):

    GROQ_API_KEY=your-key-here

## Checks

    npm.cmd test
    npm.cmd run lint
    npm.cmd run build

Checking logic is in `src/lib/check.ts` (pure functions, tested in `src/lib/check.test.ts`).
