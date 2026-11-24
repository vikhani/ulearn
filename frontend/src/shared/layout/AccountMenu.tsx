import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { getAuth, signOut } from '@/shared/auth/store'

/** Shows the signed-in username and clears the session on sign out. */
export function AccountMenu() {
  const navigate = useNavigate()
  const auth = getAuth()
  if (!auth) return null

  function handleSignOut() {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="ml-auto flex items-center gap-3">
      <span className="text-sm text-muted-foreground">{auth.username}</span>
      <Button variant="outline" size="sm" onClick={handleSignOut}>
        <LogOut aria-hidden />
        Sign out
      </Button>
    </div>
  )
}
