# Call First

Live: [yaserjaved.cv/call-first](https://yaserjaved.cv/call-first/)

![Call First: the ranked call list and one customer detail](docs/screenshot.png)

A small tool for a retention team at a card payments company. Load a customer list and it tells you who to call first, what to offer, and whether the call is worth making at all.

It runs on invented example data. Every rate in it is a labelled assumption that you can change on the page.

## How it decides

For each customer it:

1. Works out the likely reason they might leave from their own data: a sudden drop in weekly card payments against their normal, terminal faults, payout questions, a rival quote, asking about price, paying a low-use fee, a quiet season, or closing down.
2. Turns that reason into a starting guess for the chance of leaving in the next 90 days if nobody calls.
3. Compares the options (a call, a fix, a better rate, or doing nothing) by the profit each one adds over 12 months after the cost of the call, the discount and servicing.
4. Ranks the list by that profit, so the customers most worth a call come first. A discount is only suggested when it beats the same call without one.

The page also shows how many calls pay for themselves, and how much margin a lower rate gives away.

The logic lives in `src/core/engine.ts`, with tests in `src/core/engine.test.ts`.

## Screens

Pick a customer to see why they are on the list, what the data shows and what to ask first.

![One customer: the signal, card payments against normal, and the opening question](docs/customer.png)

**Money:** change the main guesses and watch how many calls are worth making.

![The guesses and the calls that pay for themselves](docs/money.png)

**Plan:** how I'd test the list before trusting it, with a clear point to stop.

![A four-step plan with owners and outputs](docs/plan.png)

**Ideas:** what to try once the list works, each with a cheap first test.

![Five follow-up ideas with tests and measures](docs/ideas.png)

<p align="center"><img src="docs/mobile.png" width="280" alt="Call First on a phone"></p>

## Run it

```bash
npm install
npm run dev      # local dev server
npx vitest run   # tests
npm run build    # static build in dist/
```

You can load your own customer list as a CSV. The expected columns are in `src/core/csv.ts`.

## Stack

React, TypeScript, Vite, Tailwind, Papa Parse, Vitest. It runs fully in the browser, and no data leaves the page.
