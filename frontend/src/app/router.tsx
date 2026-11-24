import { Navigate, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/shared/layout/AppLayout'
import { RouteErrorPage } from '@/shared/layout/ErrorBoundary'
import { NotFoundPage } from '@/shared/layout/NotFoundPage'
import { PlaceholderPage } from '@/shared/layout/PlaceholderPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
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
