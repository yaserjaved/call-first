/** All money is euros excl. VAT. All rates are fractions. Formulas are explained on the About page. */

export type Customer = {
  id: string
  name: string
  /** Normal card sales per year, before any recent drop. */
  volume: number
  /** What the customer pays per euro of card sales, e.g. 0.0129. */
  rate: number
  terminals: number
  monthsIn: number
  /** Card payments per week, oldest first. The last two weeks are compared with the eight before. */
  weeks: number[]
  offlineDays: number
  faultTickets: number
  payoutTickets: number
  askedAboutPrice: boolean
  hasRivalQuote: boolean
  lowUseMonths: number
  seasonal: boolean
  closing: boolean
}

export type Assumptions = {
  /** Processing cost as a share of card sales. */
  cost: number
  /** Cost of one call attempt. */
  call: number
  /** Share of calls that reach the owner. */
  reach: number
  /** Months a saved customer goes on to stay. */
  stay: number
  /** Multiplies every starting guess for how often a call or fix works. */
  works: number
  /** Multiplies every starting guess for the chance of leaving. */
  risk: number
}
export const DEFAULTS: Assumptions = { cost: 0.0055, call: 35, reach: 0.6, stay: 9, works: 1, risk: 1 }

export const HORIZON = 12
export const SERVICING = 100
export const LOW_USE_FEE = 50
export const CLOSE_CALL = 15
/** A discount must beat the same call without one by at least this much. */
export const DISCOUNT_MIN = 10

export type Cause = 'fault' | 'payout' | 'quote' | 'price' | 'lowuse' | 'newquiet' | 'drop' | 'seasonal' | 'closing' | 'fine'
export const CAUSE: Record<Cause, string> = {
  fault: 'Terminal trouble', payout: 'Payout question', quote: 'Has a rival quote', price: 'Asked about price', lowuse: 'Paying the low-use fee',
  newquiet: 'Barely started', drop: 'Unexplained drop in sales', seasonal: 'Quiet season', closing: 'Closing down', fine: 'Nothing unusual',
}
/** Starting guesses: chance of leaving in 90 days if nobody calls. For faults and payouts, the chance that is left after Support has fixed it. */
export const RISK: Record<Cause, number> = { quote: 0.8, drop: 0.35, newquiet: 0.4, fault: 0.1, payout: 0.2, price: 0.3, lowuse: 0.3, seasonal: 0.03, closing: 1, fine: 0.03 }
export const RISK_FAULT_FALLING = 0.25
export const RISK_DEEP_DROP = 0.55

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)
export const normalWeek = (c: Customer) => mean(c.weeks.slice(0, -2))
/** Share of payments lost in the last two weeks against this customer's own normal. */
export const dropOf = (c: Customer) => { const n = normalWeek(c); return n > 0 ? Math.max(0, 1 - mean(c.weeks.slice(-2)) / n) : 0 }

export function causeOf(c: Customer): Cause {
  if (c.closing) return 'closing'
  if (c.offlineDays >= 2 || c.faultTickets >= 2) return 'fault'
  if (c.payoutTickets >= 1) return 'payout'
  if (c.hasRivalQuote) return 'quote'
  if (c.askedAboutPrice) return 'price'
  if (c.seasonal && dropOf(c) >= 0.4) return 'seasonal'
  if (c.lowUseMonths >= 2) return 'lowuse'
  if (dropOf(c) >= 0.4) return c.monthsIn <= 2 ? 'newquiet' : 'drop'
  return 'fine'
}

export function riskOf(c: Customer, a: Assumptions) {
  const cause = causeOf(c)
  if (cause === 'closing') return 1
  const base = cause === 'fault' && dropOf(c) >= 0.2 ? RISK_FAULT_FALLING : cause === 'drop' && dropOf(c) >= 0.7 ? RISK_DEEP_DROP : RISK[cause]
  return Math.min(0.95, base * a.risk)
}

export type Offer = { id: string; label: string; /** Chance a reached leaver stays. */ works: number; newRate?: number; waive?: boolean }
export const pct = (x: number, digits = 2) => `${(x * 100).toFixed(digits)}%`

export function offersFor(c: Customer): Offer[] {
  switch (causeOf(c)) {
    case 'fault': return [{ id: 'fix', label: 'Fix it, then call', works: 0.15 }]
    case 'payout': return [{ id: 'fix', label: 'Solve it, then call', works: 0.15 }]
    case 'quote':
    case 'price': {
      const [small, big] = c.rate > 0.0119 ? [0.0119, 0.0099] : [0.0094, 0.0089]
      return [
        { id: 'talk', label: 'Call, no discount', works: 0.15 },
        { id: 'small', label: `Offer ${pct(small)}`, works: 0.25, newRate: small },
        { id: 'big', label: `Offer ${pct(big)}`, works: 0.35, newRate: big },
      ].filter(o => o.newRate === undefined || o.newRate < c.rate)
    }
    case 'lowuse': return [{ id: 'talk', label: 'Call about fit', works: 0.15 }, { id: 'waive', label: 'Waive the low-use fee', works: 0.4, waive: true }]
    case 'newquiet': return [{ id: 'setup', label: 'Help them get started', works: 0.15 }]
    case 'drop': return [{ id: 'ask', label: 'Ask what changed', works: 0.15 }]
    default: return []
  }
}

export type Sum = {
  offer: Offer
  risk: number; reach: number; works: number
  /** Profit kept when a customer who was leaving stays. */
  savedValue: number
  /** Discount handed to one customer who would have stayed anyway. */
  wasted: number
  expectedSaved: number; expectedWasted: number; call: number
  value: number
}

type Terms = { volume: number; rate: number; terminals: number; lowUse: boolean; risk: number; reach: number }
export function score(t: Terms, offer: Offer, a: Assumptions, discountMonths = HORIZON): Sum {
  const fee = t.lowUse ? LOW_USE_FEE * t.terminals : 0
  const margin = (t.volume * (t.rate - a.cost)) / 12 + fee - (t.terminals * SERVICING) / 12
  const discount = (offer.newRate === undefined ? 0 : (t.volume * (t.rate - offer.newRate)) / 12) + (offer.waive ? fee : 0)
  const works = Math.min(1, offer.works * a.works)
  const savedValue = a.stay * margin - discount * Math.min(discountMonths, a.stay)
  const wasted = discount * Math.min(discountMonths, HORIZON)
  const expectedSaved = t.risk * t.reach * works * savedValue
  const expectedWasted = (1 - t.risk) * t.reach * wasted
  return { offer, risk: t.risk, reach: t.reach, works, savedValue, wasted, expectedSaved, expectedWasted, call: a.call, value: expectedSaved - expectedWasted - a.call }
}

export type Row = {
  c: Customer; cause: Cause; risk: number; drop: number
  options: Sum[]
  best: Sum | null
  /** Support fixes a fault or payout problem either way, so the sum only counts what the call adds on top. */
  owed: boolean
}

export function judge(c: Customer, a: Assumptions): Row {
  const cause = causeOf(c), risk = riskOf(c, a)
  // Someone holding a rival quote called in, so reaching them is certain.
  const terms = { volume: c.volume, rate: c.rate, terminals: c.terminals, lowUse: c.lowUseMonths >= 2, risk, reach: cause === 'quote' ? 1 : a.reach }
  const options = offersFor(c).map(o => score(terms, o, a)).sort((x, y) => y.value - x.value)
  const gives = (s: Sum) => s.offer.newRate !== undefined || !!s.offer.waive
  const plain = options.find(s => !gives(s))
  const best = options[0] && gives(options[0]) && plain && options[0].value - plain.value < DISCOUNT_MIN ? plain : options[0] ?? null
  return { c, cause, risk, drop: dropOf(c), options, best, owed: cause === 'fault' || cause === 'payout' }
}

export function plan(customers: Customer[], a: Assumptions) {
  const rows = customers.map(c => judge(c, a))
  const ranked = rows.filter(r => r.best).sort((x, y) => y.best!.value - x.best!.value)
  const quiet = rows.filter(r => !r.best)
  const breakEven = ranked.filter(r => r.best!.value > 0).length
  const total = (n: number) => ranked.slice(0, n).reduce((s, r) => s + r.best!.value, 0)
  const byRisk = [...ranked].sort((x, y) => y.risk - x.risk || y.c.volume - x.c.volume)
  const totalByRisk = (n: number) => byRisk.slice(0, n).reduce((s, r) => s + r.best!.value, 0)
  return { rows, ranked, quiet, breakEven, total, totalByRisk }
}

/** Share of profit per euro of sales that disappears when the rate drops. */
export const marginCut = (from: number, to: number, cost: number) => (from - to) / (from - cost)

/** Customers per group for a two-sided 5% test with 80% power on two leave rates. */
export function groupSize(without: number, withCalls: number) {
  const za = 1.959964, zb = 0.841621, m = (without + withCalls) / 2
  return Math.ceil((za * Math.sqrt(2 * m * (1 - m)) + zb * Math.sqrt(without * (1 - without) + withCalls * (1 - withCalls))) ** 2 / (without - withCalls) ** 2)
}
