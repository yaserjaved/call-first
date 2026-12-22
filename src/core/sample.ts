import type { Customer } from './engine'

/** Invented customers. Their problems were written in by hand, so the list shows the method and proves nothing about real shops. */
type Extra = Partial<Omit<Customer, 'id' | 'name' | 'volume' | 'terminals' | 'monthsIn' | 'weeks'>> & { last?: [number, number] }
const C = (name: string, volume: number, ticket: number, terminals: number, monthsIn: number, x: Extra = {}) => ({ name, volume, ticket, terminals, monthsIn, x })
const OLD = 0.0129, LOW = 0.0099

const LIST = [
  C('Garden centre, Breda', 900_000, 34, 2, 8, { rate: LOW, faultTickets: 3, offlineDays: 2, last: [0.81, 0.72] }),
  C('Restaurant, Rotterdam', 620_000, 58, 3, 9, { rate: LOW, faultTickets: 2, offlineDays: 1, last: [0.94, 0.97] }),
  C('DIY store, Venlo', 1_100_000, 37, 2, 9, { rate: LOW, last: [0.27, 0.21] }),
  C('Brasserie, Leeuwarden', 170_000, 44, 1, 8, { hasRivalQuote: true, askedAboutPrice: true }),
  C('Bike shop, Utrecht', 185_000, 74, 1, 7, { hasRivalQuote: true, askedAboutPrice: true }),
  C('Supermarket, Almere', 1_400_000, 23, 4, 6, { rate: LOW, askedAboutPrice: true }),
  C('Hotel, Maastricht', 780_000, 112, 2, 10, { rate: LOW, payoutTickets: 2 }),
  C('Furniture shop, Tilburg', 460_000, 240, 1, 8, { rate: LOW, last: [0.31, 0.22] }),
  C('Bakery, Haarlem', 160_000, 9, 1, 9, { faultTickets: 2, offlineDays: 3, last: [0.7, 0.62] }),
  C('Pharmacy, Arnhem', 390_000, 21, 2, 5, { rate: LOW, hasRivalQuote: true, askedAboutPrice: true }),
  C('Lunch café, Utrecht', 120_000, 14, 1, 6, { payoutTickets: 1 }),
  C('Butcher, Zwolle', 195_000, 27, 1, 10, { askedAboutPrice: true }),
  C('Shoe shop, Den Bosch', 190_000, 61, 1, 7, { last: [0.52, 0.45] }),
  C('Hairdresser, Leiden', 38_000, 42, 1, 8, { hasRivalQuote: true, askedAboutPrice: true }),
  C('Snack bar, Enschede', 95_000, 12, 1, 4, { faultTickets: 2, last: [0.98, 0.9] }),
  C('Wine bar, Amsterdam', 240_000, 46, 2, 5, { rate: LOW, last: [0.55, 0.5] }),
  C('Nail studio, Eindhoven', 14_000, 39, 1, 7, { lowUseMonths: 3 }),
  C('Pizzeria, Groningen', 150_000, 31, 1, 2, { last: [0.4, 0.35] }),
  C('Flower stall, Delft', 44_000, 18, 1, 6, { askedAboutPrice: true }),
  C('Barber, The Hague', 52_000, 33, 1, 9, { last: [0.28, 0.12] }),
  C('Club bar, Amersfoort', 12_000, 8, 1, 5, { lowUseMonths: 2 }),
  C('Optician, Nijmegen', 175_000, 138, 1, 8, { payoutTickets: 1 }),
  C('Toy shop, Apeldoorn', 88_000, 29, 1, 3, { last: [0.56, 0.49] }),
  C('Fish stand, Scheveningen', 70_000, 16, 1, 8, { seasonal: true, last: [0.24, 0.18] }),
  C('Beach bar, Zandvoort', 310_000, 24, 3, 8, { rate: LOW, seasonal: true, last: [0.12, 0.05] }),
  C('Ice cream shop, Hoorn', 105_000, 8, 1, 7, { seasonal: true, last: [0.2, 0.1] }),
  C('Bookshop, Deventer', 64_000, 24, 1, 9, { closing: true, last: [0.6, 0.4] }),
  C('Café, Dordrecht', 130_000, 17, 1, 10, {}),
  C('Greengrocer, Gouda', 210_000, 19, 1, 4, { rate: LOW }),
  C('Physio practice, Hilversum', 90_000, 48, 1, 6, {}),
]

export function makeSample(): Customer[] {
  let seed = 20261214
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }
  return LIST.map(({ name, volume, ticket, terminals, monthsIn, x: { last = [1, 1], ...x } }, i) => {
    const normal = volume / 52 / ticket
    const weeks = Array.from({ length: 10 }, (_, w) => Math.max(0, Math.round(normal * (w < 8 ? 0.93 + rnd() * 0.14 : last[w - 8]))))
    return { id: String(i + 1), name, volume, terminals, monthsIn, weeks, rate: OLD, offlineDays: 0, faultTickets: 0, payoutTickets: 0, askedAboutPrice: false, hasRivalQuote: false, lowUseMonths: 0, seasonal: false, closing: false, ...x }
  })
}
