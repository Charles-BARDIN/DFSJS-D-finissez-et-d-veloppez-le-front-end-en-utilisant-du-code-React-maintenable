import type { FC } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../hooks/useData'
import { Indicator } from '../components/Indicator'
import { Loader } from '../components/Loader'
import { MedalsPieChart } from '../components/MedalsPieChart'

export const HomePage: FC = () => {
  const { olympics, isLoading } = useData()
  const navigate = useNavigate()

  if (isLoading) return <Loader />

  const totalParticipatingCountries = olympics.length
  const totalGamesEditions = new Set(
    olympics.flatMap((o) => o.participations.map((p) => p.year)),
  ).size

  const indicators = [
    {
      label: 'Pays participants',
      value: totalParticipatingCountries,
      accentClassName: 'text-blue-400',
    },
    {
      label: 'Éditions des JO',
      value: totalGamesEditions,
      accentClassName: 'text-green-400',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">
          Historique des Jeux Olympiques - TéléSport
        </h1>

        <div className="mb-8">
          <p className="text-lg">
            Bienvenue sur la page dédiée à l'historique des Jeux Olympiques.
            Explorez les performances des pays au fil des années.
          </p>
        </div>

        <div className="mb-2">
          {indicators.map((indicator) => (
            <Indicator
              key={indicator.label}
              label={indicator.label}
              value={indicator.value}
              accentClassName={indicator.accentClassName}
            />
          ))}
        </div>

        <div className="bg-gray-800 p-8 rounded-lg shadow-xl">
          <MedalsPieChart
            olympics={olympics}
            onCountrySelect={(countryId) => navigate(`/country/${countryId}`)}
          />
        </div>

        <div className="text-sm text-gray-400">
          <p>Cliquez sur un pays pour voir ses détails</p>
        </div>
      </div>
    </div>
  )
}
