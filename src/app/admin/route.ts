import { ownerReport } from './report'
export function GET(request: Request) {
  return ownerReport(request, false)
}
