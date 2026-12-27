import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import ErrorBoundary from './components/ErrorBoundary'
import LoadingState from './components/LoadingState'

// Route-level code splitting: keep Home eager for instant first paint,
// lazy-load secondary routes so initial JS stays lean and fast.
const Download = lazy(() => import('./pages/Download'))
const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Support = lazy(() => import('./pages/Support'))
const Guides = lazy(() => import('./pages/Guides'))
const GuideDetail = lazy(() => import('./pages/GuideDetail'))
const ShopPage = lazy(() => import('./pages/ShopPage'))
const LegalPage = lazy(() => import('./pages/LegalPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const WebApp = lazy(() => import('./webapp/WebApp'))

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
          <Route path="/guides" element={<Guides />} />
          <Route path="/guides/:slug" element={<GuideDetail />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
          <Route path="/app/*" element={<WebApp />} />
          <Route path="/:shopId" element={<ShopPage />} />
          <Route path="/:shopId/:page" element={<ShopPage />} />
          <Route path="*" element={<NotFound title="Page not found" message="The page you are looking for does not exist." />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
