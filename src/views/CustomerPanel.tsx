import { useState } from 'react'
import { dropOf, normalWeek, pct, type Customer, type Row } from '../core/engine'
import { advice, ASK, evidence, headline } from '../core/words'
import { eur, num, share, signed } from '../parts/format'
import { tone, useWidth } from '../parts/bits'

const H3 = 'mt-6 border-t pt-5 text-sm font-medium tracking-normal text-faded'

export function CustomerPanel({ r }: { r: Row }) {
  const { c, best } = r, ask = ASK[r.cause]
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const copy = async () => {
    const text = [c.name, `Do: ${headline(r)}`, advice(r), '', ...evidence(c).map(e => `- ${e}`), ...(ask ? ['', `Ask first: ${ask.first}`, `Keep in mind: ${ask.also}`] : [])].join('\n')
    try { await navigator.clipboard.writeText(text); setCopied('yes') } catch { setCopied('no') }
    setTimeout(() => setCopied(null), 2500)
  }
  const needed = best ? (best.call + best.expectedWasted) / (best.risk * best.reach * best.savedValue) : 0
  return (
    <div className="rounded-2xl border bg-paper p-5 sm:p-7">
      <p className="text-sm text-faded">{c.name}</p>
      <h2 className="mt-1 text-2xl">{headline(r)}</h2>
      <p className="mt-2 text-faded">{advice(r)}</p>

      <h3 className={H3}>What we see</h3>
      <ul className="mt-1 space-y-1">{evidence(c).map(e => <li key={e}>{e}</li>)}</ul>
      <Weeks c={c} />
      <p className="mt-3 text-sm text-faded">{eur(c.volume)} in card sales a year at {pct(c.rate)}, with {num(c.terminals)} {c.terminals === 1 ? 'terminal' : 'terminals'}. Customer for {c.monthsIn} {c.monthsIn === 1 ? 'month' : 'months'}.</p>

      {ask && <><h3 className={H3}>Ask first</h3><p className="mt-1">“{ask.first}”</p><p className="mt-2 text-sm text-faded">{ask.also}</p></>}

      {best && (
        <>
          <h3 className={H3}>What the call is worth</h3>
          <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 text-sm [&_dd]:text-right [&_dt]:text-faded">
            <dt>Profit kept if a leaver stays</dt><dd className="fig">{eur(best.savedValue)}</dd>
            <dt>{r.owed ? 'Chance they still leave after the fix' : 'Chance they leave if nobody calls'}</dt><dd className="fig">× {share(best.risk)}</dd>
            <dt>Chance we reach them</dt><dd className="fig">× {share(best.reach)}</dd>
            <dt>Chance it changes their mind</dt><dd className="fig">× {share(best.works)}</dd>
            {best.expectedWasted > 0.5 && <><dt>Discount they didn’t need</dt><dd className="fig">−{eur(best.expectedWasted)}</dd></>}
            <dt>Cost of the call</dt><dd className="fig">−{eur(best.call)}</dd>
            <dt className="border-t pt-2.5 text-base font-semibold text-ink!">Expected result</dt><dd className={`fig border-t pt-2.5 text-base ${tone(best.value)}`}>{signed(best.value)}</dd>
          </dl>
          <Balance brings={best.expectedSaved} costs={best.expectedWasted + best.call} />
          {r.options.length > 1 && <><h3 className={H3}>The other offers</h3><ul className="mt-2 space-y-1.5 text-sm">{r.options.filter(o => o !== best).map(o => <li key={o.offer.id} className="flex justify-between gap-4"><span>{o.offer.label}</span><span className={`fig ${tone(o.value)}`}>{signed(o.value)}</span></li>)}</ul></>}
          <h3 className={H3}>What would change this</h3>
          <p className="mt-1">{best.savedValue <= 0 || needed > 1 ? 'Nothing realistic. Even if every call worked, this one would lose money.' : `The call pays if it works at least ${share(Math.ceil(needed * 100) / 100)} of the time. The guess is ${share(best.works)}.`}</p>
          {r.owed && <p className="mt-2 text-sm text-faded">This only counts what the call adds. The fix isn’t part of it.</p>}
          {r.cause === 'quote' && <a href="#money/price" className="link mt-1 inline-flex min-h-11 items-center font-medium">Check if the rival is really cheaper</a>}
          <button type="button" onClick={copy} className="ctl mt-5 w-full bg-accent text-white hover:bg-accent/90"><span aria-live="polite">{copied === 'yes' ? 'Copied' : copied === 'no' ? 'Your browser blocked copying' : 'Copy the call notes'}</span></button>
        </>
      )}
    </div>
  )
}

function Balance({ brings, costs }: { brings: number; costs: number }) {
  const gain = Math.max(0, brings), max = Math.max(gain, costs, 1)
  return (
    <div className="mt-4 space-y-2.5 text-sm">
      {([['Brings in', brings, 'bg-gain', 'text-kept'], ['Costs', costs, 'bg-loss', 'text-lost']] as const).map(([l, v, bar, text]) => (
        <div key={l} className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3"><span className="text-faded">{l}</span><span aria-hidden className="h-2.5 rounded-full bg-tint"><span className={`block h-full rounded-full ${bar}`} style={{ width: `${(Math.max(0, v) / max) * 100}%` }} /></span><span className={`fig text-right ${text}`}>{eur(v)}</span></div>
      ))}
    </div>
  )
}

function Weeks({ c }: { c: Customer }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const H = 104, T = 22, normal = normalWeek(c), max = Math.max(...c.weeks, normal, 1) * 1.08
  const x = (i: number) => 5 + (i * (w - 10)) / 9, y = (v: number) => T + (1 - v / max) * (H - T)
  const last = c.weeks[9], low = dropOf(c) >= 0.1
  return (
    <figure className="mt-4">
      <figcaption className="text-sm text-faded">Card payments a week</figcaption>
      <div ref={ref}>{w > 0 && (
        <svg width={w} height={H + 24} role="img" aria-label={`Normally about ${num(normal)} a week, ${num(last)} last week. By week: ${c.weeks.join(', ')}.`} className="block overflow-visible text-[13px]">
          <line x1="0" x2={w} y1={H} y2={H} stroke="var(--color-line)" />
          <line x1="0" x2={w} y1={y(normal)} y2={y(normal)} stroke="var(--color-edge)" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="0" y={y(normal) - 12} fill="var(--color-faded)">Normal, {num(normal)}</text>
          {low && <path d={`M${x(7)} ${y(normal)}L${x(7)} ${Math.max(y(c.weeks[7]), y(normal))}L${x(8)} ${Math.max(y(c.weeks[8]), y(normal))}L${x(9)} ${Math.max(y(last), y(normal))}V${y(normal)}Z`} fill="var(--color-loss)" opacity="0.16" />}
          <polyline points={c.weeks.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
          {low && <polyline points={[7, 8, 9].map(i => `${x(i)},${y(c.weeks[i])}`).join(' ')} fill="none" stroke="var(--color-loss)" strokeWidth="2.5" strokeLinejoin="round" />}
          <circle cx={x(9)} cy={y(last)} r="5" fill={low ? 'var(--color-loss)' : 'var(--color-ink)'} stroke="white" strokeWidth="2" />
          {low && <text x={w} y={y(last) > H - 24 ? y(last) - 11 : y(last) + 20} textAnchor="end" fill="var(--color-lost)" fontWeight="650">{num(last)}</text>}
          <text x="0" y={H + 18} fill="var(--color-faded)">10 weeks ago</text><text x={w} y={H + 18} textAnchor="end" fill="var(--color-faded)">Last week</text>
        </svg>
      )}</div>
    </figure>
  )
}
