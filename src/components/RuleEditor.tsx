import { FORMAT_NAMES } from "@/lib/check";
import type { FileFormat, Rule, UploadType } from "@/lib/rules";

const FORMATS: FileFormat[] = ["jpeg", "png", "pdf"];
const NUMBER_FIELDS = [
  { key: "minKB", label: "Min size (KB)" },
  { key: "maxKB", label: "Max size (KB)" },
  { key: "widthPx", label: "Width (px)" },
  { key: "heightPx", label: "Height (px)" },
] as const;

const inputClass = "mt-1 block min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";

export function RuleEditor({ rule, onChange }: { rule: Rule; onChange: (rule: Rule) => void }) {
  const badRange = rule.minKB !== undefined && rule.maxKB !== undefined && rule.minKB > rule.maxKB;

  const type = rule.type ?? "photo";
  // Other formats from a notice stay visible so they can be unticked.
  const formats = [...FORMATS, ...(rule.formats ?? []).filter((f) => !FORMATS.includes(f))];
  const fields = NUMBER_FIELDS.filter(({ key }) => type !== "document" || key === "minKB" || key === "maxKB");

  return (
    <details className="rounded-xl border border-slate-200 bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium">Edit rule</summary>
      <div className="space-y-4 border-t border-slate-200 p-4">
        <label className="block text-sm font-medium">
          Label
          <input
            className={inputClass}
            value={rule.label}
            onChange={(e) => onChange({ ...rule, label: e.target.value })}
          />
        </label>

        <label className="block text-sm font-medium">
          Type
          <select
            className={inputClass}
            value={type}
            onChange={(e) => {
              const next = e.target.value as UploadType;
              onChange({ ...rule, type: next, fitWholeImage: next === "signature" });
            }}
          >
            <option value="photo">Photo (starts on Fill box)</option>
            <option value="signature">Signature (starts on Fit whole image)</option>
            <option value="document">Document (format and size only)</option>
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-medium">Allowed formats (none ticked means any)</legend>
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
            <label key={key} className="block text-sm font-medium">
              {label}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="No limit"
                className={inputClass}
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
          <p role="alert" className="text-sm font-medium text-red-700">
            Min size is larger than max size, so no file can pass.
          </p>
        )}
      </div>
    </details>
  );
}
