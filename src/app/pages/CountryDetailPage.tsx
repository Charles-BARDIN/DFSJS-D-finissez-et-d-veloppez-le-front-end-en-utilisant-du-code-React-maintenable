import type { FC } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '../hooks/useData'
import { HeaderComponent } from '../components/HeaderComponent'
import { EvolutionLineChart } from '../components/EvolutionLineChart'
import { Loader } from '../components/Loader'
import { ErrorState } from '../components/ErrorState'

export const CountryDetailPage: FC = () => {
  const { id } = useParams<{ id: string }>()
  const { olympics, isLoading, error } = useData()

  if (isLoading) return <Loader />
  if (error) return <ErrorState message={error} />

  const olympic = olympics.find((o) => o.id === Number(id))

  if (!olympic) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold mb-4">Pays introuvable</h1>
          <Link to="/" className="text-blue-400 underline">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    )
  }

  const totalMedals = olympic.participations.reduce(
    (sum, p) => sum + p.medalsCount,
    0,
  )
  const totalAthletes = olympic.participations.reduce(
    (sum, p) => sum + p.athleteCount,
    0,
  )
  const totalParticipations = olympic.participations.length

  const indicators = [
    {
      label: 'Participations',
      value: totalParticipations,
      accentClassName: 'text-blue-400',
    },
    {
      label: 'Total médailles',
      value: totalMedals,
      accentClassName: 'text-yellow-400',
    },
    {
      label: 'Total athlètes',
      value: totalAthletes,
      accentClassName: 'text-green-400',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <Link
          to="/"
          aria-label="Retour à la page d'accueil"
          className="text-blue-400 underline mb-4 inline-block"
        >
          <span aria-hidden="true">←</span> Retour
        </Link>
        <HeaderComponent title={olympic.country} indicators={indicators} />

        <div className="bg-gray-800 p-4 md:p-8 rounded-lg shadow-xl">
          <EvolutionLineChart participations={olympic.participations} />
        </div>

        <div className="text-sm text-gray-400">
          <p>Données des 5 dernières éditions des Jeux Olympiques</p>
        </div>
      </div>
    </div>
  )
}
