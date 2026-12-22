import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DEFAULTS, plan, type Customer } from './core/engine'
import { makeSample } from './core/sample'
import { Calls } from './views/Calls'
import { Money } from './views/Money'
import { Plan } from './views/Plan'
import { Ideas } from './views/Ideas'
import { About } from './views/About'

const PAGES = [['calls', 'Calls'], ['money', 'Money'], ['plan', 'Plan'], ['ideas', 'Ideas'], ['about', 'About']] as const
const read = () => { const [page, id] = location.hash.slice(1).split('/'); return { page: page === 'customer' || PAGES.some(([p]) => p === page) ? page : 'calls', id } }
const sample = makeSample()
const START = 5

export default function App() {
  const [route, setRoute] = useState(read)
  const [customers, setCustomers] = useState<Customer[]>(sample)
  const [a, setA] = useState(DEFAULTS)
  const [wanted, setCalls] = useState(START)
  const p = useMemo(() => plan(customers, a), [customers, a])
  const calls = Math.min(wanted, p.ranked.length)
  const scroll = useRef(0), from = useRef(route.page)

  useEffect(() => {
    const go = () => setRoute(read()), keep = () => { if (from.current === 'calls') scroll.current = scrollY }
    addEventListener('hashchange', go); addEventListener('scroll', keep, { passive: true })
    return () => { removeEventListener('hashchange', go); removeEventListener('scroll', keep) }
  }, [])
  useLayoutEffect(() => {
    const was = from.current; from.current = route.page
    const sideBySide = matchMedia('(min-width: 1024px)').matches && [was, route.page].every(x => x === 'calls' || x === 'customer')
    if (was !== route.page && !sideBySide) scrollTo(0, route.page === 'calls' && was === 'customer' ? scroll.current : 0)
  }, [route])

  const tab = route.page === 'customer' ? 'calls' : route.page
  useEffect(() => { document.title = tab === 'calls' ? 'Call First' : `${PAGES.find(([x]) => x === tab)![1]} | Call First` }, [tab])
  const isSample = customers === sample

  return (
    <>
      <a href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')!.focus() }} className="ctl fixed top-2 left-2 z-50 -translate-y-20 bg-ink text-white focus:translate-y-0">Skip to the page</a>
      <header className="sticky top-0 z-30 border-b bg-ground/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1136px] items-center sm:px-4">
          <a href="#calls" className="mr-9 flex items-center gap-2 font-semibold max-sm:hidden"><img src="./icon.svg" alt="" className="size-6" />Call First</a>
          <nav aria-label="Pages" className="flex w-full sm:w-auto sm:gap-6">
            {PAGES.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined} className="grid h-12 flex-1 place-items-center text-sm font-medium text-faded outline-offset-[-3px] hover:text-ink aria-[current]:text-ink max-sm:aria-[current]:shadow-[inset_0_-2px_0_var(--color-ink)] sm:h-14 sm:flex-none">{label}</a>
            ))}
          </nav>
          <p className="ml-auto hidden text-sm text-faded sm:block">Built by <a className="link font-medium text-ink" href="https://www.linkedin.com/in/yaserjaved" target="_blank" rel="noopener">Yaser Javed</a></p>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto min-h-[70vh] max-w-[1136px] px-4 pb-24 outline-none">
        {tab === 'calls' && <Calls p={p} calls={calls} setCalls={setCalls} openId={route.page === 'customer' ? route.id : undefined} isSample={isSample} load={cs => { setCustomers(cs ?? sample); setCalls(START); location.hash = 'calls'; scrollTo(0, 0) }} />}
        {tab === 'money' && <Money p={p} customers={customers} a={a} setA={setA} calls={calls} setCalls={setCalls} isSample={isSample} />}
        {tab === 'plan' && <Plan />}
        {tab === 'ideas' && <Ideas />}
        {tab === 'about' && <About />}
      </main>
    </>
  )
}
