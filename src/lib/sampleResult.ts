// What the AI returned for SAMPLE_NOTICE, saved so trying the sample costs no AI request.
// If the sample notice or the parser changes, update this to match (the tests check it).
import type { ParsedRule } from "./notice.ts";

export const SAMPLE_RESULT: ParsedRule[] = [
  {
    label: "Passport-size photograph",
    type: "photo",
    fitWholeImage: false,
    formats: ["jpeg"],
    minKB: 20,
    maxKB: 50,
    widthPx: 200,
    heightPx: 230,
    source: [
      "Upload a recent passport-size colour photograph in JPG or JPEG format.",
      "The photograph must be between 20 KB and 50 KB, with dimensions of 200 x 230 pixels.",
    ],
  },
  {
    label: "Signature",
    type: "signature",
    fitWholeImage: true,
    formats: ["jpeg"],
    minKB: 10,
    maxKB: 20,
    widthPx: 140,
    heightPx: 60,
    source: [
      "Upload your signature in black ink on white paper, in JPEG format, between 10 KB and 20 KB, with dimensions of 140 x 60 pixels.",
    ],
  },
  {
    label: "Postcard-size photograph",
    type: "photo",
    fitWholeImage: false,
    formats: ["jpeg"],
    maxKB: 200,
    source: ["Upload a postcard-size photograph (10 cm x 15 cm) in JPEG format, not more than 200 KB."],
    notes: [
      "The notice gives the size as 10 cm x 15 cm, not in pixels. Width and height are left empty; fill them in only if your form states pixels.",
    ],
  },
  {
    label: "Category certificate",
    type: "document",
    fitWholeImage: false,
    formats: ["pdf"],
    maxKB: 1024,
    source: ["Upload your category certificate as a PDF file.", "The file size must not exceed 1 MB."],
  },
];
