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

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="notice" className="font-bold">
          Upload instructions from your form’s notice
        </label>
        {isSample && <span className="tag">Sample – made-up exam</span>}
      </div>
      <textarea
        id="notice"
        rows={2}
        value={notice}
        onChange={(e) => {
          setNotice(e.target.value);
          setError("");
          setDone("");
        }}
        aria-describedby="notice-help"
        placeholder="Paste them here. Leave out personal details."
        className="field resize-y py-3"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={makeChecklist} disabled={working || !notice.trim() || tooLong} className="btn btn-primary">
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
          className="btn btn-secondary"
        >
          Try a sample notice
        </button>
        <p id="notice-help" className="text-sm text-ink-soft sm:ml-auto sm:text-right">
          <span className={tooLong ? "font-bold text-failed" : ""}>
            {notice.length} of {MAX_NOTICE_CHARS} characters.
          </span>{" "}
          A new checklist replaces the cards below.
        </p>
      </div>
      <div aria-live="polite">
        {error && <p className="font-bold text-failed">{error}</p>}
        {done && <p className="note font-bold">{done}</p>}
      </div>
    </div>
  );
}
