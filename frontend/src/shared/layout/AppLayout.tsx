import { NavLink, Outlet } from 'react-router-dom'
import { ThemeSync } from '@/features/preferences/ThemeSync'
import { cn } from '@/lib/utils'
import { AccountMenu } from '@/shared/layout/AccountMenu'

const NAV_ITEMS = [
  { to: '/courses', label: 'Courses' },
  { to: '/compilations', label: 'Compilations' },
  { to: '/plans', label: 'Plans' },
] as const

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col text-foreground">
      <ThemeSync />
      <header className="sticky top-0 z-40 px-4 pt-3">
        <nav
          aria-label="Main"
          className="glass mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 rounded-full px-4 py-2"
        >
          <NavLink
            to="/courses"
            className="font-heading text-lg font-semibold text-foreground"
          >
            ulearn
          </NavLink>
          <ul className="flex flex-wrap items-center gap-1 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                      isActive &&
                        'bg-accent font-medium text-accent-foreground',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <AccountMenu />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
