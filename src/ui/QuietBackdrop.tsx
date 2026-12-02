/** Paints the whole viewport in the quiet journal/focus tone behind the page. */
export function QuietBackdrop() {
  return <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-quiet" />
}
