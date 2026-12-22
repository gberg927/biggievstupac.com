import { App } from '../../../App'
import { ballotMetadata } from '../../metadata'

export const dynamicParams = false
export function generateStaticParams() {
  return [{ artist: 'tupac' }, { artist: 'biggie' }]
}

export async function generateMetadata({ params }: { params: Promise<{ artist: 'tupac' | 'biggie' }> }) {
  return ballotMetadata((await params).artist)
}

export default function SharedBallot() {
  return <App />
}
