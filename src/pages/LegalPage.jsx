import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../lib/downloadConfig'
import '../styles/landing.css'

const PRIVACY_TOC = [
  ['#p-scope', '1. Scope'],
  ['#p-roles', '2. Roles'],
  ['#p-data', '3. Data Collected'],
  ['#p-basis', '4. Lawful Basis'],
  ['#p-cookies', '5. Cookies & Storage'],
  ['#p-google', '6. Google & Drive'],
  ['#p-ai', '7. AI Features'],
  ['#p-subprocessors', '8. Subprocessors'],
  ['#p-transfers', '9. Cross-Border'],
  ['#p-children', '10. Minors'],
  ['#p-retention', '11. Retention'],
  ['#p-security', '12. Security & Breach'],
  ['#p-rights', '13. Your Rights'],
  ['#p-grievance', '14. Grievance'],
  ['#p-changes', '15. Changes'],
]

const TERMS_TOC = [
  ['#t-acceptance', '1. Acceptance'],
  ['#t-scope', '2. Service Scope'],
  ['#t-accounts', '3. Accounts & Handles'],
  ['#t-owner', '4. Owner Compliance'],
  ['#t-whatsapp', '5. WhatsApp & Anti-Spam'],
  ['#t-ai', '6. AI Disclaimers'],
  ['#t-billing', '7. Plans, UPI & Refunds'],
  ['#t-content', '8. Content & Drive'],
  ['#t-aup', '9. Acceptable Use'],
  ['#t-thirdparty', '10. Third Parties'],
  ['#t-ip', '11. IP Rights'],
  ['#t-warranty', '12. Warranties'],
  ['#t-liability', '13. Liability Cap'],
  ['#t-indemnity', '14. Indemnification'],
  ['#t-termination', '15. Termination'],
  ['#t-dpa', '16. Data Processing'],
  ['#t-law', '17. Governing Law'],
  ['#t-general', '18. General'],
  ['#t-grievance', '19. Grievance'],
]

export default function LegalPage({ doc = 'privacy' }) {
  const isPrivacy = doc === 'privacy'
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions'
  const toc = isPrivacy ? PRIVACY_TOC : TERMS_TOC

  useEffect(() => {
    const prevTitle = document.title
    document.title = `${title} — Lustre`
    const canonical = document.querySelector('link[rel="canonical"]')
    const prevHref = canonical?.getAttribute('href')
    canonical?.setAttribute(
      'href',
      `https://connectlustre.pages.dev/${isPrivacy ? 'privacy' : 'terms'}`,
    )
    return () => {
      document.title = prevTitle
      if (canonical && prevHref) canonical.setAttribute('href', prevHref)
    }
  }, [isPrivacy, title])

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <div
            style={{
              maxWidth: 820,
              margin: '0 auto 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <Link
              to="/"
              style={{
                color: '#99a0b0',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              ← Back to Lustre
            </Link>
            <div style={{ display: 'flex', gap: 16, fontSize: 13.5 }}>
              <Link
                to="/privacy"
                style={{
                  color: isPrivacy ? '#fff' : '#99a0b0',
                  textDecoration: isPrivacy ? 'underline' : 'none',
                  fontWeight: isPrivacy ? 600 : 400,
                }}
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                style={{
                  color: !isPrivacy ? '#fff' : '#99a0b0',
                  textDecoration: !isPrivacy ? 'underline' : 'none',
                  fontWeight: !isPrivacy ? 600 : 400,
                }}
              >
                Terms &amp; Conditions
              </Link>
            </div>
          </div>

          <article className="l-legal-card">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> LEGAL
            </span>
            <h1 className="l-h2" style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.5rem)' }}>
              {title}
            </h1>
            <p style={{ marginTop: 8, marginBottom: 20, fontSize: 13.5, color: '#99a0b0' }}>
              Effective &amp; last updated: 26 December 2026 · Platform:{' '}
              <code>connectlustre.pages.dev</code> &amp; Lustre Android app (
              <code>dev.uselustre.lustre</code>) · Contact:{' '}
              <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> · WhatsApp:{' '}
              <a href={LUSTRE_CONTACT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                {LUSTRE_CONTACT_WHATSAPP}
              </a>
            </p>

            <nav className="l-legal-toc" aria-label="Document sections">
              {toc.map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
            </nav>

            {isPrivacy ? <PrivacyContent /> : <TermsContent />}
          </article>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

function PrivacyContent() {
  return (
    <div>
      <h2 id="p-scope">1. Scope &amp; Who We Are</h2>
      <p>
        This Privacy Policy explains how <strong>Lustre</strong> (<code>connectlustre.pages.dev</code>,
        the Lustre web dashboard, public shop websites, QR menus, digital loyalty cards, and the
        Lustre Android app <code>dev.uselustre.lustre</code>) collects, uses, stores, shares, and
        protects personal data. It is designed to align with India&apos;s Digital Personal Data
        Protection Act, 2023 (DPDP Act) and DPDP Rules, 2025, the Information Technology Act, 2000
        and applicable rules, and—where individuals from those regions access Lustre—the EU/UK
        General Data Protection Regulation (GDPR/UK GDPR) and California Consumer Privacy Act
        (CCPA/CPRA).
      </p>

      <h2 id="p-roles">2. Our Legal Role (Data Fiduciary vs. Data Processor)</h2>
      <ul>
        <li>
          <strong>Shop Owner &amp; Account Data:</strong> For shop owner accounts, sign-in
          credentials, subscription validity, security logs, and support enquiries sent directly to
          Lustre, Lustre acts as the <strong>Data Fiduciary</strong> (India) /{' '}
          <strong>Data Controller</strong> (EU/UK) / <strong>Business</strong> (California).
        </li>
        <li>
          <strong>End-Customer Data Entered for a Shop:</strong> For loyalty members, orders,
          table QR orders, website enquiries, reviews, optional birthdays, and opt-in/blocklist
          records collected on behalf of a participating shop, <strong>that Shop Owner is the Data
          Fiduciary / Controller</strong> responsible for determining why data is collected and
          obtaining valid customer consent. Lustre acts strictly as a{' '}
          <strong>Data Processor / Service Provider</strong> processing such records solely on the
          Shop Owner&apos;s documented instructions to operate the software. Lustre does{' '}
          <strong>not</strong> sell, rent, trade, or independently market to a shop&apos;s customers.
        </li>
      </ul>

      <h2 id="p-data">3. Personal Data We Collect</h2>
      <ul>
        <li>
          <strong>Shop Owner Account Data:</strong> Email address, display name, profile avatar
          (when using Continue with Google), authentication identifiers, subscription plan status
          and validity dates, and support messages.
        </li>
        <li>
          <strong>Shop &amp; Storefront Content:</strong> Business name, unique{' '}
          <code>@username</code>, business category, phone/WhatsApp number, street address, opening
          hours, social handles, optional compliance/licence disclosures (e.g., pharmacy licence or
          pharmacist name), menus, items, prices, table names/QR codes, and media metadata.
        </li>
        <li>
          <strong>End-Customer Data (Processed for Shops):</strong> Name, mobile number (e.g.,
          10-digit Indian format), optional birthday day and month (disabled in software for{' '}
          <code>Tuition</code> businesses), visit/stamp/point/wallet ledger, redemption history,
          order items and table labels, website enquiries, moderated reviews, consent/opt-out flags,
          and message blocklist records.
        </li>
        <li>
          <strong>Technical, Security &amp; Device Data:</strong> IP address (used for rate
          limiting, fraud prevention, and security), browser user-agent, request timestamps,
          application error/health telemetry, AI daily usage counts, and local Android app storage
          (offline queue via encrypted/local storage, optional camera access strictly on-device for
          QR scanning and menu photos).
        </li>
        <li>
          <strong>Payment Information:</strong> Lustre does <strong>not</strong> collect or store
          debit/credit card numbers, CVVs, net-banking passwords, or UPI PINs. Manual UPI renewals
          on the website open your own UPI app directly (<code>upi://</code> intent); optional
          payment screenshots sent via email or WhatsApp are used solely to verify and activate
          your plan.
        </li>
      </ul>

      <h2 id="p-basis">4. Purposes &amp; Lawful Bases</h2>
      <div className="l-legal-table-wrap">
        <table className="l-legal-table">
          <thead>
            <tr>
              <th>Purpose</th>
              <th>Data Used</th>
              <th>Lawful Basis</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Account creation, authentication &amp; workspace access</td>
              <td>Email, name, avatar, auth token</td>
              <td>Contract performance; Consent (DPDP §6 / GDPR Art. 6(1)(b))</td>
            </tr>
            <tr>
              <td>Operating digital menus, QR codes, loyalty cards &amp; orders</td>
              <td>Shop content, customer name/phone, orders, ledger</td>
              <td>Shop Owner&apos;s instructions &amp; Customer consent / legitimate use</td>
            </tr>
            <tr>
              <td>Optional Google Drive media backups</td>
              <td>Owner-selected photos, videos, PDFs</td>
              <td>Explicit consent (revocable anytime)</td>
            </tr>
            <tr>
              <td>AI menu scanning &amp; business insights chatbot</td>
              <td>Uploaded menu image; aggregated zero-PII metrics JSON</td>
              <td>Contract performance / user-initiated request</td>
            </tr>
            <tr>
              <td>Security, rate limiting, abuse prevention &amp; cron hygiene</td>
              <td>IP, request metadata, quota counters, audit logs</td>
              <td>Legitimate interest / legal compliance (DPDP §7 / GDPR Art. 6(1)(f))</td>
            </tr>
            <tr>
              <td>Subscription verification, support &amp; grievance handling</td>
              <td>Email, WhatsApp number, plan dates, support messages</td>
              <td>Contract performance &amp; statutory compliance</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        We do <strong>not</strong> sell personal data, run third-party ad networks, conduct
        cross-context behavioural advertising, or engage in automated decision-making that produces
        legal or similarly significant effects on individuals.
      </p>

      <h2 id="p-cookies">5. Cookies, Local Storage &amp; QR Auto-Login</h2>
      <ul>
        <li>
          <strong>Customer Card Session Cookie (<code>lustre_card_&lt;shopId&gt;</code>):</strong>{' '}
          An <code>HttpOnly</code>, <code>Secure</code>, <code>SameSite=Lax</code> cookie set only
          when a customer opens or logs into a shop&apos;s digital loyalty card, enabling seamless
          returning access when scanning the shop QR code.
        </li>
        <li>
          <strong>Essential Browser Storage:</strong> <code>localStorage</code> stores non-ad
          preferences (UI theme, language, animation toggle, and returning customer loyalty-card
          auto-login reference). Clearing browser data or logging out clears local references.
        </li>
        <li>
          <strong>Bot Protection:</strong> Optional Cloudflare Turnstile checks may set strictly
          necessary security tokens to prevent automated abuse.
        </li>
        <li>
          <strong>No Advertising Trackers:</strong> Lustre does not place third-party marketing or
          advertising tracking cookies.
        </li>
      </ul>

      <h2 id="p-google">6. Google Sign-In, Google Drive (<code>drive.file</code>) &amp; Limited Use</h2>
      <p>
        When you choose <strong>Continue with Google</strong>, Lustre requests basic identity
        scopes (<code>openid</code>, <code>email</code>, <code>profile</code>) solely to create and
        authenticate your account.
      </p>
      <p>
        When you voluntarily connect Google Drive for backups or media, Lustre requests{' '}
        <strong>only</strong> the restricted <code>https://www.googleapis.com/auth/drive.file</code>{' '}
        scope. Lustre creates a dedicated <code>Lustre - &lt;Shop name&gt;</code> folder and can
        access <strong>only</strong> files created or explicitly selected through Lustre—it cannot
        browse, read, or modify your other Google Drive files. Lustre{' '}
        <strong>never stores Google OAuth access or refresh tokens on our servers</strong>. Media
        files are served to visitors through <code>/media/&lt;id&gt;</code> only when you enable
        visibility, with safe content-disposition and sandbox headers. You can disconnect Drive
        inside Lustre (<strong>Settings / More → Storage &amp; Media Library</strong>) or revoke
        access anytime in your{' '}
        <a
          href="https://myaccount.google.com/permissions"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Account permissions
        </a>
        .
      </p>
      <div className="l-legal-callout">
        <strong>Google API Limited Use Disclosure:</strong> Lustre&apos;s use and transfer to any
        other app of information received from Google APIs strictly adheres to the{' '}
        <a
          href="https://developers.google.com/terms/api-data-user-policy"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#fde68a' }}
        >
          Google API Services User Data Policy
        </a>
        , including the <strong>Limited Use</strong> requirements. Google user data and Google
        Drive files are <strong>never</strong> sold, used for advertising, read by humans except
        with your explicit consent or where required for security/law, or used to train
        generalized or non-personalized AI/ML models.
      </div>

      <h2 id="p-ai">7. AI Features (Menu Scanner &amp; Business Insights Chatbot)</h2>
      <ul>
        <li>
          <strong>Aggregated, Zero-PII Insights Payload:</strong> When you ask business-insight
          questions, our database function (<code>ai_get_skill_payload</code>) sends only compact{' '}
          <strong>aggregated counts and sums</strong> (sales totals, order counts, menu item
          names/prices, table labels, loyalty totals, and setup flags). Customer names, mobile
          numbers, emails, addresses, and birthdays are <strong>never</strong> included in the
          analytics payload.
        </li>
        <li>
          <strong>Automated Prompt Redaction:</strong> Before your chat question or the last 3
          trimmed conversation turns reach any AI model, Lustre automatically masks common personal
          identifiers matching email addresses, phone numbers, and 12–16 digit card/ID-like
          numbers.
        </li>
        <li>
          <strong>Menu Photo Scanner (OCR):</strong> Uploaded menu images are transmitted
          transiently through Lustre&apos;s backend solely to extract item names, categories, and
          prices and return them to your screen. Lustre does not permanently store uploaded scan
          images on its servers or in AI usage logs.
        </li>
        <li>
          <strong>Multi-Provider Fallback Pool (Load Balanced):</strong> To keep built-in AI
          features available without requiring you to supply API keys, requests rotate across
          healthy configured providers with automatic cooldown and fallback on errors or rate
          limits:
          <ul>
            <li>
              <strong>Menu Photo OCR:</strong> Google Gemini → Groq → Mistral → OpenRouter →
              Cloudflare Workers AI.
            </li>
            <li>
              <strong>Business Insights &amp; Math:</strong> Google Gemini → Groq → SambaNova →
              NVIDIA → OpenRouter → Cloudflare Workers AI.
            </li>
            <li>
              <strong>Setup Q&amp;A:</strong> Google Gemini → Groq → Cohere → Mistral →
              Cloudflare Workers AI → OpenRouter.
            </li>
          </ul>
          Operational logs (<code>ai_usage_log</code>) store only provider/model names, hashed key
          prefixes, token counts, latency, and status—<strong>not</strong> prompt text or uploaded
          images. OpenRouter calls request <code>data_collection: &quot;deny&quot;</code> to
          prefer non-training upstream hosts where supported, and Cloudflare Workers AI applies
          zero data retention for standard inference without training on customer content.
        </li>
        <li>
          <strong>Upstream Provider Terms &amp; Free-Tier Notice:</strong> Depending on the active
          fallback slot and provider tier configured, <strong>some free or developer-tier AI
          endpoints may temporarily log inputs for abuse monitoring (typically up to 30 days) or,
          under their terms outside the EEA/UK/Switzerland, use submitted inputs/outputs to
          improve their models</strong>. Core Lustre features (menus, QR codes, orders, loyalty,
          and website) work completely without using AI tools.
        </li>
      </ul>
      <div className="l-legal-callout">
        <strong>Important — Do Not Submit Personal Data to AI Tools:</strong> Do{' '}
        <strong>not</strong> upload photographs containing human faces, customer names, phone
        numbers, addresses, government IDs, bank/UPI details, medical prescriptions, or confidential
        contracts into the Menu Photo Scanner or AI Chatbot. Upload only menus, product lists, or
        non-personal business queries.
      </div>

      <h2 id="p-subprocessors">8. Third-Party Subprocessors &amp; Service Providers</h2>
      <div className="l-legal-table-wrap">
        <table className="l-legal-table">
          <thead>
            <tr>
              <th>Provider</th>
              <th>Purpose</th>
              <th>Primary Region / Terms</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">
                  Supabase
                </a>
              </td>
              <td>Authentication, PostgreSQL database, Row-Level Security, APIs</td>
              <td>
                Tokyo, Japan (<code>ap-northeast-1</code>) ·{' '}
                <a href="https://supabase.com/legal/dpa" target="_blank" rel="noopener noreferrer">
                  DPA
                </a>
              </td>
            </tr>
            <tr>
              <td>Cloudflare</td>
              <td>
                Pages hosting, Functions, scheduled <code>lustre-cron</code> Worker, CDN, optional
                Turnstile bot protection, Workers AI
              </td>
              <td>Global edge network</td>
            </tr>
            <tr>
              <td>Google</td>
              <td>
                Optional Sign-In (<code>openid/email/profile</code>), optional Drive backup (
                <code>drive.file</code>), Web Fonts
              </td>
              <td>Global infrastructure (Limited Use applies)</td>
            </tr>
            <tr>
              <td>AI Inference Pool</td>
              <td>
                Menu OCR &amp; insights chatbot (Google Gemini, Groq, OpenRouter, Mistral,
                SambaNova, Cohere, NVIDIA, Cloudflare Workers AI — as enabled)
              </td>
              <td>Backend-only; zero client API keys</td>
            </tr>
            <tr>
              <td>WhatsApp (Meta)</td>
              <td>
                <code>wa.me</code> click-to-chat deep links opened directly on the user&apos;s
                device (not operated by Lustre)
              </td>
              <td>Independent third party; Meta policies apply</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="p-transfers">9. Cross-Border Data Transfers</h2>
      <p>
        Lustre&apos;s primary database is hosted in <strong>Tokyo, Japan</strong> (Supabase{' '}
        <code>ap-northeast-1</code>), and traffic/AI requests may be processed globally across
        Cloudflare, Google, and AI provider infrastructure (including the United States and the
        European Union). For Indian residents, transfers comply with Section 16 of the DPDP Act,
        2023 and are not sent to any country restricted by notification of the Central Government.
        For EEA, UK, or Swiss individuals, transfers rely on vendor Data Processing Agreements and
        Standard Contractual Clauses (SCCs) or applicable adequacy frameworks where provided by our
        subprocessors.
      </p>

      <h2 id="p-children">10. Children &amp; Minors&apos; Privacy</h2>
      <p>
        Lustre accounts are intended strictly for business operators aged <strong>18 years or older</strong>{' '}
        (or the age of majority in their jurisdiction). We do not knowingly collect personal data
        directly from children under 13 (COPPA) or under 18 without verifiable parental or lawful
        guardian consent (India DPDP Act §9). For <code>Tuition</code> business profiles,{' '}
        <strong>birthday collection is disabled in software</strong>. Shop Owners must obtain
        verifiable parental/guardian consent before entering a minor&apos;s contact details or
        uploading photographs depicting minors. We do not conduct tracking, behavioural monitoring,
        or targeted advertising directed at children. If you believe a minor&apos;s data has been
        submitted without proper consent, email{' '}
        <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> for prompt removal.
      </p>

      <h2 id="p-retention">11. Data Retention &amp; Automated Deletion</h2>
      <div className="l-legal-table-wrap">
        <table className="l-legal-table">
          <thead>
            <tr>
              <th>Data Category</th>
              <th>Retention Period</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Shop Owner account, storefront &amp; customer records</td>
              <td>While your account remains active, or until deletion is requested</td>
            </tr>
            <tr>
              <td>Prior <code>@username</code> redirect alias</td>
              <td>90 days after rename (stores only handle mapping, no customer PII)</td>
            </tr>
            <tr>
              <td>AI response cache</td>
              <td>15 minutes (DB insights) to 24 hours (setup Q&amp;A)</td>
            </tr>
            <tr>
              <td>AI usage metadata logs</td>
              <td>30 days (automatically purged daily by <code>lustre-cron</code>)</td>
            </tr>
            <tr>
              <td>Rate-limit counters</td>
              <td>3 days (automatically purged daily by <code>lustre-cron</code>)</td>
            </tr>
            <tr>
              <td>Deleted accounts</td>
              <td>
                Live database deletion immediately on confirmation; encrypted infrastructure
                backups cycle out within standard vendor windows (typically 30–90 days)
              </td>
            </tr>
            <tr>
              <td>Audit / legal / payment-verification records</td>
              <td>Only as long as needed to handle active disputes, fraud prevention, or legal duties</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="p-security">12. Security Safeguards, Admin Access &amp; Breach Notification</h2>
      <p>
        We implement reasonable technical and organisational safeguards including HTTPS/TLS
        encryption in transit, Supabase Postgres Row-Level Security (RLS) tenant isolation between
        shops, server-only encrypted API secrets (no provider AI or service-role keys shipped in
        browser or Android builds), automated chat PII redaction, atomic rate limiting and daily
        quota caps, strict file MIME/size validation, sandboxed <code>/media/[id]</code> headers,
        and <code>HttpOnly</code> card cookies. No online system can guarantee absolute security;
        please protect your password, device, and Counter Mode PIN.
      </p>
      <p>
        <strong>Administrative Database Access (Transparency Notice):</strong> Shop and customer
        records stored in Supabase are <strong>not</strong> end-to-end encrypted against Lustre
        itself. Authorised Lustre platform operator(s)/administrators have administrative console
        and service-role access to the underlying Supabase database and may view stored records
        strictly when reasonably necessary for security, abuse or fraud prevention, billing and
        plan verification, debugging, customer support, data-deletion/export fulfilment, automated
        maintenance, or compliance with law. Lustre administrators do <strong>not</strong> sell,
        rent, casually browse, or independently market to a shop&apos;s customers.
      </p>
      <p>
        If we become aware of a confirmed personal data breach affecting your data, we will
        investigate promptly and notify affected parties and applicable regulators without undue
        delay in accordance with applicable statutory timelines—including CERT-In cybersecurity
        reporting requirements in India where triggered, DPDP Act §8(6) / Rule 7 (72-hour detailed
        reporting upon statutory commencement), and GDPR Article 33 (72 hours where applicable).
      </p>

      <h2 id="p-rights">13. Your Privacy Rights</h2>
      <p>
        Depending on your location (including India under the DPDP Act, EU/EEA under GDPR, UK
        under UK GDPR, and California under CCPA/CPRA), you may have the right to:
      </p>
      <ul>
        <li>
          <strong>Access &amp; Export (Portability):</strong> Shop Owners can download a full JSON
          export anytime via <strong>Settings / More → Privacy &amp; data → Export all my data</strong>.
        </li>
        <li>
          <strong>Correct, Complete or Update:</strong> Edit shop details, menus, and customer
          records anytime inside the app or dashboard.
        </li>
        <li>
          <strong>Erasure / Account Deletion:</strong> Permanently delete your account, shops, and
          associated live data via <strong>Settings / More → Privacy &amp; data → Delete account</strong>{' '}
          (requires typing <code>DELETE</code>), or submit a formal request via{' '}
          <strong>Request deletion of all data</strong>. Note that files stored inside your own
          Google Drive must be removed by you in Google Drive (and disconnecting stops future
          uploads).
        </li>
        <li>
          <strong>End-Customer Opt-Out &amp; Deletion:</strong> Customers may opt out of WhatsApp
          offers or request erasure directly from their digital loyalty card (
          <code>/c/&lt;token&gt;</code>), from the participating Shop, or by emailing{' '}
          <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a>.
        </li>
        <li>
          <strong>Withdraw Consent, Nominate &amp; Non-Discrimination:</strong> You may withdraw
          consent anytime (without affecting prior lawful processing), nominate an individual under
          India DPDP Act §14 to exercise rights in the event of death/incapacity, and exercise any
          statutory privacy right without unlawful discrimination. We do <strong>not</strong> sell
          or share personal information for cross-context behavioural advertising (California
          &quot;Do Not Sell or Share&quot;).
        </li>
        <li>
          <strong>Regulatory Complaints:</strong> You may escalate unresolved privacy complaints to
          the <strong>Data Protection Board of India</strong>, your EU/UK Data Protection Authority
          (e.g., UK ICO), or the California Privacy Protection Agency / Attorney General, as
          applicable.
        </li>
      </ul>

      <h2 id="p-grievance">14. Grievance Officer &amp; Contact Details</h2>
      <p>
        For privacy questions, data-principal requests, takedown notices, or grievances under the
        IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, Consumer Protection
        (E-Commerce) Rules, 2020, or DPDP Act, 2023, contact our Grievance Desk:
      </p>
      <ul>
        <li>
          <strong>Email:</strong>{' '}
          <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> (include subject
          line &quot;Privacy / Grievance&quot; and your shop <code>@username</code> or registered
          email)
        </li>
        <li>
          <strong>WhatsApp Support:</strong>{' '}
          <a href={LUSTRE_CONTACT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            {LUSTRE_CONTACT_WHATSAPP}
          </a>
        </li>
        <li>
          <strong>Response Timelines:</strong> Acknowledgment within <strong>24 hours</strong>{' '}
          (and within 24 hours for removal requests involving intimate/impersonation content under
          IT Rules Rule 3(2)(b)); resolution within <strong>15 days</strong> for IT Rules
          intermediary grievances and within <strong>30 days</strong> for data/consumer requests (or
          any shorter statutory deadline required by law).
        </li>
      </ul>

      <h2 id="p-changes">15. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy to reflect new features, subprocessors, or legal
        requirements. The &quot;Last updated&quot; date above shows the latest revision. For
        material changes, we will provide reasonable notice via the website or app before changes
        take effect where required by law.
      </p>
    </div>
  )
}

function TermsContent() {
  return (
    <div>
      <h2 id="t-acceptance">1. Acceptance, Eligibility &amp; Agreement</h2>
      <p>
        These Terms and Conditions (&quot;<strong>Terms</strong>&quot;) form a legally binding
        agreement between you (&quot;<strong>you</strong>&quot;, &quot;<strong>Shop Owner</strong>&quot;,
        or &quot;<strong>Visitor</strong>&quot;) and <strong>Lustre</strong> (
        <code>connectlustre.pages.dev</code> and Android package <code>dev.uselustre.lustre</code>).
        By creating an account, accessing the dashboard or Android app, scanning a QR code, or
        using any public shop website powered by Lustre (the &quot;<strong>Services</strong>&quot;),
        you agree to these Terms and our <Link to="/privacy">Privacy Policy</Link>.
      </p>
      <p>
        You must be at least <strong>18 years old</strong> (or the age of legal majority in your
        jurisdiction) and legally authorised to bind any business you register. If you do not
        agree, do not use the Services.
      </p>

      <h2 id="t-scope">2. Service Scope &amp; What Lustre Is Not</h2>
      <p>
        Lustre is a <strong>software-as-a-service (SaaS) platform and technology intermediary</strong>{' '}
        (within the meaning of Section 79 of India&apos;s Information Technology Act, 2000 and
        analogous hosting-intermediary frameworks) enabling independent local businesses to publish
        digital menus, QR table/counter stands, enquiries, reviews, optional Google Drive media
        backups, AI helpers, and loyalty reward tracking.
      </p>
      <p>
        <strong>Explicit Role Boundaries — Lustre is NOT:</strong>
      </p>
      <ul>
        <li>
          A restaurant, food business operator, café, pharmacy, clinic, school, or seller of any
          goods or services listed on a shop&apos;s page. All contracts for food, products,
          services, loyalty discounts, or refunds are strictly between the{' '}
          <strong>Shop Owner and the End Customer</strong>.
        </li>
        <li>
          Responsible for food safety, hygiene, ingredients, allergens, nutritional accuracy, FSSAI
          licensing, pharmacy/drug licences, product quality, delivery, or medical/educational
          services.
        </li>
        <li>
          A <strong>Payment Aggregator, payment gateway, bank, stored-value wallet, or escrow
          service</strong>. Lustre does not collect, hold, split, or settle customer-to-shop order
          payments.
        </li>
        <li>
          A GST invoicing, accounting, payroll, inventory, legal, tax, or financial advisory tool.
        </li>
        <li>
          A telecom operator, SMS gateway, or bulk WhatsApp sender.
        </li>
      </ul>

      <h2 id="t-accounts">3. Accounts, Security, Limits &amp; <code>@username</code> Handles</h2>
      <ul>
        <li>
          You must provide accurate, current registration details and keep your login credentials
          and Counter Mode PIN strictly confidential. You are responsible for activity under your
          account except where caused by Lustre&apos;s own security breach.
        </li>
        <li>
          Standard/free accounts are limited to a maximum of <strong>3 shops per owner</strong> to
          prevent abuse.
        </li>
        <li>
          Claimed <code>@username</code> handles are subject to reserved-word and
          anti-impersonation protections. You may not register a handle that infringes another
          party&apos;s trademark or impersonates a public/government entity; Lustre may reassign or
          suspend infringing handles. When changed validly, Lustre preserves the prior handle as a{' '}
          <strong>90-day 301 redirect alias</strong> so printed QR codes continue working.
        </li>
      </ul>

      <h2 id="t-owner">4. Shop Owner Responsibilities &amp; Legal Compliance</h2>
      <p>Each Shop Owner is solely responsible for:</p>
      <ul>
        <li>
          Accuracy of shop name, address, hours, tax/GST disclosures, INR/local prices, allergen
          warnings, availability, and licence disclosures (such as FSSAI registration, pharmacy
          licence, or pharmacist name where legally required).
        </li>
        <li>
          Honouring valid loyalty points, stamps, birthday discounts, and published offers—or
          clearly displaying offer terms and expiry rules in-store.
        </li>
        <li>
          Lawful moderation of customer reviews (never fabricating fake reviews or coercing
          ratings) and prompt removal of unlawful or defamatory submissions.
        </li>
        <li>
          Acting as the <strong>Data Fiduciary / Controller</strong> for their customers&apos; data,
          providing appropriate privacy notices, obtaining consent before recording personal data
          (including verifiable parental consent before collecting data or publishing photos of any
          minor), and honouring customer opt-out and erasure requests promptly.
        </li>
      </ul>

      <h2 id="t-whatsapp">5. WhatsApp Deep Links, Consent &amp; Anti-Spam Rules</h2>
      <p>
        In standard operation, Lustre prepares pre-filled text and opens a{' '}
        <code>wa.me</code> link directly on the Shop Owner&apos;s own device.{' '}
        <strong>The Shop Owner—not Lustre—initiates and sends every message.</strong> By using
        messaging or reminder features, Shop Owners agree to:
      </p>
      <ul>
        <li>
          Obtain <strong>prior, free, specific, documented opt-in</strong> expressly naming their
          business and WhatsApp before sending any promotional or reminder message.
        </li>
        <li>
          Never use purchased, scraped, or third-party contact lists, and immediately honour{' '}
          <strong>STOP / opt-out</strong> and blocklist preferences.
        </li>
        <li>
          Comply strictly with <strong>Meta&apos;s WhatsApp Business Messaging &amp; Commerce
          Policies</strong>, India&apos;s DPDP Act, and any applicable telecom/marketing laws
          (including TRAI/DLT registration if ever sending fallback SMS/calls, and international
          anti-spam laws such as PECR, GDPR, CAN-SPAM, or TCPA where applicable).
        </li>
      </ul>

      <h2 id="t-ai">6. AI Features, OCR Accuracy &amp; Usage Caps</h2>
      <ul>
        <li>
          <strong>Probabilistic Outputs — Human Verification Required:</strong> AI-generated
          business insights, charts, and Menu Photo Scanner (OCR) extractions may contain errors,
          hallucinations, omitted items, or incorrect prices, categories, or allergen tags.{' '}
          <strong>You must manually review and verify every scanned menu item and price before
          publishing</strong>, and you must not rely on AI outputs as legal, tax, accounting,
          medical, or guaranteed financial advice.
        </li>
        <li>
          <strong>No Sensitive Inputs:</strong> You must not submit customer PII, human faces,
          government IDs, payment data, medical records, or confidential documents to AI features.
        </li>
        <li>
          <strong>Fair-Use &amp; Anti-Abuse:</strong> Daily per-shop and cross-shop AI limits apply
          and may be adjusted to protect service stability. Attempting prompt injection, extracting
          system prompts or keys, reverse engineering, or bypassing quotas is prohibited and may
          result in immediate suspension.
        </li>
      </ul>

      <h2 id="t-billing">7. Plans, Free Trial, Manual UPI Renewal &amp; Refunds</h2>
      <ul>
        <li>
          <strong>Plans:</strong> Lustre offers a Free trial (30 days full access, up to 3 shops)
          and optional paid plans on the <strong>website only</strong> (currently Monthly ₹499 / 30
          days and Yearly ₹4,999 / 365 days, or as displayed at checkout on{' '}
          <code>connectlustre.pages.dev</code>). The Android app displays only your current plan
          validity and does not process in-app payments.
        </li>
        <li>
          <strong>Manual UPI Activation (No Auto-Debit):</strong> Paid renewals on the website use
          a direct UPI intent link. Lustre does <strong>not</strong> set up automatic recurring
          charges or store your bank/UPI credentials. Plans are verified and activated manually
          within <strong>24 hours</strong> of receiving your transaction screenshot via email or
          WhatsApp.
        </li>
        <li>
          <strong>Taxes &amp; Price Changes:</strong> Listed prices reflect applicable terms shown
          on the plans page (and GST invoices will be provided if/when GST registration thresholds
          apply). We will give advance notice before changing future subscription prices.
        </li>
        <li>
          <strong>Expiry:</strong> If a trial or paid plan expires without renewal, your public
          website, QR ordering, and loyalty pages pause in read-only mode. Your workspace data
          remains accessible for export or deletion subject to our retention policy.
        </li>
        <li>
          <strong>Refunds &amp; Cancellation:</strong> You may stop renewing anytime without
          penalty. Because digital SaaS access activates upon verification, completed plan fees
          are <strong>generally non-refundable once activated</strong>, <strong>except</strong>{' '}
          for: (a) duplicate or accidental overpayments; (b) failure to activate within a
          reasonable window after verified payment; or (c) any statutory cancellation, cooling-off,
          or refund right that cannot lawfully be excluded under applicable consumer law.
        </li>
      </ul>

      <h2 id="t-content">8. User Content &amp; Connected Google Drive Media</h2>
      <p>
        You retain 100% ownership of your shop content, menus, trademarks, and files stored in
        your Google Drive. By publishing content through Lustre, you grant Lustre a limited,
        non-exclusive, royalty-free, worldwide licence solely to store, cache, format, transmit,
        and publicly display that content as needed to operate the Services until you delete or
        unpublish it. You represent and warrant that you hold all necessary copyright, trademark,
        licence, and publicity rights to all uploaded content. Disconnecting Google Drive stops
        future uploads; files remain in your Google account under Google&apos;s terms.
      </p>

      <h2 id="t-aup">9. Acceptable Use &amp; Notice-and-Takedown</h2>
      <p>You agree NOT to use Lustre to:</p>
      <ul>
        <li>
          Host, sell, or promote illegal goods or services, controlled substances, weapons,
          counterfeit items, unlawful gambling, fraud, hate speech, harassment, defamation,
          obscenity, non-consensual intimate imagery, or child sexual abuse material (CSAM).
        </li>
        <li>
          Infringe copyright, trademark, patent, trade secret, or privacy rights of any person.
        </li>
        <li>
          Upload malware, attempt XSS/SQL injection, scrape other shops&apos; data, probe backend
          infrastructure, bypass rate limits/subscriptions, or impersonate Lustre or another
          merchant.
        </li>
      </ul>
      <p>
        <strong>Notice &amp; Takedown:</strong> To report unlawful, infringing, defamatory, or
        impersonating content, email{' '}
        <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> with the exact URL,
        proof of rights/authority, and description. We will expeditiously review and remove or
        disable access to unlawful content as required under Section 79 of the IT Act, 2000 and
        the IT Rules, 2021 (including within <strong>24 hours</strong> for Rule 3(2)(b) claims).
        We reserve the right to preserve evidence where legally required.
      </p>

      <h2 id="t-thirdparty">10. Third-Party Services &amp; Links</h2>
      <p>
        The Services depend on and link to independent third parties—including Supabase,
        Cloudflare, Google (Sign-In, Drive, Fonts), AI inference providers, WhatsApp (Meta), and
        UPI apps. Lustre does not control third-party availability, rate limits, pricing, terms,
        or content, and is not responsible for losses caused solely by third-party outages or
        policy changes (without limiting any non-waivable statutory rights).
      </p>

      <h2 id="t-ip">11. Lustre Intellectual Property</h2>
      <p>
        The Lustre name, logo, software, source code, UI design, QR templates, graphics, and
        documentation (excluding your Shop Content) are owned by Lustre and protected by copyright,
        trademark, and other IP laws. We grant you a limited, personal, non-exclusive,
        non-transferable, revocable licence to use the Services strictly in accordance with these
        Terms. Feedback or feature suggestions may be used by Lustre without obligation or
        compensation.
      </p>

      <h2 id="t-warranty">12. Disclaimer of Warranties</h2>
      <p>
        To the maximum extent permitted by applicable law, the Services (including public shop
        websites, QR menus, loyalty cards, offline queues, and AI features) are provided on an{' '}
        <strong>&quot;as is&quot; and &quot;as available&quot;</strong> basis without express,
        implied, or statutory warranties of merchantability, fitness for a particular purpose,
        uninterrupted or error-free uptime, specific sales/revenue results, or accuracy of AI or
        user-submitted content. Nothing in this section excludes warranties or consumer guarantees
        that cannot lawfully be excluded under applicable law.
      </p>

      <h2 id="t-liability">13. Limitation of Liability</h2>
      <p>To the maximum extent permitted by applicable law:</p>
      <ul>
        <li>
          <strong>Exclusion of Indirect Damages:</strong> Lustre will not be liable for any
          indirect, incidental, special, consequential, or punitive damages—including loss of
          profits, revenue, goodwill, customers, business interruption, or food/service disputes
          between shops and customers—even if advised of the possibility of such damages.
        </li>
        <li>
          <strong>Aggregate Cap:</strong> Lustre&apos;s total cumulative liability for all claims
          arising out of or relating to the Services or these Terms in any 12-month period shall
          not exceed the <strong>total subscription fees actually paid by you to Lustre during the
          12 months immediately preceding the event giving rise to the claim</strong> (or{' '}
          <strong>₹1,000 INR</strong> if you used the Services on a free tier or paid ₹0).
        </li>
        <li>
          <strong>Mandatory Statutory Carve-Out:</strong> Nothing in these Terms limits or
          excludes liability for: (a) death or personal injury caused by negligence; (b) fraud,
          fraudulent misrepresentation, or wilful misconduct; or (c) any liability or statutory
          right that <strong>cannot be limited or excluded under applicable law</strong> (including
          under India&apos;s Consumer Protection Act, 2019, the Indian Contract Act, 1872, the UK
          Consumer Rights Act 2015, or EU Directive 93/13/EEC).
        </li>
      </ul>

      <h2 id="t-indemnity">14. Indemnification</h2>
      <p>
        To the maximum extent permitted by law, Shop Owners agree to indemnify, defend, and hold
        harmless Lustre, its operator, and service personnel from and against third-party claims,
        regulatory fines, damages, losses, and reasonable legal fees arising from: (a) your Shop
        Content, menus, pricing, allergen/food-safety failures, or missing licences; (b)
        WhatsApp or marketing messages sent without valid opt-in; (c) unlawful collection or
        publication of personal data or minors&apos; data; (d) infringement of third-party IP or
        privacy rights; or (e) your breach of these Terms or applicable law. This indemnity does
        not apply to the extent a claim is caused directly by Lustre&apos;s own wilful misconduct
        or gross negligence.
      </p>

      <h2 id="t-termination">15. Suspension, Termination &amp; Survival</h2>
      <p>
        You may stop using Lustre and permanently delete your account anytime under{' '}
        <strong>Settings / More → Privacy &amp; data → Delete account</strong>. Because Lustre is
        not a guaranteed archival backup vault, you should periodically download a copy of your
        data using <strong>Export all my data (JSON)</strong>. We may suspend or terminate access
        if you materially breach these Terms, create security or legal risk, engage in spam/fraud,
        fail to pay applicable fees, or if required by law or court order. Sections 2, 4, 6, 8,
        11–14, 16, 17, and 18 survive termination.
      </p>

      <h2 id="t-dpa">16. Data Processing Terms (For Shop Owners — DPDP §8(2) &amp; GDPR Art. 28)</h2>
      <p>
        When a Shop Owner submits or collects personal data of End Customers through Lustre, these
        Data Processing Terms form a valid contract between the Shop Owner (Data Fiduciary /
        Controller) and Lustre (Data Processor / Service Provider):
      </p>
      <ul>
        <li>
          <strong>Documented Instructions, Admin Access &amp; Confidentiality:</strong> Lustre
          processes customer personal data solely to provide, secure, and maintain the Services on
          your instructions, under confidentiality obligations, and never sells or independently
          markets to your customers. You acknowledge that stored data is not end-to-end encrypted
          against platform administrators and that authorised Lustre operator(s) retain
          administrative Supabase access strictly for support, security, abuse prevention, billing
          verification, maintenance, and legal compliance.
        </li>
        <li>
          <strong>Security &amp; Subprocessors:</strong> Lustre applies reasonable technical and
          organisational safeguards described in our <Link to="/privacy">Privacy Policy</Link>.
          You grant general authorisation to engage the subprocessors listed there (including
          Supabase, Cloudflare, Google, and configured AI inference endpoints).
        </li>
        <li>
          <strong>Assistance, Breach &amp; Deletion:</strong> Lustre provides self-serve tools to
          assist with access, correction, export, opt-out, and erasure requests, will notify you
          without undue delay of any confirmed personal data breach affecting your shop records,
          and will delete or return live customer data upon account termination (except where
          retention is required by law or inside rolling encrypted vendor backups).
        </li>
        <li>
          <strong>Compliance Verification:</strong> On reasonable written request (no more than
          once per year unless triggered by a confirmed breach), Lustre will share summary
          information reasonably demonstrating compliance with these processor obligations.
        </li>
      </ul>

      <h2 id="t-law">17. Force Majeure, Governing Law &amp; Dispute Resolution</h2>
      <p>
        <strong>Force Majeure:</strong> Neither party is liable for delay or failure caused by
        events beyond reasonable control, including natural disasters, cloud/ISP/telecom outages,
        government orders, power failures, strikes, or major third-party cyber incidents despite
        reasonable safeguards.
      </p>
      <p>
        <strong>Informal Resolution First:</strong> Before filing a formal claim, please contact
        our Grievance Desk at{' '}
        <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> so we can try to
        resolve the issue in good faith within 30 days. Nothing here shortens any statutory
        limitation period or restricts statutory legal proceedings under Section 28 of the Indian
        Contract Act, 1872.
      </p>
      <p>
        <strong>Governing Law &amp; Jurisdiction:</strong> These Terms are governed by the{' '}
        <strong>laws of India</strong>. Subject to applicable law, disputes arising between
        business users and Lustre shall be subject to the exclusive jurisdiction of the competent
        courts in <strong>Kolkata, West Bengal, India</strong> (and parties may mutually agree in
        writing to arbitration seated in Kolkata under the Arbitration and Conciliation Act, 1996).{' '}
        <strong>Consumer Rights Preserved:</strong> Nothing in this clause deprives any individual
        consumer of the right to bring a claim before a competent Consumer Disputes Redressal
        Commission, the Data Protection Board of India, or any mandatory local court or statutory
        forum where local law guarantees that right.
      </p>

      <h2 id="t-general">18. General Provisions</h2>
      <ul>
        <li>
          <strong>Severability:</strong> If any provision is held invalid or unenforceable by a
          court of competent jurisdiction, the remaining provisions continue in full force.
        </li>
        <li>
          <strong>Entire Agreement &amp; Changes:</strong> These Terms and the Privacy Policy form
          the entire agreement. We may update these Terms with notice via the website/app before
          material changes take effect; continued use after the effective date constitutes
          acceptance (unless prohibited by law).
        </li>
        <li>
          <strong>No Waiver &amp; Assignment:</strong> Delay in enforcing a right is not a waiver.
          Lustre may assign these Terms in connection with a merger, acquisition, or sale of
          assets with notice; you may not assign without our written consent.
        </li>
        <li>
          <strong>Language:</strong> Where translated versions are provided for convenience, the
          English version governs to the extent permitted by law.
        </li>
      </ul>

      <h2 id="t-grievance">19. Grievance Officer &amp; Contact</h2>
      <p>
        <strong>Email:</strong>{' '}
        <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a> ·{' '}
        <strong>WhatsApp:</strong>{' '}
        <a href={LUSTRE_CONTACT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          {LUSTRE_CONTACT_WHATSAPP}
        </a>
        . Complaints are acknowledged within <strong>24 hours</strong> and resolved within{' '}
        <strong>15 days</strong> (IT Rules, 2021) or <strong>30 days</strong> (consumer/general
        requests), unless applicable law requires a shorter timeline.
      </p>
    </div>
  )
}
