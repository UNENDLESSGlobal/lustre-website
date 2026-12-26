import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
} from '../../lib/downloadConfig'
import { IconArrowLeft, IconCopy, IconExternal, IconWhatsApp } from '../icons'

const UPI_ID = '9874855921@fam'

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
      'Built-in AI menu scanner & insights assistant',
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

function useSubscriptionPlans() {
  const [plans, setPlans] = useState(FALLBACK_PLANS)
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
  return plans
}

export default function PlansView() {
  const navigate = useNavigate()
  const { shop } = useWebApp()
  const plans = useSubscriptionPlans()

  const expired = isTrialExpired(shop)
  const daysLeft = trialDaysLeft(shop)
  const totalDays = planTotalDays(shop)
  const pct = Math.max(0, Math.min(100, Math.round((daysLeft / totalDays) * 100)))

  function selectPlan(plan) {
    if (plan.id === 'free') return
    navigate(`/app/plans/${encodeURIComponent(plan.id)}/pay`)
  }

  return (
    <div style={{ maxWidth: 1020, paddingBottom: 96 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
        <IconArrowLeft size={15} /> Back to Home
      </button>

      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Plans &amp; Renewal</h1>
          <div className="wa-page-subtitle">
            Select a plan to continue to payment · Renewed within 24 hours
          </div>
        </div>
      </div>

      {/* Current Plan Status */}
      {shop && (
        <div
          className={`wa-card ${expired ? 'wa-card-danger' : 'wa-card-emerald'}`}
          style={{ marginBottom: 22 }}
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
              Select Monthly or Yearly below to renew and bring your website, digital menu, and table QR codes back online.
            </div>
          )}
        </div>
      )}

      {/* 3-Column Plans: Free (left) | Monthly (center) | Yearly (right) */}
      <div className="wa-grid-3 wa-stagger">
        {plans.map((plan) => {
          const isMonthly = plan.id === 'monthly'
          const isFree = plan.id === 'free'
          const isCurrent = String(shop?.plan || 'free').toLowerCase() === plan.id
          const features = Array.isArray(plan.features) ? plan.features : []
          return (
            <div
              key={plan.id}
              className={`wa-plan-card ${isMonthly ? 'is-featured' : ''}`}
              onClick={() => selectPlan(plan)}
              role={isFree ? undefined : 'button'}
              tabIndex={isFree ? undefined : 0}
              onKeyDown={(e) => {
                if (!isFree && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  selectPlan(plan)
                }
              }}
              style={isFree ? { cursor: 'default' } : undefined}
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

              {isFree ? (
                <button type="button" className="wa-btn wa-btn-secondary wa-btn-full" disabled>
                  {isCurrent ? 'Current plan' : 'Included at signup'}
                </button>
              ) : (
                <button
                  type="button"
                  className={`wa-btn wa-btn-full ${isMonthly ? 'wa-btn-primary' : 'wa-btn-tonal'}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    selectPlan(plan)
                  }}
                >
                  Select {plan.name} →
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PlanPaymentView() {
  const { planId } = useParams()
  const navigate = useNavigate()
  const { shop, showToast } = useWebApp()
  const plans = useSubscriptionPlans()

  const plan = plans.find((p) => p.id === planId && p.id !== 'free') || plans.find((p) => p.id === 'monthly') || plans[0]
  const handle = getShopHandle(shop)

  // Direct UPI deep-link — omits `am` so user enters the amount cleanly in their UPI app
  const upiNote = `Lustre ${plan.name} - ${shop?.name || handle}`.slice(0, 50)
  const upiHref = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent('Lustre')}&cu=INR&tn=${encodeURIComponent(upiNote)}`

  const waMessage = `Hi Lustre! I just paid ₹${plan.price_inr} for the ${plan.name} for my shop "${shop?.name || ''}" (@${handle}) via UPI. Attaching the transaction screenshot here to activate/renew.`
  const waHref = buildWaUri('+919831541520', waMessage)

  const mailSubject = encodeURIComponent(`Lustre Plan Payment — ${plan.name} — ${shop?.name || ''}`)
  const mailBody = encodeURIComponent(
    `Hi Lustre team,\n\nI have completed the UPI payment of ₹${plan.price_inr} for the ${plan.name}.\nShop: ${shop?.name || ''}\nLink: connectlustre.pages.dev/${handle}\n\nPlease find my transaction screenshot attached.\n\nThank you!`,
  )
  const mailHref = `mailto:${LUSTRE_CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`

  function copyUpiId() {
    navigator.clipboard?.writeText(UPI_ID)
    showToast('UPI ID copied!', 'success')
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app/plans')}>
        <IconArrowLeft size={15} /> Back to plans
      </button>

      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Pay with UPI</h1>
          <div className="wa-page-subtitle">
            {plan.name} · <strong>₹{Number(plan.price_inr || 0).toLocaleString('en-IN')}</strong> for{' '}
            {plan.duration_days === 365 ? '1 year (365 days)' : `${plan.duration_days} days`}
          </div>
        </div>
        <span className="wa-badge wa-badge-gold" style={{ padding: '7px 14px', fontSize: 12.5 }}>
          Renewed within 24 hours
        </span>
      </div>

      <div className="wa-card" style={{ display: 'grid', gap: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center', justifyContent: 'center' }}>
          {/* Branded UPI QR code with circular Lustre logo */}
          <div
            style={{
              width: 268,
              borderRadius: 26,
              border: '1.5px solid var(--w-border)',
              background: '#fff',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
              boxShadow: '0 8px 24px rgba(20, 32, 30, 0.08)',
            }}
          >
            <img
              src="/images/upi-qr.png"
              alt="Pay with UPI QR Code"
              style={{ width: 228, height: 228, objectFit: 'contain', borderRadius: 16, display: 'block' }}
            />
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#14201e' }}>
              Scan to pay with any UPI app
            </span>
          </div>

          <div style={{ flex: '1 1 300px', display: 'grid', gap: 14 }}>
            {/* Direct UPI ID & Pay button */}
            <div
              style={{
                background: 'var(--w-emerald-soft)',
                borderRadius: 22,
                padding: '16px 18px',
                display: 'grid',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--w-emerald-dark)' }}>
                UPI ID
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 18, color: 'var(--w-ink)', letterSpacing: '0.01em' }}>
                  {UPI_ID}
                </strong>
                <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={copyUpiId}>
                  <IconCopy size={13} /> Copy
                </button>
              </div>
              <div style={{ fontSize: 13, color: 'var(--w-emerald-dark)' }}>
                Amount to enter: <strong>₹{Number(plan.price_inr || 0).toLocaleString('en-IN')}</strong>
              </div>
              <a href={upiHref} className="wa-btn wa-btn-primary wa-btn-full">
                Pay with UPI app <IconExternal size={14} />
              </a>
            </div>

            {/* Steps */}
            <div
              style={{
                background: 'var(--w-surface-alt)',
                borderRadius: 22,
                padding: '14px 18px',
                fontSize: 13.5,
                display: 'grid',
                gap: 6,
              }}
            >
              <div><strong>1.</strong> Scan the QR code or tap <strong>Pay with UPI app</strong> and enter <strong>₹{plan.price_inr}</strong>.</div>
              <div><strong>2.</strong> Take a clear screenshot of the completed transaction.</div>
              <div><strong>3.</strong> Send the screenshot via WhatsApp or Email below.</div>
              <div><strong>4.</strong> Your plan will be renewed within <strong>24 hours</strong>.</div>
            </div>

            {/* Send screenshot buttons */}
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
