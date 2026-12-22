import { useState } from 'react'
import { groupSize } from '../core/engine'
import { num, share } from '../parts/format'
import { Area, Range, Title } from '../parts/bits'

const STEPS = [
  { when: 'Week 1', title: 'Agree what “left” means', who: 'Retention lead and data', body: 'A customer can stay under contract and quietly move their sales to another terminal. I’d count them as gone if they cancel, or if sales stay 70% below their own normal for eight weeks.', done: 'One definition, and one list with sales, tickets and terminal status together.' },
  { when: 'Weeks 2 to 4', title: 'Call 50 customers and write down why', who: 'One or two agents, with me listening in', body: 'Start from the top of the list, and mix in some customers picked at random. The random ones give a first hint of whether the signals mean anything.', done: 'Fifty logged reasons in the owners’ own words.' },
  { when: 'Day 30', title: 'Keep the list, change it or drop it', who: 'Head of Portfolio decides', body: 'Fifty calls can’t prove the list works, but they can show where it’s wrong. If the reasons don’t match the signals, I’d fix the list before testing it, or stop and say so.', done: 'A decision on one page, and real numbers in place of my guesses.' },
  { when: 'From month 2', title: 'Prove that calling works', who: 'Retention team, checked by data', body: 'Before anyone calls, set aside a random part of the flagged customers and don’t call them. Compare both groups after 90 days, including the customers nobody could reach. Broken terminals and payout problems always get fixed, in both groups.', done: 'Profit kept per call, and whether the next hire pays for themselves.' },
]
const MANDATE = [
  ['Terminal trouble', 'Fix or swap it, then call back', 'Agent'],
  ['Payout question', 'One person owns it until it’s solved', 'Agent'],
  ['Rival quote', 'Compare total cost, then a small discount if it pays', 'Agent, up to a set limit'],
  ['Bigger discount', 'Only with the sum attached', 'Team lead'],
  ['Closing down', 'End it cleanly, ask who comes next', 'Agent'],
  ['Saving costs too much', 'Let them go politely and log the reason', 'Team lead'],
]

export function Plan() {
  const [leave, setLeave] = useState(0.2), [fewer, setFewer] = useState(0.2)
  const each = groupSize(leave, leave * (1 - fewer))
  return (
    <>
      <Title sub="A list is only useful if it’s right. This is how I’d find out, with a clear point to stop if it isn’t.">How I’d start</Title>
      <ol className="divide-y rounded-2xl border bg-paper px-5 sm:px-7">
        {STEPS.map(s => (
          <li key={s.when} className="grid gap-x-10 gap-y-2 py-6 md:grid-cols-[9rem_minmax(0,1.5fr)_minmax(0,1fr)]">
            <p className="font-medium text-faded">{s.when}</p>
            <div><h2 className="text-lg">{s.title}</h2><p className="mt-2">{s.body}</p></div>
            <dl className="text-sm max-md:mt-1"><dt className="text-faded">Who</dt><dd>{s.who}</dd><dt className="mt-2 text-faded">What we have at the end</dt><dd>{s.done}</dd></dl>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Area title="How many customers the test needs">
          <p>Small tests can fool you. This is how many customers each group needs for a result you can trust.</p>
          <div className="mt-4 space-y-2">
            <Range label="Would leave without a call" value={leave} show={share(leave)} min={0.05} max={0.5} step={0.05} onChange={setLeave} />
            <Range label="How many of those the calls save" value={fewer} show={share(fewer)} min={0.1} max={0.6} step={0.05} onChange={setFewer} />
          </div>
          <p className="mt-3 text-xl font-semibold tracking-[-0.02em]">{num(each)} customers called, and {num(each)} not.</p>
          <p className="mt-1">{each > 1000 ? 'That’s a lot for a new team. I’d run the test across several months, or test the strongest fix first, where the effect should be bigger.' : 'Compare this with how many customers the list flags each month.'}</p>
          <p className="mt-3 text-sm text-faded">Standard two-group test: 5% chance of a false alarm, 80% chance of spotting a real effect.</p>
        </Area>
        <Area title="What an agent can decide alone">
          <p>Discounts spread quickly when the limits aren’t clear. This is where I’d start.</p>
          <ul className="mt-3 divide-y">
            {MANDATE.map(([why, what, who]) => <li key={why} className="grid gap-x-4 py-3 sm:grid-cols-[minmax(0,1fr)_8.5rem]"><div><p className="font-semibold">{why}</p><p className="text-sm">{what}</p></div><p className="text-sm text-faded max-sm:mt-0.5">{who}</p></li>)}
          </ul>
        </Area>
      </div>
      <p className="mt-8 max-w-[66ch] text-base">I’ve run a controlled test before. For a client, I compared two onboarding flows with about 300 users. The share who finished went from 34% to 58%.</p>
    </>
  )
}
