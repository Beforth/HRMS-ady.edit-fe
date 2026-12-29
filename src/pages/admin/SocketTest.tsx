import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { socketUrl } from '@/lib/socket'


/** Connect to a socket by hand and watch what happens, to tell a proxy problem from a sign-in problem. */
export default function SocketTest() {
  const [url, setUrl] = useState(() => socketUrl('/ws/ping/'))
  const [state, setState] = useState<'closed' | 'connecting' | 'open'>('closed')
  const [log, setLog] = useState<string[]>([])
  const socket = useRef<WebSocket | null>(null)
  const add = (line: string) => setLog((l) => [...l.slice(-199), `${new Date().toLocaleTimeString('en-GB')}  ${line}`])
  useEffect(() => () => socket.current?.close(), [])

  function connect() {
    socket.current?.close()
    let s: WebSocket
    try { s = new WebSocket(url) } catch (e) { add(`Bad address: ${e instanceof Error ? e.message : String(e)}`); return }
    socket.current = s
    setState('connecting'); add(`Connecting to ${url}`)
    s.onopen = () => { if (socket.current === s) { setState('open'); add('Connected (status 101)') } }
    s.onmessage = (e) => add(`Received: ${String(e.data).slice(0, 500)}`)
    s.onerror = () => add('Error: the browser could not keep the connection')
    s.onclose = (e) => { if (socket.current === s) setState('closed'); add(`Closed, code ${e.code}${e.reason ? ` (${e.reason})` : ''}`) }
  }

  return (
    <>
      <PageHeader title="Socket test" description="Check that a live connection reaches the server." />
      <Card className="grid gap-3 p-4">
        <Field label="Address" htmlFor="ws-url"><Input id="ws-url" className="font-mono" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={connect} disabled={state === 'connecting'}>Connect</Button>
          <Button variant="outline" disabled={state !== 'open'} onClick={() => { socket.current?.send('ping'); add('Sent: ping') }}>Send ping</Button>
          <Button variant="outline" disabled={state === 'closed'} onClick={() => socket.current?.close()}>Disconnect</Button>
          <Button variant="ghost" disabled={!log.length} onClick={() => setLog([])}>Clear log</Button>
          <Badge variant={state === 'open' ? 'success' : state === 'connecting' ? 'warning' : 'default'} dot className="ml-auto">{state === 'open' ? 'Connected' : state === 'connecting' ? 'Connecting' : 'Closed'}</Badge>
        </div>
        <pre role="log" aria-label="Connection log" className="h-72 overflow-auto rounded-lg border bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{log.join('\n') || 'Press Connect, then Send ping. You should see pong.'}</pre>
      </Card>
    </>
  )
}
