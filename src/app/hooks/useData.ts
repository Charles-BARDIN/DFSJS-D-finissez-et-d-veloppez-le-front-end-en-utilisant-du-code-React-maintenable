import { useEffect, useState } from 'react'
import olympicsData from '../../assets/olympics.json'
import type { Olympic } from '../models/Olympic'

export function useData(): { olympics: Olympic[]; isLoading: boolean } {
  const [olympics, setOlympics] = useState<Olympic[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setOlympics(olympicsData as Olympic[])
      setIsLoading(false)
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [])

  return { olympics, isLoading }
}
