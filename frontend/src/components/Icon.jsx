// Lightweight inline SVG icon set (Material Symbols Outlined style) — works offline.
const PATHS = {
  receipt_long: 'M4 3h16v18l-3-2-3 2-2-2-2 2-3-2-3 2V3zm3 4v2h10V7H7zm0 4v2h10v-2H7zm0 4v2h6v-2H7z',
  dashboard: 'M3 3h8v8H3V3zm10 0h8v5h-8V3zM3 13h8v8H3v-8zm10 3h8v5h-8v-5z',
  add_circle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z',
  list_alt: 'M3 4h18v2H3V4zm0 5h18v2H3V9zm0 5h18v2H3v-2zm0 5h12v2H3v-2z',
  bar_chart: 'M4 20h16v2H4v-2zm2-8h3v7H6v-7zm5-6h3v13h-3V6zm5 3h3v10h-3V9z',
  account_tree: 'M10 3h4v4h-4V3zM3 13h4v4H3v-4zm14 0h4v4h-4v-4zM10 17h4v4h-4v-4zM12 7v2H5v4h2v2H3v-6h7V7h2zm0 0v2h7v4h-2v2h4v-6h-7V7h-2zm0 10v2H5v-2h7zm0 0v2h7v-2h-7z',
  savings: 'M4 10h16v10H4V10zm2 2v6h12v-6H6zm-2-6h16v2H4V6zm10 1h2v2h-2V7z',
  notifications_active: 'M12 2a6 6 0 0 0-6 6v4l-2 3v1h16v-1l-2-3V8a6 6 0 0 0-6-6zm-3 16h6a3 3 0 0 1-6 0z',
  storefront: 'M4 4h16l2 5v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V6L4 4zm2 9.9A5 5 0 0 0 12 18a5 5 0 0 0 6-4.1V20H6v-6.1z',
  verified: 'M12 2l2.4 2.1 3.2-.3 1 3 2.7 1.8-1 3 1 3-2.7 1.8-1 3-3.2-.3L12 22l-2.4-2.1-3.2.3-1-3L2.7 15.4l1-3-1-3 2.7-1.8 1-3 3.2.3L12 2zm-1.2 12.8l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z',
  group: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-6 1.8-6 4v2h12v-2c0-2.2-2.7-4-6-4zm7-3a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c2 0 5 1.1 5 3.2V19h-4v-2c0-1.5-.8-2.7-2-3.5.3-.1.6-.1 1-.1z',
  menu: 'M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z',
  close: 'M6 4.3 12 10.3l6-6 1.7 1.7-6 6 6 6L18 19.7l-6-6-6 6L4.3 18l6-6-6-6L6 4.3z',
  refresh: 'M17.6 6.4A8 8 0 0 0 4 12h2a6 6 0 0 1 10.2-4.2L14 10h7V3l-3.4 3.4zM6.4 17.6A8 8 0 0 0 20 12h-2a6 6 0 0 1-10.2 4.2L10 14H3v7l3.4-3.4z',
  payments: 'M2 5h20v14H2V5zm2 3v2h16V8H4zm0 5v5h16v-5H4zm2 2h6v2H6v-2z',
  pie_chart: 'M11 2a10 10 0 1 0 11 11h-11V2zm2 0v9h9A10 10 0 0 0 13 2z',
  schedule: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm1 3v6l5 3-1 1.7-6-3.7V7h2z',
  warning: 'M1 21 12 2l11 19H1zm11-3a1.4 1.4 0 1 0 0 2.8A1.4 1.4 0 0 0 12 18zm-1-7v5h2v-5h-2z',
  inbox: 'M4 4h16l2 9v7H2v-7L4 4zm0 2L2.8 12H7a5 5 0 0 0 10 0h4.2L20 6H4zm0 8v5h16v-5h-3a7 7 0 0 1-10 0H4z',
  error: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  arrow_forward: 'M12 4l-1.4 1.4L16.2 11H4v2h12.2l-5.6 5.6L12 20l8-8-8-8z',
  upload_file: 'M5 3h9l5 5v13H5V3zm8 1.5V9h4.5L13 4.5zM12 11l-4 4h3v4h2v-4h3l-4-4z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
  check_circle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.8-5-5 1.4-1.4 3.6 3.6 6.2-6.2 1.4 1.4-7.6 7.6z',
  search_off: 'M15.5 14h-.8l-.3-.3A6 6 0 1 0 14 15.5v.8l5 5 1.5-1.5-5-5zM10 13a3 3 0 1 1 0-6 3 3 0 0 1 0 6z',
  receipt: 'M4 2h16v20l-3-2-3 2-2-2-2 2-3-2-3 2V2zm3 4v2h10V6H7zm0 4v2h10v-2H7zm0 4v2h6v-2H7z',
  image: 'M3 3h18v18H3V3zm2 2v14h14V5H5zm2 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 7 4-4 3 3 2-2 4 4H7z',
  add: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z',
  edit: 'M3 17.2V21h3.8L18.3 9.5l-3.8-3.8L3 17.2zM21 6.8l-2.7 2.7-3.8-3.8L17.3 3a1.4 1.4 0 0 1 2 0l1.7 1.7a1.4 1.4 0 0 1 0 2.1z',
  delete: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  visibility: 'M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  picture_as_pdf: 'M4 2h11l5 5v15H4V2zm10 1.5V8h4.5L14 3.5zM7 12h10v6H7v-6zm1.5 1.5v3h7v-3h-7zM7 20h10v1.5H7V20z',
  download: 'M11 3h2v10l3.5-3.5 1.4 1.4L12 17.8l-5.9-5.9 1.4-1.4L11 13V3zM4 19h16v2H4v-2z',
  play_arrow: 'M8 5v14l11-7L8 5z',
  trending_up: 'M3 17.5 9.5 11l4 4L21 7.5 19.5 6 13.5 12l-4-4L1.5 16l1.5 1.5zM16 6h5v5h-2V8.4l-4.3 4.3-1.4-1.4L18.6 7H16V6z',
}

export default function Icon({ name, size = 20, className = '' }) {
  const d = PATHS[name] || PATHS.info
  return (
    <span className={`sc-icon ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
        <path d={d} />
      </svg>
    </span>
  )
}
