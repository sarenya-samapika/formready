import { useEffect, useRef, useState } from "react";
import { FORMAT_NAMES, dimensionRequirement, sizeRequirement } from "@/lib/check";
import type { Rule } from "@/lib/rules";
import { CardMenu } from "./CardMenu";
import { Icon } from "./Icon";
import { RuleEditor } from "./RuleEditor";

export function requirements(rule: Rule): string {
  return (
    [sizeRequirement(rule), dimensionRequirement(rule), rule.formats?.map((f) => FORMAT_NAMES[f]).join(" or ")]
      .filter(Boolean)
      .join(" · ") || "No limits set"
  );
}

const TYPE_ICONS = { photo: "camera", signature: "pen", document: "file" } as const;

type Props = { rule: Rule; onChange: (rule: Rule) => void; onDelete: () => void };

/** One extracted rule, with Edit, Delete and the sentences it was read from. */
export function RuleRow({ rule, onChange, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  // Set when the editor closes, so the keyboard goes back to the menu button.
  const refocus = useRef(false);
  useEffect(() => {
    if (refocus.current) menuButton.current?.focus();
    refocus.current = false;
  });

  return (
    <li className="panel-sm px-3 py-2 wrap-anywhere">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 py-1">
          <h4 className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <Icon name={TYPE_ICONS[rule.type ?? "photo"]} className="size-4" />
            {rule.label}
            {rule.sample && <span className="tag">Sample</span>}
          </h4>
          <p className="mt-1 text-xs text-ink-soft">{requirements(rule)}</p>
        </div>
        <CardMenu label={rule.label} buttonRef={menuButton} onEdit={() => setEditing(true)} onDelete={onDelete} />
      </div>

      {editing && (
        <div className="my-2">
          <RuleEditor
            rule={rule}
            onChange={onChange}
            onClose={() => {
              refocus.current = true;
              setEditing(false);
            }}
          />
        </div>
      )}

      {rule.source && (
        <details>
          <summary className="flex min-h-11 items-center gap-2 text-xs font-bold">
            <Icon name="chevron" className="size-4 in-open:rotate-90" />
            From the notice
          </summary>
          <div className="space-y-2 pb-2 pl-6 text-xs">
            {rule.source.map((sentence) => (
              <blockquote key={sentence}>“{sentence}”</blockquote>
            ))}
          </div>
        </details>
      )}
    </li>
  );
}
