import { db, type Profile } from '../../db/schema'
import { Card } from '../../ui/Card'
import { Toggle } from '../../ui/Toggle'

/** Settings: AI coach on/off, and the opt-in Claude check for step photos. */
export function CoachSettings({ profile }: { profile: Profile }) {
  const ai = profile.aiCoach !== false
  const photo = profile.photoCheck === true
  return (
    <Card className="divide-y divide-line p-0!">
      <div className="flex items-start justify-between gap-4 p-5">
        <span>
          <span className="block font-medium">AI coach</span>
          <span className="block text-sm text-muted">Claude writes your coach notes and answers in Ask your coach. It sees your goal titles, step counts and streak, and what you type to it. Never your journal or mood. Off means the built-in coach does everything on this device.</span>
        </span>
        <Toggle label="AI coach" checked={ai} onChange={(v) => db.profile.update('me', { aiCoach: v })} />
      </div>
      <div className="flex items-start justify-between gap-4 p-5">
        <span>
          <span className="block font-medium">Check my step photos with AI</span>
          <span className="block text-sm text-muted">When on, each proof photo and that step&rsquo;s words go to Stride&rsquo;s server so Claude can check they match. Nothing is kept on the server. When off, photos never leave this phone and still count for your streak.</span>
        </span>
        <Toggle label="Check my step photos with AI" checked={photo} onChange={(v) => db.profile.update('me', { photoCheck: v })} />
      </div>
    </Card>
  )
}
