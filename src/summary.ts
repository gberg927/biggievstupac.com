export type Counts = { tupac: number; biggie: number }

export function summarize({ tupac, biggie }: Counts) {
  const total = tupac + biggie
  const margin = Math.abs(tupac - biggie)
  const leader = tupac > biggie ? 'Tupac' : 'Biggie'
  return {
    total, early: total < 100,
    share: total ? tupac / total : 0.5,
    headline: margin ? leader + ' leads by ' + margin.toLocaleString('en-US') : 'Dead even',
  }
}
