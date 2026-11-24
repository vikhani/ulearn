import { Navigate, type RouteObject } from 'react-router-dom'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/shared/auth/RequireAuth'
import { AppLayout } from '@/shared/layout/AppLayout'
import { RouteErrorPage } from '@/shared/layout/ErrorBoundary'
import { NotFoundPage } from '@/shared/layout/NotFoundPage'
import { PlaceholderPage } from '@/shared/layout/PlaceholderPage'

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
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
      { path: 'courses', element: <PlaceholderPage title="Courses" /> },
      {
        path: 'compilations',
        element: <PlaceholderPage title="Compilations" />,
      },
      { path: 'plans', element: <PlaceholderPage title="Plans" /> },
      { path: 'account', element: <PlaceholderPage title="Account" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
