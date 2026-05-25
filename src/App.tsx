import type { FC } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { DashboardPage } from './app/pages/DashboardPage'
import { CountryDetailPage } from './app/pages/CountryDetailPage'
import { NotFoundPage } from './app/pages/NotFoundPage'

export const App: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/country/:id" element={<CountryDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
