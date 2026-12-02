// India support resources. Checked against official sources on 2 Dec 2026:
// Tele-MANAS (Ministry of Health & Family Welfare) and icallhelpline.org (TISS).
export interface SupportResource {
  name: string
  what: string
  hours: string
  phone: string
  phoneDisplay: string
  extra?: string
}

export const SUPPORT_RESOURCES: SupportResource[] = [
  {
    name: 'Tele-MANAS',
    what: 'Free, confidential mental health support from the Government of India. You can talk in your own language.',
    hours: 'Any time, 24 × 7',
    phone: '14416',
    phoneDisplay: '14416',
    extra: 'or 1800-891-4416 (toll-free)',
  },
  {
    name: 'iCall',
    what: 'Free counselling by trained psychologists at TISS. Good if you’d like to talk things through with someone.',
    hours: 'Monday to Saturday, 10 am to 8 pm',
    phone: '+919152987821',
    phoneDisplay: '91529 87821',
    extra: 'or email icall@tiss.ac.in',
  },
]

export const EMERGENCY = { phone: '112', label: 'If you might be in danger right now, call 112.' }
