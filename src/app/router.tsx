import { Navigate, Outlet, createBrowserRouter } from 'react-router'
import { TestModeGate } from '../features/testmode/TestModeGate'
import { SurveyScreen } from '../features/testmode/SurveyScreen'
import { ShareScreen } from '../features/testmode/ShareScreen'
import { DevClock } from './DevClock'
import { CoachChat } from '../features/coach/CoachChat'
import { ErrorScreen } from './ErrorScreen'
import { RewardsScreen } from '../features/rewards/RewardsScreen'
import { FlowLayout, RequireProfile, TabLayout } from './AppLayout'
import { Onboarding } from '../features/onboarding/Onboarding'
import { Today } from '../features/today/Today'
import { GoalDetail, GoalsList, NewGoal } from '../features/goals/GoalsScreens'
import { PlanFlow } from '../features/daily/PlanFlow'
import { JournalHome, JournalRead, JournalWrite } from '../features/journal/JournalScreens'
import { Settings } from '../features/settings/Settings'
import { Support } from '../features/wellbeing/Support'
import { YearInReview } from '../features/review/YearInReview'
import { RoutineScreen } from '../features/routines/RoutineScreen'
import { HabitsScreen } from '../features/habits/HabitsScreen'
import { FocusScreen } from '../features/focus/FocusScreen'
import { WeeklyReview } from '../features/weekly/WeeklyReview'
import { CommunityHome, PartnerScreen, RoomScreen } from '../features/community/CommunityScreens'
import { ResourcesLibrary } from '../features/resources/ResourcesScreen'

export const router = createBrowserRouter([{
  element: <TestModeGate><Outlet />{DevClock && <DevClock />}</TestModeGate>,
  errorElement: <ErrorScreen />,
  children: [
  { path: '/welcome', element: <Onboarding /> },
  {
    element: <RequireProfile />,
    children: [
      {
        element: <TabLayout />,
        children: [
          { index: true, element: <Today /> },
          { path: 'goals', element: <GoalsList /> },
          { path: 'journal', element: <JournalHome /> },
          { path: 'together', element: <CommunityHome /> },
          { path: 'you', element: <Settings /> },
        ],
      },
      {
        element: <FlowLayout />,
        children: [
          { path: 'goals/new', element: <NewGoal /> },
          { path: 'goals/:id', element: <GoalDetail /> },
          { path: 'plan', element: <PlanFlow /> },
          { path: 'journal/write', element: <JournalWrite /> },
          { path: 'journal/:id', element: <JournalRead /> },
          { path: 'support', element: <Support /> },
          { path: 'review', element: <YearInReview /> },
          { path: 'coach', element: <Navigate to="/weekly#adjustments" replace /> },
          { path: 'coach/chat', element: <CoachChat /> },
          { path: 'rewards', element: <RewardsScreen /> },
          { path: 'routine/:kind', element: <RoutineScreen /> },
          { path: 'habits', element: <HabitsScreen /> },
          { path: 'focus', element: <FocusScreen /> },
          { path: 'weekly', element: <WeeklyReview /> },
          { path: 'together/partner', element: <PartnerScreen /> },
          { path: 'together/rooms/:id', element: <RoomScreen /> },
          { path: 'resources', element: <ResourcesLibrary /> },
          { path: 'test/survey', element: <SurveyScreen /> },
          { path: 'test/share', element: <ShareScreen /> },
        ],
      },
    ],
  },
  ],
}], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
