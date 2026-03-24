// Design System - Tokens for Modern & Minimalist UI
export const DESIGN_TOKENS = {
  // Color Palette
  colors: {
    primary: '#1A1A1A',
    primary_alt: '#2C2C2C',
    accent: '#B86F2C',
    accent_soft: '#C4A27A',
    accent2: '#7C9A7A',
    accent2_alt: '#1F3A3F',
    success: '#256648',
    error: '#B2402F',
    warning: '#6D4D22',

    // Neutrals (grayscale)
    white: '#FFFFFF',
    background: '#F5F5F2',
    border: '#D8D4CC',
    divider: '#E8E5DD',

    text: {
      primary: '#1A1A1A',
      secondary: '#3A3A3A',
      tertiary: '#6B6B6B',
      disabled: '#A8A39A',
      inverse: '#F5F5F2',
    },

    // Status backgrounds
    success_bg: '#E2EEE7',
    error_bg: '#F6E5E2',
    warning_bg: '#F2EADC',
    info_bg: '#E8ECE9',
    success_border: '#9CBEA8',
    error_border: '#D9A39A',
  },

  // Spacing (8px base unit)
  spacing: {
    xs: '4px',
    sm: '10px',
    md: '14px',
    lg: '18px',
    xl: '28px',
    xxl: '38px',
  },

  // Border Radius
  radius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '50%',
  },

  // Typography
  typography: {
    h1: {
      size: '32px',
      weight: 700,
      lineHeight: '1.2',
      letterSpacing: '-0.5px',
    },
    h2: {
      size: '24px',
      weight: 600,
      lineHeight: '1.3',
    },
    h3: {
      size: '18px',
      weight: 600,
      lineHeight: '1.5',
    },
    body: {
      size: '14px',
      weight: 400,
      lineHeight: '1.65',
    },
    small: {
      size: '12px',
      weight: 400,
      lineHeight: '1.55',
    },
    label: {
      size: '12px',
      weight: 500,
      lineHeight: '1.4',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
    },
    button: {
      size: '14px',
      weight: 500,
      lineHeight: '1.5',
    },
  },

  // Shadows
  shadows: {
    sm: '0 1px 2px rgba(26, 26, 26, 0.08)',
    md: '0 4px 8px rgba(26, 26, 26, 0.12)',
    lg: '0 10px 20px rgba(26, 26, 26, 0.14)',
    xl: '0 18px 30px rgba(26, 26, 26, 0.18)',
  },

  // Transitions
  transitions: {
    fast: '150ms ease-in-out',
    normal: '300ms ease-in-out',
    slow: '500ms ease-in-out',
  },

  // Breakpoints (mobile-first)
  breakpoints: {
    xs: '320px',
    sm: '480px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
  },
};

// Helper functions for commonly used style combinations
export const getStyleHelpers = () => ({
  // Flexbox centers
  flexCenter: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  flexStartCenter: { display: 'flex', alignItems: 'center' },
  flexBetween: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  flexColumn: { display: 'flex', flexDirection: 'column' },
  flexColumnCenter: { display: 'flex', flexDirection: 'column', alignItems: 'center' },

  // Text truncation
  truncate: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  multilineTruncate: (lines = 2) => ({
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
  }),

  // Common spacing
  fullContainer: { width: '100%', maxWidth: '480px', margin: '0 auto' },
});
