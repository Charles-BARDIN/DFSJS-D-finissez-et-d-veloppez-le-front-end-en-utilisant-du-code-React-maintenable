import { useEffect, useState } from 'react'
import olympicsData from '../../assets/olympics.json'
import type { Olympic } from '../models/Olympic'

interface UseDataResult {
  olympics: Olympic[]
  isLoading: boolean
  error: string | null
}

export function useData(): UseDataResult {
  const [olympics, setOlympics] = useState<Olympic[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      try {
        if (!Array.isArray(olympicsData)) {
          throw new Error('Format de données inattendu')
        }
        setOlympics(olympicsData as Olympic[])
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Erreur inconnue lors du chargement des données',
        )
      } finally {
        setIsLoading(false)
      }
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [])

  return { olympics, isLoading, error }
}
