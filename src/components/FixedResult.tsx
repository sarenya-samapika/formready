import { FORMAT_NAMES, formatKB } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";

/** `sourceUrl` says which original this was made from. */
export type Fixed = { sourceUrl: string; file: LoadedFile; notes: string[]; warning?: string };

function Version({ title, file }: { title: string; file: LoadedFile }) {
  const { format, sizeBytes, width, height } = file.info;
  return (
    <figure className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-center">
      <figcaption className="font-semibold">{title}</figcaption>
      {/* A local object URL, so next/image would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={file.previewUrl} alt={`${title}: ${file.name}`} className="max-h-32 max-w-full border border-slate-400" />
      <span className="text-sm text-slate-700">
        {format ? FORMAT_NAMES[format] : "Unknown type"} · {formatKB(sizeBytes)}
        <br />
        {width}x{height} px
      </span>
    </figure>
  );
}

type Props = { original: LoadedFile; fixed: Fixed; passed: boolean; onDiscard: () => void };

export function FixedResult({ original, fixed, passed, onDiscard }: Props) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-300 bg-white p-3">
      <div className="grid grid-cols-2 gap-2">
        <Version title="Before" file={original} />
        <Version title="After" file={fixed.file} />
      </div>
      {fixed.warning && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{fixed.warning}</p>
      )}
      {fixed.notes.map((note) => (
        <p key={note} className="text-sm text-slate-700">
          {note}
        </p>
      ))}
      {passed ? (
        <a
          href={fixed.file.previewUrl}
          download={fixed.file.name}
          className="flex min-h-12 items-center justify-center rounded-lg bg-green-700 px-5 font-semibold text-white"
        >
          Download
        </a>
      ) : (
        <p className="text-sm font-medium text-red-700">The fixed file does not pass this rule. See the checks below.</p>
      )}
      <button type="button" onClick={onDiscard} className="min-h-12 w-full rounded-lg border border-slate-400 font-medium">
        Undo fix
      </button>
    </div>
  );
}
