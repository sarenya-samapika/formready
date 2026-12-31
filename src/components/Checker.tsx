"use client";

import { useEffect, useRef, useState } from "react";
import { checkFile } from "@/lib/check";
import { readFile, type LoadedFile } from "@/lib/readFile";
import { SAMPLE_RULES, type Rule } from "@/lib/rules";
import type { ParsedRule } from "@/lib/notice";
import { Column } from "./Column";
import { DownloadAll } from "./DownloadAll";
import type { Fixed } from "./FixedResult";
import { Icon } from "./Icon";
import { NoticeBox, type NoticeHandle } from "./NoticeBox";
import { RuleCard, type CardStatus } from "./RuleCard";
import { RuleRow } from "./RuleRow";
import { Tracker } from "./Tracker";

export function Checker() {
  const [rules, setRules] = useState(SAMPLE_RULES);
  const [files, setFiles] = useState<Record<string, LoadedFile | undefined>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [fixes, setFixes] = useState<Record<string, Fixed | undefined>>({});
  // Newest request per card, so a slow earlier file cannot overwrite a later one.
  const latest = useRef<Record<string, number>>({});
  const nextId = useRef(0);
  const rulesHeading = useRef<HTMLHeadingElement>(null);
  const noticeBox = useRef<NoticeHandle>(null);
  // For the step tracker.
  const [noticeRead, setNoticeRead] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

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
    setDownloaded(false); // what was downloaded is no longer what is on screen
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
    setDownloaded(false);
    rulesHeading.current?.focus(); // the row that had focus is gone
  }

  const newId = () => `rule-${++nextId.current}`;

  function replaceRules(parsed: ParsedRule[], sample: boolean) {
    rules.forEach((r) => handleRemove(r.id));
    setRules(parsed.map((rule) => ({ ...rule, id: newId(), sample })));
    setNoticeRead(true);
  }

  function addRule() {
    setDownloaded(false);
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

  const started = noticeRead || cards.some((c) => c.file);
  const steps = [
    { label: "Paste notice", done: noticeRead },
    { label: "Check files", done: allReady },
    { label: "Download ZIP", done: allReady && downloaded },
  ];

  return (
    <>
      <header className="panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:px-5">
        <div>
          <p className="flex items-center gap-2 font-display text-3xl font-bold">
            FormReady
            <Icon name="fileCheck" className="size-7 text-blue" />
          </p>
          <p className="text-xs text-ink-soft uppercase">Exam application file checker</p>
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end lg:flex-row lg:items-center">
          <p className="flex items-center gap-2 rounded-full border-2 border-edge bg-paper px-3 py-1 text-xs font-medium">
            <Icon name="lock" className="size-4" />
            Your files stay on your device
          </p>
          <button type="button" onClick={() => noticeBox.current?.loadSample()} className="btn btn-primary">
            Try sample notice
          </button>
        </div>
      </header>

      <main>
        <div className="mt-8 text-center lg:mt-10">
          <h1 className="font-display text-3xl leading-tight font-bold text-balance sm:text-4xl lg:text-[2.75rem]">
            Because a 2&nbsp;KB mistake shouldn’t cost you an exam.
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-sm text-balance text-ink-soft sm:text-base">
            Paste your exam notice, check your files, and fix image sizes and dimensions.
          </p>
        </div>

        <Tracker steps={steps} current={allReady ? 2 : started ? 1 : 0} />

        <div className="mx-auto mt-8 grid max-w-2xl items-start gap-8 lg:mt-12 lg:max-w-none lg:grid-cols-3 lg:gap-6 xl:gap-8">
          <Column number={1} title="Notice and rules">
            <div className="panel space-y-5 p-4">
              <NoticeBox ref={noticeBox} onRules={replaceRules} />
              <div className="space-y-3">
                <h3 ref={rulesHeading} tabIndex={-1} className="font-bold uppercase">
                  {noticeRead ? "Extracted rules" : "Rules"}
                </h3>
                {rules.some((r) => r.sample) && (
                  <p className="text-xs text-ink-soft">Rules marked Sample are examples. Compare them with your notice.</p>
                )}
                <ul className="space-y-3">
                  {rules.map((rule) => (
                    <RuleRow
                      key={rule.id}
                      rule={rule}
                      onChange={(next: Rule) => {
                        setDownloaded(false);
                        setRules((all) => all.map((r) => (r.id === next.id ? next : r)));
                      }}
                      onDelete={() => deleteRule(rule.id)}
                    />
                  ))}
                </ul>
                <button type="button" onClick={addRule} className="btn btn-secondary">
                  <Icon name="plus" />
                  Add rule
                </button>
              </div>
            </div>
          </Column>

          <Column number={2} title="Your files">
            <div className="space-y-5">
              {cards.map(({ rule, ...card }) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  {...card}
                  onFile={(file) => handleFile(rule.id, file)}
                  onRemove={() => handleRemove(rule.id)}
                  onFixed={(url, bytes, notes, warning) => handleFixed(rule, url, bytes, notes, warning)}
                  onDiscardFix={() => setFix(rule.id)}
                />
              ))}
              {!cards.length && <p className="note">Add a rule to get a file card.</p>}
            </div>
          </Column>

          <Column number={3} title="Download summary" className="lg:[@media(min-height:48rem)]:sticky lg:top-4">
            <DownloadAll items={zipItems} onDownload={() => setDownloaded(true)} />
          </Column>
        </div>
      </main>
    </>
  );
}
