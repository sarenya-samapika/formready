export type FileFormat = "jpeg" | "png";

/** Upload requirements for one file. Every limit is optional. */
export type Rule = {
  id: string;
  label: string;
  formats?: FileFormat[];
  minKB?: number;
  maxKB?: number;
  widthPx?: number;
  heightPx?: number;
};

/** Examples only. Real forms differ, so users must edit these. */
export const SAMPLE_RULES: Rule[] = [
  { id: "photo", label: "Photo", formats: ["jpeg"], minKB: 20, maxKB: 50, widthPx: 200, heightPx: 230 },
  { id: "signature", label: "Signature", formats: ["jpeg"], minKB: 10, maxKB: 20, widthPx: 140, heightPx: 60 },
];
