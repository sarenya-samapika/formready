import { useEffect, useRef, useState } from "react";
import { FORMAT_NAMES, formatKB } from "@/lib/check";
import type { LoadedFile } from "@/lib/readFile";
import { Icon } from "./Icon";

/** `sourceUrl` says which original this was made from. */
export type Fixed = { sourceUrl: string; file: LoadedFile; notes: string[]; warning?: string };

type VersionProps = { title: string; file: LoadedFile; stamped?: boolean; actualSize?: boolean };

/** `actualSize` shows one image pixel per screen point, and never enlarges. */
function Version({ title, file, stamped, actualSize }: VersionProps) {
  const { sizeBytes, width, height } = file.info;
  const image = useRef<HTMLImageElement>(null);
  const [shrunk, setShrunk] = useState(false);
  useEffect(() => {
    const element = image.current;
    if (!actualSize || !element) return;
    const watch = new ResizeObserver(() => setShrunk(element.clientWidth < (width ?? 0)));
    watch.observe(element);
    return () => watch.disconnect();
  }, [actualSize, width]);
  return (
    <figure className="flex max-w-full min-w-0 flex-col items-center gap-1 rounded-lg border-2 border-ink bg-card p-2 text-center">
      <figcaption className="font-bold">{title}</figcaption>
      {/* A local object URL, so next/image would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        src={file.previewUrl}
        alt={`${title}: ${file.name}`}
        className={`box-content max-w-full outline outline-edge bg-white ${actualSize ? "" : "max-h-32"}`}
      />
      {stamped && <p className="stamp -mt-3">Pass · {formatKB(sizeBytes)}</p>}
      <span className="text-xs text-ink-soft">
        {width}x{height} px
      </span>
      {actualSize && (
        <span className="text-xs text-ink-soft">
          {shrunk ? "Shown smaller to fit your screen." : "Shown at actual size."} Forms ask for small images.
        </span>
      )}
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
      <div className="flex flex-wrap items-start justify-center gap-2">
        <Version title="Before" file={original} />
        <Version title="After" file={fixed.file} stamped={passed} actualSize />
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
