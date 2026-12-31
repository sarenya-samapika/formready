import { useState } from "react";
import type { ParsedRule } from "@/lib/notice";
import { MAX_NOTICE_CHARS, SAMPLE_NOTICE } from "@/lib/sampleNotice";
import { SAMPLE_RESULT } from "@/lib/sampleResult";

type Props = { onRules: (rules: ParsedRule[], sample: boolean) => void };

export function NoticeBox({ onRules }: Props) {
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const isSample = notice === SAMPLE_NOTICE;
  const tooLong = notice.length > MAX_NOTICE_CHARS;

  const checkWarning = "AI can make mistakes: compare every rule with your notice.";

  async function makeChecklist() {
    // The unchanged sample has a saved answer, so it never uses up the AI limit.
    if (isSample) {
      onRules(SAMPLE_RESULT, true);
      setError("");
      setDone(`Saved sample result. ${checkWarning}`);
      return;
    }
    setWorking(true);
    setError("");
    setDone("");
    try {
      const response = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notice }), // the text only, never a file
      });
      const body: { rules?: ParsedRule[]; error?: string } = await response.json();
      if (!response.ok || !body.rules) {
        setError(body.error ?? "Something went wrong. You can still edit the rules yourself.");
      } else {
        onRules(body.rules, false);
        setDone(`Checklist made. ${checkWarning}`);
      }
    } catch {
      setError("Could not reach the server. Check your connection. You can still edit the rules yourself.");
    }
    setWorking(false);
  }

  const button = "min-h-12 rounded-lg px-5 font-semibold disabled:opacity-50";

  return (
    <section aria-label="Paste your notice" className="m-4 space-y-3 rounded-2xl border-2 border-blue-200 bg-white p-4">
      <label htmlFor="notice" className="flex flex-wrap items-center gap-2 text-xl font-semibold">
        Paste your notice
        {isSample && (
          <span className="rounded-md bg-amber-200 px-2 py-0.5 text-xs font-bold uppercase text-amber-900">
            Sample – made-up exam
          </span>
        )}
      </label>
      <p className="rounded-lg bg-blue-50 p-3 text-sm font-medium text-blue-900">
        Only the notice text is sent to AI. Your files stay on your device.
      </p>
      <textarea
        id="notice"
        rows={7}
        value={notice}
        onChange={(e) => {
          setNotice(e.target.value);
          setError("");
          setDone("");
        }}
        placeholder="Paste the upload instructions from your form's notice. Leave out personal details."
        className="block w-full rounded-lg border border-slate-300 p-3 text-base"
      />
      <p className={`text-sm ${tooLong ? "font-medium text-red-700" : "text-slate-600"}`}>
        {notice.length} of {MAX_NOTICE_CHARS} characters. Making a checklist replaces the cards below.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={makeChecklist}
          disabled={working || !notice.trim() || tooLong}
          className={`${button} bg-blue-700 text-white`}
        >
          {working ? "Reading notice…" : "Make my checklist"}
        </button>
        <button
          type="button"
          onClick={() => {
            setNotice(SAMPLE_NOTICE);
            setError("");
            setDone("");
          }}
          disabled={working}
          className={`${button} border border-slate-400`}
        >
          Try a sample notice
        </button>
      </div>
      <div aria-live="polite">
        {error && <p className="font-medium text-red-700">{error}</p>}
        {done && <p className="font-medium text-green-800">{done}</p>}
      </div>
    </section>
  );
}
