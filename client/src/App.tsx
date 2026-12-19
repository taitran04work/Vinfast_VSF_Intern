import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout/layout'
import HomePage from '@/pages/home-page'

// Tách code theo route: mỗi trang là một chunk riêng, chỉ tải khi cần
const CarsPage = lazy(() => import('@/pages/cars-page'))
const CarDetailPage = lazy(() => import('@/pages/car-detail-page'))
const ConfiguratorPage = lazy(() => import('@/pages/configurator-page'))
const RegisterPage = lazy(() => import('@/pages/register-page'))
const ShowroomPage = lazy(() => import('@/pages/showroom-page'))
const ComparePage = lazy(() => import('@/pages/compare-page'))
const AdminPage = lazy(() => import('@/pages/admin-page'))
const CreditsPage = lazy(() => import('@/pages/credits-page'))
const NotFoundPage = lazy(() => import('@/pages/not-found-page'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="o-to" element={<CarsPage />} />
        <Route path="xe/:slug" element={<CarDetailPage />} />
        <Route path="xe/:slug/cau-hinh" element={<ConfiguratorPage />} />
        <Route path="dang-ky" element={<RegisterPage />} />
        <Route path="showroom" element={<ShowroomPage />} />
        <Route path="so-sanh" element={<ComparePage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="nguon-anh" element={<CreditsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
