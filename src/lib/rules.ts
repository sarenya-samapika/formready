export type FileFormat = "jpeg" | "png" | "pdf" | "gif" | "webp" | "bmp" | "tiff" | "heic";

/** Documents are checked for format and size only, and have no Fix it button. */
export type UploadType = "photo" | "signature" | "document";

/** Upload requirements for one file. Every limit is optional. */
export type Rule = {
  id: string;
  label: string;
  formats?: FileFormat[];
  minKB?: number;
  maxKB?: number;
  widthPx?: number;
  heightPx?: number;
  /** Fix it starts with the whole image and white borders, instead of cropping. */
  fitWholeImage?: boolean;
  /** Missing means an image upload, like "photo". */
  type?: UploadType;
  /** Shows a "Sample" badge: the rule did not come from a real notice. */
  sample?: boolean;
  /** Sentences of the notice this rule was read from. */
  source?: string[];
  /** Things to check by hand, such as a size given only in cm. */
  notes?: string[];
};

/** Examples only. Real forms differ, so users must edit these. */
export const SAMPLE_RULES: Rule[] = [
  { id: "photo", type: "photo", sample: true, label: "Photo", formats: ["jpeg"], minKB: 20, maxKB: 50, widthPx: 200, heightPx: 230 },
  { id: "signature", type: "signature", sample: true, label: "Signature", formats: ["jpeg"], minKB: 10, maxKB: 20, widthPx: 140, heightPx: 60, fitWholeImage: true },
];
