import { createBrowserRouter } from 'react-router'
import { FlowLayout, RequireProfile, TabLayout } from './AppLayout'
import { Onboarding } from '../features/onboarding/Onboarding'
import { Today } from '../features/today/Today'
import { GoalDetail, GoalsList, NewGoal } from '../features/goals/GoalsScreens'
import { PlanFlow } from '../features/daily/PlanFlow'
import { JournalHome, JournalRead, JournalWrite } from '../features/journal/JournalScreens'
import { Settings } from '../features/settings/Settings'
import { Support } from '../features/wellbeing/Support'
import { YearInReview } from '../features/review/YearInReview'
import { CoachScreen } from '../features/coach/CoachScreen'
import { ResourcesLibrary } from '../features/resources/ResourcesScreen'

export const router = createBrowserRouter([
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
          { path: 'coach', element: <CoachScreen /> },
          { path: 'resources', element: <ResourcesLibrary /> },
        ],
      },
    ],
  },
])
