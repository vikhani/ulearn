import { ChevronDown, LogOut, Settings, UserCog } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getAuth } from '@/shared/auth/store'
import { useSignOut } from '@/shared/auth/useSignOut'

/** Shows the signed-in username as an account menu and clears the session on log out. */
export function AccountMenu() {
  const navigate = useNavigate()
  const signOut = useSignOut()
  const auth = getAuth()
  if (!auth) return null

  return (
    <div className="ml-auto flex items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            {auth.username}
            <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => navigate('/settings')}>
            <Settings aria-hidden />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate('/settings/account')}>
            <UserCog aria-hidden />
            Account settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => signOut()}>
            <LogOut aria-hidden />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
