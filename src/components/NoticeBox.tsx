import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { flushSync } from "react-dom";
import type { ParsedRule } from "@/lib/notice";
import { MAX_NOTICE_CHARS, SAMPLE_NOTICE } from "@/lib/sampleNotice";
import { SAMPLE_RESULT } from "@/lib/sampleResult";
import { Icon } from "./Icon";

/** For the "Try sample notice" button in the header. */
export type NoticeHandle = { loadSample: () => void };

type Props = { ref: Ref<NoticeHandle>; onRules: (rules: ParsedRule[], sample: boolean) => void };

export function NoticeBox({ ref, onRules }: Props) {
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const isSample = notice === SAMPLE_NOTICE;
  const tooLong = notice.length > MAX_NOTICE_CHARS;
  const makeButton = useRef<HTMLButtonElement>(null);

  useImperativeHandle(ref, () => ({
    loadSample() {
      if (!working) {
        // Rendered at once, so the button is enabled by the time it gets focus.
        flushSync(() => {
          setNotice(SAMPLE_NOTICE);
          setError("");
          setDone("");
        });
      }
      makeButton.current?.focus();
    },
  }));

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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="notice" className="flex items-center gap-2 font-bold uppercase">
          <Icon name="file" />
          Paste exam notice
        </label>
        {isSample && <span className="tag">Sample – made-up exam</span>}
      </div>
      <textarea
        id="notice"
        rows={6}
        value={notice}
        onChange={(e) => {
          setNotice(e.target.value);
          setError("");
          setDone("");
        }}
        aria-describedby="notice-help"
        placeholder="Paste the upload instructions from your form’s notice. Leave out personal details."
        className="field resize-y py-3 text-sm"
      />
      <p id="notice-help" className="text-xs text-ink-soft">
        <span className={tooLong ? "font-bold text-failed" : ""}>
          {notice.length} of {MAX_NOTICE_CHARS} characters.
        </span>{" "}
        Only the notice text is sent to AI. A new checklist replaces your cards.
      </p>
      <button ref={makeButton} type="button" onClick={makeChecklist} disabled={working || !notice.trim() || tooLong} className="btn btn-primary w-full">
        {working ? "Reading notice…" : "Make my checklist"}
      </button>
      <div aria-live="polite">
        {error && <p className="text-sm font-bold text-failed">{error}</p>}
        {done && <p className="note font-bold">{done}</p>}
      </div>
    </div>
  );
}
