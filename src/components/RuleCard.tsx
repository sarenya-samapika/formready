import { useEffect, useRef, useState } from "react";
import { FORMAT_NAMES, dimensionRequirement, sizeRequirement, type Check } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";
import type { FileFormat, Rule } from "@/lib/rules";
import { CardMenu } from "./CardMenu";
import { FixPanel } from "./FixPanel";
import { FixedResult, type Fixed } from "./FixedResult";
import { RuleEditor } from "./RuleEditor";

export type CardStatus = "empty" | "checking" | "failed" | "passed";

const STATUS = {
  empty: { text: "No file yet", card: "border-line", badge: "border-line bg-paper text-ink-soft" },
  checking: { text: "Checking", card: "border-line", badge: "border-line bg-paper text-ink-soft" },
  failed: { text: "Failed", card: "border-failed", badge: "border-failed bg-failed text-white" },
  passed: { text: "Ready", card: "border-ready", badge: "" },
};

const MIME: Record<FileFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  tiff: "image/tiff",
  heic: "image/heic",
};

type Props = {
  rule: Rule;
  file?: LoadedFile;
  fixed?: Fixed;
  status: CardStatus;
  checks: Check[];
  onFile: (file: File) => void;
  onRemove: () => void;
  onFixed: (sourceUrl: string, bytes: Uint8Array<ArrayBuffer>, notes: string[], warning?: string) => Promise<void>;
  onDiscardFix: () => void;
  onRuleChange: (rule: Rule) => void;
  onDelete: () => void;
};

export function RuleCard(props: Props) {
  const { rule, file, fixed, status, checks, onFile, onRemove, onFixed, onDiscardFix, onRuleChange, onDelete } = props;
  // The file the crop box is open for, so choosing another file closes it.
  const [fixingUrl, setFixingUrl] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const style = STATUS[status];
  const requirements = [
    rule.formats?.map((f) => FORMAT_NAMES[f]).join(" or "),
    sizeRequirement(rule),
    dimensionRequirement(rule),
  ].filter(Boolean);
  const url = file?.previewUrl;
  const { width, height, corrupt } = file?.info ?? {};
  // Only images the browser can open, and that are not damaged, can be fixed.
  const source = rule.type !== "document" && url && width && height && !corrupt ? { width, height } : undefined;
  const fixing = source !== undefined && fixingUrl === url;
  const canFix = status === "failed" && source !== undefined && !fixing;
  const failed = checks.filter((c) => !c.passed);
  const passed = checks.filter((c) => c.passed);
  // The before and after pictures, or the crop box, already show the image.
  const showPreview = !fixing && !fixed;

  const [editing, setEditing] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const fixButton = useRef<HTMLButtonElement>(null);
  // Where the keyboard should go once a panel has closed.
  const focusNext = useRef<"menu" | "heading" | "fix">(undefined);
  useEffect(() => {
    const target = { menu: menuButton, heading, fix: fixButton };
    if (focusNext.current) target[focusNext.current].current?.focus();
    focusNext.current = undefined;
  });

  return (
    <section
      aria-label={rule.label}
      className={`space-y-4 rounded-2xl border-2 bg-white p-4 wrap-anywhere ${style.card}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const dropped = e.dataTransfer.files[0];
        if (dropped) onFile(dropped);
      }}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 ref={heading} tabIndex={-1} className="flex flex-wrap items-center gap-2 pt-1.5 font-display text-xl leading-tight font-semibold">
            {rule.label}
            {rule.sample && <span className="tag">Sample</span>}
          </h3>
          <CardMenu
            label={rule.label}
            buttonRef={menuButton}
            onEdit={() => setEditing(true)}
            onDelete={onDelete}
          />
        </div>
        <p className="mt-1 text-sm text-ink-soft">{requirements.join(" · ") || "No limits set"}</p>
        <div className="mt-3 flex min-h-11 items-center">
          {status === "passed" ? (
            <p className="stamp ml-1 text-2xl">Ready</p>
          ) : (
            <p className={`rounded-full border px-3 py-1 text-sm font-bold ${style.badge}`}>{style.text}</p>
          )}
        </div>
      </div>

      {editing && (
        <RuleEditor
          rule={rule}
          onChange={onRuleChange}
          onClose={() => {
            focusNext.current = "menu";
            setEditing(false);
          }}
        />
      )}

      <div aria-live="polite" className="empty:hidden">
        {failed.length > 0 && (
          <ul className="space-y-2">
            {failed.map((check) => (
              <li key={check.name} className="rounded-r-lg border-l-4 border-failed bg-failed-tint px-3 py-2">
                <strong className="text-failed">{check.name} – Fail</strong>
                <br />
                {check.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {canFix && (
        <button ref={fixButton} type="button" onClick={() => setFixingUrl(url)} className="btn btn-primary w-full">
          Fix it
        </button>
      )}

      {rule.notes?.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}

      {/* The file input stays in the same place in the tree, so it keeps focus after a file is chosen. */}
      <div
        className={`relative rounded-xl ${
          file ? "" : `flex min-h-40 flex-col items-center justify-center gap-2 border-2 border-dashed p-4 text-center ${dragging ? "border-ink bg-paper-deep" : "border-edge bg-paper"}`
        }`}
      >
        {file && (
          <div className={`mb-3 flex items-center gap-3 rounded-lg p-2 ${dragging ? "bg-paper-deep outline-2 outline-ink outline-dashed" : "bg-paper"}`}>
            {showPreview && url && (
              // A local object URL, so next/image would add nothing.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`Preview of ${file.name}`} className="max-h-24 max-w-24 border border-edge bg-white" />
            )}
            <div className="min-w-0 text-sm">
              <p className="font-bold break-all">{file.name}</p>
              {showPreview && !url && <p className="text-ink-soft">No preview available</p>}
            </div>
          </div>
        )}
        <div className={file ? "flex flex-wrap items-center gap-2" : "contents"}>
          <label
            className={`btn cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${
              !file ? "btn-primary after:absolute after:inset-0" : canFix || status === "passed" || fixing ? "btn-secondary grow" : "btn-primary grow"
            }`}
          >
            {file ? "Replace file" : "Choose file"}
            <input
              type="file"
              className="sr-only"
              accept={rule.formats?.map((f) => MIME[f]).join(",")}
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) onFile(picked);
                e.target.value = ""; // lets the same file be picked again
              }}
            />
          </label>
          {file && (
            <button type="button" onClick={onRemove} className="btn-quiet">
              Remove
            </button>
          )}
        </div>
        {!file && <p className="text-sm text-ink-soft">or drag and drop it here</p>}
      </div>

      {fixing && (
        <FixPanel
          key={url}
          rule={rule}
          url={url!}
          source={source}
          onFixed={async (bytes, notes, warning) => {
            await onFixed(url!, bytes, notes, warning);
            focusNext.current = "heading"; // the top of the card, where the result is
            setFixingUrl(undefined);
          }}
          onCancel={() => {
            focusNext.current = "fix";
            setFixingUrl(undefined);
          }}
        />
      )}

      {file && fixed && !fixing && (
        <FixedResult original={file} fixed={fixed} passed={status === "passed"} onDiscard={onDiscardFix} />
      )}

      {(passed.length > 0 || rule.source) && (
        <div className="border-t border-line pt-1">
          {passed.length > 0 && (
            <details>
              <summary className="flex min-h-11 items-center gap-2 text-sm font-bold">
                <Chevron />
                {failed.length === 0 ? `All ${passed.length} checks passed` : `${passed.length} ${passed.length === 1 ? "check" : "checks"} passed`}
              </summary>
              <ul className="space-y-2 pb-2 pl-6 text-sm">
                {passed.map((check) => (
                  <li key={check.name}>
                    <strong>{check.name} – Pass</strong>
                    <br />
                    {check.message}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {rule.source && (
            <details>
              <summary className="flex min-h-11 items-center gap-2 text-sm font-bold">
                <Chevron />
                From the notice
              </summary>
              <div className="space-y-2 pb-2 pl-6 text-sm">
                {rule.source.map((sentence) => (
                  <blockquote key={sentence} className="italic">
                    “{sentence}”
                  </blockquote>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 in-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}
