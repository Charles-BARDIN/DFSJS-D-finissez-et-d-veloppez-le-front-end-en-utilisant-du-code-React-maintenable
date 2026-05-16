import olympicsData from '../../assets/olympics.json'
import type { Olympic } from '../models/Olympic'

export function useData(): { olympics: Olympic[] } {
  return { olympics: olympicsData as Olympic[] }
}
