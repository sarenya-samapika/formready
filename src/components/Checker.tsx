"use client";

import { useEffect, useRef, useState } from "react";
import { checkFile } from "@/lib/check";
import { readFile, type LoadedFile } from "@/lib/readFile";
import { SAMPLE_RULES, type Rule } from "@/lib/rules";
import type { ParsedRule } from "@/lib/notice";
import { DownloadAll } from "./DownloadAll";
import type { Fixed } from "./FixedResult";
import { NoticeBox } from "./NoticeBox";
import { RuleCard, type CardStatus } from "./RuleCard";

export function Checker() {
  const [rules, setRules] = useState(SAMPLE_RULES);
  const [files, setFiles] = useState<Record<string, LoadedFile | undefined>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [fixes, setFixes] = useState<Record<string, Fixed | undefined>>({});
  // Newest request per card, so a slow earlier file cannot overwrite a later one.
  const latest = useRef<Record<string, number>>({});
  const nextId = useRef(0);

  // A file dropped outside a card would otherwise replace the page.
  useEffect(() => {
    const block = (e: DragEvent) => e.preventDefault();
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);

  function setFix(id: string, next?: Fixed) {
    setFixes((current) => {
      const old = current[id]?.file.previewUrl;
      if (old && old !== next?.file.previewUrl) URL.revokeObjectURL(old);
      return { ...current, [id]: next };
    });
  }

  function setFile(id: string, next?: LoadedFile) {
    setFix(id); // a fix belongs to the file it was made from

    setFiles((current) => {
      const old = current[id]?.previewUrl;
      if (old && old !== next?.previewUrl) URL.revokeObjectURL(old);
      return { ...current, [id]: next };
    });
  }

  async function handleFile(id: string, file: File) {
    const request = (latest.current[id] ?? 0) + 1;
    latest.current[id] = request;
    setBusy((b) => ({ ...b, [id]: true }));
    const loaded = await readFile(file);
    if (latest.current[id] !== request) {
      if (loaded.previewUrl) URL.revokeObjectURL(loaded.previewUrl);
      return;
    }
    setFile(id, loaded);
    setBusy((b) => ({ ...b, [id]: false }));
  }

  function handleRemove(id: string) {
    latest.current[id] = (latest.current[id] ?? 0) + 1;
    setBusy((b) => ({ ...b, [id]: false }));
    setFile(id, undefined);
  }

  function deleteRule(id: string) {
    handleRemove(id);
    setRules((all) => all.filter((r) => r.id !== id));
  }

  const newId = () => `rule-${++nextId.current}`;

  function replaceRules(parsed: ParsedRule[], sample: boolean) {
    rules.forEach((r) => handleRemove(r.id));
    setRules(parsed.map((rule) => ({ ...rule, id: newId(), sample })));
  }

  function addRule() {
    setRules((all) => [...all, { id: newId(), type: "photo", label: "New upload", formats: ["jpeg"] }]);
  }

  /** Read the fixed file back like any chosen file, so it gets the same checks. */
  async function handleFixed(
    rule: Rule,
    sourceUrl: string,
    bytes: Uint8Array<ArrayBuffer>,
    notes: string[],
    warning?: string,
  ) {
    const name = `${rule.label.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-") || "file"}-fixed.jpg`;
    const loaded = await readFile(new File([bytes], name, { type: "image/jpeg" }));
    setFix(rule.id, { sourceUrl, file: loaded, notes, warning });
  }

  // Results are worked out on each render, so editing a rule re-checks at once.
  const cards = rules.map((rule) => {
    const file = files[rule.id];
    // Ignore a fix that finished after its original was replaced or removed.
    const current = file && !busy[rule.id] && fixes[rule.id]?.sourceUrl === file.previewUrl;
    const fixed = current && rule.type !== "document" ? fixes[rule.id] : undefined;
    // Once a file has been fixed, the card reports on the fixed version.
    const checks = file && !busy[rule.id] ? checkFile(rule, (fixed?.file ?? file).info) : [];
    let status: CardStatus = "empty";
    if (busy[rule.id]) status = "checking";
    else if (file) status = checks.every((c) => c.passed) ? "passed" : "failed";
    return { rule, file, fixed, checks, status };
  });
  const ready = cards.filter((c) => c.status === "passed").length;
  const allReady = cards.length > 0 && ready === cards.length;
  const problems = { empty: "no file yet", checking: "still checking", failed: "failed a check", passed: undefined };
  const zipItems = cards.map(({ rule, file, fixed, status }) => ({
    id: rule.id,
    label: rule.label,
    file: fixed?.file ?? file,
    problem: problems[status],
  }));

  return (
    <>
      <NoticeBox onRules={replaceRules} />
      <p
        role="status"
        className={`sticky top-0 z-10 border-y py-3 text-center text-lg font-semibold ${
          allReady ? "border-green-800 bg-green-700 text-white" : "border-slate-200 bg-white"
        }`}
      >
        {allReady
          ? `✓ All files ready (${ready} of ${cards.length})`
          : cards.length
            ? `${ready} of ${cards.length} files ready`
            : "No rules yet"}
      </p>
      <div className="grid items-start gap-4 p-4 md:grid-cols-2">
        {cards.map(({ rule, ...card }) => (
          <RuleCard
            key={rule.id}
            rule={rule}
            {...card}
            onFile={(file) => handleFile(rule.id, file)}
            onRemove={() => handleRemove(rule.id)}
            onDelete={() => deleteRule(rule.id)}
            onFixed={(url, bytes, notes, warning) => handleFixed(rule, url, bytes, notes, warning)}
            onDiscardFix={() => setFix(rule.id)}
            onRuleChange={(next: Rule) => setRules((all) => all.map((r) => (r.id === next.id ? next : r)))}
          />
        ))}
      </div>
      {cards.length > 0 && <DownloadAll items={zipItems} />}
      <div className="px-4 pb-8">
        <button type="button" onClick={addRule} className="min-h-12 w-full rounded-lg border border-slate-400 bg-white font-semibold">
          Add rule
        </button>
      </div>
    </>
  );
}
