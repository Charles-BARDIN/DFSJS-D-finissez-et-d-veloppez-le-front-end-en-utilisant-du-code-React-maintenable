import type { FC, PropsWithChildren } from 'react'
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

export const HeaderComponent: FC<PropsWithChildren<HeaderComponentProps>> = ({
  title,
  indicators,
  children
}) => {
  return (
    <header>
      <h1 className="text-4xl font-bold mb-8">{title}</h1>
      {children}
      <div className="flex flex-col md:flex-row gap-4 mb-2">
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
