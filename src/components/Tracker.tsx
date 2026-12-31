import { Icon } from "./Icon";

export type Progress = { label: string; done: boolean };

/** The three steps. `current` follows what has really happened on the page. */
export function Tracker({ steps, current }: { steps: Progress[]; current: number }) {
  return (
    <nav aria-label="Progress" className="mx-auto mt-6 max-w-3xl lg:mt-8">
      <ol className="flex items-stretch">
        {steps.map((step, i) => {
          const active = i === current;
          return (
            <li key={step.label} className={`flex items-center ${i ? "flex-1" : ""}`}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-2 min-w-2 flex-1 border-y-3 ${steps[i - 1].done ? "border-ink" : "border-dotted border-edge"}`}
                />
              )}
              <span
                aria-current={active ? "step" : undefined}
                className={`flex min-h-12 max-w-28 items-center justify-center gap-2 rounded-xl border-3 px-2 py-1 text-center text-xs font-bold uppercase sm:max-w-none sm:px-4 sm:text-sm ${
                  active
                    ? "border-ink bg-blue text-white shadow-hard-sm"
                    : step.done
                      ? "border-ink bg-card shadow-hard-sm"
                      : "border-dashed border-edge text-ink-soft"
                }`}
              >
                {step.done && <Icon name="check" className="hidden size-4 sm:block" />}
                <span>
                  {i + 1}. {step.label}
                </span>
                {step.done && <span className="sr-only">(done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
