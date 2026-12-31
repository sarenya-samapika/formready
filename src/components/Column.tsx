import type { ReactNode, Ref } from "react";

type Props = { number: number; title: string; children: ReactNode; headingRef?: Ref<HTMLHeadingElement>; className?: string };

/** One of the three numbered columns. */
export function Column({ number, title, children, headingRef, className = "" }: Props) {
  return (
    <section aria-labelledby={`column-${number}`} className={`min-w-0 ${className}`}>
      <h2 ref={headingRef} id={`column-${number}`} tabIndex={-1} className="mb-3 text-sm font-medium uppercase">
        0{number} / {title}
      </h2>
      {children}
    </section>
  );
}
