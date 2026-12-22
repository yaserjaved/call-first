import { useRef, useState } from 'react'
import { CAUSE, type Customer, type plan } from '../core/engine'
import { readCsv, toCsv } from '../core/csv'
import { makeSample } from '../core/sample'
import { headline, WAIT } from '../core/words'
import { eur, signed } from '../parts/format'
import { Title, tone, useMedia, Worth } from '../parts/bits'
import { CustomerPanel } from './CustomerPanel'

type P = ReturnType<typeof plan>
const GAP = 52, EDGE = 44, H = 68, SHOWN = 100
const COLS = 'grid grid-cols-[minmax(0,1fr)_5rem] gap-x-4 max-[359px]:grid-cols-[minmax(0,1fr)_3.25rem] max-[359px]:gap-x-2 max-[359px]:px-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem]'
const nCalls = (n: number) => `${n} ${n === 1 ? 'call' : 'calls'}`

export function Calls({ p, calls, setCalls, openId, isSample, load }: { p: P; calls: number; setCalls: (n: number) => void; openId?: string; isSample: boolean; load: (c: Customer[] | null) => void }) {
  const wide = useMedia('(min-width: 1024px)')
  const open = p.rows.find(r => r.c.id === openId)
  if (!wide && open) return <div className="mx-auto max-w-xl pt-1"><a href="#calls" className="link inline-flex h-12 items-center font-medium">Back to the list</a><CustomerPanel key={open.c.id} r={open} /></div>
  const shown = open ?? p.ranked[0] ?? p.quiet[0], current = wide ? shown?.c.id : undefined
  return (
    <>
      <Title sub="A retention team can’t call everyone. This list puts the calls that keep the most money first, and shows who to leave alone.">Who do we call first?</Title>
      <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <Result p={p} calls={calls} />
          <p className="mt-2 mb-4 text-sm text-faded">{isSample ? 'The customers are invented and the chances are my guesses. ' : 'This is your own list. The chances are still my guesses. '}<a href="#money" className="link font-medium text-ink">Change the guesses</a></p>
          {p.ranked.length > 0 ? <List p={p} calls={calls} setCalls={setCalls} current={current} /> : <p className="rounded-2xl border bg-paper p-6">Nobody on this list needs a call.</p>}
          {p.quiet.length > 0 && <LeaveAlone rows={p.quiet} current={current} />}
          <OwnList isSample={isSample} load={load} />
        </div>
        {wide && shown && <aside aria-label="Selected customer" className="sticky top-[72px] max-h-[calc(100vh-88px)] overflow-y-auto rounded-2xl"><CustomerPanel key={shown.c.id} r={shown} /></aside>}
      </div>
      {!wide && p.ranked.length > 0 && <Bar p={p} calls={calls} setCalls={setCalls} />}
    </>
  )
}

function Result({ p, calls }: { p: P; calls: number }) {
  const total = p.total(calls), next = p.ranked[calls]?.best?.value, risk = p.totalByRisk(calls)
  return (
    <div className="max-w-[62ch]">
      <p className="text-xl font-semibold tracking-[-0.02em]">{calls === 0 ? 'No calls today, so nothing is kept.' : <>{nCalls(calls)} should keep about <span className={tone(total)}>{eur(total)}</span>, after paying for the {calls === 1 ? 'call' : 'calls'}.</>}</p>
      <p className="mt-1 text-faded">
        {calls > 0 && calls < p.ranked.length && Math.round(risk) < Math.round(total) && <>Calling the {calls === 1 ? 'customer' : calls} most likely to leave would keep {eur(risk)}. </>}
        {next !== undefined && (Math.round(next) === 0 ? 'One more call changes nothing.' : next > 0 ? `One more call adds ${eur(next)}.` : `One more call loses ${eur(-next)}.`)}
      </p>
    </div>
  )
}

function List({ p, calls, setCalls, current }: { p: P; calls: number; setCalls: (n: number) => void; current?: string }) {
  const N = Math.min(SHOWN, p.ranked.length), at = Math.min(calls, N), be = p.breakEven, edge = be < N
  const most = Math.max(...p.ranked.map(r => Math.abs(r.best!.value)))
  const box = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const top = (n: number) => n * H + (n > be ? EDGE : 0)
  const move = (clientY: number) => {
    const y = Math.max(0, Math.min(top(N), clientY - box.current!.getBoundingClientRect().top - GAP / 2))
    setDrag(y)
    let near = 0
    for (let n = 1; n <= N; n++) if (Math.abs(top(n) - y) < Math.abs(top(near) - y)) near = n
    if (near !== calls) setCalls(near)
  }
  const key = (e: React.KeyboardEvent) => {
    const to = ({ ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, PageDown: at + 5, PageUp: at - 5, Home: 0, End: N } as Record<string, number>)[e.key]
    if (to === undefined) return
    e.preventDefault(); setCalls(Math.max(0, Math.min(N, to)))
  }
  const drop = () => setDrag(null)
  return (
    <>
      <div className="overflow-hidden rounded-2xl border bg-paper">
      <div aria-hidden className={`${COLS} border-b px-5 py-2.5 text-sm text-faded max-sm:hidden`}><span>Customer</span><span>What to do</span><span className="text-right">Worth</span></div>
      <div ref={box} className="relative overflow-hidden" style={{ height: N * H + GAP + (edge ? EDGE : 0) }}>
        <ol aria-label="Customers, most valuable call first">
          {p.ranked.slice(0, N).map((r, i) => {
            const on = i < at
            return (
              <li key={r.c.id} className="glide absolute inset-x-0 top-0" style={{ height: H, transform: `translateY(${i * H + (i >= at ? GAP : 0) + (i >= be ? EDGE : 0)}px)` }}>
                <a href={`#customer/${r.c.id}`} aria-current={current === r.c.id || undefined} className={`${COLS} h-full content-center items-center border-b px-5 outline-offset-[-3px] hover:bg-tint/60 aria-[current]:bg-tint`}>
                  <span className={`truncate font-medium ${on ? '' : 'text-faded'}`}>{r.c.name}</span>
                  <span className="min-w-0 max-sm:order-3"><span className={`block truncate text-sm ${on ? 'sm:text-ink max-sm:text-faded' : 'text-faded'}`}>{headline(r)}</span><span className="block truncate text-sm text-faded max-sm:hidden">{CAUSE[r.cause]}</span></span>
                  <span className="max-sm:contents"><span className={`fig block text-right ${tone(r.best!.value)}`}>{signed(r.best!.value)}</span><span className="block sm:mt-1.5 max-sm:order-4"><Worth value={r.best!.value} max={most} dim={!on} /></span></span>
                </a>
              </li>
            )
          })}
        </ol>
        {edge && <p className="glide pointer-events-none absolute inset-x-0 top-0 flex items-center border-b bg-loss/8 px-5 text-sm text-lost" style={{ height: EDGE, transform: `translateY(${be * H + (at <= be ? GAP : 0)}px)` }}>Below here, a call costs more than it keeps</p>}
        <div className={`pointer-events-none absolute inset-x-0 z-10 ${drag === null ? 'glide' : ''}`} style={{ top: drag ?? top(at), height: GAP }}>
          <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-accent" />
          <div role="slider" tabIndex={0} aria-label="Calls your team can make today" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={N} aria-valuenow={at} aria-valuetext={`${nCalls(at)}, keeping ${eur(p.total(at))}`}
            className={`pointer-events-auto absolute top-1 left-1/2 flex h-11 -translate-x-1/2 touch-none items-center gap-2.5 rounded-full bg-accent px-5 font-medium whitespace-nowrap text-white select-none ${drag === null ? 'cursor-grab' : 'cursor-grabbing'}`}
            onKeyDown={key} onPointerDown={e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); move(e.clientY) }} onPointerMove={e => { if (drag !== null) move(e.clientY) }} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}>
            <svg width="10" height="18" viewBox="0 0 10 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m1 5 4-4 4 4M1 13l4 4 4-4" /></svg>
            <span>{nCalls(at)} today</span>
          </div>
        </div>
      </div>
      </div>
      {p.ranked.length > N && <p className="mt-2 text-sm text-faded">Showing the top {N} of {p.ranked.length}.</p>}
    </>
  )
}

function LeaveAlone({ rows, current }: { rows: P['rows']; current?: string }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl">Leave these alone</h2>
      <p className="mt-1 mb-3 text-sm text-faded">Some of these look alarming on a chart, but none needs a retention call.</p>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-paper">
        {rows.slice(0, 50).map(r => (
          <li key={r.c.id}><a href={`#customer/${r.c.id}`} aria-current={current === r.c.id || undefined} className="grid gap-x-4 px-5 py-3 outline-offset-[-3px] hover:bg-tint/60 aria-[current]:bg-tint sm:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]"><span className="font-medium">{r.c.name}</span><span className="text-sm text-faded">{WAIT[r.cause]}</span></a></li>
        ))}
      </ul>
      {rows.length > 50 && <p className="mt-2 text-sm text-faded">And {rows.length - 50} more.</p>}
    </section>
  )
}

function OwnList({ isSample, load }: { isSample: boolean; load: (c: Customer[] | null) => void }) {
  const [problems, setProblems] = useState<string[]>([])
  const [found, setFound] = useState<Customer[]>([])
  const pick = async (f?: File) => {
    if (!f) return
    const r = readCsv(await f.text())
    if (r.customers.length && !r.problems.length) load(r.customers)
    setProblems(r.problems); setFound(r.customers)
  }
  const example = () => {
    const url = URL.createObjectURL(new Blob([toCsv(makeSample())], { type: 'text/csv' })), l = document.createElement('a')
    l.href = url; l.download = 'example-customers.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section className="mt-10">
      <h2 className="text-xl">Try your own list</h2>
      <p className="mt-1 max-w-[62ch] text-sm text-faded">Use a CSV file with the same columns as the example. It stays in your browser and is gone when you close the page. Remove names first, and check your company’s rules before using real customers.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="ctl cursor-pointer bg-ink text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">Choose a file<input type="file" accept=".csv,text/csv" className="sr-only" onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} /></label>
        <button type="button" onClick={example} className="ctl border bg-paper hover:bg-tint">Download the example</button>
        {!isSample && <button type="button" onClick={() => load(null)} className="ctl border bg-paper hover:bg-tint">Back to the invented list</button>}
      </div>
      <div role="status">{problems.length > 0 && (
        <div className="mt-4 rounded-2xl border bg-paper p-4">
          <ul className="space-y-1">{problems.slice(0, 5).map(x => <li key={x}>{x}</li>)}</ul>
          {problems.length > 5 && <p className="mt-1">And {problems.length - 5} more to check.</p>}
          {found.length > 0 && <button type="button" onClick={() => { load(found); setProblems([]) }} className="ctl mt-3 border bg-paper hover:bg-tint">Use the {found.length} good rows</button>}
        </div>
      )}</div>
    </section>
  )
}

function Bar({ p, calls, setCalls }: { p: P; calls: number; setCalls: (n: number) => void }) {
  const b = 'grid size-12 place-items-center rounded-xl bg-tint text-2xl leading-none disabled:opacity-40'
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-paper px-4 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex h-16 max-w-xl items-center justify-between">
        <button type="button" aria-label="One call fewer" disabled={calls === 0} onClick={() => setCalls(calls - 1)} className={b}>−</button>
        <p aria-live="polite" className="text-center leading-tight"><span className="block font-semibold">{nCalls(calls)} today</span><span className={`fig text-sm ${tone(p.total(calls))}`}>keeps {eur(p.total(calls))}</span></p>
        <button type="button" aria-label="One call more" disabled={calls === p.ranked.length} onClick={() => setCalls(calls + 1)} className={b}>+</button>
      </div>
    </div>
  )
}
