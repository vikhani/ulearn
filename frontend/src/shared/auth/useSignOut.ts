import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { signOut } from './store'

/**
 * Ends the session: clears auth, discards cached owner data, drops the applied theme so the app
 * follows the operating system again, and returns to sign-in.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return () => {
    signOut()
    queryClient.clear()
    delete document.documentElement.dataset.theme
    navigate('/login', { replace: true })
  }
}
