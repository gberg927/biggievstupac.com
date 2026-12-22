import type { Metadata } from 'next'
import { cards, site } from '../share'

export function ballotMetadata(key: keyof typeof cards): Metadata {
  const { text: title, path } = cards[key]
  const description = 'Choose Tupac Shakur or The Notorious B.I.G. in a worldwide fan poll. Vote to explore results by location and over time.'
  const image = { url: site + '/share-' + key + '.png', alt: title, width: 1200, height: 630 }
  return {
    description,
    alternates: { canonical: site + '/' },
    openGraph: { type: 'website', url: site + path, title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, images: [image] },
  }
}
