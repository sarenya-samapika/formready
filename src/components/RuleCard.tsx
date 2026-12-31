import { useEffect, useRef, useState } from "react";
import { formatKB, type Check } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";
import type { FileFormat, Rule } from "@/lib/rules";
import { FixPanel } from "./FixPanel";
import { FixedResult, type Fixed } from "./FixedResult";
import { Icon } from "./Icon";
import { requirements } from "./RuleRow";

export type CardStatus = "empty" | "checking" | "failed" | "passed";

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
};

export function RuleCard(props: Props) {
  const { rule, file, fixed, status, checks, onFile, onRemove, onFixed, onDiscardFix } = props;
  // The file the crop box is open for, so choosing another file closes it.
  const [fixingUrl, setFixingUrl] = useState<string>();
  const [dragging, setDragging] = useState(false);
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

  const heading = useRef<HTMLHeadingElement>(null);
  const fixButton = useRef<HTMLButtonElement>(null);
  // Where the keyboard should go once the crop box has closed.
  const focusNext = useRef<"heading" | "fix">(undefined);
  useEffect(() => {
    const target = { heading, fix: fixButton };
    if (focusNext.current) target[focusNext.current].current?.focus();
    focusNext.current = undefined;
  });

  // A passing file is stamped on its thumbnail, or on the After picture once fixed.
  const stamp = status === "passed" && file && !fixed && (
    <p className="stamp absolute -bottom-3 left-1/2 -translate-x-1/2">Pass · {formatKB(file.info.sizeBytes)}</p>
  );

  return (
    <section
      aria-label={rule.label}
      className="panel space-y-4 p-4 wrap-anywhere"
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 ref={heading} tabIndex={-1} className="flex flex-wrap items-center gap-2 font-bold uppercase">
            {rule.label}
            {rule.sample && <span className="tag">Sample</span>}
          </h3>
          {status === "failed" && (
            <p className="flex items-center gap-1 rounded-md border-2 border-failed bg-failed-tint px-2 py-0.5 text-xs font-bold text-failed uppercase">
              <Icon name="alert" className="size-4" />
              Fail
            </p>
          )}
          {status === "checking" && <p className="text-xs font-bold text-ink-soft">Checking…</p>}
        </div>
        <p className="mt-1 text-xs text-ink-soft">{requirements(rule)}</p>
      </div>

      <div aria-live="polite" className="empty:hidden">
        {failed.length > 0 && (
          <ul className="space-y-2 text-xs">
            {failed.map((check) => (
              <li key={check.name} className="flex gap-2 rounded-lg border-2 border-failed bg-failed-tint px-3 py-2">
                <Icon name="cross" className="size-4 text-failed" />
                <span>
                  <strong className="text-failed">{check.name} – Fail</strong>
                  <br />
                  {check.message}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {file && (
        <div className={`flex items-start gap-3 rounded-lg ${dragging ? "outline-3 outline-blue outline-dashed" : ""}`}>
          {showPreview && (
            <div className="relative mb-3 shrink-0">
              <div className="flex size-28 items-center justify-center overflow-hidden rounded-xl border-3 border-ink bg-white p-1 shadow-hard-sm">
                {url ? (
                  // A local object URL, so next/image would add nothing.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={`Preview of ${file.name}`} className="max-h-full max-w-full" />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-center text-xs text-ink-soft">
                    <Icon name="file" className="size-8" />
                    No preview
                  </span>
                )}
              </div>
              {stamp}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2 text-xs">
            <p className="font-bold break-all">{(fixed?.file ?? file).name}</p>
            <ul aria-label="Checks" className="space-y-1">
              {passed.map((check) => (
                <li key={check.name} className="flex gap-2">
                  <Icon name="check" className="size-4 text-ready" />
                  <span>
                    <span className="sr-only">{check.name} passed: </span>
                    {check.message}
                  </span>
                </li>
              ))}
            </ul>
            {canFix && (
              <button ref={fixButton} type="button" onClick={() => setFixingUrl(url)} className="btn btn-primary min-h-14 w-full text-base uppercase">
                <Icon name="bolt" />
                Fix it
              </button>
            )}
          </div>
        </div>
      )}

      {rule.notes?.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}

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

      {/* The file input stays in the same place in the tree, so it keeps focus after a file is chosen. */}
      <div
        className={`relative ${
          file ? "" : `flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border-3 border-dashed p-4 text-center ${dragging ? "border-blue bg-paper" : "border-edge"}`
        }`}
      >
        <div className={file ? "flex flex-wrap items-center gap-2" : "contents"}>
          <label
            className={`btn cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-blue ${
              !file ? "btn-secondary after:absolute after:inset-0" : canFix || status === "passed" || fixing ? "btn-secondary grow" : "btn-primary grow"
            }`}
          >
            {!file && <Icon name="plus" />}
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
        {!file && <p className="text-xs text-ink-soft">No file yet. Drag and drop it here.</p>}
      </div>
    </section>
  );
}
