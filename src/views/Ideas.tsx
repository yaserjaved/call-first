import { Title } from '../parts/bits'

const IDEAS = [
  { t: 'Check in during the first 30 days', why: 'Someone who never really starts is easy to lose. Alert a person if there’s no sale by day 3, or if sales are far below what was expected.', test: 'For four weeks, every other new customer gets the check-in.', measure: 'Still active after 30 and 90 days', must: 'A slow start is an early sign of leaving' },
  { t: 'Swap the terminal before they complain', why: 'After a second fault, send a replacement automatically. The owner never has to ask.', test: 'Take 90 days of fault reports and swap half of the repeat cases.', measure: 'Lost trading days, repeat faults, cost per swap', must: 'Faults keep coming back on the same device' },
  { t: 'Build the list automatically each morning', why: 'Pull in sales, tickets and terminal status overnight. Faults go straight to Support, and only real conversations reach the retention team.', test: 'Make the list by hand from an export for two weeks first.', measure: 'Minutes saved per agent, and useful calls per day', must: 'The systems share one customer number' },
  { t: 'Tell customers about a better rate first', why: 'Warn a shop before the low-use fee starts, and tell a growing shop when it reaches the sales level for a lower rate. That can earn trust a discount can’t buy.', test: 'Message 50 customers near each limit, and leave 50 alone.', measure: 'Profit kept after the income given up', must: 'It doesn’t already happen automatically' },
  { t: 'Offer the till system only where it fits', why: 'Look for signs of need, such as a separate till or table service. Selling more to happy customers is the other half of a healthy portfolio.', test: 'Thirty conversations in one type of business, with no discount.', measure: 'Still in use after 90 days, and profit after installation', must: 'It solves a problem the owner already has' },
]
const NO = [
  { t: 'A loyalty programme', why: 'Owners want a terminal that works, a fair price and quick help. Points fix none of those, and most of the reward would go to shops that were staying anyway. I’d change my mind if a test against a group without it showed more profit, after all costs.' },
  { t: 'A “please stay” discount for everyone', why: 'It teaches people to threaten to leave, hides the real problem and costs more than it looks. The sum is on the Money page.' },
]

export function Ideas() {
  return (
    <>
      <Title sub="Five things I’d look at once the list works, starting with the one I think gives the most for the least effort. Each starts with a cheap test.">What could come next</Title>
      <ol className="divide-y rounded-2xl border bg-paper px-5 sm:px-7">
        {IDEAS.map(i => (
          <li key={i.t} className="grid gap-x-12 gap-y-3 py-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div><h2 className="text-lg">{i.t}</h2><p className="mt-2">{i.why}</p></div>
            <dl className="text-sm"><dt className="text-faded">First test</dt><dd>{i.test}</dd><dt className="mt-2 text-faded">Measure</dt><dd>{i.measure}</dd><dt className="mt-2 text-faded">Only works if</dt><dd>{i.must}</dd></dl>
          </li>
        ))}
      </ol>
      <h2 className="mt-12 text-2xl">Two popular ideas I’d skip</h2>
      <div className="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">{NO.map(i => <div key={i.t}><h3 className="text-lg">{i.t}</h3><p className="mt-1">{i.why}</p></div>)}</div>
      <p className="mt-10 max-w-[66ch] text-sm text-faded">I’m looking from the outside, so some of this may already exist or have been tried. I’d ask first.</p>
    </>
  )
}
