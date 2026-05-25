import type { FC } from 'react'

export const Loader: FC = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-gray-900 text-white p-8 flex flex-col items-center justify-center gap-4"
    >
      <div
        aria-hidden="true"
        className="h-12 w-12 rounded-full border-4 border-gray-700 border-t-blue-400 animate-spin"
      />
      <span className="sr-only">Chargement en cours…</span>
    </div>
  )
}
