import { ownerReport } from '../../admin/report'
export function GET(request: Request) {
  return ownerReport(request, true)
}
