import { useState } from "react";
import type { LoadedFile } from "@/lib/readFile";
import { formatKB } from "@/lib/check";
import { makeZip, zipNames } from "@/lib/zip";
import { Icon } from "./Icon";

export type ZipItem = { id: string; label: string; file?: LoadedFile; problem?: string };

/** `file` is the version that would go to the form; `problem` says why it is left out. */
export function DownloadAll({ items, onDownload }: { items: ZipItem[]; onDownload: () => void }) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const ready = items.filter((item) => item.file && !item.problem);
  const allReady = items.length > 0 && ready.length === items.length;
  const failed = items.filter((item) => item.problem === "failed a check").length;
  const waiting = items.length - ready.length - failed;
  const names = zipNames(ready.map((item) => ({ label: item.label, format: item.file!.info.format })));

  async function download() {
    setWorking(true);
    setError("");
    try {
      const entries = await Promise.all(
        ready.map(async (item, i) => ({ name: names[i], bytes: new Uint8Array(await item.file!.blob.arrayBuffer()) })),
      );
      // Built and saved on this device; nothing is uploaded.
      const url = URL.createObjectURL(new Blob([makeZip(entries)], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "formready-files.zip";
      link.click();
      onDownload();
      // Some browsers start reading the file a moment after the click.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError("A file could not be read. It may have been moved or changed. Choose it again.");
    }
    setWorking(false);
  }

  const count = `${ready.length} of ${items.length}`;

  return (
    <div className="panel space-y-4 p-4">
      <h3 className="font-bold uppercase">{allReady ? "Ready for submission" : "Your progress"}</h3>

      <div className={`flex items-center gap-4 rounded-xl border-3 border-ink p-3 shadow-hard-sm ${allReady ? "bg-ready-tint" : "bg-card"}`}>
        <Ring ready={ready.length} total={items.length} />
        <div role="status" className="min-w-0">
          <p className="font-display text-2xl leading-tight font-bold">{items.length ? `${count} ready` : "No rules yet"}</p>
          {allReady && (
            <p className="mt-1 flex gap-1 text-xs font-bold text-ready">
              <Icon name="check" className="size-4" />
              All files ready
            </p>
          )}
          {failed > 0 && (
            <p className="mt-1 flex gap-1 text-xs font-bold text-failed">
              <Icon name="alert" className="size-4" />
              {failed} {failed === 1 ? "file needs" : "files need"} fixing
            </p>
          )}
          {waiting > 0 && (
            <p className="mt-1 text-xs text-ink-soft">
              {waiting} {waiting === 1 ? "file" : "files"} still to add
            </p>
          )}
          {!items.length && <p className="mt-1 text-xs text-ink-soft">Add a rule first.</p>}
        </div>
      </div>

      {items.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-bold">Your files</h4>
          <ul className="divide-y-2 divide-line rounded-xl border-2 border-ink text-xs">
            {items.map((item) => {
              const at = ready.indexOf(item);
              const bad = item.problem === "failed a check";
              return (
                <li key={item.id} className="flex items-center gap-2 px-3 py-3">
                  {at >= 0 ? (
                    <Icon name="check" className="size-4 text-ready" />
                  ) : bad ? (
                    <Icon name="alert" className="size-4 text-failed" />
                  ) : (
                    <Icon name="file" className="size-4 text-ink-soft" />
                  )}
                  <span className="min-w-0 flex-1 break-all">{at >= 0 ? names[at] : item.label || "Unnamed rule"}</span>
                  <span className={`text-right ${bad ? "font-bold text-failed" : "text-ink-soft"}`}>
                    {at >= 0 ? formatKB(item.file!.info.sizeBytes) : item.problem}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button type="button" onClick={download} disabled={working || !ready.length} className="btn btn-primary min-h-14 w-full uppercase">
        <Icon name="download" />
        {working ? "Making ZIP…" : "Download all as ZIP"}
      </button>
      {!allReady && ready.length > 0 && <p className="text-xs text-ink-soft">Only the ready files go in the ZIP.</p>}
      {error && (
        <p role="alert" className="text-sm font-bold text-failed">
          {error}
        </p>
      )}
    </div>
  );
}

/** How many files are ready, drawn as part of a circle. */
function Ring({ ready, total }: { ready: number; total: number }) {
  const length = 2 * Math.PI * 34;
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className="size-20 shrink-0">
      <circle cx="40" cy="40" r="34" fill="none" strokeWidth="9" className="stroke-line" />
      {ready > 0 && (
        <circle
          cx="40"
          cy="40"
          r="34"
          fill="none"
          strokeWidth="9"
          strokeDasharray={`${(ready / total) * length} ${length}`}
          transform="rotate(-90 40 40)"
          className="stroke-ready transition-[stroke-dasharray] duration-500"
        />
      )}
      <text x="40" y="46" textAnchor="middle" className="fill-ink text-lg font-bold">
        {ready}/{total}
      </text>
    </svg>
  );
}
