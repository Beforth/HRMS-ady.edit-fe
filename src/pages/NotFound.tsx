import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ChevronLeftIcon, CompassIcon, HomeIcon } from '@/components/ui/icons'

/** Shown for any address the app has no page for: says what was asked for and gives two ways out. */
export default function NotFound() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-muted-foreground [&_svg]:size-7"><CompassIcon /></span>
      <h1 className="font-hand text-4xl font-bold leading-none text-foreground/90">Nothing here</h1>
      <p className="text-sm text-muted-foreground">There is no page at this address. It may have moved, or it may not be in the new app yet.</p>
      <code className="max-w-full truncate rounded-md border bg-card px-2 py-1 text-xs text-muted-foreground">/app{pathname}{search}</code>
      <div className="mt-3 flex gap-2">
        <Button variant="outline" onClick={() => navigate(-1)}><ChevronLeftIcon /> Go back</Button>
        <Button asChild><Link to="/"><HomeIcon /> Home</Link></Button>
      </div>
    </div>
  )
}
