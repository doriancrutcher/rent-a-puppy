import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { SentryDemoPanel } from './components/SentryDemoPanel'
import { ProfilePage } from './pages/ProfilePage'
import { ShopPage } from './pages/ShopPage'
import './App.css'

export default function App() {
  return (
    <>
      <AppLayout>
        <Routes>
          <Route index element={<ShopPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Routes>
      </AppLayout>
      <SentryDemoPanel />
    </>
  )
}
