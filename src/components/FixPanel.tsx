import { useEffect, useRef, useState, type PointerEvent } from "react";
import { MAX_ZOOM, centredView, cropAspect, cropRect, defaultView, fitZoom, outputSize, ruleProblem, whiteBarsWarning, type CropView, type Size } from "@/lib/fix";
import { fixImage } from "@/lib/fixImage";
import type { Rule } from "@/lib/rules";

type Props = {
  rule: Rule;
  url: string;
  source: Size;
  onFixed: (bytes: Uint8Array<ArrayBuffer>, notes: string[], warning?: string) => Promise<void>;
  onCancel: () => void;
};

export function FixPanel({ rule, url, source, onFixed, onCancel }: Props) {
  const [view, setView] = useState<CropView>(() => defaultView(rule, source));
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const problem = ruleProblem(rule);
  const aspect = cropAspect(rule, source);
  const crop = cropRect(source, aspect, view);
  const output = outputSize(rule, crop);
  const minZoom = fitZoom(source, aspect);
  // The preview shows everything the box can reach: the box at its most zoomed out.
  const area = cropRect(source, aspect, { ...centredView(source), zoom: minZoom });

  /** Change the view, keeping the stored centre inside the image. */
  function update(change: (v: CropView) => CropView) {
    setError("");
    setView((current) => {
      const next = change(current);
      const box = cropRect(source, aspect, next);
      const zoom = Math.min(Math.max(next.zoom, minZoom), MAX_ZOOM);
      return { zoom, cx: box.x + box.width / 2, cy: box.y + box.height / 2 };
    });
  }
  const move = (dx: number, dy: number) => update((v) => ({ ...v, cx: v.cx + dx, cy: v.cy + dy }));
  const zoomBy = (factor: number) => update((v) => ({ ...v, zoom: v.zoom * factor }));

  // React's onWheel cannot stop the page scrolling, so listen directly.
  const onWheel = useRef(zoomBy);
  useEffect(() => {
    onWheel.current = zoomBy;
  });
  useEffect(() => {
    const element = stage.current;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      onWheel.current(e.deltaY < 0 ? 1.1 : 1 / 1.1);
    };
    element?.addEventListener("wheel", wheel, { passive: false });
    return () => element?.removeEventListener("wheel", wheel);
  }, []);

  function onPointerMove(e: PointerEvent) {
    if (!drag.current || !stage.current) return;
    const scale = area.width / stage.current.clientWidth;
    move((e.clientX - drag.current.x) * scale, (e.clientY - drag.current.y) * scale);
    drag.current = { x: e.clientX, y: e.clientY };
  }

  async function apply() {
    setWorking(true);
    setError("");
    const result = await fixImage(url, rule, crop);
    if (!result.ok) {
      setError(result.reason);
    } else {
      const notes = [];
      if (result.size.width > crop.width * 1.05) notes.push("The crop was enlarged, so it may look blurry.");
      if (result.quality < 0.4) notes.push("Quality was lowered a lot. Check that the image is still clear.");
      if (result.padded) notes.push("Harmless filler was added to reach the minimum size. The picture is unchanged.");
      await onFixed(result.bytes, notes, whiteBarsWarning(rule, source, crop, result.size));
    }
    setWorking(false);
  }

  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  const button = "min-h-12 rounded-lg px-5 font-semibold disabled:opacity-50";

  return (
    <div className="space-y-3 rounded-xl border border-slate-300 bg-white p-3">
      {problem ? (
        <p role="alert" className="font-medium text-red-700">
          {problem}
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-700">Drag the box to choose what to keep. Use the slider to zoom. Empty space becomes white.</p>
          <div
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label="Crop box. Arrow keys move it, plus and minus zoom."
            className="relative mx-auto cursor-move touch-none select-none overflow-hidden bg-white outline outline-slate-300"
            // As wide as fits, but never taller than 20rem.
            style={{ aspectRatio: aspect, width: `min(100%, ${20 * aspect}rem)` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={(e) => {
              const step = crop.width / 20;
              const actions: Record<string, () => void> = {
                ArrowLeft: () => move(-step, 0),
                ArrowRight: () => move(step, 0),
                ArrowUp: () => move(0, -step),
                ArrowDown: () => move(0, step),
                "+": () => zoomBy(1.1),
                "=": () => zoomBy(1.1),
                "-": () => zoomBy(1 / 1.1),
              };
              if (actions[e.key]) {
                e.preventDefault();
                actions[e.key]();
              }
            }}
          >
            {/* A local object URL, so next/image would add nothing. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              draggable={false}
              className="absolute max-w-none"
              style={{
                left: percent(-area.x, area.width),
                top: percent(-area.y, area.height),
                width: percent(source.width, area.width),
                height: percent(source.height, area.height),
              }}
            />
            <div
              className="absolute border-2 border-white outline-2 outline-blue-600 shadow-[0_0_0_9999px_rgba(15,23,42,0.6)]"
              style={{
                left: percent(crop.x - area.x, area.width),
                top: percent(crop.y - area.y, area.height),
                width: percent(crop.width, area.width),
                height: percent(crop.height, area.height),
              }}
            />
          </div>
          <label className="block text-sm font-medium">
            Zoom
            <input
              type="range"
              min={minZoom}
              max={MAX_ZOOM}
              step="any"
              value={view.zoom}
              onChange={(e) => {
                const zoom = Number(e.target.value);
                update((v) => ({ ...v, zoom }));
              }}
              className="block min-h-12 w-full"
            />
          </label>
          <p className="text-sm text-slate-600">
            The new file will be a {output.width}x{output.height} px JPEG.
          </p>
        </>
      )}

      {error && (
        <p role="alert" className="font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {!problem && (
          <>
            <button type="button" onClick={apply} disabled={working} className={`${button} bg-blue-700 text-white`}>
              {working ? "Working…" : "Make fixed file"}
            </button>
            <button
              type="button"
              onClick={() => update(() => ({ ...centredView(source), zoom: minZoom }))}
              className={`${button} border border-slate-400`}
            >
              Fit whole image
            </button>
            <button type="button" onClick={() => update(() => centredView(source))} className={`${button} border border-slate-400`}>
              Fill box
            </button>
          </>
        )}
        <button type="button" onClick={onCancel} className={`${button} border border-slate-400`}>
          Cancel
        </button>
      </div>
    </div>
  );
}
