import Papa from 'papaparse'
import type { Customer } from './engine'

const WEEKS = Array.from({ length: 10 }, (_, i) => `week_${i + 1}`)
export const COLUMNS = ['name', 'yearly_sales', 'rate_percent', 'terminals', 'months_in', ...WEEKS, 'offline_days', 'fault_tickets', 'payout_tickets', 'asked_about_price', 'rival_quote', 'low_use_months', 'seasonal', 'closing']
const NEEDED = ['name', 'yearly_sales', 'rate_percent', ...WEEKS]
const yes = (v?: string) => /^(1|y|yes|true|ja)$/i.test((v ?? '').trim())

export function toCsv(cs: Customer[]) {
  const b = (x: boolean) => (x ? 'yes' : 'no')
  return Papa.unparse({ fields: COLUMNS, data: cs.map(c => [c.name, c.volume, +(c.rate * 100).toFixed(3), c.terminals, c.monthsIn, ...c.weeks, c.offlineDays, c.faultTickets, c.payoutTickets, b(c.askedAboutPrice), b(c.hasRivalQuote), c.lowUseMonths, b(c.seasonal), b(c.closing)]) })
}

export function readCsv(text: string): { customers: Customer[]; problems: string[] } {
  const { data, meta } = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.trim().toLowerCase() })
  const missing = NEEDED.filter(k => !meta.fields?.includes(k))
  if (missing.length) return { customers: [], problems: [`Missing columns: ${missing.join(', ')}. Start from the example file.`] }
  const customers: Customer[] = [], problems: string[] = []
  data.slice(0, 2000).forEach((r, i) => {
    const bad: string[] = []
    const n = (k: string, fallback?: number, min = 0, max = Infinity) => {
      const raw = (r[k] ?? '').trim()
      if (!raw && fallback !== undefined) return fallback
      const v = raw ? Number(raw) : NaN
      if (!Number.isFinite(v) || v < min || v > max) bad.push(k)
      return v
    }
    const name = (r.name ?? '').trim()
    if (!name) bad.push('name')
    const c: Customer = {
      id: String(i + 1), name, volume: n('yearly_sales', undefined, 1), rate: Math.round(n('rate_percent', undefined, 0.01, 10) * 1e4) / 1e6, terminals: n('terminals', 1, 1), monthsIn: n('months_in', 12),
      weeks: WEEKS.map(w => n(w)), offlineDays: n('offline_days', 0), faultTickets: n('fault_tickets', 0), payoutTickets: n('payout_tickets', 0),
      askedAboutPrice: yes(r.asked_about_price), hasRivalQuote: yes(r.rival_quote), lowUseMonths: n('low_use_months', 0), seasonal: yes(r.seasonal), closing: yes(r.closing),
    }
    if (bad.length) problems.push(`Row ${i + 2}: check ${bad.join(', ')}.`)
    else customers.push(c)
  })
  if (data.length > 2000) problems.push('Only the first 2,000 rows were read.')
  if (!data.length) problems.push('The file has no customers in it.')
  return { customers, problems }
}
