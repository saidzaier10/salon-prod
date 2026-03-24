// 🏆 Design System LUXE - Or & Noir Premium
export const DESIGN_TOKENS_LUXE = {
  colors: {
    // Or Luxury
    gold: {
      main: '#D4AF37',
      light: '#F4D03F',
      dark: '#B8860B',
      accent: '#FFD700',
    },

    // Noir Premium
    black: {
      main: '#0F0F0F',
      soft: '#1A1A1A',
      darker: '#050505',
    },

    // Neutres Premium
    white: '#FFFFFF',
    silver: '#C0C0C0',
    lightGray: '#F5F5F5',
    darkGray: '#2A2A2A',

    // Status Luxe
    success: '#2ECC71',
    error: '#E74C3C',
    warning: '#F39C12',

    text: {
      primary: '#FFFFFF',
      secondary: '#C0C0C0',
      dark: '#0F0F0F',
    },
  },

  // Gradients Premium
  gradients: {
    goldBlack: 'linear-gradient(135deg, #D4AF37 0%, #0F0F0F 100%)',
    blackGold: 'linear-gradient(135deg, #0F0F0F 0%, #D4AF37 100%)',
    goldWhite: 'linear-gradient(135deg, #F4D03F 0%, #FFFFFF 100%)',
    blackSilver: 'linear-gradient(135deg, #0F0F0F 0%, #C0C0C0 100%)',
    goldAccent: 'linear-gradient(135deg, #FFD700 0%, #D4AF37 100%)',
    darkSubtle: 'linear-gradient(135deg, #1A1A1A 0%, #0F0F0F 100%)',
    luxe: 'linear-gradient(135deg, #D4AF37 0%, #0F0F0F 50%, #C0C0C0 100%)',
  },

  // Spacing Premium (généreux)
  spacing: {
    xs: '2px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
    xxxl: '64px',
  },

  // Border Radius Premium
  radius: {
    sm: '2px',
    md: '6px',
    lg: '12px',
    xl: '20px',
  },

  // Typography Premium
  typography: {
    h1: {
      size: '48px',
      weight: 700,
      lineHeight: '1.1',
      letterSpacing: '-1px',
    },
    h2: {
      size: '36px',
      weight: 700,
      lineHeight: '1.2',
      letterSpacing: '-0.5px',
    },
    h3: {
      size: '24px',
      weight: 600,
      lineHeight: '1.3',
    },
    body: {
      size: '15px',
      weight: 400,
      lineHeight: '1.6',
    },
    small: {
      size: '13px',
      weight: 400,
      lineHeight: '1.5',
    },
    label: {
      size: '12px',
      weight: 600,
      lineHeight: '1.4',
      letterSpacing: '0.5px',
      textTransform: 'uppercase',
    },
    button: {
      size: '15px',
      weight: 600,
      lineHeight: '1.5',
      letterSpacing: '0.3px',
    },
  },

  // Shadows Luxe (Glassmorphism)
  shadows: {
    sm: '0 2px 8px rgba(212, 175, 55, 0.08)',
    md: '0 8px 24px rgba(15, 15, 15, 0.15)',
    lg: '0 16px 48px rgba(212, 175, 55, 0.15)',
    xl: '0 24px 64px rgba(15, 15, 15, 0.25)',
    gold: '0 0 20px rgba(212, 175, 55, 0.3)',
    goldGlow: '0 0 30px rgba(212, 175, 55, 0.4)',
    inset: 'inset 0 0 20px rgba(212, 175, 55, 0.1)',
  },

  // Transitions Premium
  transitions: {
    fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    normal: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
    slow: '500ms cubic-bezier(0.4, 0, 0.2, 1)',
    veryLong: '800ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  },

  // Breakpoints
  breakpoints: {
    xs: '320px',
    sm: '480px',
    md: '768px',
    lg: '1024px',
  },
};

// Helper Functions pour Composants
export const getStyleHelpers = () => ({
  // Flexbox utilities
  flexCenter: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  flexBetween: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  flexColumn: { display: 'flex', flexDirection: 'column' },

  // Premium container
  premiumCard: {
    backgroundColor: DESIGN_TOKENS_LUXE.colors.black.soft,
    borderRadius: DESIGN_TOKENS_LUXE.radius.lg,
    border: `1px solid ${DESIGN_TOKENS_LUXE.colors.gold.main}`,
    boxShadow: DESIGN_TOKENS_LUXE.shadows.lg,
    backdropFilter: 'blur(10px)',
  },

  // Luxury text
  luxeText: {
    color: DESIGN_TOKENS_LUXE.colors.white,
    textShadow: `0 2px 4px rgba(0,0,0,0.3)`,
  },

  // Gold accent button style
  goldButton: {
    background: DESIGN_TOKENS_LUXE.gradients.goldBlack,
    color: DESIGN_TOKENS_LUXE.colors.black.main,
    border: 'none',
    fontWeight: 600,
    cursor: 'pointer',
    transition: DESIGN_TOKENS_LUXE.transitions.normal,
  },

  // Truncate text
  truncate: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
});
