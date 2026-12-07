import type { SafetyResult } from '../../ai/guardrails'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'

/** A kind, non-judgemental note shown when a goal or step trips the safety guardrails. */
export function GuardNotice({ result, onUseAlternative, compact }: { result: SafetyResult; onUseAlternative?: (alt: string) => void; compact?: boolean }) {
  if (result.level === 'ok') return null
  return (
    <div role={result.level === 'block' ? 'alert' : 'status'} className={cx('rounded-control bg-accent-soft text-ink', compact ? 'mt-2 p-3 text-sm' : 'p-4 text-base')}>
      <p className="leading-relaxed">{result.message}</p>
      {onUseAlternative && result.alternative && (
        <Button variant="secondary" className="mt-3 min-h-11 bg-surface text-sm" onClick={() => onUseAlternative(result.alternative!)}>
          Use &ldquo;{result.alternative}&rdquo; instead
        </Button>
      )}
    </div>
  )
}
