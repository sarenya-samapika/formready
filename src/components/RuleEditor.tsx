import { useEffect, useRef } from "react";
import { FORMAT_NAMES } from "@/lib/check";
import type { FileFormat, Rule, UploadType } from "@/lib/rules";

const FORMATS: FileFormat[] = ["jpeg", "png", "pdf"];
const NUMBER_FIELDS = [
  { key: "minKB", label: "Min size (KB)" },
  { key: "maxKB", label: "Max size (KB)" },
  { key: "widthPx", label: "Width (px)" },
  { key: "heightPx", label: "Height (px)" },
] as const;

type Props = { rule: Rule; onChange: (rule: Rule) => void; onClose: () => void };

export function RuleEditor({ rule, onChange, onClose }: Props) {
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const badRange = rule.minKB !== undefined && rule.maxKB !== undefined && rule.minKB > rule.maxKB;

  const type = rule.type ?? "photo";
  // Other formats from a notice stay visible so they can be unticked.
  const formats = [...FORMATS, ...(rule.formats ?? []).filter((f) => !FORMATS.includes(f))];
  const fields = NUMBER_FIELDS.filter(({ key }) => type !== "document" || key === "minKB" || key === "maxKB");

  return (
    <div
      role="group"
      aria-label={`Edit rule: ${rule.label}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="space-y-4 rounded-xl border-2 border-ink bg-paper p-4"
    >
        <label className="block text-sm font-bold">
          Label
          <input
            ref={first}
            className="field"
            value={rule.label}
            onChange={(e) => onChange({ ...rule, label: e.target.value })}
          />
        </label>

        <label className="block text-sm font-bold">
          Type
          <select
            className="field"
            value={type}
            onChange={(e) => {
              const next = e.target.value as UploadType;
              onChange({ ...rule, type: next, fitWholeImage: next === "signature" });
            }}
          >
            <option value="photo">Photo (fills the box)</option>
            <option value="signature">Signature (whole image)</option>
            <option value="document">Document (no Fix it)</option>
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-bold">Allowed formats (none ticked means any)</legend>
          <div className="mt-1 flex flex-wrap gap-6">
            {formats.map((format) => (
              <label key={format} className="flex min-h-12 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-6"
                  checked={rule.formats?.includes(format) ?? false}
                  onChange={(e) => {
                    const others = (rule.formats ?? []).filter((f) => f !== format);
                    onChange({ ...rule, formats: e.target.checked ? [...others, format] : others });
                  }}
                />
                {FORMAT_NAMES[format]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          {fields.map(({ key, label }) => (
            <label key={key} className="block text-sm font-bold">
              {label}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="No limit"
                className="field"
                value={rule[key] ?? ""}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  onChange({ ...rule, [key]: value > 0 ? value : undefined });
                }}
              />
            </label>
          ))}
        </div>

        {badRange && (
          <p role="alert" className="text-sm font-bold text-failed">
            Min size is larger than max size, so no file can pass.
          </p>
        )}
      <button type="button" onClick={onClose} className="btn btn-primary w-full">
        Done
      </button>
    </div>
  );
}
