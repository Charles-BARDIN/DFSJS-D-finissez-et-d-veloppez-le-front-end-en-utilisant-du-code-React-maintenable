import type { FC } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { Participation } from '../models/Olympic'

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
)

interface EvolutionLineChartProps {
  participations: Participation[]
}

export const EvolutionLineChart: FC<EvolutionLineChartProps> = ({
  participations,
}) => {
  const sorted = [...participations].sort((a, b) => a.year - b.year)

  const chartData = {
    labels: sorted.map((p) => p.year.toString()),
    datasets: [
      {
        label: 'Nombre de médailles',
        data: sorted.map((p) => p.medalsCount),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.3,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: { color: 'white' },
      },
    },
    scales: {
      y: {
        ticks: { color: 'white' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
      x: {
        ticks: { color: 'white' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
    },
  }

  return (
    <figure className="h-100">
      <figcaption className="sr-only">
        Graphique en courbe illustrant l'évolution du nombre de médailles
        obtenues par le pays au fil des éditions successives des Jeux
        Olympiques.
      </figcaption>
      <Line data={chartData} options={chartOptions} />
    </figure>
  )
}
