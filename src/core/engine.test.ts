import { describe, expect, it } from 'vitest'
import { DEFAULTS as D, DISCOUNT_MIN, groupSize, judge, marginCut, plan, score, type Offer } from './engine'
import { makeSample } from './sample'

const A = { volume: 40_000, rate: 0.0129, terminals: 1, lowUse: false, risk: 0.4, reach: 0.6 }
const B = { volume: 900_000, rate: 0.0099, terminals: 2, lowUse: false, risk: 0.2, reach: 0.6 }
const C = { volume: 180_000, rate: 0.0129, terminals: 1, lowUse: false, risk: 0.25, reach: 0.6 }
const talk: Offer = { id: 't', label: '', works: 0.15 }, fix: Offer = { id: 'f', label: '', works: 0.5 }
const small: Offer = { id: 's', label: '', works: 0.25, newRate: 0.0119 }, big: Offer = { id: 'b', label: '', works: 0.35, newRate: 0.0099 }
const v = (t: typeof A, o: Offer, months?: number) => score(t, o, D, months).value

describe('value of a call, against figures worked out separately', () => {
  it('small shop, price', () => { expect(v(A, talk)).toBeCloseTo(-29.71, 2); expect(v(A, big)).toBeCloseTo(-73.41, 2) })
  it('large shop, terminal fault', () => { expect(v(B, fix)).toBeCloseTo(134.2, 2); expect(v(B, { id: 'x', label: '', works: 0.05, newRate: 0.0089 })).toBeCloseTo(-454.13, 2) })
  it('medium shop, price', () => { expect(v(C, talk)).toBeCloseTo(-14.21, 2); expect(v(C, big)).toBeCloseTo(-250.75, 2); expect(v(C, big, 3)).toBeCloseTo(-54.33, 2) })
  it('a discount that always works still loses money at 25% risk', () => expect(v(C, { ...big, works: 1 })).toBeCloseTo(-200.15, 2))
  it('the same shop with a rival quote', () => { const q = { ...C, risk: 0.8, reach: 1 }; expect(v(q, small)).toBeCloseTo(86.8, 2); expect(v(q, big)).toBeCloseTo(2.32, 2) })
  it('a call that cannot work costs exactly one call', () => { expect(v(C, { ...talk, works: 0 })).toBe(-35); expect(v({ ...C, risk: 0 }, talk)).toBe(-35) })
  it('most at risk is not most worth calling', () => { expect(v(B, fix)).toBeGreaterThan(v(C, talk)); expect(v(C, talk)).toBeGreaterThan(v(A, talk)) })
})
it('a 23% price cut takes 41% of the profit', () => expect(marginCut(0.0129, 0.0099, D.cost)).toBeCloseTo(0.4054, 4))
it('test group sizes', () => { expect(groupSize(0.2, 0.16)).toBe(1447); expect(groupSize(0.1, 0.08)).toBe(3213) })

describe('the sample list', () => {
  const p = plan(makeSample(), D)
  it('is sorted and peaks at the break-even call', () => {
    for (let i = 1; i < p.ranked.length; i++) expect(p.ranked[i - 1].best!.value).toBeGreaterThanOrEqual(p.ranked[i].best!.value)
    for (let n = 0; n <= p.ranked.length; n++) expect(p.total(n)).toBeLessThanOrEqual(p.total(p.breakEven))
  })
  it('leaves seasonal, closing and healthy customers alone', () => expect(p.quiet.map(r => r.cause).sort()).toEqual(['closing', 'fine', 'fine', 'fine', 'seasonal', 'seasonal', 'seasonal']))
  it('only gives a discount that clearly beats a plain call', () => {
    const of = (n: string) => p.ranked.find(r => r.c.name.startsWith(n))!.best!.offer.id
    expect(of('Bike')).toBe('small'); expect(of('Pharmacy')).toBe('small'); expect(of('Supermarket')).toBe('talk')
  })
  it('falls back to a plain call when the discount barely helps', () => {
    const bike = makeSample().find(c => c.name.startsWith('Bike'))!
    const r = judge({ ...bike, volume: 150_000 }, D)
    expect(r.options[0].offer.id).toBe('small')
    expect(r.options[0].value - r.best!.value).toBeLessThan(DISCOUNT_MIN)
    expect(r.best!.offer.id).toBe('talk')
  })
  it('never offers a rate above what the customer pays', () => {
    for (const rate of [0.02, 0.0129, 0.011, 0.0099, 0.009, 0.005]) for (const c of makeSample())
      for (const o of judge({ ...c, rate }, D).options) if (o.offer.newRate) expect(o.offer.newRate).toBeLessThan(rate)
  })
  it('survives empty and all-quiet lists', () => {
    expect(plan([], D).total(5)).toBe(0)
    expect(plan(makeSample().filter(c => c.closing), D).ranked).toHaveLength(0)
  })
  it('never beats value order by calling in risk order', () => { for (let n = 1; n <= p.ranked.length; n++) expect(p.totalByRisk(n)).toBeLessThanOrEqual(p.total(n) + 1e-9) })
})
