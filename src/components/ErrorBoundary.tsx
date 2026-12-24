import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

/** If one page breaks, show this instead of a white screen. The menu and top bar keep working; moving to another page clears it. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <h1 className="text-lg font-semibold">This page hit a problem</h1>
        <p className="mt-2 text-sm text-muted-foreground">Nothing was lost. Reload the page, or use the menu to go somewhere else.</p>
        <Button className="mt-5" onClick={() => window.location.reload()}>Reload page</Button>
      </Card>
    )
  }
}
