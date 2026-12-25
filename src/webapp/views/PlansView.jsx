import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  buildWaUri,
  getPlanLabel,
  getShopHandle,
  isTrialExpired,
  planTotalDays,
  trialDaysLeft,
} from '../helpers'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../../lib/downloadConfig'
import { IconArrowLeft, IconWhatsApp } from '../icons'

const FALLBACK_PLANS = [
  {
    id: 'free',
    name: 'Free Plan',
    tagline: 'Try everything free for 1 month',
    price_inr: 0,
    duration_days: 30,
    badge: 'Free trial',
    features: [
      '1-month full access to app & website',
      'Table QR codes & menu ordering',
      'Loyalty points & customer rewards',
      'Public shop website & WhatsApp orders',
    ],
  },
  {
    id: 'monthly',
    name: 'Monthly Plan',
    tagline: 'Flexible month-to-month access',
    price_inr: 299,
    duration_days: 30,
    badge: 'Popular',
    features: [
      'Everything in Free Plan',
      'Keeps website, menu & QR codes active',
      'Unlimited orders & loyalty members',
      'AI menu photo scanner (your Gemini key)',
      'Activated within 24 hrs of payment',
    ],
  },
  {
    id: 'yearly',
    name: 'Yearly Plan',
    tagline: 'Best value for growing restaurants',
    price_inr: 2499,
    duration_days: 365,
    badge: 'Best value',
    features: [
      'Everything in Monthly Plan',
      'Full 365 days — save over 30%',
      'Uninterrupted table QR & website uptime',
      'Custom reminders & branded QR tents',
      'Activated within 24 hrs of payment',
    ],
  },
]

export default function PlansView() {
  const navigate = useNavigate()
  const { shop } = useWebApp()
  const [plans, setPlans] = useState(FALLBACK_PLANS)
  const [selectedPlanId, setSelectedPlanId] = useState('monthly')
  const [qrMissing, setQrMissing] = useState(false)

  useEffect(() => {
    if (!ownerSupabase) return
    let active = true
    ownerSupabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setPlans(data)
        }
      })
    return () => {
      active = false
    }
  }, [])

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[1] || plans[0]
  const handle = getShopHandle(shop)
  const expired = isTrialExpired(shop)
  const daysLeft = trialDaysLeft(shop)
  const totalDays = planTotalDays(shop)
  const pct = Math.max(0, Math.min(100, Math.round((daysLeft / totalDays) * 100)))

  const waMessage = `Hi Lustre! I just paid for the ${selectedPlan.name} (₹${selectedPlan.price_inr}) for my shop "${shop?.name || ''}" (@${handle}). Attaching payment screenshot here to activate/renew.`
  const waHref = selectedPlan.id === 'free'
    ? LUSTRE_CONTACT_WHATSAPP_URL
    : buildWaUri('+919831541520', waMessage)

  const mailSubject = encodeURIComponent(
    `Lustre Plan Payment — ${selectedPlan.name} — ${shop?.name || ''}`,
  )
  const mailBody = encodeURIComponent(
    `Hi Lustre team,\n\nI have completed the payment of ₹${selectedPlan.price_inr} for the ${selectedPlan.name}.\nShop: ${shop?.name || ''}\nLink: connectlustre.pages.dev/${handle}\n\nPlease find my transaction screenshot attached.\n\nThank you!`,
  )
  const mailHref = `mailto:${LUSTRE_CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`

  return (
    <div style={{ maxWidth: 1020 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
        <IconArrowLeft size={15} /> Back to Home
      </button>

      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Plans &amp; Renewal</h1>
          <div className="wa-page-subtitle">
            Choose a plan below · Pay via FamApp QR · Renewed within 24 hours
          </div>
        </div>
      </div>

      {/* Current Plan Status */}
      {shop && (
        <div
          className={`wa-card ${expired ? 'wa-card-danger' : 'wa-card-emerald'}`}
          style={{ marginBottom: 20 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>
                Current plan
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                {getPlanLabel(shop)}
              </div>
            </div>
            <span className={`wa-badge ${expired ? 'wa-badge-danger' : 'wa-badge-emerald'}`} style={{ fontSize: 13, padding: '6px 14px' }}>
              {expired ? 'Expired — Website & QR paused' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
            </span>
          </div>
          <div className="wa-plan-bar" style={{ background: 'rgba(0,0,0,0.08)' }}>
            <div className={`wa-plan-bar-fill ${expired || daysLeft <= 5 ? 'is-low' : ''}`} style={{ width: `${expired ? 100 : pct}%` }} />
          </div>
          {expired && (
            <div style={{ fontSize: 13, color: 'var(--w-danger)', fontWeight: 600 }}>
              Renew now to bring your website, digital menu, and table QR codes back online.
            </div>
          )}
        </div>
      )}

      {/* 3-Column Plans: Free (left) | Monthly (center) | Yearly (right) */}
      <div className="wa-grid-3 wa-stagger" style={{ marginBottom: 24 }}>
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id
          const isMonthly = plan.id === 'monthly'
          const isCurrent = String(shop?.plan || 'free').toLowerCase() === plan.id
          const features = Array.isArray(plan.features) ? plan.features : []
          return (
            <div
              key={plan.id}
              className={`wa-plan-card ${isSelected ? 'is-selected' : ''} ${isMonthly ? 'is-featured' : ''}`}
              onClick={() => setSelectedPlanId(plan.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedPlanId(plan.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 17, fontWeight: 700 }}>{plan.name}</span>
                {plan.badge && (
                  <span className={`wa-badge ${plan.id === 'yearly' ? 'wa-badge-gold' : isMonthly ? 'wa-badge-emerald' : ''}`}>
                    {plan.badge}
                  </span>
                )}
              </div>

              <div style={{ fontSize: 13, color: 'var(--w-ink-muted)' }}>{plan.tagline}</div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, margin: '4px 0' }}>
                <span className="wa-plan-price">₹{Number(plan.price_inr || 0).toLocaleString('en-IN')}</span>
                <span style={{ fontSize: 13, color: 'var(--w-ink-muted)', fontWeight: 600 }}>
                  / {plan.duration_days === 365 ? 'year' : `${plan.duration_days} days`}
                </span>
              </div>

              <ul className="wa-plan-features" style={{ flex: 1 }}>
                {features.map((f, idx) => (
                  <li key={idx}>
                    <span style={{ color: 'var(--w-emerald)', fontWeight: 800 }}>✓</span>
                    <span>{String(f)}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className={`wa-btn wa-btn-full ${isSelected ? 'wa-btn-primary' : 'wa-btn-secondary'}`}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedPlanId(plan.id)
                }}
              >
                {plan.id === 'free'
                  ? isCurrent
                    ? 'Current plan'
                    : 'Free trial info'
                  : isSelected
                    ? `Selected · Pay ₹${plan.price_inr}`
                    : `Select ${plan.name}`}
              </button>
            </div>
          )
        })}
      </div>

      {/* FamApp QR Payment Instructions */}
      <div className="wa-card" style={{ display: 'grid', gap: 18 }}>
        <div>
          <span className="wa-badge wa-badge-gold" style={{ marginBottom: 8 }}>
            Activated within 24 hours
          </span>
          <h2 style={{ fontSize: 20, marginBottom: 6 }}>
            Pay &amp; renew with FamApp
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--w-ink-muted)', maxWidth: 680 }}>
            Scan the FamApp QR code below to pay for your selected plan{' '}
            <strong style={{ color: 'var(--w-ink)' }}>
              ({selectedPlan.name} — ₹{selectedPlan.price_inr})
            </strong>
            . After making the payment, please <strong>send a screenshot of the transaction</strong>{' '}
            via WhatsApp or Email using the direct buttons below. Your plan will be activated or
            renewed <strong>within 24 hours</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
          <div
            style={{
              width: 240,
              minHeight: 240,
              borderRadius: 24,
              border: '1.5px solid var(--w-border)',
              background: '#fff',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: 8,
            }}
          >
            {!qrMissing ? (
              <>
                <img
                  src="/images/famapp-qr.png"
                  alt="FamApp Payment QR Code"
                  style={{ width: 204, height: 204, objectFit: 'contain', borderRadius: 14 }}
                  onError={() => setQrMissing(true)}
                />
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#14201e' }}>
                  Scan with FamApp / UPI
                </span>
              </>
            ) : (
              <div style={{ color: '#475753', fontSize: 12.5, padding: 8 }}>
                <strong style={{ display: 'block', color: '#14201e', marginBottom: 4, fontSize: 14 }}>
                  FamApp QR Code
                </strong>
                Add your FamApp QR image at{' '}
                <code style={{ fontSize: 11 }}>public/images/famapp-qr.png</code>{' '}
                (or pay via WhatsApp details below).
              </div>
            )}
          </div>

          <div style={{ flex: '1 1 280px', display: 'grid', gap: 12 }}>
            <div
              style={{
                background: 'var(--w-surface-alt)',
                borderRadius: 20,
                padding: '14px 18px',
                fontSize: 13.5,
                display: 'grid',
                gap: 6,
              }}
            >
              <div><strong>1.</strong> Scan the FamApp QR code and pay <strong>₹{selectedPlan.price_inr}</strong>.</div>
              <div><strong>2.</strong> Take a clear screenshot of the completed transaction.</div>
              <div><strong>3.</strong> Send the screenshot via WhatsApp or Email below.</div>
              <div><strong>4.</strong> Your plan is renewed within <strong>24 hours</strong>!</div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="wa-btn wa-btn-primary"
              >
                <IconWhatsApp size={16} /> Send screenshot on WhatsApp ({LUSTRE_CONTACT_WHATSAPP})
              </a>
              <a href={mailHref} className="wa-btn wa-btn-secondary">
                Send screenshot via Email ({LUSTRE_CONTACT_EMAIL})
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
