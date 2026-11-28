import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getAuth } from '@/shared/auth/store'

type RequireAuthProps = {
  children?: ReactNode
}

/** Sends signed-out visitors to the login page, remembering where they were going. */
export function RequireAuth({ children }: RequireAuthProps) {
  const location = useLocation()

  if (!getAuth()) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  return children ?? <Outlet />
}
