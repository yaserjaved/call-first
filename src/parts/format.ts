const nf = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
export const num = (x: number) => nf.format(x)
/** A real minus sign, and never "-0". */
export const eur = (x: number) => { const r = Math.round(x); return `${r < 0 ? '−' : ''}€${nf.format(Math.abs(r))}` }
export const signed = (x: number) => (Math.round(x) > 0 ? `+${eur(x)}` : eur(x))
export const share = (x: number) => `${Math.round(x * 100)}%`
