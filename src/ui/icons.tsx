// One icon set for the whole app: Lucide, at one stroke weight. The old names stay
// so every screen keeps working; new screens can import from here too.
import type { SVGProps } from 'react'
import {
  ArrowRight, Bell, BookLock, Camera, Check, CircleAlert, ChevronLeft, ChevronRight, CircleUser, ClipboardCheck, Copy, Download,
  Flame, FlaskConical, Lock, Minus, Moon, Plus, Share, ShieldCheck, Snowflake, Sun, Target, Upload, Users, X,
  type LucideIcon,
} from 'lucide-react'

type IconProps = SVGProps<SVGSVGElement>

const make = (I: LucideIcon) => {
  const Icon = (p: IconProps) => <I strokeWidth={1.75} aria-hidden {...(p as object)} />
  Icon.displayName = I.displayName
  return Icon
}

export const IconToday = make(Sun)
export const IconGoals = make(Target)
export const IconJournal = make(BookLock)
export const IconYou = make(CircleUser)
export const IconTogether = make(Users)
export const IconLock = make(Lock)
export const IconBack = make(ChevronLeft)
export const IconPlus = make(Plus)
export const IconClose = make(X)
export const IconMoon = make(Moon)
export const IconSnow = make(Snowflake)
export const IconFlame = make(Flame)
export const IconBell = make(Bell)
export const IconMinus = make(Minus)
export const IconChevron = make(ChevronRight)
export const IconArrow = make(ArrowRight)
export const IconCheck = make(Check)
export const IconCopy = make(Copy)
export const IconDownload = make(Download)
export const IconUpload = make(Upload)
export const IconShield = make(ShieldCheck)
export const IconFlask = make(FlaskConical)
export const IconSurvey = make(ClipboardCheck)
export const IconShare = make(Share)
export const IconCamera = make(Camera)
export const IconAlert = make(CircleAlert)
