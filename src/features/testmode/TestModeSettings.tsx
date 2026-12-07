import { useState } from 'react'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { ListGroup, ListRow } from '../../ui/List'
import { IconFlask, IconShare, IconSurvey } from '../../ui/icons'
import { reopenConsent, SURVEY_DAY, testDay, turnOffTest, useTestStats } from './testStats'

/** "Test mode" in Settings: tester ID, progress, finish (survey), share, turn off. */
export function TestModeSettings() {
  const stats = useTestStats()
  const [confirmOff, setConfirmOff] = useState(false)
  if (!stats) return null

  if (stats.status !== 'active') {
    return (
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Test mode is off</span>
          <span className="block text-sm text-muted">Help us test Stride for a week. Simple counts only, never your journal or goals.</span>
        </span>
        <Button variant="secondary" onClick={() => void reopenConsent()}>Find out more</Button>
      </Card>
    )
  }

  const day = testDay(stats)
  return (
    <div className="space-y-3">
      <Card className="flex items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-sm text-muted">Your tester ID</span>
          <span className="block font-display text-2xl font-semibold tracking-[0.04em] tnum">{stats.testerId}</span>
        </span>
        <span className="text-right">
          <span className="block text-sm text-muted">Test day</span>
          <span className="block font-display text-2xl font-semibold tnum">{day}</span>
        </span>
      </Card>
      <ListGroup label="Test mode">
        <ListRow
          to="/test/survey"
          leading={<IconSurvey className="text-accent-text" />}
          title="Finish my test"
          detail={stats.survey ? 'Survey answered. Tap to answer again.' : day >= SURVEY_DAY ? 'The day 7 survey is ready' : `Answer the short survey (best on day ${SURVEY_DAY})`}
        />
        <ListRow to="/test/share" leading={<IconShare className="text-accent-text" />} title="Share my test summary" detail="See what's in it, then copy or download it" />
        <ListRow onClick={() => setConfirmOff(true)} leading={<IconFlask className="text-muted" />} title="Turn off test mode" detail="Stops counting and deletes the test numbers" />
      </ListGroup>
      {confirmOff && (
        <Card className="space-y-3" role="alert">
          <p><strong>Turn off test mode?</strong> Counting stops and your test numbers and survey answers are deleted from this device. Share your summary first if you want to send it. Your goals and journal aren&rsquo;t touched.</p>
          <div className="flex gap-2">
            <Button variant="secondary" block onClick={() => setConfirmOff(false)}>Cancel</Button>
            <Button variant="danger" block onClick={async () => { await turnOffTest(); setConfirmOff(false) }}>Turn off</Button>
          </div>
        </Card>
      )}
    </div>
  )
}
