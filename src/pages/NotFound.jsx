import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function NotFound({
  title = 'Shop not found',
  message = 'We could not find a shop at this link. It may have moved or is not published yet.',
  showNavbar = true,
}) {
  return (
    <div className="lustre-shop-shell">
      {showNavbar && <Navbar />}
      <div className="lustre-status-shell" style={{ paddingTop: showNavbar ? '96px' : '24px' }}>
        <div className="lustre-status-card">
          <span className="lustre-status-pill">404</span>
          <h1>{title}</h1>
          <p className="lustre-status-muted">{message}</p>
          <div className="lustre-status-actions">
            <Link className="lustre-btn" to="/">
              Go to Lustre Home
            </Link>
            <Link className="lustre-btn lustre-btn-secondary" to="/products">
              Explore QR Stands
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
