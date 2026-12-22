import { expect, it } from 'vitest'
import { readCsv, toCsv } from './csv'
import { compare } from './price'
import { makeSample } from './sample'

it('the example file reads back as the same customers', () => expect(readCsv(toCsv(makeSample()))).toEqual({ customers: makeSample(), problems: [] }))
it('names the bad row and keeps the good ones', () => {
  const lines = toCsv(makeSample().slice(0, 3)).split(/\r?\n/)
  lines[2] = lines[2].replace(/,620000,/, ',lots,')
  const r = readCsv(lines.join('\n'))
  expect(r.customers).toHaveLength(2)
  expect(r.problems).toEqual(['Row 3: check yearly_sales.'])
})
it('explains missing columns', () => expect(readCsv('name\nBakery').problems[0]).toMatch(/Missing columns: yearly_sales/))
it('price comparison matches the separate check', () => {
  const c = compare(150_000, 25.73, 1, 0)
  expect(Math.round(c.percentage)).toBe(1935)
  expect(Math.round(c.cents)).toBe(783)
  expect(Math.abs(compare(37_800, 25.73, 1, 0).gap)).toBeLessThan(1)
})
