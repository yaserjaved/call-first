import { CLOSE_CALL, dropOf, normalWeek, type Cause, type Customer, type Row } from './engine'
import { eur, share } from '../parts/format'

const n = (x: number, one: string) => `${x} ${one}${x === 1 ? '' : 's'}`

export function evidence(c: Customer): string[] {
  const out: string[] = []
  if (c.closing) out.push('Told us the business is closing')
  if (c.offlineDays) out.push(`Terminal offline for ${n(c.offlineDays, 'day')} in the last 30`)
  if (c.faultTickets) out.push(`${n(c.faultTickets, 'fault report')} in the last 30 days`)
  if (c.payoutTickets) out.push(n(c.payoutTickets, 'open payout question'))
  if (c.hasRivalQuote) out.push('Contacted us with a quote from another provider')
  else if (c.askedAboutPrice) out.push('Asked about their rate')
  if (c.lowUseMonths) out.push(`${n(c.lowUseMonths, 'month')} under the minimum, so paying the low-use fee`)
  const d = dropOf(c)
  if (d >= 0.1) out.push(`Card payments are ${share(d)} below their own normal`)
  if (c.seasonal) out.push('Tagged as a seasonal business')
  if (!out.length) out.push(`About ${Math.round(normalWeek(c))} card payments a week, as usual`)
  return out
}

export const ASK: Partial<Record<Cause, { first: string; also: string }>> = {
  fault: { first: 'Your terminal has been giving you trouble. Is it working right now, and what did it cost you?', also: 'If sales dropped, it may only be the terminal being down. Then they should recover after the fix.' },
  payout: { first: 'I’m calling about your payout. Which day or amount doesn’t look right to you?', also: 'It may be a question about the statement, with no money missing.' },
  quote: { first: 'Could you read me the quote? I’d like to compare the full yearly cost with you.', also: 'A lower rate can come with rent or fixed fees. Check the total before offering anything.' },
  price: { first: 'You asked about your rate. What made you look at it now?', also: 'Asking about price isn’t the same as leaving. Many may stay without a discount.' },
  lowuse: { first: 'You’ve been paying the low-use fee. Is the terminal still useful to you?', also: 'The shop may simply take few cards. Then an honest goodbye can be the right answer.' },
  newquiet: { first: 'You’ve only just started with us. What’s stopping you from using the terminal more?', also: 'They may still be finishing a contract with their old provider.' },
  drop: { first: 'We see fewer card payments than usual. Has something changed in the shop?', also: 'It could be a holiday, a renovation or a second terminal from someone else. Only the owner can tell you.' },
}

export const WAIT: Partial<Record<Cause, string>> = {
  seasonal: 'A quiet winter is normal here. Check again when the season starts.',
  closing: 'No offer will keep a business that’s closing. End it cleanly and ask who takes over the premises.',
  fine: 'No signal is strong enough for a call. Support still handles any open problem.',
}

export function headline(r: Row): string {
  if (!r.best) return 'Leave alone'
  if (r.best.value <= 0.5 && r.owed) return 'Support fixes it anyway'
  return r.best.value < -CLOSE_CALL ? 'Send a message' : r.best.offer.label
}

/** One or two sentences that explain the advice. */
export function advice(r: Row): string {
  if (!r.best) return WAIT[r.cause]!
  const v = r.best.value
  if (r.owed) return v > 0.5 ? 'Support fixes the problem either way. For a customer this size, a call on top is worth it.' : 'Support fixes the problem either way. A call on top costs at least as much as it adds.'
  if (Math.abs(v) < CLOSE_CALL) return 'Too close to call. The result is within €15 of zero.'
  if (v < 0) return 'A call costs more than it’s expected to keep, so a message is enough.'
  if (r.best.offer.newRate !== undefined) return 'Worth a call. On these guesses, this discount does better than a call without one.'
  if (r.cause === 'quote') return 'Worth a call, but try it without a discount first. On these guesses, a discount adds little or loses money.'
  if (r.options.length > 1) return 'Worth a call, but hold the discount. It would mostly go to customers who were staying.'
  return `Worth a call. It’s expected to keep about ${eur(v)} more than it costs.`
}
