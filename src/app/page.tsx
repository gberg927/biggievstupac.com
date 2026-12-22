import { ballotMetadata } from './metadata'
import { App } from '../App'

export const metadata = ballotMetadata('neutral')
export default function Home() {
  return <App />
}
