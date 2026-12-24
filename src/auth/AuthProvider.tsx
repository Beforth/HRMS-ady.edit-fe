import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, SESSION_EXPIRED } from '@/lib/api'
import { toast } from '@/components/ui/toast'

export interface Me {
  id: number
  username: string
  full_name: string
  first_name: string
  email: string
  profile_picture: string | null
  role: string
  is_superuser: boolean
  permissions: string[]
  has_form_access: boolean
  employee_id: number | null
  password_set: boolean
  app_version: string
  intranet_apps: { id: number; name: string; launch_url: string; icon: string | null; bg: string; fg: string }[]
}

interface AuthState {
  user: Me | null
  loading: boolean
  login: (username: string, password: string, remember: boolean) => Promise<void>
  logout: () => Promise<void>
  /** Called after the user has chosen their own password. */
  markPasswordSet: () => void
  /** Re-read the signed-in person (after they change their name or picture). */
  refresh: () => Promise<void>
  /** Superusers pass every check, like the server does. */
  can: (...codes: string[]) => boolean
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ user: Me }>('/api/app/me/')
      .then((r) => setUser(r.user))
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) console.error(e)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const onExpired = () => setUser((u) => { if (u) toast.error('Your session ended', 'Please sign in again. You will come back to this page.'); return null })
    window.addEventListener(SESSION_EXPIRED, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [])

  const login = useCallback(async (username: string, password: string, remember: boolean) => {
    const r = await api<{ user: Me }>('/api/app/login/', { method: 'POST', body: { username, password, remember } })
    setUser(r.user)
  }, [])

  const logout = useCallback(async () => {
    await api('/api/app/logout/', { method: 'POST', body: {} })
    setUser(null)
  }, [])

  const refresh = useCallback(async () => { const r = await api<{ user: Me }>('/api/app/me/'); setUser(r.user) }, [])

  const markPasswordSet = useCallback(() => setUser((u) => (u ? { ...u, password_set: true } : u)), [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      login,
      logout,
      markPasswordSet,
      refresh,
      can: (...codes) => !!user && (user.is_superuser || codes.some((c) => user.permissions.includes(c))),
    }),
    [user, loading, login, logout, markPasswordSet, refresh],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>')
  return v
}
