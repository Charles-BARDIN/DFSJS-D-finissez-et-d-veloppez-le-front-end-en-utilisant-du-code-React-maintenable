import type { FC } from 'react'

export const Loader: FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-8 flex items-center justify-center">
      <p className="text-xl animate-pulse">Chargement...</p>
    </div>
  )
}
