import type { FC } from 'react'
import { Link } from 'react-router-dom'

interface ErrorStateProps {
  message?: string
}

const handleRetry = () => {
  window.location.reload()
}

export const ErrorState: FC<ErrorStateProps> = ({ message }) => {
  return (
    <div
      role="alert"
      className="min-h-screen bg-gray-900 text-white p-8 flex items-center justify-center"
    >
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-bold mb-4">
          Impossible de charger les données
        </h1>
        <p className="text-lg mb-6">
          Une erreur est survenue lors du chargement des informations sur les
          Jeux Olympiques. Vérifiez votre connexion, puis réessayez dans
          quelques instants.
        </p>
        {message && (
          <p className="text-sm text-gray-400 mb-6">
            Détail technique : {message}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            type="button"
            onClick={handleRetry}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition"
          >
            Réessayer
          </button>
          <Link
            to="/"
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-6 py-3 rounded-lg transition"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  )
}
