import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { api } from '@/lib/api'
import { useAuth } from './AuthProvider'

/** Same rule as the classic site: until the user picks their own password, nothing else can be used.
 *  Cannot be closed; the only other way out is Log out. Uses the classic `/api/set-first-time-password/`. */
export default function FirstTimePassword() {
  const { logout, markPasswordSet } = useAuth()
  const [pw, setPw] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (pw.trim().length < 8) return setError('Password must be at least 8 characters long.')
    if (pw !== again) return setError('Passwords do not match.')
    setSaving(true)
    setError('')
    try {
      await api('/api/set-first-time-password/', { method: 'POST', body: { new_password: pw, confirm_password: again } })
      markPasswordSet()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open>
      <DialogContent onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()} hideClose>
        <DialogHeader>
          <DialogTitle>Set Your Password</DialogTitle>
          <DialogDescription>Please choose a personalized password to secure your account. It will be required for all future logins.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          {error && <Alert variant="danger" title={error} />}
          <Field label="New Password" htmlFor="fp-new"><PasswordInput id="fp-new" meter autoFocus value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Confirm Password" htmlFor="fp-again"><PasswordInput id="fp-again" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" /></Field>
          <Button type="submit" loading={saving}>Save Password</Button>
          <Button type="button" variant="ghost" onClick={() => void logout()}>Log out</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
