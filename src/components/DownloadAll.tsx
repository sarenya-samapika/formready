import { useState } from "react";
import type { LoadedFile } from "@/lib/readFile";
import { makeZip, zipNames } from "@/lib/zip";

export type ZipItem = { id: string; label: string; file?: LoadedFile; problem?: string };

/** `file` is the version that would go to the form; `problem` says why it is left out. */
export function DownloadAll({ items }: { items: ZipItem[] }) {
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
    <section aria-label="Download all as ZIP" className="mx-4 mb-4 space-y-3 rounded-2xl border-2 border-slate-300 bg-white p-4">
      <button
        type="button"
        onClick={download}
        disabled={working || !ready.length}
        className="min-h-12 w-full rounded-lg bg-green-700 px-5 font-semibold text-white disabled:opacity-50"
      >
        {working ? "Making ZIP…" : "Download all as ZIP"}
      </button>
      {ready.length > 0 && <p className="break-words text-sm text-slate-700">In the ZIP: {names.join(", ")}</p>}
      {missing.length > 0 && (
        <div className="text-sm text-slate-700">
          <p className="font-medium">Not ready, so not in the ZIP:</p>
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
        <p role="alert" className="font-medium text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
