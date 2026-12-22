import { useEffect, useState } from 'react'
import { DEFAULTS, marginCut, plan, type Assumptions, type Customer } from '../core/engine'
import { compare, listRate, RIVAL } from '../core/price'
import { eur, num, share, signed } from '../parts/format'
import { Area, Range, Title, tone, useWidth } from '../parts/bits'

type P = ReturnType<typeof plan>
type Key = keyof Assumptions
const p1 = (x: number) => `${(x * 100).toFixed(2)}%`
const FIELDS: { k: Key; label: string; hint: string; min: number; max: number; step: number; show: (v: number) => string; low: number; high: number }[] = [
  { k: 'stay', label: 'Time a saved customer stays', hint: 'My guess. Only tracking can answer it.', min: 3, max: 24, step: 1, show: v => `${v} months`, low: 6, high: 18 },
  { k: 'works', label: 'Calls that work', hint: 'My guesses: 15% for a plain call, up to 35% with a discount.', min: 0.25, max: 2, step: 0.05, show: v => (v === 1 ? 'As guessed' : `${share(v)} of my guess`), low: 0.5, high: 1.5 },
  { k: 'risk', label: 'Customers likely to leave', hint: 'My guesses: 10% to 80%, depending on the signal.', min: 0.25, max: 2, step: 0.05, show: v => (v === 1 ? 'As guessed' : `${share(v)} of my guess`), low: 0.5, high: 1.5 },
  { k: 'cost', label: 'Cost per €100 in card sales', hint: 'My guess. Replace it with your real cost.', min: 0.003, max: 0.009, step: 0.0005, show: v => `€${(v * 100).toFixed(2)}`, low: 0.004, high: 0.007 },
  { k: 'reach', label: 'Calls that reach the owner', hint: 'My guess.', min: 0.2, max: 1, step: 0.05, show: share, low: 0.4, high: 0.8 },
  { k: 'call', label: 'Cost of one call', hint: 'My guess, with preparation and notes.', min: 10, max: 80, step: 5, show: eur, low: 20, high: 60 },
]

export function Money({ p, customers, a, setA, calls, setCalls, isSample }: { p: P; customers: Customer[]; a: Assumptions; setA: (a: Assumptions) => void; calls: number; setCalls: (n: number) => void; isSample: boolean }) {
  useEffect(() => { if (location.hash === '#money/price') document.getElementById('price')?.scrollIntoView() }, [])
  const changed = FIELDS.some(f => a[f.k] !== DEFAULTS[f.k])
  const cut = marginCut(0.0129, 0.0099, a.cost)
  return (
    <>
      <Title sub={`You can change the main guesses here. ${isSample ? 'The customers are invented, so look at how the answer moves and not at the totals.' : 'It uses the list you loaded.'}`}>Is saving them worth it?</Title>
      <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Area title="The guesses" className="max-lg:order-2 lg:sticky lg:top-[72px] lg:">
          <div className="space-y-3">{FIELDS.map(f => <Range key={f.k} label={f.label} hint={f.hint} value={a[f.k]} show={f.show(a[f.k])} min={f.min} max={f.max} step={f.step} onChange={v => setA({ ...a, [f.k]: v })} />)}</div>
          <button type="button" disabled={!changed} onClick={() => setA(DEFAULTS)} className="ctl mt-3 border disabled:text-faded disabled:opacity-60">Back to my guesses</button>
        </Area>
        <div className="contents lg:block lg:min-w-0 lg:space-y-4">
          <Area title="How many calls are worth making" className="max-lg:order-1">
            <p className="max-w-[60ch] text-faded">{p.breakEven === 0 ? 'On these guesses, no call pays for itself.' : `${p.breakEven} of ${p.ranked.length} possible calls pay for themselves. A bigger team helps until those are made. After that, it only helps if the list gets longer.`}</p>
            {p.ranked.length <= 60 ? <Bars p={p} calls={calls} setCalls={setCalls} /> : <Curve p={p} calls={calls} setCalls={setCalls} />}
          </Area>
          <Area title="Which guess matters most" className="max-lg:order-3">
            <p className="max-w-[60ch] text-faded">What {calls} {calls === 1 ? 'call keeps' : 'calls keep'} if one guess is off and the rest stay the same. The longest bar is the number I’d ask for first.</p>
            <Swings customers={customers} a={a} calls={calls} />
          </Area>
          <Area title="Why not give everyone a discount?" className="max-lg:order-4">
            <p className="max-w-[60ch] text-faded">Going from 1.29% to 0.99% looks like {share(0.3 / 1.29)} off. The cost of handling the payment stays the same, so it takes <strong className="font-semibold text-ink">{share(cut)} of the profit</strong>.</p>
            <Split cost={a.cost} />
            <p className="mt-3 max-w-[60ch] text-faded">Say you offer it to a whole group and it saves every single one who was leaving. Over the same period, more than {share(cut)} of the group must have been about to leave before it pays. That’s why the list only suggests a discount when it clearly beats a plain call.</p>
          </Area>
          <PriceCheck />
        </div>
      </div>
    </>
  )
}

const Key = ({ items }: { items: [string, string][] }) => <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-faded">{items.map(([c, l]) => <span key={l} className="inline-flex items-center gap-2"><span aria-hidden className={`size-2.5 rounded-[3px] ${c}`} />{l}</span>)}</p>

/** One bar per call, so it is easy to see where a call stops paying. */
function Bars({ p, calls, setCalls }: { p: P; calls: number; setCalls: (n: number) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [over, setOver] = useState<number | null>(null)
  const vs = p.ranked.map(r => r.best!.value), N = vs.length, hi = Math.max(...vs, 1), lo = Math.min(...vs, 0), H = 210, T = 22, B = lo < 0 ? 22 : 4
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B), step = w / (N || 1), bw = Math.min(34, step - Math.min(6, step * 0.25))
  const total = p.total(calls), look = over === null ? null : p.ranked[over]
  const at = (e: React.PointerEvent) => Math.max(0, Math.min(N - 1, Math.floor((e.clientX - ref.current!.getBoundingClientRect().left) / step)))
  if (!N) return null
  return (
    <figure className="mt-5">
      <figcaption className="flex min-h-12 flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-base font-semibold">{calls} {calls === 1 ? 'call keeps' : 'calls keep'} <span className={`fig ${tone(total)}`}>{eur(total)}</span></span>
        <span className="text-sm text-faded">{look ? <>{look.c.name} <span className={`fig ${tone(look.best!.value)}`}>{signed(look.best!.value)}</span></> : 'Each bar is one call'}</span>
      </figcaption>
      <div ref={ref} className="cursor-pointer touch-pan-y" onPointerMove={e => setOver(at(e))} onPointerLeave={() => setOver(null)} onClick={e => setCalls(at(e as unknown as React.PointerEvent) + 1)}>{w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`What each call adds, best first: ${p.ranked.map(r => `${r.c.name} ${signed(r.best!.value)}`).join(', ')}.`} className="block overflow-visible text-[13px]">
          {vs.map((v, i) => {
            const h = Math.max(1.5, Math.abs(y(v) - y(0))), x = i * step + (step - bw) / 2, r = Math.min(4, h, bw / 2), up = v > 0, y0 = y(0), end = up ? y0 - h : y0 + h, k = up ? 1 : -1
            return <path key={i} d={`M${x} ${y0}V${end + r * k}Q${x} ${end} ${x + r} ${end}H${x + bw - r}Q${x + bw} ${end} ${x + bw} ${end + r * k}V${y0}Z`} fill={`var(--color-${up ? 'gain' : 'loss'})`} opacity={over === i ? 1 : i < calls ? 1 : 0.32} />
          })}
          <line x1="0" x2={w} y1={y(0)} y2={y(0)} stroke="var(--color-edge)" />
          <text x={step / 2 - bw / 2} y={y(vs[0]) - 8} fill={vs[0] > 0 ? 'var(--color-kept)' : 'var(--color-lost)'} fontWeight="600">{signed(vs[0])}</text>
          {N > 1 && vs[N - 1] < 0 && <text x={w - step / 2 + bw / 2} y={y(vs[N - 1]) + 18} textAnchor="end" fill="var(--color-lost)" fontWeight="600">{signed(vs[N - 1])}</text>}
          <line x1={calls * step} x2={calls * step} y1={4} y2={H - 2} stroke="var(--color-accent)" strokeWidth="2" />
          <text x={calls * step + (calls > N * 0.6 ? -8 : 8)} y={15} textAnchor={calls > N * 0.6 ? 'end' : 'start'} fill="var(--color-accent)" fontWeight="600">{calls} today</text>
        </svg>
      )}</div>
      <Key items={[['bg-gain', 'Call makes money'], ['bg-loss', 'Call loses money']]} />
      <div className="mt-3"><Range label="Calls today" value={calls} show={num(calls)} min={0} max={N} step={1} onChange={setCalls} /></div>
    </figure>
  )
}

/** What is left of one payment fee before and after a discount. */
function Split({ cost }: { cost: number }) {
  const row = (label: string, rate: number) => {
    const kept = rate - cost, gone = 0.0129 - rate, w = (v: number) => ({ width: `${(v / 0.0129) * 100}%` }), m = (v: number) => `€${(v * 100).toFixed(2)}`
    return (
      <div>
        <p className="flex flex-wrap justify-between gap-x-4 text-sm"><span className="font-medium">{label}</span><span className="text-faded">Profit <span className="fig text-kept">{m(kept)}</span>{gone > 0 && <>, lost <span className="fig text-lost">{m(gone)}</span></>}</span></p>
        <div aria-hidden className="mt-1.5 flex h-7 gap-0.5 overflow-hidden rounded-lg"><span className="bg-line" style={w(cost)} /><span className="bg-gain" style={w(kept)} />{gone > 0 && <span className="bg-loss" style={w(gone)} />}</div>
      </div>
    )
  }
  return <div className="my-5 space-y-4">{row('€100 in card sales at 1.29%', 0.0129)}{row('The same €100 at 0.99%', 0.0099)}<Key items={[['bg-line', 'Handling cost'], ['bg-gain', 'Profit'], ['bg-loss', 'Profit given away']]} /></div>
}

function Curve({ p, calls, setCalls }: { p: P; calls: number; setCalls: (n: number) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const N = p.ranked.length, ys = Array.from({ length: N + 1 }, (_, n) => p.total(n))
  const hi = Math.max(...ys, 1), lo = Math.min(...ys, 0), H = 220, T = 12, L = 4
  const x = (n: number) => L + (n * (w - 2 * L)) / (N || 1), y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T)
  const at = (e: React.PointerEvent) => setCalls(Math.max(0, Math.min(N, Math.round(((e.clientX - ref.current!.getBoundingClientRect().left - L) / (w - 2 * L)) * N))))
  const ticks = [...new Set([0, p.breakEven, N])].filter((t, i, all) => i === 0 || x(t) - x(all[i - 1]) > 26)
  return (
    <figure className="mt-4">
      <figcaption className="fig text-base">{calls} {calls === 1 ? 'call keeps' : 'calls keep'} {eur(p.total(calls))}</figcaption>
      <div ref={ref} className="mt-2 cursor-pointer touch-pan-y" onPointerDown={at} onPointerMove={e => e.buttons === 1 && at(e)}>{w > 0 && (
        <svg width={w} height={H + 26} role="img" aria-label={`Money kept rises to ${eur(hi)} at ${p.breakEven} calls, then falls to ${eur(ys[N])} at ${N}.`} className="block overflow-visible text-[13px]">
          <line x1="0" x2={w} y1={y(0)} y2={y(0)} stroke="var(--color-edge)" />
          <line x1={x(p.breakEven)} x2={x(p.breakEven)} y1={y(hi)} y2={H} stroke="var(--color-edge)" strokeDasharray="4 4" />
          {([[0, p.breakEven, 'gain'], [p.breakEven, N, 'loss']] as const).map(([from, to, c]) => <polyline key={c} points={ys.slice(from, to + 1).map((v, i) => `${x(from + i)},${y(v)}`).join(' ')} fill="none" stroke={`var(--color-${c})`} strokeWidth="2.5" strokeLinejoin="round" />)}
          <line x1={x(calls)} x2={x(calls)} y1={0} y2={H} stroke="var(--color-accent)" strokeWidth="2" />
          <circle cx={x(calls)} cy={y(ys[calls])} r="6" fill="var(--color-ink)" stroke="white" strokeWidth="2" />
          {ticks.map(t => <text key={t} x={x(t)} y={H + 19} textAnchor={t === 0 ? 'start' : t === N ? 'end' : 'middle'} fill="var(--color-faded)">{t === 0 ? 'No calls' : t === N && N - p.breakEven > 4 && w > 420 ? `All ${N}` : t}</text>)}
        </svg>
      )}</div>
      <div className="mt-1"><Range label="Calls today" value={calls} show={num(calls)} min={0} max={N} step={1} onChange={setCalls} /></div>
    </figure>
  )
}

function Swings({ customers, a, calls }: { customers: Customer[]; a: Assumptions; calls: number }) {
  const now = plan(customers, a).total(calls)
  const rows = FIELDS.map(f => { const t = (v: number) => plan(customers, { ...a, [f.k]: v }).total(calls); const A = t(f.low), B = t(f.high); return { f, A, B, lo: Math.min(A, B), hi: Math.max(A, B) } }).sort((x, y) => y.hi - y.lo - (x.hi - x.lo))
  const min = Math.min(0, now, ...rows.map(r => r.lo)), max = Math.max(1, now, ...rows.map(r => r.hi)), pos = (v: number) => ((v - min) / (max - min)) * 100
  return (
    <ul className="mt-4 space-y-4">
      {rows.map(({ f, A, B, lo, hi }) => (
        <li key={f.k}>
          <p className="flex flex-wrap justify-between gap-x-4 text-sm"><span className="font-medium">{f.label}</span><span className="text-faded">{f.show(f.low)}: <span className={`fig ${A < now ? 'text-lost' : 'text-kept'}`}>{eur(A)}</span>, {f.show(f.high)}: <span className={`fig ${B < now ? 'text-lost' : 'text-kept'}`}>{eur(B)}</span></span></p>
          <div className="relative mt-2 h-3.5 rounded-full bg-tint" aria-hidden>
            <div className="absolute inset-y-0 rounded-l-full bg-loss" style={{ left: `${pos(Math.min(lo, now))}%`, width: `${Math.max(0, pos(now) - pos(lo))}%` }} />
            <div className="absolute inset-y-0 rounded-r-full bg-gain" style={{ left: `${pos(now)}%`, width: `${Math.max(0, pos(hi) - pos(now))}%` }} />
            <div className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${pos(now)}%` }} />
          </div>
        </li>
      ))}
      <li><Key items={[['bg-loss', 'Worse than now'], ['bg-gain', 'Better than now'], ['bg-ink', `Now, ${eur(now)}`]]} /></li>
    </ul>
  )
}

function PriceCheck() {
  const [sales, setSales] = useState(100_000), [receipt, setReceipt] = useState(26), [terminals, setTerminals] = useState(1), [other, setOther] = useState(0.1)
  const c = compare(sales, receipt, terminals, other), max = Math.max(c.percentage, c.cents)
  const close = Math.abs(c.gap) < 0.05 * max
  return (
    <section id="price" className="rounded-2xl border bg-paper p-5 max-lg:order-5 sm:p-7">
      <h2 className="text-xl">Is the rival really cheaper?</h2>
      <p className="mt-3 max-w-[60ch] text-faded">Many Dutch providers charge a few cents per debit payment plus a monthly fee. Whether that beats a percentage depends on the shop, so check before offering a discount.</p>
      <div className="mt-5 grid gap-x-10 gap-y-4 xl:grid-cols-2">
        <div className="space-y-1">
          <Range label="Card sales a year" value={sales} show={eur(sales)} min={10_000} max={500_000} step={5_000} onChange={setSales} />
          <Range label="Average receipt" value={receipt} show={eur(receipt)} min={3} max={100} step={1} onChange={setReceipt} />
          <Range label="Terminals" value={terminals} show={num(terminals)} min={1} max={6} step={1} onChange={setTerminals} />
          <Range label="Credit and business cards" value={other} show={share(other)} min={0} max={1} step={0.05} onChange={setOther} />
        </div>
        <div>
          <p className="text-xl font-semibold tracking-[-0.02em]">{close ? 'They cost about the same.' : c.gap > 0 ? `The rival is ${eur(c.gap)} a year cheaper.` : `The percentage is ${eur(-c.gap)} a year cheaper.`}</p>
          <p className="mt-1">{close ? 'Talk about service. Price won’t decide this one.' : c.gap > 0 ? 'The owner has a point. Be honest about it, and check how much of the gap a discount would close. It may be very little.' : 'No discount needed. Show the owner this sum.'}</p>
          {([[`Percentage, ${p1(listRate(sales))}`, c.percentage, close ? 'bg-edge' : c.gap > 0 ? 'bg-loss' : 'bg-gain'], ['Rival, cents per payment', c.cents, 'bg-edge']] as const).map(([l, v, colour]) => (
            <div key={l} className="mt-4"><p className="flex justify-between text-sm"><span>{l}</span><span className="fig text-base">{eur(+v)}</span></p><div className="mt-1.5 h-3.5 rounded-full bg-tint"><div className={`h-full rounded-full ${colour}`} style={{ width: `${(+v / max) * 100}%` }} /></div></div>
          ))}
        </div>
      </div>
      <p className="mt-5 max-w-[70ch] text-sm text-faded">List prices read on 14 December 2026, excluding VAT. Percentage: 1.29%, or 0.99% above €200,000 a year. Rival: <a className="link" href="https://www.ccv.eu/nl/betaaloplossingen/transactieverwerking/tarieven" target="_blank" rel="noopener">CCV’s rates</a>, 6.8 cents per Dutch debit payment and €{RIVAL.monthly.toFixed(2)} a month per terminal for <a className="link" href="https://www.ccv.eu/nl/pinautomaten/" target="_blank" rel="noopener">rent</a> and processing, though the processing fee may not apply to every terminal. Credit and business cards are set at 1.8%, halfway between its 1.3% and 2.3%. Foreign debit cards, low-use fees and custom rates aren’t included.</p>
    </section>
  )
}
