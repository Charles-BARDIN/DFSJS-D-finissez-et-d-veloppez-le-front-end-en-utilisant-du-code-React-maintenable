import type { FC } from 'react'

interface IndicatorProps {
  label: string
  value: number | string
  accentClassName?: string
}

export const Indicator: FC<IndicatorProps> = ({
  label,
  value,
  accentClassName = 'text-blue-400',
}) => {
  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg text-center flex-1">
      <h3 className="text-xl font-semibold mb-2">{label}</h3>
      <p className={`text-4xl font-bold ${accentClassName}`}>{value}</p>
    </div>
  )
}
