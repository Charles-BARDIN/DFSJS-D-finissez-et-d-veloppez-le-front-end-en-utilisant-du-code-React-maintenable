import type { FC } from 'react'
import { Link } from 'react-router-dom'

export const NotFoundPage: FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-8 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <p className="text-xl mb-6">Cette page n'existe pas.</p>
        <Link to="/" className="text-blue-400 underline">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  )
}
