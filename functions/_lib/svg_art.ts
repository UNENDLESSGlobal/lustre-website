/**
 * Original SVG artwork, contrast color calculations, and crisp inline icons
 * so public shop websites never have empty boxes or third-party font/icon waterfalls.
 */

export function getContrastInk(hexColor: string): '#14201E' | '#FFFFFF' {
  const clean = hexColor.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.42 ? '#14201E' : '#FFFFFF';
}

export function getHeroIllustrationSvg(businessType: string, accentHex: string): string {
  const accent = /^#[0-9A-Fa-f]{6}$/.test(accentHex) ? accentHex : '#0B6B5D';
  switch (businessType) {
    case 'restaurant':
      return `<svg viewBox="0 0 360 220" width="360" height="220" role="img" aria-label="Culinary illustration" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:18px;display:block">
        <defs><linearGradient id="g-rest" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/><stop offset="100%" stop-color="#E8B04B" stop-opacity="0.22"/></linearGradient></defs>
        <rect width="360" height="220" rx="18" fill="url(#g-rest)"/>
        <circle cx="180" cy="112" r="68" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
        <circle cx="180" cy="112" r="46" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-dasharray="5 4" stroke-width="1.5"/>
        <path d="M162 96c0 16 14 28 32 24 8-2 14-10 12-18-2-10-14-14-24-12-10 2-20-2-20 6z" fill="${accent}" opacity="0.82"/>
        <rect x="86" y="70" width="8" height="84" rx="4" fill="${accent}" opacity="0.55"/>
        <rect x="266" y="70" width="8" height="84" rx="4" fill="${accent}" opacity="0.55"/>
      </svg>`;
    case 'cafe':
      return `<svg viewBox="0 0 360 200" width="360" height="200" role="img" aria-label="Café cup illustration" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:18px;display:block">
        <rect width="360" height="200" rx="18" fill="${accent}" fill-opacity="0.1"/>
        <path d="M135 88h90v44a45 45 0 0 1-90 0V88z" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
        <path d="M225 96h16a14 14 0 0 1 0 28h-16" fill="none" stroke="${accent}" stroke-width="3"/>
        <ellipse cx="180" cy="158" rx="76" ry="10" fill="${accent}" fill-opacity="0.22"/>
        <path d="M162 68c0-10 8-14 6-22M182 66c0-10 8-14 6-22M202 68c0-10 8-14 6-22" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.7"/>
      </svg>`;
    case 'salon':
      return `<svg viewBox="0 0 360 220" width="360" height="220" role="img" aria-label="Salon wellness arch" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:24px;display:block">
        <rect width="360" height="220" rx="24" fill="${accent}" fill-opacity="0.12"/>
        <path d="M90 220V110a90 90 0 0 1 180 0v110H90z" fill="#FFFFFF" opacity="0.9"/>
        <circle cx="180" cy="96" r="34" fill="${accent}" fill-opacity="0.18"/>
        <path d="M180 54l6 18 18 6-18 6-6 18-6-18-18-6 18-6z" fill="${accent}"/>
      </svg>`;
    case 'gym':
      return `<svg viewBox="0 0 360 200" width="360" height="200" role="img" aria-label="Fitness vector graphic" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:14px;display:block">
        <rect width="360" height="200" rx="14" fill="#1E293B"/>
        <polygon points="0,200 120,0 165,0 45,200" fill="${accent}" opacity="0.28"/>
        <rect x="115" y="94" width="130" height="12" rx="6" fill="#F8FAFC"/>
        <rect x="92" y="64" width="22" height="72" rx="6" fill="${accent}"/>
        <rect x="246" y="64" width="22" height="72" rx="6" fill="${accent}"/>
        <rect x="74" y="76" width="14" height="48" rx="4" fill="#94A3B8"/>
        <rect x="272" y="76" width="14" height="48" rx="4" fill="#94A3B8"/>
      </svg>`;
    case 'grocery':
      return `<svg viewBox="0 0 360 190" width="360" height="190" role="img" aria-label="Fresh grocery basket" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:16px;display:block">
        <rect width="360" height="190" rx="16" fill="${accent}" fill-opacity="0.1"/>
        <circle cx="145" cy="84" r="24" fill="#F59E0B" opacity="0.85"/>
        <circle cx="190" cy="76" r="26" fill="#10B981" opacity="0.85"/>
        <circle cx="222" cy="92" r="20" fill="${accent}" opacity="0.85"/>
        <path d="M110 96h140l-16 58H126L110 96z" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
      </svg>`;
    case 'boutique':
      return `<svg viewBox="0 0 360 220" width="360" height="220" role="img" aria-label="Fashion lookbook motif" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:10px;display:block">
        <rect width="360" height="220" rx="10" fill="${accent}" fill-opacity="0.09"/>
        <rect x="64" y="34" width="104" height="152" rx="6" fill="#FFFFFF" stroke="${accent}" stroke-width="2"/>
        <rect x="192" y="54" width="104" height="132" rx="6" fill="${accent}" fill-opacity="0.18"/>
        <path d="M180 42c10 0 18 8 18 16 0 12-18 14-18 22l-44 26h88l-44-26" fill="none" stroke="${accent}" stroke-width="2.5"/>
      </svg>`;
    case 'repair':
      return `<svg viewBox="0 0 360 190" width="360" height="190" role="img" aria-label="Device repair trust graphic" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:12px;display:block">
        <rect width="360" height="190" rx="12" fill="${accent}" fill-opacity="0.1"/>
        <path d="M180 34l58 22v44c0 38-24 62-58 76-34-14-58-38-58-76V56l58-22z" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
        <path d="M158 100l15 15 30-32" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    case 'tuition':
      return `<svg viewBox="0 0 360 200" width="360" height="200" role="img" aria-label="Education books graphic" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:16px;display:block">
        <rect width="360" height="200" rx="16" fill="${accent}" fill-opacity="0.11"/>
        <path d="M180 54l84 34-84 34-84-34 84-34z" fill="${accent}" opacity="0.88"/>
        <path d="M126 106v32c0 12 24 22 54 22s54-10 54-22v-32" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
      </svg>`;
    case 'pharmacy':
      return `<svg viewBox="0 0 360 190" width="360" height="190" role="img" aria-label="Pharmacy cross graphic" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:16px;display:block">
        <rect width="360" height="190" rx="16" fill="${accent}" fill-opacity="0.1"/>
        <circle cx="180" cy="95" r="58" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
        <rect x="167" y="61" width="26" height="68" rx="6" fill="${accent}"/>
        <rect x="146" y="82" width="68" height="26" rx="6" fill="${accent}"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 360 190" width="360" height="190" role="img" aria-label="Shopfront illustration" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:18px;display:block">
        <rect width="360" height="190" rx="18" fill="${accent}" fill-opacity="0.11"/>
        <rect x="104" y="66" width="152" height="84" rx="12" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
        <path d="M96 66l14-26h140l14 26H96z" fill="${accent}" opacity="0.86"/>
      </svg>`;
  }
}

export function svgIcon(name: string): string {
  const icons: Record<string, string> = {
    phone: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.86 19.86 0 0 1 3.09 5.18 2 2 0 0 1 5.11 3h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L9.09 10.91a16 16 0 0 0 4 4l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    map: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    shield: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    star: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    whatsapp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.66 15l-1.3 4.75 4.86-1.27A10 10 0 1 0 12 2zm5.5 14.1c-.24.67-1.4 1.28-1.93 1.36-.5.08-1.12.11-1.8-.11-.42-.13-.95-.31-1.63-.6-2.88-1.24-4.76-4.14-4.9-4.33-.15-.19-1.17-1.56-1.17-2.97 0-1.42.74-2.11 1-2.4.27-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.1.98 2.02 1.29 2.31 1.43.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.27.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.36z"/></svg>',
  };
  return icons[name] ?? icons.check;
}
