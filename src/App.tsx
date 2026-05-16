import type { FC } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HomePage } from './app/pages/HomePage'
import { CountryPage } from './app/pages/CountryPage'
import { NotFoundPage } from './app/pages/NotFoundPage'

export const App: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/country/:id" element={<CountryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
