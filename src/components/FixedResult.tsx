import { FORMAT_NAMES, formatKB } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";
import { Icon } from "./Icon";

/** `sourceUrl` says which original this was made from. */
export type Fixed = { sourceUrl: string; file: LoadedFile; notes: string[]; warning?: string };

function Version({ title, file, stamped }: { title: string; file: LoadedFile; stamped?: boolean }) {
  const { sizeBytes, width, height } = file.info;
  return (
    <figure className="flex flex-col items-center gap-1 rounded-lg border-2 border-ink bg-card p-2 text-center">
      <figcaption className="font-bold">{title}</figcaption>
      {/* A local object URL, so next/image would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={file.previewUrl} alt={`${title}: ${file.name}`} className="max-h-32 max-w-full border border-edge bg-white" />
      {stamped && <p className="stamp -mt-3">Pass · {formatKB(sizeBytes)}</p>}
      <span className="text-xs text-ink-soft">
        {width}x{height} px
      </span>
    </figure>
  );
}

type Props = { original: LoadedFile; fixed: Fixed; passed: boolean; onDiscard: () => void };

export function FixedResult({ original, fixed, passed, onDiscard }: Props) {
  const summary = (file: LoadedFile) =>
    `${formatKB(file.info.sizeBytes)} ${file.info.format ? FORMAT_NAMES[file.info.format] : "unknown type"}`;

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
        <span>Before ({summary(original)})</span>
        <Icon name="arrow" className="size-4" />
        <span>After ({summary(fixed.file)})</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Version title="Before" file={original} />
        <Version title="After" file={fixed.file} stamped={passed} />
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
          <Icon name="download" />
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
