"use client";

import { useEffect, useRef, useState } from "react";
import { checkFile } from "@/lib/check";
import { readFile, type LoadedFile } from "@/lib/readFile";
import { SAMPLE_RULES, type Rule } from "@/lib/rules";
import { RuleCard, type CardStatus } from "./RuleCard";

export function Checker() {
  const [rules, setRules] = useState(SAMPLE_RULES);
  const [files, setFiles] = useState<Record<string, LoadedFile | undefined>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  // Newest request per card, so a slow earlier file cannot overwrite a later one.
  const latest = useRef<Record<string, number>>({});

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

  function setFile(id: string, next?: LoadedFile) {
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

  // Results are worked out on each render, so editing a rule re-checks at once.
  const cards = rules.map((rule) => {
    const file = files[rule.id];
    const checks = file && !busy[rule.id] ? checkFile(rule, file.info) : [];
    let status: CardStatus = "empty";
    if (busy[rule.id]) status = "checking";
    else if (file) status = checks.every((c) => c.passed) ? "passed" : "failed";
    return { rule, file, checks, status };
  });
  const ready = cards.filter((c) => c.status === "passed").length;

  return (
    <>
      <p
        role="status"
        className="sticky top-0 z-10 border-y border-slate-200 bg-white py-3 text-center text-lg font-semibold"
      >
        {ready} of {cards.length} files ready
      </p>
      <div className="grid items-start gap-4 p-4 md:grid-cols-2">
        {cards.map(({ rule, ...card }) => (
          <RuleCard
            key={rule.id}
            rule={rule}
            {...card}
            onFile={(file) => handleFile(rule.id, file)}
            onRemove={() => handleRemove(rule.id)}
            onRuleChange={(next: Rule) => setRules((all) => all.map((r) => (r.id === next.id ? next : r)))}
          />
        ))}
      </div>
    </>
  );
}
