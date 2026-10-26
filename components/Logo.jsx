/* Insightra brand mark — a serif "I" rising out of an open book, with a teal
   "insight" dot. Cream artwork on transparent, made to sit on the ink brand tile.
   variant="ink" gives the dark version for light backgrounds. */
export default function Logo({ style, className, variant }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "ink" ? "/brand/mark-ink.png" : "/brand/mark.png"}
      alt=""
      aria-hidden="true"
      className={className}
      style={{ width: "1.4em", height: "1.4em", display: "block", objectFit: "contain", ...style }}
    />
  );
}
