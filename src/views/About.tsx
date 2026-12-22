import type { ReactNode } from 'react'
import { Title } from '../parts/bits'

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-x-12 gap-y-2 py-7 md:grid-cols-[15rem_minmax(0,1fr)]"><h2 className="text-lg">{title}</h2><div className="max-w-[64ch] space-y-3 text-base">{children}</div></section>
)
const out = { target: '_blank', rel: 'noopener', className: 'link' }

export function About() {
  return (
    <>
      <Title sub="A short explanation of the problem, what I built and what I don’t know.">Signing a shop is only half the job</Title>
      <div className="divide-y rounded-2xl border bg-paper px-5 sm:px-7">
        <Part title="The problem">
          <p>A payments company that grows quickly spends a lot to win each shop, and earns it back slowly, a little on every card payment. If the shop leaves early, that money is gone.</p>
          <p>A new retention team can’t call everyone. So the first question is who to call today, and who not to.</p>
        </Part>
        <Part title="What surprised me">
          <p>I expected the list to start with the customers most likely to leave. It doesn’t. A small shop that’s nearly gone can be worth less than the call, while a large one that’s only a little unhappy can be worth calling right away.</p>
          <p>I also thought Dutch shops with more sales would always do better with a provider that charges cents. That was too simple. The average receipt, the cards people use and the number of terminals can turn it around.</p>
        </Part>
        <Part title="How the list works">
          <p>For each customer, it finds the most likely problem and works out what a call should bring in:</p>
          <p className="font-semibold">profit kept, times the chance they’re leaving, times the chance we reach them, times the chance it helps, minus discounts given to people who were staying, minus the cost of the call.</p>
          <p>If that’s clearly below zero, the advice is to send a message. Within €15 of zero, it’s too close to call. Support fixes faults and payout problems either way, so the sum only counts what a call adds on top.</p>
          <p>Profit is card sales times the rate minus the handling cost, plus any low-use fee, minus €100 a year per terminal. Discounts last up to 12 months. Those are my guesses too. Contract end dates and fees for leaving early aren’t included, and they could change the order.</p>
        </Part>
        <Part title="What I don’t know">
          <p>How many Dutch customers leave, why they leave, and what a card payment really costs the company. I set those numbers myself and labelled them as guesses. The customers are invented, so the list shows a way of working and says nothing about real shops.</p>
          <p>I’d ask for five things first: daily sales per customer, fault and payout tickets, terminal status, contract dates, and the reasons people gave when they cancelled.</p>
        </Part>
        <Part title="Where the facts come from">
          <p>Dutch people made 5.83 billion debit card payments in shops in 2025, worth €150 billion, according to the <a {...out} href="https://www.betaalvereniging.nl/actueel/pinbetalingen-2025/">Dutch Payments Association</a>. That’s about €26 each.</p>
          <p>The rates come from public price lists, read on 14 December 2026. Costs may shift, because Mastercard has said Dutch debit card costs <a {...out} href="https://nltimes.nl/node/93785">are set to rise</a>.</p>
          <p>The idea of calling people a call can help, and not simply those most at risk, comes from <a {...out} href="https://www.ama.org/2019/04/24/escarzas-retention-futility-targeting-high-risk-customers-might-be-ineffective-wins-2018-award/">research by Eva Ascarza</a>. It wasn’t about payments, which is one more reason to test it.</p>
        </Part>
        <Part title="Who I am">
          <p>I’m <a {...out} href="https://www.linkedin.com/in/yaserjaved">Yaser Javed</a>. I’ve worked with more than 250 paying clients, through my own business and Upwork, and won most of them through cold outreach. More than 70% came back for more work.</p>
          <p>Part of that was a follow-up system I set up, which turned about a quarter of past buyers into regular clients. So I’ve had to keep customers as well as find them.</p>
          <p>I built this with AI coding tools, and automated tests check the sums. If you think a guess is wrong, I’d love to hear it. <a {...out} className="link font-semibold" href="https://www.linkedin.com/in/yaserjaved">Message me on LinkedIn</a>.</p>
        </Part>
      </div>
    </>
  )
}
