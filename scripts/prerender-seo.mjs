import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GUIDES, PLAY_STORE_URL, PLAY_TESTING_URL, SITE_ORIGIN, UNENDLESS_URL } from '../src/data/guidesData.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')
const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function replaceMeta(html, { title, description, canonical, keywords, ogType = 'website', extraSchema = null }) {
  let out = html
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${esc(canonical)}" />`)
  out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${esc(description)}" />`)
  out = out.replace(/<meta property="og:type" content="[^"]*"\s*\/>/, `<meta property="og:type" content="${esc(ogType)}" />`)
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${esc(canonical)}" />`)
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${esc(title)}" />`)
  out = out.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${esc(description)}" />`)
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${esc(title)}" />`)
  out = out.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${esc(description)}" />`)
  if (keywords) {
    out = out.replace(/<meta\s+name="keywords"\s+content="[^"]*"\s*\/>/, `<meta name="keywords" content="${esc(keywords)}" />`)
  }
  if (extraSchema) {
    const tag = `<script type="application/ld+json">${JSON.stringify(extraSchema)}</script>\n  </head>`
    out = out.replace('</head>', tag)
  }
  return out
}

function injectRoot(html, innerHtml) {
  return html.replace(
    /<div id="root">[\s\S]*?<\/div>\s*<noscript>/,
    `<div id="root">${innerHtml}</div>\n    <noscript>`,
  )
}

function writeRoute(routePath, html) {
  const targetDir = routePath === '/' ? distDir : path.join(distDir, routePath.replace(/^\/+/, ''))
  fs.mkdirSync(targetDir, { recursive: true })
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8')
  console.log(`prerendered: ${routePath}`)
}

const navLinks = `
  <header style="padding:20px 24px;border-bottom:1px solid rgba(255,255,255,0.08);display:flex;gap:18px;flex-wrap:wrap;align-items:center;max-width:1080px;margin:0 auto">
    <a href="/" style="color:#fff;font-weight:700;text-decoration:none">Lustre</a>
    <a href="/guides" style="color:#c4ccda;text-decoration:none">Guides</a>
    <a href="/download" style="color:#c4ccda;text-decoration:none">Download App</a>
    <a href="/support" style="color:#c4ccda;text-decoration:none">Support</a>
    <a href="/app" style="color:#fff;text-decoration:none">Open Web App</a>
  </header>`

const footerHtml = `
  <footer style="padding:28px 24px;border-top:1px solid rgba(255,255,255,0.08);max-width:1080px;margin:40px auto 0;color:#99a0b0;font-size:14px">
    <p>© 2026 Lustre · A <a href="${UNENDLESS_URL}" style="color:#fff">UNENDLESS Global</a> venture · Built by Swarnadeep Mukherjee</p>
    <p>
      <a href="/guides" style="color:#c4ccda">Guides</a> ·
      <a href="/download" style="color:#c4ccda">Download</a> ·
      <a href="/support" style="color:#c4ccda">Support</a> ·
      <a href="/privacy" style="color:#c4ccda">Privacy Policy</a> ·
      <a href="/terms" style="color:#c4ccda">Terms &amp; Conditions</a> ·
      <a href="${PLAY_TESTING_URL}" style="color:#c4ccda">Google Play Beta</a>
    </p>
  </footer>`

// 1. Homepage (/) — full semantic HTML matching Home.jsx
const homeBody = `
  <div style="background:#080c12;color:#fff;font-family:Onest,Inter,system-ui,sans-serif;min-height:100vh">
    ${navLinks}
    <main style="max-width:960px;margin:0 auto;padding:48px 24px;line-height:1.65">
      <h1 style="font-size:48px;margin:0 0 12px">Lustre</h1>
      <p style="font-size:19px;color:#cfd6e3;max-width:640px">
        An Android and web app for restaurants, cafés, and local businesses to run permanent table QR
        menus, WhatsApp ordering, loyalty points, AI menu photo scanning, and a simple shop website.
      </p>
      <p style="margin:24px 0">
        <a href="/app" style="color:#fff;font-weight:600;margin-right:16px">Open web app</a>
        <a href="/download" style="color:#fff;font-weight:600;margin-right:16px">Download Android app</a>
        <a href="${PLAY_TESTING_URL}" style="color:#c4ccda">Join Google Play Beta</a>
      </p>
      <section>
        <h2>Simple tools for restaurants and cafés</h2>
        <ul>
          <li><strong>Table QR codes:</strong> Generate one permanent QR link per table, rename tables anytime, and print A4/A5 table tents.</li>
          <li><strong>Orders saved &amp; sent on WhatsApp:</strong> Server-calculated INR totals saved before opening WhatsApp.</li>
          <li><strong>Loyalty points &amp; rewards:</strong> Custom percentage or visit rules, birthday offer verification, and free-item redemption.</li>
          <li><strong>AI menu photo scan:</strong> Digitize printed menus in English, Hindi, or Bengali with zero API key setup.</li>
          <li><strong>Simple shop website:</strong> Custom @username link with hours, maps, address, and social handles.</li>
          <li><strong>Google Drive photo backup:</strong> Optional backup using restricted drive.file access.</li>
        </ul>
      </section>
      <section>
        <h2>Guides &amp; Playbooks</h2>
        <ul>
          ${GUIDES.map((g) => `<li><a href="/guides/${g.slug}" style="color:#e2e8f0">${esc(g.title)}</a> — ${esc(g.summary)}</li>`).join('\n          ')}
        </ul>
      </section>
      <section>
        <h2>Contact Lustre</h2>
        <p>WhatsApp: +91 98315 41520 · Email: connectlustre@gmail.com · Instagram: @connectlustre · Parent company: <a href="${UNENDLESS_URL}" style="color:#e2e8f0">UNENDLESS Global</a></p>
      </section>
    </main>
    ${footerHtml}
  </div>`

writeRoute('/', injectRoot(baseHtml, homeBody))

// 2. Guides hub (/guides)
const guidesHubHtml = injectRoot(
  replaceMeta(baseHtml, {
    title: 'Lustre Guides — QR Menus, WhatsApp Ordering, Loyalty & AI Menu Scanning',
    description:
      'Step-by-step guides for restaurants, cafés, and local shops using Lustre (connectlustre.pages.dev) for permanent table QR menus, WhatsApp ordering, loyalty rewards, and AI menu scanning.',
    canonical: `${SITE_ORIGIN}/guides`,
    keywords: 'Lustre guides, Lustre app tutorial, table QR menu guide, WhatsApp ordering India, AI menu scanner',
    extraSchema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Lustre Guides & Playbooks',
      url: `${SITE_ORIGIN}/guides`,
      hasPart: GUIDES.map((g) => ({
        '@type': 'Article',
        headline: g.title,
        url: `${SITE_ORIGIN}/guides/${g.slug}`,
      })),
    },
  }),
  `<div style="background:#080c12;color:#fff;font-family:Onest,Inter,system-ui,sans-serif;min-height:100vh">
    ${navLinks}
    <main style="max-width:860px;margin:0 auto;padding:48px 24px;line-height:1.65">
      <h1>Lustre Guides &amp; Playbooks</h1>
      <p style="color:#cfd6e3">Practical guides for restaurants, cafés, and local shops using Lustre.</p>
      ${GUIDES.map((g) => `<article style="margin:26px 0;padding:18px;border:1px solid rgba(255,255,255,0.1);border-radius:12px">
        <h2><a href="/guides/${g.slug}" style="color:#fff">${esc(g.title)}</a></h2>
        <p style="color:#cfd6e3">${esc(g.summary)}</p>
      </article>`).join('\n')}
    </main>
    ${footerHtml}
  </div>`,
)
writeRoute('/guides', guidesHubHtml)

// 3. Individual guide articles (/guides/:slug)
for (const g of GUIDES) {
  const canonical = `${SITE_ORIGIN}/guides/${g.slug}`
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: g.title,
        description: g.description,
        datePublished: g.publishedAt,
        dateModified: g.updatedAt,
        mainEntityOfPage: canonical,
        author: { '@type': 'Person', name: 'Swarnadeep Mukherjee', url: 'https://www.linkedin.com/in/swarnadeepmukherjee-unendless/' },
        publisher: {
          '@type': 'Organization',
          name: 'UNENDLESS Global',
          url: UNENDLESS_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon-512x512.png` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Lustre', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_ORIGIN}/guides` },
          { '@type': 'ListItem', position: 3, name: g.title, item: canonical },
        ],
      },
      ...(g.faq?.length
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: g.faq.map((item) => ({
                '@type': 'Question',
                name: item.q,
                acceptedAnswer: { '@type': 'Answer', text: item.a },
              })),
            },
          ]
        : []),
    ],
  }

  const body = `<div style="background:#080c12;color:#fff;font-family:Onest,Inter,system-ui,sans-serif;min-height:100vh">
    ${navLinks}
    <main style="max-width:780px;margin:0 auto;padding:48px 24px;line-height:1.7">
      <article>
        <p><a href="/guides" style="color:#99a0b0">← All Lustre guides</a></p>
        <h1>${esc(g.title)}</h1>
        <p style="color:#cfd6e3;font-size:17px">${esc(g.description)}</p>
        ${g.sections
          .map(
            (s) => `<section>
          <h2>${esc(s.heading)}</h2>
          ${(s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('\n')}
          ${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        </section>`,
          )
          .join('\n')}
        ${g.faq?.length ? `<section><h2>Frequently asked questions</h2>${g.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('\n')}</section>` : ''}
        <p><a href="/app" style="color:#fff">Open Lustre web app</a> · <a href="/download" style="color:#fff">Download Android app</a> · <a href="${PLAY_TESTING_URL}" style="color:#c4ccda">Join Google Play Beta</a></p>
      </article>
    </main>
    ${footerHtml}
  </div>`

  writeRoute(
    `/guides/${g.slug}`,
    injectRoot(
      replaceMeta(baseHtml, {
        title: g.seoTitle,
        description: g.description,
        canonical,
        keywords: g.keywords.join(', '),
        ogType: 'article',
        extraSchema: schema,
      }),
      body,
    ),
  )
}

// 4. Download page (/download)
writeRoute(
  '/download',
  injectRoot(
    replaceMeta(baseHtml, {
      title: 'Download Lustre Android App (v1.7.1) — QR Menus, Ordering & Loyalty',
      description:
        'Download the official Lustre Android app (dev.uselustre.lustre) for restaurants and cafés. Create table QR menus, take WhatsApp orders, scan printed menus with AI, and run loyalty points.',
      canonical: `${SITE_ORIGIN}/download`,
      keywords: 'download Lustre app, Lustre APK, Lustre Play Store, dev.uselustre.lustre, restaurant QR menu app Android',
    }),
    `<div style="background:#080c12;color:#fff;font-family:Onest,Inter,system-ui,sans-serif;min-height:100vh">
      ${navLinks}
      <main style="max-width:740px;margin:0 auto;padding:48px 24px;line-height:1.7">
        <h1>Download Lustre for Android</h1>
        <p>Official Lustre Android app (v1.7.1, package <code>dev.uselustre.lustre</code>, Android 6.0+).</p>
        <p>
          <a href="${PLAY_TESTING_URL}" style="color:#fff;font-weight:600">Join Google Play Closed Testing Beta</a> ·
          <a href="${PLAY_STORE_URL}" style="color:#c4ccda">Open on Google Play</a> ·
          <a href="/app" style="color:#c4ccda">Use Lustre in browser</a>
        </p>
      </main>
      ${footerHtml}
    </div>`,
  ),
)

// 5. Support page (/support)
writeRoute(
  '/support',
  injectRoot(
    replaceMeta(baseHtml, {
      title: 'Support — Lustre Restaurant QR Menu & Loyalty App',
      description: 'Get help with Lustre setup, table QR codes, WhatsApp ordering, loyalty points, AI menu scanning, or account requests. Contact connectlustre@gmail.com or WhatsApp +91 98315 41520.',
      canonical: `${SITE_ORIGIN}/support`,
      keywords: 'Lustre support, Lustre contact, connectlustre@gmail.com, Lustre help',
    }),
    `<div style="background:#080c12;color:#fff;font-family:Onest,Inter,system-ui,sans-serif;min-height:100vh">
      ${navLinks}
      <main style="max-width:740px;margin:0 auto;padding:48px 24px;line-height:1.7">
        <h1>Lustre Support</h1>
        <p>Email: <a href="mailto:connectlustre@gmail.com" style="color:#fff">connectlustre@gmail.com</a></p>
        <p>WhatsApp: <a href="https://wa.me/919831541520" style="color:#fff">+91 98315 41520</a></p>
        <p>Instagram: <a href="https://www.instagram.com/connectlustre/" style="color:#fff">@connectlustre</a></p>
      </main>
      ${footerHtml}
    </div>`,
  ),
)
