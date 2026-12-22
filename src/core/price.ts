/** CCV list prices read on 14 December 2026: Clover Flex rent 28 plus 4.25 processing a month, 6.8 cents per Dutch debit payment. */
export const RIVAL = { monthly: 32.25, debit: 0.068, other: 0.018 }
export const listRate = (sales: number) => (sales > 200_000 ? 0.0099 : 0.0129)

/** `other` is the share of sales on credit or business cards. */
export function compare(sales: number, receipt: number, terminals: number, other: number) {
  const percentage = sales * listRate(sales)
  const cents = 12 * RIVAL.monthly * terminals + ((sales * (1 - other)) / receipt) * RIVAL.debit + sales * other * RIVAL.other
  return { percentage, cents, gap: percentage - cents }
}
