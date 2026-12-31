import { useState } from "react";
import { FORMAT_NAMES, dimensionRequirement, sizeRequirement, type Check } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";
import type { FileFormat, Rule } from "@/lib/rules";
import { FixPanel } from "./FixPanel";
import { FixedResult, type Fixed } from "./FixedResult";
import { RuleEditor } from "./RuleEditor";

export type CardStatus = "empty" | "checking" | "failed" | "passed";

const STATUS = {
  empty: { icon: "○", text: "No file yet", card: "border-slate-300 bg-slate-100", badge: "bg-slate-600" },
  checking: { icon: "…", text: "Checking", card: "border-slate-300 bg-slate-100", badge: "bg-slate-600" },
  failed: { icon: "✕", text: "Failed", card: "border-red-600 bg-red-50", badge: "bg-red-700" },
  passed: { icon: "✓", text: "Ready", card: "border-green-600 bg-green-50", badge: "bg-green-700" },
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

  return (
    <section aria-label={rule.label} className={`space-y-4 rounded-2xl border-2 p-4 wrap-anywhere ${style.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">
            {rule.label}
            {rule.sample && (
              <span className="rounded-md bg-amber-200 px-2 py-0.5 text-xs font-bold uppercase text-amber-900">
                Sample
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-600">{requirements.join(" · ") || "No limits set"}</p>
        </div>
        <p className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold text-white ${style.badge}`}>
          <span aria-hidden="true">{style.icon} </span>
          {style.text}
        </p>
      </div>

      {rule.source && (
        <div className="text-sm text-slate-700">
          <p className="font-medium">From the notice:</p>
          {rule.source.map((sentence) => (
            <blockquote key={sentence} className="mt-1 border-l-4 border-slate-300 pl-3 italic">
              “{sentence}”
            </blockquote>
          ))}
        </div>
      )}
      {rule.notes?.map((note) => (
        <p key={note} className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {note}
        </p>
      ))}

      <label
        className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center focus-within:outline-2 focus-within:outline-blue-600 ${
          dragging ? "border-blue-600 bg-blue-50" : "border-slate-400 bg-white"
        }`}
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
        {file?.previewUrl && (
          // A local object URL, so next/image would add nothing.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.previewUrl} alt={`Preview of ${file.name}`} className="max-h-48 max-w-full" />
        )}
        {file && !file.previewUrl && <span className="text-sm text-slate-600">No preview available</span>}
        {file && <span className="max-w-full break-all text-sm text-slate-700">{file.name}</span>}
        <span className="flex min-h-12 items-center rounded-lg bg-blue-700 px-5 font-semibold text-white">
          {file ? "Replace file" : "Choose file"}
        </span>
        <span className="text-sm text-slate-600">or drag and drop it here</span>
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

      <div aria-live="polite">
        {checks.length > 0 && (
          <ul className="space-y-2">
            {checks.map((check) => (
              <li key={check.name} className="flex gap-3 rounded-lg bg-white p-3">
                <span aria-hidden="true" className={`font-bold ${check.passed ? "text-green-700" : "text-red-700"}`}>
                  {check.passed ? "✓" : "✕"}
                </span>
                <span>
                  <strong>
                    {check.name} – {check.passed ? "Pass" : "Fail"}
                  </strong>
                  <br />
                  {check.message}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {status === "failed" && source && !fixing && (
        <button
          type="button"
          onClick={() => setFixingUrl(url)}
          className="min-h-12 w-full rounded-lg bg-blue-700 font-semibold text-white"
        >
          Fix it
        </button>
      )}

      {fixing && (
        <FixPanel
          key={url}
          rule={rule}
          url={url!}
          source={source}
          onFixed={async (bytes, notes, warning) => {
            await onFixed(url!, bytes, notes, warning);
            setFixingUrl(undefined);
          }}
          onCancel={() => setFixingUrl(undefined)}
        />
      )}

      {file && fixed && !fixing && (
        <FixedResult original={file} fixed={fixed} passed={status === "passed"} onDiscard={onDiscardFix} />
      )}

      {file && (
        <button type="button" onClick={onRemove} className="min-h-12 w-full rounded-lg border border-slate-400 bg-white font-medium">
          Remove file
        </button>
      )}

      <RuleEditor rule={rule} onChange={onRuleChange} />
      <button type="button" onClick={onDelete} className="min-h-12 w-full rounded-lg font-medium text-red-700 underline">
        Delete rule
      </button>
    </section>
  );
}
