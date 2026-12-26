const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
})

export const IconHome = ({ size }) => (
  <svg {...base(size)}>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
  </svg>
)

export const IconOrders = ({ size }) => (
  <svg {...base(size)}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
    <path d="M9 8h6M9 12h6M9 16h4" />
  </svg>
)

export const IconCustomers = ({ size }) => (
  <svg {...base(size)}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 7.5a3 3 0 0 1 0 5.8M18.5 14.5a5 5 0 0 1 3 5.5" />
  </svg>
)

export const IconMenu = ({ size }) => (
  <svg {...base(size)}>
    <path d="M4 4v7a3 3 0 0 0 6 0V4M7 11v10M15 4c0 3 2 5 2 8v9M17 4v8" />
  </svg>
)

export const IconMore = ({ size }) => (
  <svg {...base(size)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)

export const IconPlusCircle = ({ size }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
)

export const IconGift = ({ size }) => (
  <svg {...base(size)}>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13" />
    <path d="M12 8c-1.5-3-5-3-5-1s2.5 1 5 1 5 1 5-1-3.5-2-5 1" />
  </svg>
)

export const IconQr = ({ size }) => (
  <svg {...base(size)}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h.01" />
  </svg>
)

export const IconOffer = ({ size }) => (
  <svg {...base(size)}>
    <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
  </svg>
)

export const IconGlobe = ({ size }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
  </svg>
)

export const IconTable = ({ size }) => (
  <svg {...base(size)}>
    <path d="M3 9h18M5 9v10M19 9v10M4 13h16" />
    <rect x="6" y="4" width="12" height="5" rx="1" />
  </svg>
)

export const IconChevronRight = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
)

export const IconArrowLeft = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="m15 6-6 6 6 6" />
  </svg>
)

export const IconExternal = ({ size = 14 }) => (
  <svg {...base(size)}>
    <path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
)

export const IconPlus = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const IconPrint = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" />
    <rect x="6" y="14" width="12" height="7" rx="1" />
  </svg>
)

export const IconCopy = ({ size = 15 }) => (
  <svg {...base(size)}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
  </svg>
)

export const IconEdit = ({ size = 15 }) => (
  <svg {...base(size)}>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
)

export const IconTrash = ({ size = 15 }) => (
  <svg {...base(size)}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3" />
  </svg>
)

export const IconDownload = ({ size = 15 }) => (
  <svg {...base(size)}>
    <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
)

export const IconStar = ({ size }) => (
  <svg {...base(size)}>
    <polygon points="12 3 15 9 21 9.8 16.5 14 17.6 20 12 17 6.4 20 7.5 14 3 9.8 9 9" />
  </svg>
)

export const IconStore = ({ size }) => (
  <svg {...base(size)}>
    <path d="M4 9 6 4h12l2 5M4 9a3 3 0 0 0 5.3 2A3 3 0 0 0 14.7 11 3 3 0 0 0 20 9M5 12v8h14v-8M10 20v-4h4v4" />
  </svg>
)

export const IconKey = ({ size }) => (
  <svg {...base(size)}>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 9-9m-4 4 2 2m-4-0 2 2" />
  </svg>
)

export const IconHelp = ({ size }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2-2.5 4M12 17h.01" />
  </svg>
)

export const IconLogout = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 17l5-5-5-5M21 12H9" />
  </svg>
)

export const IconSearch = ({ size = 16 }) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

export const IconInstagram = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
)

export const IconFacebook = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v5h4v-5h3.2l.8-4H13V9c0-.6.4-1 1-1z" />
  </svg>
)

export const IconYoutube = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="4" />
    <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
  </svg>
)

export const IconWhatsApp = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20l1.2-5.2A8.5 8.5 0 1 1 21 11.5z" />
    <path d="M9.5 9.5c.3 1.7 2.8 4.2 4.5 4.5l1.3-1.2" />
  </svg>
)

export const IconSparkle = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M12 3l2.1 5.9L20 11l-5.9 2.1L12 19l-2.1-5.9L4 11l5.9-2.1L12 3z" />
    <path d="M19 3v3M17.5 4.5h3M5 18v2M4 19h2" />
  </svg>
)

export const IconSend = ({ size = 16 }) => (
  <svg {...base(size)}>
    <path d="M22 2L11 13" />
    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
  </svg>
)

export const IconClose = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
)

export const IconRefresh = ({ size = 15 }) => (
  <svg {...base(size)}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
)

export const IconShield = ({ size = 17 }) => (
  <svg {...base(size)}>
    <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)
