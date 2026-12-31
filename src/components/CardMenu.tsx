import { useEffect, useRef, useState, type Ref } from "react";

type Props = { label: string; buttonRef: Ref<HTMLButtonElement>; onEdit: () => void; onDelete: () => void };

/** The quiet "more" button on a card, holding Edit and Delete. */
export function CardMenu({ label, buttonRef, onEdit, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [open]);

  const item = "flex min-h-12 w-full items-center px-4 text-left font-bold hover:bg-paper";

  return (
    <div
      ref={root}
      className="relative shrink-0"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }}
      onBlur={(e) => {
        // Tabbing out closes it. relatedTarget is null for some mouse clicks.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Options for ${label || "this rule"}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="-mr-2 flex size-11 items-center justify-center rounded-lg text-ink-soft hover:bg-paper"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-20 w-44 overflow-hidden rounded-lg border border-edge bg-white py-1 shadow-lg">
          <button
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            Edit rule
          </button>
          <button type="button" className={item} onClick={onDelete}>
            Delete rule
          </button>
        </div>
      )}
    </div>
  );
}
