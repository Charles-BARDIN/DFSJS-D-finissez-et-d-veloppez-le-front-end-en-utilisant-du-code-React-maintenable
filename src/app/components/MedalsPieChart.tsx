import type { FC } from 'react'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import type { ActiveElement, ChartEvent } from 'chart.js'
import { Pie } from 'react-chartjs-2'
import type { Olympic } from '../models/Olympic'

ChartJS.register(ArcElement, Tooltip, Legend)

const PALETTE = [
  { bg: 'rgba(255, 99, 132, 0.6)', border: 'rgba(255, 99, 132, 1)' },
  { bg: 'rgba(54, 162, 235, 0.6)', border: 'rgba(54, 162, 235, 1)' },
  { bg: 'rgba(255, 206, 86, 0.6)', border: 'rgba(255, 206, 86, 1)' },
  { bg: 'rgba(75, 192, 192, 0.6)', border: 'rgba(75, 192, 192, 1)' },
  { bg: 'rgba(153, 102, 255, 0.6)', border: 'rgba(153, 102, 255, 1)' },
]

interface MedalsPieChartProps {
  olympics: Olympic[]
  onCountrySelect?: (countryId: number) => void
}

export const MedalsPieChart: FC<MedalsPieChartProps> = ({
  olympics,
  onCountrySelect,
}) => {
  const chartData = {
    labels: olympics.map((o) => o.country),
    datasets: [
      {
        label: 'Total des médailles',
        data: olympics.map((o) =>
          o.participations.reduce((sum, p) => sum + p.medalsCount, 0),
        ),
        backgroundColor: olympics.map((_, i) => PALETTE[i % PALETTE.length].bg),
        borderColor: olympics.map((_, i) => PALETTE[i % PALETTE.length].border),
        borderWidth: 1,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_event: ChartEvent, elements: ActiveElement[]) => {
      if (!onCountrySelect || elements.length === 0) return
      const index = elements[0].index
      const country = olympics[index]
      if (country) onCountrySelect(country.id)
    },
    onHover: (event: ChartEvent, elements: ActiveElement[]) => {
      const target = event.native?.target as HTMLElement | null
      if (!target || !onCountrySelect) return
      target.style.cursor = elements.length > 0 ? 'pointer' : 'default'
    },
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { color: 'white' },
      },
    },
  }

  return (
    <figure className="h-100">
      <figcaption className="sr-only">
        Graphique camembert présentant le total des médailles obtenues par
        chaque pays, toutes éditions des Jeux Olympiques confondues. Cliquez
        sur un segment pour ouvrir la page détail du pays correspondant.
      </figcaption>
      <Pie data={chartData} options={chartOptions} />
    </figure>
  )
}
