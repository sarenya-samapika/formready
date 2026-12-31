import { useState } from "react";
import type { LoadedFile } from "@/lib/readFile";
import { makeZip, zipNames } from "@/lib/zip";

export type ZipItem = { id: string; label: string; file?: LoadedFile; problem?: string };

/** `file` is the version that would go to the form; `problem` says why it is left out. */
export function DownloadAll({ items, allReady }: { items: ZipItem[]; allReady: boolean }) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const ready = items.filter((item) => item.file && !item.problem);
  const missing = items.filter((item) => item.problem);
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
      // Some browsers start reading the file a moment after the click.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError("A file could not be read. It may have been moved or changed. Choose it again.");
    }
    setWorking(false);
  }

  return (
    <div
      className={`space-y-4 rounded-2xl border-2 p-4 sm:p-6 ${
        allReady ? "border-ready bg-ready-tint text-center" : "border-line bg-white"
      }`}
    >
      {allReady && (
        <div className="space-y-5 pt-3">
          <p aria-hidden="true" className="stamp text-3xl sm:text-5xl">
            All ready
          </p>
          <h3 className="font-display text-2xl font-semibold sm:text-3xl">All files ready</h3>
          <p>Every file passes its rule. Download them together and upload them to your form.</p>
        </div>
      )}
      <button
        type="button"
        onClick={download}
        disabled={working || !ready.length}
        className={`btn btn-primary w-full ${allReady ? "min-h-16 max-w-md text-xl" : "sm:w-auto"}`}
      >
        {working ? "Making ZIP…" : "Download all as ZIP"}
      </button>
      {!items.length && <p className="text-sm text-ink-soft">Add a rule first.</p>}
      {ready.length > 0 && <p className="text-sm break-words text-ink-soft">In the ZIP: {names.join(", ")}</p>}
      {missing.length > 0 && (
        <div className="text-sm text-ink-soft">
          <p className="font-bold">Not ready, so not in the ZIP:</p>
          <ul className="list-disc pl-5">
            {missing.map((item) => (
              <li key={item.id} className="break-words">
                {item.label || "Unnamed rule"}: {item.problem}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="font-bold text-failed">
          {error}
        </p>
      )}
    </div>
  );
}
