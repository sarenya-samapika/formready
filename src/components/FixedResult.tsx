import { FORMAT_NAMES, formatKB } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";

/** `sourceUrl` says which original this was made from. */
export type Fixed = { sourceUrl: string; file: LoadedFile; notes: string[]; warning?: string };

function Version({ title, file }: { title: string; file: LoadedFile }) {
  const { format, sizeBytes, width, height } = file.info;
  return (
    <figure className="flex flex-col items-center gap-1 rounded-lg bg-white p-2 text-center">
      <figcaption className="font-bold">{title}</figcaption>
      {/* A local object URL, so next/image would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={file.previewUrl} alt={`${title}: ${file.name}`} className="max-h-32 max-w-full border border-edge" />
      <span className="text-sm text-ink-soft">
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
    <div className="space-y-3 rounded-xl border border-line bg-paper p-3">
      <div className="grid grid-cols-2 gap-2">
        <Version title="Before" file={original} />
        <Version title="After" file={fixed.file} />
      </div>
      {fixed.warning && (
        <p className="note font-bold">{fixed.warning}</p>
      )}
      {fixed.notes.map((note) => (
        <p key={note} className="text-sm">
          {note}
        </p>
      ))}
      {passed ? (
        <a
          href={fixed.file.previewUrl}
          download={fixed.file.name}
          className="btn btn-primary w-full"
        >
          Download
        </a>
      ) : (
        <p className="text-sm font-bold text-failed">The fixed file does not pass this rule. See the checks above.</p>
      )}
      <button type="button" onClick={onDiscard} className="btn btn-secondary w-full">
        Undo fix
      </button>
    </div>
  );
}
