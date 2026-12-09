import { Navigate, type RouteObject } from 'react-router-dom'
import { LoginPage } from '@/features/auth/LoginPage'
import { CompilationDetailPage } from '@/features/compilations/CompilationDetailPage'
import { CompilationsPage } from '@/features/compilations/CompilationsPage'
import { CourseDetailPage } from '@/features/courses/CourseDetailPage'
import { CourseListPage } from '@/features/courses/CourseListPage'
import { PlansPage } from '@/features/plans/PlansPage'
import { SettingsPage } from '@/features/preferences/SettingsPage'
import { PublicSharePage } from '@/features/sharing/PublicSharePage'
import { RequireAuth } from '@/shared/auth/RequireAuth'
import { AppLayout } from '@/shared/layout/AppLayout'
import { RouteErrorPage } from '@/shared/layout/ErrorBoundary'
import { NotFoundPage } from '@/shared/layout/NotFoundPage'
import { PlaceholderPage } from '@/shared/layout/PlaceholderPage'
import { AccountSettingsPage } from '@/features/account/AccountSettingsPage'

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/s/:token',
    element: <PublicSharePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/courses" replace /> },
      { path: 'courses', element: <CourseListPage /> },
      { path: 'courses/:id', element: <CourseDetailPage /> },
      {
        path: 'compilations',
        element: <CompilationsPage />,
      },
      { path: 'compilations/:id', element: <CompilationDetailPage /> },
      { path: 'plans', element: <PlansPage /> },
      { path: 'settings', element: <SettingsPage /> },
      {
        path: 'settings/account',
        element: <AccountSettingsPage />,
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
