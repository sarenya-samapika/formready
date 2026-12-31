import type { ReactNode, Ref } from "react";

type Props = { number: number; title: string; children: ReactNode; headingRef?: Ref<HTMLHeadingElement> };

export function Step({ number, title, children, headingRef }: Props) {
  return (
    <section aria-labelledby={`step-${number}`} className="pt-5">
      <h2 ref={headingRef} id={`step-${number}`} tabIndex={-1} className="mb-3 flex items-center gap-3 font-display text-2xl font-semibold">
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border-2 border-ink text-lg">
          {number}
        </span>
        <span>
          <span className="sr-only">Step {number}: </span>
          {title}
        </span>
      </h2>
      {children}
    </section>
  );
}
