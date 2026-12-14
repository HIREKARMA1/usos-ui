/**
 * SINGLE SOURCE OF TRUTH — HireKarma brand palette + derived tokens for U.S.O.S.
 * Change colors, fonts, radii, shadows here only.
 *
 * Brand palette (6 colors):
 *   blue   #1b52a4  — primary actions, logo, links
 *   sky    #00a2e5  — secondary, info, highlights
 *   yellow #fec40d  — warnings, badges
 *   orange #f58020  — accent CTAs, emphasis
 *   red    #d64246  — errors, destructive
 *   green  #098855  — success, active states
 */
module.exports = {
  fonts: {
    sans: 'Inter',
    display: 'DM Sans',
    mono: 'JetBrains Mono',
  },
  radius: {
    sm: '0.375rem',
    md: '0.5rem',
    lg: '0.75rem',
    xl: '1rem',
    full: '9999px',
  },
  brand: {
    blue: '#1b52a4',
    sky: '#00a2e5',
    yellow: '#fec40d',
    orange: '#f58020',
    red: '#d64246',
    green: '#098855',
  },
  colors: {
    primary: {
      50: '#eef0f3',
      100: '#d5d9e0',
      200: '#aeb6c3',
      300: '#7f8a9c',
      400: '#4d5a6e',
      500: '#1c2434',
      600: '#121820',
      700: '#0e131a',
      800: '#0a0e14',
      900: '#06080c',
    },
    secondary: {
      50: '#e6f7fd',
      100: '#b3e8f8',
      200: '#80d9f3',
      300: '#4dc9ee',
      400: '#26bbea',
      500: '#00a2e5',
      600: '#0091cc',
      700: '#007fb3',
      800: '#006d99',
      900: '#005b80',
    },
    accent: {
      yellow: '#fec40d',
      orange: '#f58020',
      red: '#d64246',
      green: '#098855',
    },
    neutral: {
      50: '#f8fafc',
      100: '#f1f5f9',
      200: '#e2e8f0',
      300: '#cbd5e1',
      400: '#94a3b8',
      500: '#64748b',
      600: '#475569',
      700: '#334155',
      800: '#1e293b',
      900: '#0f172a',
    },
    surface: {
      page: '#f6f1e8',
      card: '#ffffff',
      muted: '#efe8dc',
      soft: '#f6f1e8',
      hero: 'linear-gradient(165deg, #1c2434 0%, #2a3448 45%, #3d4654 100%)',
    },
    text: {
      primary: '#1c2434',
      secondary: '#5c6570',
      muted: '#6d7580',
      inverse: '#ffffff',
      link: '#1c2434',
      linkHover: '#121820',
    },
    border: {
      default: '#e6dfd4',
      strong: '#d9d1c5',
      focus: '#1c2434',
    },
    semantic: {
      success: '#098855',
      warning: '#fec40d',
      error: '#d64246',
      info: '#2f5bd3',
    },
    shadow: {
      sm: '0 1px 2px rgba(28, 36, 52, 0.06)',
      md: '0 4px 16px rgba(28, 36, 52, 0.08)',
      lg: '0 12px 40px rgba(28, 36, 52, 0.12)',
    },
  },
};
