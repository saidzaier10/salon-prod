import { DESIGN_TOKENS, getStyleHelpers } from '../tokens/design-tokens';

const { colors, spacing, radius, typography, shadows, transitions } =
  DESIGN_TOKENS;
const helpers = getStyleHelpers();

// ════════════════════════════════════════════════════════════════════════════
// COMPOSANTS UI
// ════════════════════════════════════════════════════════════════════════════

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  onClick,
  style,
  className = '',
  ...props
}) {
  const variants = {
    primary: {
      background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primary_alt} 62%, ${colors.accent2_alt} 100%)`,
      color: colors.text.inverse,
      border: `1px solid rgba(26, 26, 26, 0.5)`,
      boxShadow: '0 10px 20px rgba(26, 26, 26, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
      hover: {
        boxShadow: '0 14px 24px rgba(26, 26, 26, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
        transform: 'translateY(-2px) scale(1.01)',
        borderColor: colors.accent_soft,
        filter: 'saturate(1.08)',
      },
    },
    secondary: {
      background: `linear-gradient(180deg, ${colors.white} 0%, #ECE8DF 100%)`,
      color: colors.text.primary,
      border: `1px solid ${colors.border}`,
      boxShadow: '0 4px 10px rgba(26, 26, 26, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      hover: {
        boxShadow: '0 10px 18px rgba(26, 26, 26, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        transform: 'translateY(-2px)',
        borderColor: colors.accent_soft,
      },
    },
    ghost: {
      background: 'rgba(245, 245, 242, 0.72)',
      color: colors.primary,
      border: `1px solid rgba(26, 26, 26, 0.15)`,
      boxShadow: '0 2px 8px rgba(26, 26, 26, 0.05)',
      hover: {
        background: 'rgba(196, 162, 122, 0.18)',
        boxShadow: '0 8px 14px rgba(26, 26, 26, 0.1)',
        transform: 'translateY(-2px)',
        borderColor: colors.accent,
      },
    },
    danger: {
      background: `linear-gradient(135deg, ${colors.error} 0%, #8D2D1F 100%)`,
      color: colors.text.inverse,
      border: `1px solid rgba(141, 45, 31, 0.8)`,
      boxShadow: '0 10px 20px rgba(141, 45, 31, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
      hover: {
        boxShadow: '0 14px 22px rgba(141, 45, 31, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
        transform: 'translateY(-2px) scale(1.01)',
        filter: 'saturate(1.04)',
      },
    },
  };

  const sizes = {
    sm: { px: spacing.md, py: spacing.sm, fontSize: '12px' },
    md: { px: spacing.lg, py: spacing.md, fontSize: '14px' },
    lg: { px: spacing.xl, py: spacing.lg, fontSize: '15px' },
  };

  const variantStyle = variants[variant] || variants.primary;
  const sizeStyle = sizes[size];

  const handleMouseEnter = (e) => {
    if (disabled || loading || !variantStyle.hover) return;
    Object.assign(e.currentTarget.style, variantStyle.hover);
  };

  const handleMouseLeave = (e) => {
    if (disabled || loading) return;
    e.currentTarget.style.transform = 'translateY(0)';
    e.currentTarget.style.boxShadow = variantStyle.boxShadow || 'none';
    e.currentTarget.style.filter = 'none';
    e.currentTarget.style.borderColor = variantStyle.border.replace('1px solid ', '');
    if (variantStyle.background) e.currentTarget.style.background = variantStyle.background;
  };

  const handleFocus = (e) => {
    if (disabled || loading) return;
    e.currentTarget.style.boxShadow = `${variantStyle.boxShadow}, 0 0 0 3px rgba(196, 162, 122, 0.38)`;
    e.currentTarget.style.borderColor = colors.accent_soft;
  };

  const handleBlur = (e) => {
    if (disabled || loading) return;
    e.currentTarget.style.boxShadow = variantStyle.boxShadow || 'none';
    e.currentTarget.style.borderColor = variantStyle.border.replace('1px solid ', '');
  };

  const handlePressIn = (e) => {
    if (disabled || loading) return;
    e.currentTarget.style.transform = 'translateY(1px) scale(0.985)';
    e.currentTarget.style.filter = 'saturate(1.04)';
  };

  const handlePressOut = (e) => {
    if (disabled || loading) return;
    e.currentTarget.style.transform = 'translateY(0) scale(1)';
    e.currentTarget.style.filter = 'none';
  };

  return (
    <button
      type={type}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handlePressIn}
      onMouseUp={handlePressOut}
      onTouchStart={handlePressIn}
      onTouchEnd={handlePressOut}
      onTouchCancel={handlePressOut}
      onFocus={handleFocus}
      onBlur={handleBlur}
      disabled={disabled || loading}
      style={{
        background: variantStyle.background,
        color: variantStyle.color,
        border: variantStyle.border,
        boxShadow: variantStyle.boxShadow,
        padding: `${sizeStyle.py} ${sizeStyle.px}`,
        minHeight: size === 'sm' ? '40px' : size === 'lg' ? '56px' : '50px',
        fontSize: sizeStyle.fontSize,
        fontWeight: 700,
        borderRadius: '999px',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.55 : 1,
        transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease, background 240ms ease, filter 180ms ease, border-color 180ms ease',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        transform: 'translateY(0)',
        letterSpacing: '0.35px',
        outline: 'none',
        textTransform: 'none',
        willChange: 'transform, box-shadow',
        WebkitTapHighlightColor: 'transparent',
        touchAction: 'manipulation',
        ...style,
      }}
      className={className}
      {...props}
    >
      {loading && <Spinner size="sm" color={variantStyle.color} />}
      {children}
    </button>
  );
}

export function Card({
  children,
  shadow = 'lg',
  padding = 'lg',
  onClick,
  style,
  onKeyDown,
  ...props
}) {
  const paddings = {
    sm: spacing.md,
    md: spacing.lg,
    lg: spacing.xl,
    xl: spacing.xxl,
  };

  const handlePressIn = (e) => {
    if (!onClick) return;
    e.currentTarget.style.transform = 'translateY(1px) scale(0.99)';
    e.currentTarget.style.boxShadow = shadows.sm;
  };

  const handlePressOut = (e) => {
    if (!onClick) return;
    e.currentTarget.style.transform = 'translateY(0)';
    e.currentTarget.style.boxShadow = shadows[shadow];
  };

  const handleFocus = (e) => {
    if (!onClick) return;
    e.currentTarget.style.boxShadow = `${shadows[shadow]}, 0 0 0 3px rgba(196, 162, 122, 0.34)`;
    e.currentTarget.style.borderColor = colors.accent;
  };

  const handleBlur = (e) => {
    if (!onClick) return;
    e.currentTarget.style.boxShadow = shadows[shadow];
    e.currentTarget.style.borderColor = colors.border;
  };

  const handleKeyDown = (e) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(e);
    }
    if (typeof onKeyDown === 'function') {
      onKeyDown(e);
    }
  };

  return (
    <div
      onClick={onClick}
        onKeyDown={handleKeyDown}
      onMouseDown={handlePressIn}
      onMouseUp={handlePressOut}
      onTouchStart={handlePressIn}
      onTouchEnd={handlePressOut}
      onTouchCancel={handlePressOut}
        onFocus={handleFocus}
        onBlur={handleBlur}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
      style={{
        background: colors.white,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.lg,
        padding: paddings[padding] || paddings.lg,
        boxShadow: shadows[shadow],
        transition: `transform ${transitions.normal}, box-shadow ${transitions.normal}, border-color ${transitions.normal}`,
        cursor: onClick ? 'pointer' : 'default',
        willChange: onClick ? 'transform, box-shadow' : 'auto',
        WebkitTapHighlightColor: 'transparent',
        touchAction: onClick ? 'manipulation' : 'auto',
        ...style,
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = shadows.lg;
          e.currentTarget.style.borderColor = colors.primary;
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = shadows[shadow];
          e.currentTarget.style.borderColor = colors.border;
        }
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function ScreenContainer({ children, style, ...props }) {
  return (
    <div
      style={{
        padding: `${spacing.lg} ${spacing.lg}`,
        maxWidth: '480px',
        margin: '0 auto',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function HairdresserOptionButton({
  hairdresser,
  isActive,
  onClick,
  style,
  ...props
}) {
  const baseStyle = {
    display: 'grid',
    gap: spacing.xs,
    width: '100%',
    minHeight: '74px',
    padding: `${spacing.md} ${spacing.md}`,
    borderRadius: '16px',
    border: `1px solid ${isActive ? colors.primary_alt : colors.border}`,
    background: isActive
      ? `linear-gradient(140deg, ${colors.primary} 0%, ${colors.primary_alt} 65%, ${colors.accent2_alt} 100%)`
      : 'linear-gradient(180deg, #FFFFFF 0%, #F1EEE6 100%)',
    color: isActive ? colors.text.inverse : colors.text.primary,
    boxShadow: isActive
      ? '0 10px 18px rgba(26, 26, 26, 0.22)'
      : '0 6px 14px rgba(26, 26, 26, 0.08)',
    cursor: 'pointer',
    transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease, background 220ms ease',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onFocus={(e) => {
        e.currentTarget.style.boxShadow = `${baseStyle.boxShadow}, 0 0 0 3px rgba(196, 162, 122, 0.34)`;
      }}
      onBlur={(e) => {
        e.currentTarget.style.boxShadow = baseStyle.boxShadow;
      }}
      style={{ ...baseStyle, ...style }}
      aria-pressed={isActive}
      aria-label={`${hairdresser.name}, ${hairdresser.title}`}
      {...props}
    >
      <span style={{ ...typography.h3, margin: 0, lineHeight: 1.1 }}>
        {hairdresser.name}
      </span>
      <span
        style={{
          ...typography.small,
          margin: 0,
          opacity: isActive ? 0.94 : 1,
        }}
      >
        {hairdresser.title}
      </span>
    </button>
  );
}

export function SelectableOptionCard({
  isActive,
  onClick,
  title,
  subtitle,
  align = 'center',
  compact = false,
  style,
  children,
  ...props
}) {
  const isLeftAligned = align === 'left';

  return (
    <Card
      onClick={onClick}
      padding={compact ? 'md' : 'lg'}
      className={isLeftAligned ? 'text-left-zone' : undefined}
      aria-pressed={isActive}
      aria-label={title || subtitle || 'Option'}
      style={{
        cursor: 'pointer',
        border: isActive ? `2px solid ${colors.primary}` : `1px solid ${colors.border}`,
        backgroundColor: isActive ? colors.background : colors.white,
        textAlign: isLeftAligned ? 'left' : 'center',
        ...style,
      }}
      {...props}
    >
      {children || (
        <div style={{ display: 'grid', gap: spacing.xs }}>
          {title && (
            <h3
              style={{
                ...typography.h3,
                color: colors.text.primary,
                margin: 0,
              }}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p
              style={{
                ...typography.small,
                color: colors.text.secondary,
                margin: 0,
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

export function Field({
  label,
  value,
  onChange,
  error,
  hint,
  required = false,
  type = 'text',
  placeholder,
  disabled = false,
  autoFocus = false,
  inputMode,
  ...props
}) {
  return (
    <div className="text-left-zone" style={{ marginBottom: spacing.xl }}>
      {label && (
        <label
          style={{
            display: 'block',
            marginBottom: spacing.lg,
            ...typography.label,
            color: colors.text.secondary,
          }}
        >
          {label} {required && <span style={{ color: colors.error }}>*</span>}
        </label>
      )}

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        inputMode={inputMode}
        style={{
          width: '100%',
          padding: `${spacing.lg} ${spacing.xl}`,
          fontSize: typography.body.size,
          fontFamily: 'Inter, sans-serif',
          backgroundColor: colors.white,
          color: colors.text.primary,
          border: `1px solid ${error ? colors.error : colors.border}`,
          borderRadius: radius.md,
          transition: transitions.normal,
          outline: 'none',
          boxShadow: error ? '0 0 0 3px rgba(239, 83, 80, 0.15)' : 'none',
        }}
        onFocus={(e) => {
          e.target.style.boxShadow = '0 0 0 3px rgba(91, 141, 238, 0.15)';
          e.target.style.borderColor = colors.primary;
        }}
        onBlur={(e) => {
          e.target.style.boxShadow = error ? '0 0 0 3px rgba(239, 83, 80, 0.15)' : 'none';
          e.target.style.borderColor = error ? colors.error : colors.border;
        }}
        {...props}
      />

      {error && (
        <p
          style={{
            marginTop: spacing.sm,
            ...typography.small,
            color: colors.error,
            fontWeight: 500,
          }}
        >
          {error}
        </p>
      )}
      {hint && !error && (
        <p
          style={{
            marginTop: spacing.sm,
            ...typography.small,
            color: colors.text.secondary,
          }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

export function Header({
  title,
  subtitle,
  showBack,
  onBack,
  action,
  steps,
  currentStep,
}) {
  const hasSteps = Boolean(steps && currentStep);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${colors.divider}`,
        boxShadow: shadows.sm,
        marginBottom: spacing.xxl,
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          margin: '0 auto',
          padding: `${spacing.lg} ${spacing.xl} ${spacing.xl}`,
        }}
      >
        <div
          style={{
            ...helpers.flexBetween,
            gap: spacing.md,
            marginBottom: spacing.lg,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: spacing.sm,
              padding: `${spacing.sm} ${spacing.md}`,
              borderRadius: radius.md,
              background: colors.info_bg,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: radius.full,
                background: colors.primary,
              }}
            />
            <span
              style={{
                ...typography.small,
                color: colors.text.secondary,
                fontWeight: 600,
                letterSpacing: '0.2px',
              }}
            >
              NH Barber
            </span>
          </div>

          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 6px 12px rgba(26, 26, 26, 0.12), 0 0 0 3px rgba(196, 162, 122, 0.34)';
                e.currentTarget.style.borderColor = colors.accent;
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 10px rgba(26, 26, 26, 0.09)';
                e.currentTarget.style.borderColor = colors.accent_soft;
              }}
              style={{
                border: `1px solid ${colors.accent_soft}`,
                fontSize: '13px',
                cursor: 'pointer',
                padding: `${spacing.sm} ${spacing.lg}`,
                color: colors.text.primary,
                transition: transitions.fast,
                borderRadius: '999px',
                background: `linear-gradient(180deg, ${colors.white} 0%, #ECE8DF 100%)`,
                boxShadow: '0 4px 10px rgba(26, 26, 26, 0.09)',
                fontWeight: 600,
              }}
            >
              Retour
            </button>
          ) : (
            <div />
          )}
        </div>

        <div style={{ ...helpers.flexBetween, gap: spacing.lg }}>
          <div style={{ flex: 1, textAlign: 'center' }}>
          {title && (
            <h1
              style={{
                ...typography.h2,
                color: colors.text.primary,
                margin: 0,
                lineHeight: 1.25,
              }}
            >
              {title}
            </h1>
          )}
          {subtitle && (
            <p
              style={{
                ...typography.body,
                color: colors.text.secondary,
                margin: `${spacing.md} 0 0 0`,
              }}
            >
              {subtitle}
            </p>
          )}
          </div>
          {action && <div>{action}</div>}
        </div>

        {hasSteps && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${steps}, 1fr)`,
              gap: spacing.sm,
              marginTop: spacing.lg,
            }}
          >
            {Array.from({ length: steps }).map((_, i) => {
              const isDone = i + 1 < currentStep;
              const isCurrent = i + 1 === currentStep;

              return (
                <div
                  key={i}
                  style={{
                    height: '8px',
                    borderRadius: radius.full,
                    backgroundColor: isDone || isCurrent ? colors.primary : colors.divider,
                    opacity: isCurrent ? 1 : isDone ? 0.8 : 1,
                    transition: transitions.normal,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}

export function AppHeader({ salonName, city, currentScreen, onNavigate }) {
  const navItems = [
    { key: 'home', label: 'Accueil' },
    { key: 'book', label: 'Reserver' },
    { key: 'cancel', label: 'Annuler' },
    { key: 'admin', label: 'Admin' },
  ];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 80,
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${colors.divider}`,
        boxShadow: shadows.sm,
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          margin: '0 auto',
          padding: `${spacing.lg} ${spacing.xl}`,
          display: 'grid',
          gap: spacing.md,
        }}
      >
        <div style={{ ...helpers.flexBetween, gap: spacing.md }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', textAlign: 'center' }}>
            <strong style={{ color: colors.text.primary, fontSize: typography.h3.size, lineHeight: 1.2 }}>
              {salonName}
            </strong>
            <span style={{ color: colors.text.secondary, fontSize: typography.small.size }}>
              {city}
            </span>
          </div>
        </div>

        <nav style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: spacing.md }}>
          {navItems.map((item) => {
            const active = currentScreen === item.key;
            return (
              <button
                type="button"
                key={item.key}
                onClick={() => onNavigate(item.key)}
                aria-current={active ? 'page' : undefined}
                onFocus={(e) => {
                  const focusShadow = active
                    ? '0 10px 18px rgba(26, 26, 26, 0.24), 0 0 0 3px rgba(196, 162, 122, 0.34)'
                    : '0 6px 12px rgba(26, 26, 26, 0.12), 0 0 0 3px rgba(196, 162, 122, 0.34)';
                  e.currentTarget.style.boxShadow = focusShadow;
                  e.currentTarget.style.borderColor = colors.accent;
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = active
                    ? '0 8px 16px rgba(26, 26, 26, 0.22)'
                    : '0 4px 10px rgba(26, 26, 26, 0.08)';
                  e.currentTarget.style.borderColor = active ? colors.primary_alt : colors.border;
                }}
                style={{
                  minHeight: '42px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? colors.primary_alt : colors.border}`,
                  background: active
                    ? `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primary_alt} 60%, ${colors.accent2_alt} 100%)`
                    : `linear-gradient(180deg, ${colors.white} 0%, #ECE8DF 100%)`,
                  color: active ? colors.text.inverse : colors.text.primary,
                  cursor: 'pointer',
                  fontSize: typography.small.size,
                  fontWeight: 700,
                  boxShadow: active
                    ? '0 8px 16px rgba(26, 26, 26, 0.22)'
                    : '0 4px 10px rgba(26, 26, 26, 0.08)',
                  transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease, background 220ms ease',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function Badge({ status, children }) {
  const statusStyles = {
    confirmed: {
      bg: colors.success_bg,
      color: colors.success,
      border: `1px solid ${colors.success_border}`,
    },
    cancelled: {
      bg: colors.error_bg,
      color: colors.error,
      border: `1px solid ${colors.error_border}`,
    },
    done: {
      bg: colors.success_bg,
      color: colors.success,
      border: `1px solid ${colors.success_border}`,
    },
  };

  const style = statusStyles[status] || statusStyles.confirmed;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: spacing.sm,
        padding: `${spacing.sm} ${spacing.md}`,
        backgroundColor: style.bg,
        color: style.color,
        border: style.border,
        borderRadius: radius.md,
        ...typography.small,
        fontWeight: 600,
      }}
    >
      {children || status}
    </span>
  );
}

export function LabeledValueRow({ label, value, valueColor = colors.text.primary }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: spacing.md }}>
      <span style={{ color: colors.text.secondary }}>{label}</span>
      <strong style={{ color: valueColor, textAlign: 'right' }}>{value}</strong>
    </div>
  );
}

export function Toast({ message, type = 'success', onDismiss }) {
  const typeStyles = {
    success: {
      bg: `${colors.success}`,
      color: colors.white,
    },
    error: { bg: colors.error, color: colors.white },
    warning: { bg: colors.warning, color: colors.text.inverse },
    info: { bg: colors.primary, color: colors.text.inverse },
  };

  const style = typeStyles[type];

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        position: 'fixed',
        top: spacing.xl,
        right: spacing.xl,
        backgroundColor: style.bg,
        color: style.color,
        padding: `${spacing.md} ${spacing.lg}`,
        borderRadius: radius.lg,
        boxShadow: shadows.xl,
        zIndex: 9999,
        animation: 'slideInRight 0.5s ease-out',
        display: 'flex',
        alignItems: 'center',
        gap: spacing.md,
        minWidth: '300px',
        maxWidth: '450px',
        border: `1px solid ${style.color}40`,
      }}
    >
      <span style={{ flex: 1, ...typography.body }}>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        onFocus={(e) => {
          e.currentTarget.style.outline = '2px solid currentColor';
          e.currentTarget.style.outlineOffset = '3px';
          e.currentTarget.style.borderRadius = '6px';
        }}
        onBlur={(e) => {
          e.currentTarget.style.outline = 'none';
          e.currentTarget.style.outlineOffset = '0';
        }}
        style={{
          background: 'none',
          border: 'none',
          color: 'inherit',
          cursor: 'pointer',
          fontSize: '20px',
          padding: 0,
        }}
      >
        ×
      </button>
    </div>
  );
}

export function Empty({ icon = '', title, description, action }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `${spacing.xxl} ${spacing.lg}`,
        minHeight: '400px',
        textAlign: 'center',
        gap: spacing.xl,
      }}
    >
      {icon ? (
        <div
          style={{
            fontSize: '48px',
          }}
        >
          {icon}
        </div>
      ) : null}
      {title && (
        <h2
          style={{
            ...typography.h2,
            color: colors.text.primary,
            margin: 0,
          }}
        >
          {title}
        </h2>
      )}
      {description && (
        <p
          style={{
            ...typography.body,
            color: colors.text.secondary,
            margin: 0,
            maxWidth: '350px',
          }}
        >
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: spacing.lg }}>{action}</div>}
    </div>
  );
}

export function Spinner({ size = 'md', color = 'currentColor' }) {
  const sizes = { sm: '20px', md: '40px', lg: '60px' };

  return (
    <div
      style={{
        width: sizes[size] || sizes.md,
        height: sizes[size] || sizes.md,
        border: `3px solid ${color}30`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin 1.2s linear infinite',
      }}
    />
  );
}

export function Skeleton({ width = '100%', height = '20px', count = 1 }) {
  return (
    <div style={{ gap: spacing.md, display: 'flex', flexDirection: 'column' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            width,
            height,
            backgroundColor: colors.divider,
            borderRadius: radius.md,
            animation: 'shimmer 2s infinite',
          }}
        />
      ))}
    </div>
  );
}
