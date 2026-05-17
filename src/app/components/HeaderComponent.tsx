import type { FC } from 'react'
import { Indicator } from './Indicator'

interface HeaderIndicator {
  label: string
  value: number | string
  accentClassName?: string
}

interface HeaderComponentProps {
  title: string
  indicators: HeaderIndicator[]
}

export const HeaderComponent: FC<HeaderComponentProps> = ({
  title,
  indicators,
}) => {
  return (
    <header>
      <h1 className="text-4xl font-bold mb-8">{title}</h1>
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
    </header>
  )
}
