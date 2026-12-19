import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LandingNavbar, { LustreBrandMark } from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import DownloadModal from '../components/DownloadModal'
import {
  CounterAndDriveMockup,
  LoyaltyStudioMockup,
  WebsiteBuilderMockup,
} from '../components/FeatureMockups'
import { LUSTRE_RELEASE } from '../lib/downloadConfig'
import { createSmoothScrollEngine } from '../lib/smoothScroll'
import '../styles/landing.css'

function Reveal({ children, className = '', delayMs = 0 }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.getBoundingClientRect().top <= window.innerHeight * 1.15
    ) {
      setVisible(true)
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`l-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  )
}

function CountUpNumber({ target, decimals = 0, suffix = '' }) {
  const ref = useRef(null)
  const [val, setVal] = useState(0)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target)
      setStarted(true)
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !started) {
          setStarted(true)
          io.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [started, target])

  useEffect(() => {
    if (!started) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target)
      return undefined
    }
    let rafId = 0
    const duration = 1100
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setVal(target * eased)
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        setVal(target)
      }
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [started, target])

  const formatted = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString()

  return (
    <span ref={ref} className="l-stat-num">
      {formatted}
      {suffix}
    </span>
  )
}

const BUSINESS_TEMPLATES = [
  {
    id: 'restaurant',
    label: 'Restaurant',
    headline: 'Category menus, veg tags, table QR & WhatsApp cart.',
    sections: 'Hero · Menu Preview · Today’s Specials · Table Order',
  },
  {
    id: 'cafe',
    label: 'Café',
    headline: 'Warm coffeehouse look with stamp cards & drink of the day.',
    sections: 'Stamp Card · Coffee & Bites · Workspace Info · Reviews',
  },
  {
    id: 'salon',
    label: 'Salon & Spa',
    headline: 'Services with duration, stylist bios, & before/after slider.',
    sections: 'Services · Stylists · Packages · Booking Request',
  },
  {
    id: 'gym',
    label: 'Gym',
    headline: 'Dark athletic hero, class timetable & monthly/annual plans.',
    sections: 'Membership Tiers · Timetable · Trainers · Free Trial',
  },
  {
    id: 'grocery',
    label: 'Grocery',
    headline: 'Quick-qty WhatsApp basket, delivery slots & weekly PDF flyers.',
    sections: 'Product Grid · Weekly Offers · Delivery Area · FSSAI',
  },
  {
    id: 'clothing',
    label: 'Clothing',
    headline: 'Editorial lookbook, new arrivals & inch/cm size guide.',
    sections: 'Lookbook · New Arrivals · Size Guide · WhatsApp Enquire',
  },
  {
    id: 'repair',
    label: 'Repair Shop',
    headline: 'Device brands, warranty promise & issue quote intake form.',
    sections: 'Indicative Prices · Brands · Quote Form · Direct Call',
  },
  {
    id: 'tuition',
    label: 'Tuition',
    headline: 'Course batches, faculty credentials & demo-class booking.',
    sections: 'Courses & Batches · Faculty · Study PDFs · Demo Class',
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy',
    headline: 'Drug licence block, pharmacist details & OTC WhatsApp refill.',
    sections: 'Compliance Block · General OTC · Hours · Home Delivery',
  },
]

const TESTIMONIALS_COL_1 = [
  {
    quote:
      '“We switched from PDF menus on WhatsApp to a live Lustre cafe site. Table orders doubled in two weeks and our regulars love the 8-stamp coffee card.”',
    name: 'Aarav Sen',
    role: 'Founder, Roast & Ember Café',
    initials: 'AS',
    bg: 'linear-gradient(135deg, #1b3b66, #0f172a)',
  },
  {
    quote:
      '“Editing a dish price or hiding an out-of-stock item takes 5 seconds on my Android phone. No developer, no waiting.”',
    name: 'Farhan Qureshi',
    role: 'Owner, Spice Courtyard',
    initials: 'FQ',
    bg: 'linear-gradient(135deg, #3b2d1f, #111827)',
  },
  {
    quote:
      '“Having all our beauty packages with duration and a direct WhatsApp booking button saved my reception desk hours every day.”',
    name: 'Neha Kulkarni',
    role: 'Director, Velvet Bloom Salon',
    initials: 'NK',
    bg: 'linear-gradient(135deg, #422239, #0f172a)',
  },
]

const TESTIMONIALS_COL_2 = [
  {
    quote:
      '“The Loyalty Studio cost guard stopped us from accidentally over-discounting. We run points plus birthday treats with full clarity.”',
    name: 'Rohan Verma',
    role: 'Co-founder, IronPulse Fitness',
    initials: 'RV',
    bg: 'linear-gradient(135deg, #16362b, #0f172a)',
  },
  {
    quote:
      '“I love that our lookbook photos stay in our own Google Drive. If we ever export or switch tools, we never lose our originals.”',
    name: 'Meera Nair',
    role: 'Owner, Loom & Thread Boutique',
    initials: 'MN',
    bg: 'linear-gradient(135deg, #2b2747, #0f172a)',
  },
  {
    quote:
      '“When we updated our username, our old printed standees kept redirecting customers for 90 days automatically. Huge relief.”',
    name: 'Vikram Tiwari',
    role: 'Owner, CarePlus Pharmacy',
    initials: 'VT',
    bg: 'linear-gradient(135deg, #173a42, #0f172a)',
  },
]

const TESTIMONIALS_COL_3 = [
  {
    quote:
      '“Parents check batch timings and download our syllabus PDF right from uselustre.pages.dev without messaging us ten times at night.”',
    name: 'Ananya Chatterjee',
    role: 'Principal, BrightPath Academy',
    initials: 'AC',
    bg: 'linear-gradient(135deg, #3d2c1e, #0f172a)',
  },
  {
    quote:
      '“Hindi and Bengali toggles on our shop page meant even neighbourhood customers unfamiliar with English browsed our grocery list effortlessly.”',
    name: 'Subhajit Das',
    role: 'Owner, FreshBasket Kirana',
    initials: 'SD',
    bg: 'linear-gradient(135deg, #1a3554, #0f172a)',
  },
  {
    quote:
      '“Counter Mode lets my staff award points in two taps and redeem rewards only with our staff PIN. Zero confusion at billing.”',
    name: 'Karan Malhotra',
    role: 'Manager, QuickFix Mobile Lab',
    initials: 'KM',
    bg: 'linear-gradient(135deg, #2a2f3d, #0f172a)',
  },
]

const ALL_TESTIMONIALS = [
  ...TESTIMONIALS_COL_1,
  ...TESTIMONIALS_COL_2,
  ...TESTIMONIALS_COL_3,
]

const FAQS = [
  {
    q: 'Do my customers need to download an app?',
    a: 'No. Your customers simply scan your QR code or visit uselustre.pages.dev/<username> in any mobile browser to view menus, send WhatsApp orders, submit enquiries, or check their loyalty card.',
  },
  {
    q: 'How does Google Drive storage work? Can Lustre see my other files?',
    a: 'Lustre requests only the restricted drive.file scope. It creates one "Lustre - <Shop name>" folder and can only view or manage files created with Lustre—never your personal Drive folders. Tokens stay on your device.',
  },
  {
    q: 'What happens if I change my shop @username later?',
    a: 'Changing your username creates an automatic 90-day 301 redirect alias from your previous link so existing printed QR stands and shared URLs keep working seamlessly.',
  },
  {
    q: 'Which business types have built-in website templates?',
    a: 'Lustre includes nine purpose-built templates—Restaurant, Café, Salon & Spa, Gym, Grocery & Kirana, Clothing Boutique, Repair Shop, Tuition & Coaching, and Pharmacy—plus a custom Other template.',
  },
  {
    q: 'Can I preview edits safely before customers see them?',
    a: 'Yes. Every edit stays in a private Draft inside the Lustre Android app until you tap Publish, and up to 10 previous published versions are kept for instant one-tap rollback.',
  },
  {
    q: 'Is my business and customer data private and deletable?',
    a: 'Yes. Supabase Row-Level Security isolates every shop account. You can disconnect Google Drive anytime or permanently remove your account and shop data in Settings → Delete my account and data.',
  },
]

export default function Home() {
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [activeWorkflowTab, setActiveWorkflowTab] = useState('website')
  const [selectedBiz, setSelectedBiz] = useState(BUSINESS_TEMPLATES[0])
  const [yearlyBilling, setYearlyBilling] = useState(false)
  const [openFaqIndices, setOpenFaqIndices] = useState(() => new Set([0]))
  const [mobileTestimonialIdx, setMobileTestimonialIdx] = useState(0)
  const [marqueePaused, setMarqueePaused] = useState(false)
  const [tabPill, setTabPill] = useState({ left: 6, width: 0 })
  const smoothScrollRef = useRef(null)
  const tabsWrapRef = useRef(null)
  const tabBtnRefs = useRef({})

  useEffect(() => {
    const engine = createSmoothScrollEngine()
    smoothScrollRef.current = engine

    const onAnchorClick = (e) => {
      const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null
      if (!a) return
      const hash = a.getAttribute('href')
      if (!hash || hash.length < 2) return
      const target = document.getElementById(hash.slice(1))
      if (!target) return
      e.preventDefault()
      const rect = target.getBoundingClientRect()
      const destY = window.scrollY + rect.top - 56
      engine.scrollTo(destY)
    }

    document.addEventListener('click', onAnchorClick)
    return () => {
      document.removeEventListener('click', onAnchorClick)
      engine.destroy()
      smoothScrollRef.current = null
    }
  }, [])

  useEffect(() => {
    const measurePill = () => {
      const btn = tabBtnRefs.current[activeWorkflowTab]
      if (!btn) return
      setTabPill({ left: btn.offsetLeft, width: btn.offsetWidth })
    }
    measurePill()
    window.addEventListener('resize', measurePill)
    return () => window.removeEventListener('resize', measurePill)
  }, [activeWorkflowTab])

  const handleCardPointerMove = (e) => {
    const card =
      e.target instanceof Element
        ? e.target.closest('.l-stat-card, .l-shift-card, .l-feature-cell, .l-price-card')
        : null
    if (!card) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    card.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const toggleFaq = (idx) => {
    setOpenFaqIndices((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const jumpToFeatureCard = (tabId) => {
    setActiveWorkflowTab(tabId)
    const el = document.getElementById(`feature-card-${tabId}`)
    if (el && smoothScrollRef.current) {
      const rect = el.getBoundingClientRect()
      const centerOffset = Math.max(88, (window.innerHeight - rect.height) * 0.45)
      smoothScrollRef.current.scrollTo(window.scrollY + rect.top - centerOffset)
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <div className="lustre-landing-shell" onPointerMove={handleCardPointerMove}>
      <div className="l-scroll-progress-bar" aria-hidden="true" />
      <LandingNavbar onOpenDownload={() => setDownloadOpen(true)} />

      {/* 1. HERO STAGE (Sticky Parallax + Rising Solid Curtain Cover) */}
      <div className="l-hero-stage">
        <section id="hero" className="l-hero">
        <img
          src="/images/hero-atmosphere.jpg"
          alt=""
          className="l-hero-bg"
          fetchPriority="high"
        />
        <div className="l-hero-vignette" aria-hidden="true" />

        <div className="l-hero-content">
          <h1 className="l-h1">
            Your shop, online.
            <br />
            Customers coming back.
          </h1>
          <p className="l-hero-sub">
            An all-in-one Android app for local businesses to build mobile websites, QR menus, and
            loyalty rewards in minutes.
          </p>
          <div className="l-hero-ctas">
            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              className="l-btn l-btn-primary"
            >
              <span className="l-btn-roll">
                <span>Download for Android</span>
                <span aria-hidden="true">Download APK v{LUSTRE_RELEASE.version}</span>
              </span>
            </button>
            <a href="#features" className="l-btn l-btn-outline">
              <span className="l-btn-roll">
                <span>Explore features</span>
                <span aria-hidden="true">Explore features</span>
              </span>
            </a>
          </div>
          <div className="l-hero-meta">
            <span>{LUSTRE_RELEASE.minAndroid}</span>
            <span>·</span>
            <span>Release v{LUSTRE_RELEASE.version}</span>
            <span>·</span>
            <span>9 Business Templates</span>
            <span>·</span>
            <span>Free Starter Tier</span>
          </div>
        </div>

        <a href="#benefits" className="l-scroll-cue">
          <span>Scroll to discover</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            className="l-scroll-chevron"
            aria-hidden="true"
          >
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
        <div className="l-hero-rising-curtain" aria-hidden="true" />
        </section>
      </div>

      {/* RISING COLOR CURTAIN SHEET OVER HERO */}
      <div className="l-curtain-surface">
      {/* 2. BENEFITS / ANIMATED STATS */}
      <section id="benefits" className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Why It Matters
            </span>
            <h2 className="l-h2">
              The way local shops grow is changing.
              <span className="l-h2-muted">Most are still offline.</span>
            </h2>
          </Reveal>

          <div className="l-stats-grid">
            <Reveal delayMs={0}>
              <div className="l-stat-card">
                <CountUpNumber target={78} suffix="%" />
                <p className="l-stat-desc">
                  Of local diners and shoppers check menus, timings, or services on mobile first.{' '}
                  <strong>Lustre puts your shop online instantly.</strong>
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={90}>
              <div className="l-stat-card l-stat-card-offset">
                <CountUpNumber target={3.4} decimals={1} suffix="x" />
                <p className="l-stat-desc">
                  More repeat visits when cafés, salons, and retail shops pair a clean QR storefront
                  with <strong>stamp cards and points rewards.</strong>
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={180}>
              <div className="l-stat-card">
                <CountUpNumber target={9} suffix="+" />
                <p className="l-stat-desc">
                  Purpose-built industry layouts—from restaurants and gyms to tuition centres and
                  pharmacies—<strong>ready directly from your phone.</strong>
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. WHAT LUSTRE DOES (THREE SHIFTS) */}
      <section className="l-section" style={{ paddingTop: 40 }}>
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> What Lustre Does
            </span>
            <h2 className="l-h2">
              Three shifts that change
              <span className="l-h2-muted">how your business runs.</span>
            </h2>
          </Reveal>

          <div className="l-shifts-grid">
            <Reveal delayMs={0}>
              <div className="l-shift-card">
                <span className="l-icon-badge" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 6h16M4 12h10M4 18h7"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="l-card-title">Claim your @username</h3>
                  <p className="l-card-body">
                    Publish <code>uselustre.pages.dev/yourshop</code> with category menus, prices in
                    INR, opening hours, and WhatsApp buttons in under 5 minutes.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={90}>
              <div className="l-shift-card">
                <span className="l-icon-badge" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 3l2.6 5.3 5.9.8-4.2 4.1 1 5.8L12 16.3 6.7 19l1-5.8L3.5 9.1l5.9-.8L12 3z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="l-card-title">Turn walk-ins into regulars</h3>
                  <p className="l-card-body">
                    Combine stamp cards, points, VIP tiers, cashback wallets, and birthday rewards—all
                    verified with Counter Mode &amp; staff PINs.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={180}>
              <div className="l-shift-card">
                <span className="l-icon-badge" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 16l4-7h8l4 7M8 9l4 7 4-7"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="l-card-title">Keep your media in Drive</h3>
                  <p className="l-card-body">
                    Connect Google Drive using restricted <code>drive.file</code> access so photos,
                    videos, and menu PDFs remain 100% yours.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. STICKY SPLIT SHOWCASE + INTERACTIVE TABS */}
      <section id="features" className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head" style={{ marginBottom: 24 }}>
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Built For Every Workflow
            </span>
            <h2 className="l-h2">
              One Android app that handles
              <span className="l-h2-muted">everything your shop needs.</span>
            </h2>

            <div
              ref={tabsWrapRef}
              className="l-feature-tabs"
              role="tablist"
              aria-label="Core Lustre modules"
            >
              {tabPill.width > 0 && (
                <span
                  aria-hidden="true"
                  className="l-sliding-pill"
                  style={{
                    width: `${tabPill.width}px`,
                    transform: `translate3d(${tabPill.left}px, 0, 0)`,
                  }}
                />
              )}
              {[
                { id: 'website', label: 'Website & QR Menus' },
                { id: 'loyalty', label: 'Loyalty Studio' },
                { id: 'counter', label: 'Counter & Drive Media' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  ref={(node) => {
                    if (node) tabBtnRefs.current[tab.id] = node
                  }}
                  type="button"
                  role="tab"
                  aria-selected={activeWorkflowTab === tab.id}
                  className={`l-feature-tab ${activeWorkflowTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => jumpToFeatureCard(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </Reveal>

          <div className="l-sticky-stack">
            <article
              id="feature-card-website"
              className={`l-sticky-card ${activeWorkflowTab === 'website' ? 'is-highlighted' : ''}`}
            >
              <WebsiteBuilderMockup />
              <div className="l-sticky-copy">
                <span className="l-eyebrow">
                  <span className="l-eyebrow-plus">01</span> Storefront Engine
                </span>
                <h3 className="l-h3">Your shop website, updated in seconds</h3>
                <p className="l-card-body" style={{ marginBottom: 22 }}>
                  Reorder sections, toggle items in stock, preview changes across mobile and desktop
                  frames, and publish with WhatsApp link previews built in.
                </p>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="l-btn l-btn-primary"
                >
                  Download App
                </button>
              </div>
            </article>

            <article
              id="feature-card-loyalty"
              className={`l-sticky-card ${activeWorkflowTab === 'loyalty' ? 'is-highlighted' : ''}`}
            >
              <LoyaltyStudioMockup />
              <div className="l-sticky-copy">
                <span className="l-eyebrow">
                  <span className="l-eyebrow-plus">02</span> Loyalty &amp; Rewards Studio
                </span>
                <h3 className="l-h3">From coffee stamps to VIP tiers</h3>
                <p className="l-card-body" style={{ marginBottom: 22 }}>
                  Build 10 composable reward modules visually with a live Cost Guard, reward
                  simulator, and zero-download digital customer cards at <code>/rewards</code>.
                </p>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="l-btn l-btn-primary"
                >
                  Download App
                </button>
              </div>
            </article>

            <article
              id="feature-card-counter"
              className={`l-sticky-card ${activeWorkflowTab === 'counter' ? 'is-highlighted' : ''}`}
            >
              <CounterAndDriveMockup />
              <div className="l-sticky-copy">
                <span className="l-eyebrow">
                  <span className="l-eyebrow-plus">03</span> Counter &amp; Drive Library
                </span>
                <h3 className="l-h3">Fast at the billing counter. Safe in your Drive.</h3>
                <p className="l-card-body" style={{ marginBottom: 22 }}>
                  Scan customer QRs at billing, enforce staff PIN redemptions with 10-minute undo,
                  and stream compressed images cleanly from your own Google Drive via{' '}
                  <code>/media</code>.
                </p>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="l-btn l-btn-primary"
                >
                  Download App
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 5. BUILT FOR BUSINESSES HORIZON BANNER + 6 FEATURES */}
      <section className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Built For Shops
            </span>
            <h2 className="l-h2">
              One platform,
              <span className="l-h2-muted">nine tailored templates.</span>
            </h2>
          </Reveal>

          <Reveal>
            <div className="l-horizon-banner">
              <div className="l-horizon-left">
                <div>
                  <h3 className="l-h3" style={{ marginBottom: 10 }}>
                    Your whole storefront. In one app.
                  </h3>
                  <p className="l-card-body" style={{ maxWidth: 460 }}>
                    Select your business category to preview what Lustre configures automatically:
                  </p>
                </div>

                <div className="l-type-pills" role="group" aria-label="Business type templates">
                  {BUSINESS_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`l-type-pill ${selectedBiz.id === tpl.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedBiz(tpl)}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.09)',
                  }}
                >
                  <div style={{ fontSize: 14, color: '#fff', fontWeight: 500 }}>
                    {selectedBiz.label}: {selectedBiz.headline}
                  </div>
                  <div style={{ fontSize: 12, color: '#99a0b0', marginTop: 4 }}>
                    Default sections: {selectedBiz.sections}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setDownloadOpen(true)}
                    className="l-btn l-btn-primary"
                  >
                    Download Lustre Free
                  </button>
                </div>
              </div>

              <div className="l-horizon-right" aria-hidden="true">
                <img src="/images/shop-horizon.jpg" alt="" loading="lazy" />
              </div>
            </div>
          </Reveal>

          <div className="l-features-grid">
            {[
              {
                title: 'Custom @username URLs',
                desc: 'Share uselustre.pages.dev/yourname everywhere—with automatic 90-day redirects if you rename later.',
              },
              {
                title: 'English, हिन्दी & বাংলা',
                desc: 'Switch languages across the owner app and customer storefront UI with localized formatting.',
              },
              {
                title: 'WhatsApp carts & quotes',
                desc: 'Customers pick items, batch slots, or repairs and send a pre-filled WhatsApp order in one tap.',
              },
              {
                title: 'Print posters & QR stands',
                desc: 'Export print-ready QR posters in-app or pair with ₹199 laser-cut Lustre 6 mm QR stands.',
              },
              {
                title: 'Moderated reviews & SEO',
                desc: 'Approve ratings before they go live, link Google Reviews, and ship clean JSON-LD schema automatically.',
              },
              {
                title: 'Draft, publish & rollback',
                desc: 'Keep edits safely in draft while customers browse live pages, with 10-version instant rollback.',
              },
            ].map((feat, idx) => (
              <Reveal key={feat.title} delayMs={idx * 45}>
                <div className="l-feature-cell">
                  <h4 className="l-card-title" style={{ fontSize: 17 }}>
                    {feat.title}
                  </h4>
                  <p className="l-card-body" style={{ fontSize: 14 }}>
                    {feat.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. COMPARISON */}
      <section className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Why Lustre
            </span>
            <h2 className="l-h2">
              Everything else falls short.
              <span className="l-h2-muted">Here’s why owners choose us.</span>
            </h2>
          </Reveal>

          <Reveal>
            <div className="l-compare-wrap">
              <div className="l-compare-col">
                <h3 className="l-card-title" style={{ fontSize: 21 }}>
                  Other Tools
                </h3>
                <ul className="l-compare-list">
                  {[
                    'Separate apps for QR menus, forms, and loyalty cards',
                    'Generic link-in-bio pages that all look the same',
                    'Per-order marketplace commissions & forced ad fees',
                    'Shop photos locked inside vendor cloud buckets',
                    'English-only tools requiring a laptop to maintain',
                    'No redirect protection if your shop handle changes',
                  ].map((item) => (
                    <li key={item}>
                      <span style={{ color: '#6b7280', fontWeight: 600 }}>×</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="l-compare-col l-compare-col-lustre">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <LustreBrandMark size={20} />
                  <h3 className="l-card-title" style={{ fontSize: 21, margin: 0 }}>
                    Lustre
                  </h3>
                </div>
                <ul className="l-compare-list">
                  {[
                    'Website, QR menu, reviews inbox, and loyalty in one app',
                    '9 distinct agency-grade templates customized for your shop',
                    '₹0 marketplace commissions on WhatsApp & counter orders',
                    'Media stays in your own Google Drive via drive.file access',
                    'English, हिन्दी, and বাংলা built natively for Android & Web',
                    'Automatic 90-day 301 redirect aliases & draft rollback',
                  ].map((item) => (
                    <li key={item}>
                      <span style={{ color: '#4de3ac', fontWeight: 700 }}>✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. TESTIMONIALS VERTICAL MARQUEE & SLIDER */}
      <section className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Real Businesses
            </span>
            <h2 className="l-h2">
              Shop owners who
              <span className="l-h2-muted">never looked back.</span>
            </h2>
          </Reveal>

          <div className={`l-marquee-viewport ${marqueePaused ? 'is-paused' : ''}`}>
            {/* Mobile single-card interactive slider */}
            <div className="l-mobile-single-quote">
              {(() => {
                const current = ALL_TESTIMONIALS[mobileTestimonialIdx]
                return (
                  <div className="l-quote-card">
                    <p className="l-quote-text">{current.quote}</p>
                    <div className="l-quote-author">
                      <span className="l-avatar-badge" style={{ background: current.bg }}>
                        {current.initials}
                      </span>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 500, color: '#fff' }}>
                          {current.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#99a0b0' }}>{current.role}</div>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            <div className="l-marquee-cols">
              {[TESTIMONIALS_COL_1, TESTIMONIALS_COL_2, TESTIMONIALS_COL_3].map((col, colIdx) => {
                const hideTablet = colIdx === 2 ? 'l-marquee-col-hide-tablet' : ''
                return (
                  <div key={colIdx} className={hideTablet}>
                    <div
                      className={`l-marquee-track ${colIdx === 1 ? 'l-marquee-track-slow' : ''}`}
                    >
                      {[...col, ...col].map((t, i) => (
                        <div key={`${t.name}-${i}`} className="l-quote-card">
                          <p className="l-quote-text">{t.quote}</p>
                          <div className="l-quote-author">
                            <span className="l-avatar-badge" style={{ background: t.bg }}>
                              {t.initials}
                            </span>
                            <div>
                              <div style={{ fontSize: 13.5, fontWeight: 500, color: '#fff' }}>
                                {t.name}
                              </div>
                              <div style={{ fontSize: 12, color: '#99a0b0' }}>{t.role}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="l-mobile-slider-controls">
            <button
              type="button"
              className="l-btn l-btn-outline"
              style={{ minHeight: 38, padding: '0 14px' }}
              onClick={() =>
                setMobileTestimonialIdx(
                  (i) => (i - 1 + ALL_TESTIMONIALS.length) % ALL_TESTIMONIALS.length,
                )
              }
            >
              Prev
            </button>
            <span style={{ fontSize: 13, color: '#99a0b0' }}>
              {mobileTestimonialIdx + 1} / {ALL_TESTIMONIALS.length}
            </span>
            <button
              type="button"
              className="l-btn l-btn-outline"
              style={{ minHeight: 38, padding: '0 14px' }}
              onClick={() =>
                setMobileTestimonialIdx((i) => (i + 1) % ALL_TESTIMONIALS.length)
              }
            >
              Next
            </button>
          </div>
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button
              type="button"
              className="l-type-pill"
              onClick={() => setMarqueePaused((p) => !p)}
            >
              {marqueePaused ? 'Resume wall scroll' : 'Pause wall scroll'}
            </button>
          </div>
        </div>
      </section>

      {/* 8. PRICING WITH MONTHLY / YEARLY TOGGLE */}
      <section id="pricing" className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head" style={{ marginBottom: 16 }}>
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Pricing
            </span>
            <h2 className="l-h2">
              Start free,
              <span className="l-h2-muted">scale when ready.</span>
            </h2>

            <div className="l-billing-toggle">
              <span style={{ color: !yearlyBilling ? '#fff' : '#99a0b0', fontWeight: 500 }}>
                Monthly
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={yearlyBilling}
                aria-label="Toggle yearly billing"
                className={`l-switch ${yearlyBilling ? 'is-yearly' : ''}`}
                onClick={() => setYearlyBilling((y) => !y)}
              >
                <span className="l-switch-thumb" />
              </button>
              <span style={{ color: yearlyBilling ? '#fff' : '#99a0b0', fontWeight: 500 }}>
                Yearly
              </span>
              <span className="l-discount-badge">20% OFF</span>
            </div>
          </Reveal>

          <div className="l-pricing-grid">
            <Reveal delayMs={0}>
              <div className="l-price-card">
                <div>
                  <div style={{ fontSize: 18, fontWeight: 500 }}>Starter</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
                    <span className="l-price-value">₹0</span>
                    <span style={{ fontSize: 13, color: '#99a0b0' }}>shop / forever</span>
                  </div>
                  <p className="l-card-body" style={{ marginTop: 10, fontSize: 14 }}>
                    Everything a single business needs to launch online and reward customers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="l-btn l-btn-outline"
                  style={{ width: '100%' }}
                >
                  Download Free
                </button>
                <ul className="l-price-list">
                  {[
                    'Custom uselustre.pages.dev/@name',
                    '9 business website templates',
                    'Unlimited menu or service items',
                    'Stamp cards or points loyalty',
                    'Google Drive media (drive.file)',
                  ].map((item) => (
                    <li key={item}>
                      <span>✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delayMs={40}>
              <div className="l-price-card is-popular">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 18, fontWeight: 500 }}>Growth</span>
                    <span className="l-discount-badge">POPULAR</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
                    <span
                      key={yearlyBilling ? 'growth-y' : 'growth-m'}
                      className="l-price-value"
                    >
                      ₹{yearlyBilling ? '399' : '499'}
                    </span>
                    <span style={{ fontSize: 13, color: '#99a0b0' }}>/ month</span>
                  </div>
                  <p className="l-card-body" style={{ marginTop: 10, fontSize: 14 }}>
                    For active stores maximizing repeat footfall with the full Loyalty Studio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="l-btn l-btn-primary"
                  style={{ width: '100%' }}
                >
                  Get Started in App
                </button>
                <ul className="l-price-list">
                  {[
                    'Everything in Starter',
                    'Full 10-module Loyalty Studio',
                    'VIP tiers, cashback & passes',
                    '10-version site history & rollback',
                    'Enquiries inbox & review approvals',
                  ].map((item) => (
                    <li key={item}>
                      <span>✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delayMs={80}>
              <div className="l-price-card">
                <div>
                  <div style={{ fontSize: 18, fontWeight: 500 }}>Multi-Branch &amp; Stands</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
                    <span
                      key={yearlyBilling ? 'multi-y' : 'multi-m'}
                      className="l-price-value"
                    >
                      ₹{yearlyBilling ? '799' : '999'}
                    </span>
                    <span style={{ fontSize: 13, color: '#99a0b0' }}>/ month</span>
                  </div>
                  <p className="l-card-body" style={{ marginTop: 10, fontSize: 14 }}>
                    For growing chains pairing staff Counter Mode with physical QR standees.
                  </p>
                </div>
                <Link to="/products" className="l-btn l-btn-outline" style={{ width: '100%' }}>
                  Explore QR Stands &amp; Plans
                </Link>
                <ul className="l-price-list">
                  {[
                    'Everything in Growth',
                    'Staff Counter PINs & audit log',
                    'Includes 2 custom 6 mm QR stands',
                    '90-day username redirect history',
                    'Priority onboarding support',
                  ].map((item) => (
                    <li key={item}>
                      <span>✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <div className="l-trust-strip">
            <span style={{ fontSize: 13.5, color: '#99a0b0' }}>
              Designed for independent businesses across every street corner
            </span>
            <div className="l-trust-items">
              <span>Restaurants</span>
              <span>Cafés</span>
              <span>Salons &amp; Spas</span>
              <span>Fitness Studios</span>
              <span>Pharmacies</span>
              <span>Coaching Centres</span>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section id="faq" className="l-section">
        <div className="l-container">
          <Reveal className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> FAQ
            </span>
            <h2 className="l-h2">
              You have questions.
              <span className="l-h2-muted">We have answers.</span>
            </h2>
          </Reveal>

          <div className="l-faq-grid">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndices.has(idx)
              return (
                <div key={item.q} className="l-faq-card">
                  <button
                    type="button"
                    className="l-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span>{item.q}</span>
                    <span className={`l-faq-icon ${isOpen ? 'is-open' : ''}`} aria-hidden="true">
                      +
                    </span>
                  </button>
                  <div className={`l-faq-collapse ${isOpen ? 'is-open' : ''}`}>
                    <div className="l-faq-collapse-inner">
                      <div className="l-faq-answer">{item.a}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 10. BOTTOM CTA BANNER */}
      <section className="l-section" style={{ paddingTop: 24 }}>
        <div className="l-container">
          <Reveal>
            <div className="l-cta-banner">
              <img
                src="/images/hero-atmosphere.jpg"
                alt=""
                loading="lazy"
                className="l-cta-bg"
              />
              <div className="l-cta-overlay" aria-hidden="true" />
              <div className="l-cta-inner">
                <h2 className="l-h2">
                  Your shop doesn’t slow down.
                  <span className="l-h2-muted">Neither does Lustre.</span>
                </h2>
                <p className="l-lead" style={{ marginTop: 14, marginBottom: 28 }}>
                  From your first QR menu to multi-tier customer loyalty—download the Android app (v
                  {LUSTRE_RELEASE.version}) and go live in minutes.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  <button
                    type="button"
                    onClick={() => setDownloadOpen(true)}
                    className="l-btn l-btn-primary"
                  >
                    <span className="l-btn-roll">
                      <span>Download for Android</span>
                      <span aria-hidden="true">Get APK v{LUSTRE_RELEASE.version}</span>
                    </span>
                  </button>
                  <Link to="/products" className="l-btn l-btn-outline">
                    Browse ₹199 QR Stands
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <LandingFooter onOpenDownload={() => setDownloadOpen(true)} />
      </div>
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  )
}
