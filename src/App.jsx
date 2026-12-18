import { Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Download from './pages/Download'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Support from './pages/Support'
import ShopPage from './pages/ShopPage'
import LegalPage from './pages/LegalPage'
import NotFound from './pages/NotFound'
import ErrorBoundary from './components/ErrorBoundary'
import LoadingState from './components/LoadingState'

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingState message="Loading Lustre..." />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/download" element={<Download />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/support" element={<Support />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
          <Route path="/:shopId" element={<ShopPage />} />
          <Route path="/:shopId/:page" element={<ShopPage />} />
          <Route path="*" element={<NotFound title="Page not found" message="The page you are looking for does not exist." />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
