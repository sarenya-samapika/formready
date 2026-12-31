/** One line-icon set: 24px grid, 2px round strokes, coloured by the text around it. */
const PATHS = {
  fileCheck: "M14 3H6v18h12V7z M14 3v4h4 M9 14l2 2 4-4",
  file: "M14 3H6v18h12V7z M14 3v4h4 M9 12h6 M9 16h6",
  camera: "M3 8h4l2-3h6l2 3h4v11H3z M15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0",
  pen: "M4 20l1-4L16 5l3 3L8 19z M14 7l3 3 M13 20h7",
  lock: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12 M18 6L6 18",
  alert: "M12 4l9 16H3z M12 10v4 M12 17v.01",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  download: "M12 4v11 M7 11l5 5 5-5 M5 20h14",
  plus: "M12 5v14 M5 12h14",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  chevron: "M9 6l6 6-6 6",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
