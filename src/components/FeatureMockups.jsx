export function WebsiteBuilderMockup() {
  return (
    <div className="l-mockup-frame">
      <img
        src="/images/feature-backdrop.jpg"
        alt=""
        loading="lazy"
        className="l-mockup-bg"
      />
      <div className="l-mockup-glass">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: '#99a0b0' }}>Live Website Traffic</div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 500,
                letterSpacing: '-0.03em',
                color: '#fff',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              1,480{' '}
              <span
                style={{
                  fontSize: 12,
                  padding: '3px 7px',
                  borderRadius: 999,
                  background: 'rgba(34, 197, 139, 0.16)',
                  color: '#4de3ac',
                  verticalAlign: 'middle',
                }}
              >
                +34%
              </span>
            </div>
          </div>
          <span
            style={{
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
            }}
          >
            Published
          </span>
        </div>

        {/* Weekly QR Scans Mini Chart */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 6,
            alignItems: 'end',
            height: 76,
            marginBottom: 16,
            padding: '8px 6px 0',
            borderRadius: 10,
            background: 'rgba(255, 255, 255, 0.03)',
          }}
        >
          {[38, 52, 46, 68, 82, 95, 76].map((h, i) => (
            <div
              key={i}
              style={{
                height: `${h}%`,
                borderRadius: 4,
                background:
                  i === 5
                    ? 'linear-gradient(180deg, #e29a5e 0%, rgba(226,154,94,0.35) 100%)'
                    : 'rgba(255, 255, 255, 0.22)',
              }}
            />
          ))}
        </div>

        {/* Menu Category Rows */}
        <div style={{ display: 'grid', gap: 8 }}>
          {[
            { name: 'connectlustre.pages.dev/cafenova', tag: '@username live' },
            { name: 'Artisan Coffee · 14 items', tag: 'Menu sync' },
            { name: 'WhatsApp Table Order', tag: 'Active' },
          ].map((row) => (
            <div
              key={row.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                borderRadius: 9,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
                fontSize: 12,
              }}
            >
              <span style={{ color: '#fff', fontWeight: 500 }}>{row.name}</span>
              <span style={{ color: '#99a0b0', fontSize: 11 }}>{row.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function LoyaltyStudioMockup() {
  return (
    <div className="l-mockup-frame">
      <img
        src="/images/feature-backdrop.jpg"
        alt=""
        loading="lazy"
        className="l-mockup-bg"
      />
      <div className="l-mockup-glass">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: '#99a0b0' }}>Loyalty Studio · Cost Guard</div>
            <div style={{ fontSize: 24, fontWeight: 500, color: '#fff' }}>
              8 / 10 Stamps{' '}
              <span style={{ fontSize: 12, color: '#4de3ac', fontWeight: 500 }}>4.8% Safe</span>
            </div>
          </div>
          <span
            style={{
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 999,
              background: 'rgba(226, 154, 94, 0.16)',
              color: '#f5cfa8',
            }}
          >
            VIP Tier
          </span>
        </div>

        {/* Visual Stamp Dots */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 8,
            marginBottom: 16,
          }}
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const filled = idx < 8
            return (
              <div
                key={idx}
                style={{
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 600,
                  background: filled
                    ? 'linear-gradient(135deg, #ffffff 0%, #dbe3ef 100%)'
                    : 'rgba(255,255,255,0.05)',
                  color: filled ? '#080c12' : '#99a0b0',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                {filled ? '★' : idx + 1}
              </div>
            )
          })}
        </div>

        {/* Progress Bars */}
        <div style={{ display: 'grid', gap: 10 }}>
          {[
            { label: 'Points + Cashback Wallet', val: '78%', note: '240 active' },
            { label: 'Birthday & Referral Rewards', val: '62%', note: '+42 repeat visits' },
          ].map((item) => (
            <div key={item.label}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11.5,
                  marginBottom: 5,
                }}
              >
                <span style={{ color: '#fff' }}>{item.label}</span>
                <span style={{ color: '#99a0b0' }}>{item.note}</span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: item.val,
                    height: '100%',
                    borderRadius: 999,
                    background: '#ffffff',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function CounterAndDriveMockup() {
  return (
    <div className="l-mockup-frame">
      <img
        src="/images/feature-backdrop.jpg"
        alt=""
        loading="lazy"
        className="l-mockup-bg"
      />
      <div className="l-mockup-glass">
        <div style={{ fontSize: 12, color: '#99a0b0', marginBottom: 4 }}>
          Counter Mode &amp; Google Drive
        </div>
        <div style={{ fontSize: 22, fontWeight: 500, color: '#fff', marginBottom: 14 }}>
          Your Drive. Instant Proxy.
        </div>

        <div style={{ display: 'grid', gap: 9 }}>
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(34, 197, 139, 0.1)',
              border: '1px solid rgba(34, 197, 139, 0.28)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
            }}
          >
            <div>
              <div style={{ color: '#fff', fontWeight: 500 }}>Lustre - Shop Media</div>
              <div style={{ color: '#99a0b0', fontSize: 11 }}>drive.file scope · Verified</div>
            </div>
            <span style={{ color: '#4de3ac', fontWeight: 600 }}>Connected</span>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
            }}
          >
            <div>
              <div style={{ color: '#fff', fontWeight: 500 }}>PIN-Protected Redeem</div>
              <div style={{ color: '#99a0b0', fontSize: 11 }}>Atomic ledger · 10-min undo</div>
            </div>
            <span style={{ color: '#fff', fontWeight: 600 }}>₹1,250</span>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
            }}
          >
            <div>
              <div style={{ color: '#fff', fontWeight: 500 }}>Enquiries &amp; Reviews Inbox</div>
              <div style={{ color: '#99a0b0', fontSize: 11 }}>1-tap WhatsApp reply</div>
            </div>
            <span style={{ color: '#f5cfa8', fontWeight: 600 }}>3 new</span>
          </div>
        </div>
      </div>
    </div>
  )
}
