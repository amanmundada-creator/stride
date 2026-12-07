/** The brand mark: a sun on the horizon, drawn small. */
export function SunMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <clipPath id="sunmark-clip"><rect width="32" height="20" /></clipPath>
      <circle cx="16" cy="21" r="9" fill="var(--sun)" clipPath="url(#sunmark-clip)" />
      <path d="M4 21h24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
