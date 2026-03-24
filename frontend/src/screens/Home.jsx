import { Button, Card, ScreenContainer } from '../components/index.jsx';
import { ScrollAnimated } from '../components/ScrollAnimation.jsx';
import { DESIGN_TOKENS } from '../tokens/design-tokens.js';

const { colors, spacing, typography, shadows, radius } = DESIGN_TOKENS;

export function Home({ onNavigate, salon }) {
  const actions = [
    {
      key: 'book',
      title: 'Reserver un rendez-vous',
      description: 'Choisissez votre coiffeur, votre service et un creneau en quelques etapes.',
      buttonLabel: 'Reserver maintenant',
      action: () => onNavigate('book'),
      variant: 'primary',
      eyebrow: 'Service principal',
      borderColor: colors.accent,
      background: 'linear-gradient(180deg, #FFFFFF 0%, #F2EEE6 100%)',
    },
    {
      key: 'cancel',
      title: 'Annuler un rendez-vous',
      description: 'Retrouvez votre reservation avec la reference et annulez si necessaire.',
      buttonLabel: 'Annuler un rendez-vous',
      action: () => onNavigate('cancel'),
      variant: 'secondary',
      eyebrow: 'Gestion rapide',
      borderColor: colors.accent2,
      background: 'linear-gradient(180deg, #FFFFFF 0%, #EEF2EE 100%)',
    },
    {
      key: 'admin',
      title: 'Acces administrateur',
      description: 'Consultez et gerez les disponibilites et les reservations du salon.',
      buttonLabel: 'Ouvrir l espace admin',
      action: () => onNavigate('admin'),
      variant: 'ghost',
      eyebrow: 'Espace securise',
      borderColor: colors.accent2_alt,
      background: 'linear-gradient(180deg, #FFFFFF 0%, #ECECEC 100%)',
    },
  ];

  return (
    <main className="mobile-screen-shell" style={{ minHeight: '100vh', background: colors.background }}>
      <header
        style={{
          borderBottom: `1px solid ${colors.divider}`,
          background: colors.white,
          boxShadow: shadows.sm,
          padding: `${spacing.xxl} ${spacing.lg}`,
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            margin: 0,
            color: colors.text.primary,
            fontSize: typography.h1.size,
            fontWeight: typography.h1.weight,
            lineHeight: typography.h1.lineHeight,
            letterSpacing: typography.h1.letterSpacing,
          }}
        >
          {salon.name}
        </h1>
        <p
          style={{
            margin: `${spacing.md} 0 0 0`,
            color: colors.text.secondary,
            fontSize: typography.body.size,
          }}
        >
          Reservation en ligne simple et rapide a {salon.city}
        </p>
      </header>

      <ScreenContainer
        className="stagger-grid"
        style={{
          paddingTop: spacing.xl,
          paddingBottom: spacing.xl,
          display: 'grid',
          gap: spacing.lg,
        }}
      >
        {actions.map((item, idx) => (
          <ScrollAnimated key={item.key} animation="fadeIn" delay={idx * 0.1}>
            <Card
              style={{
                borderRadius: radius.lg,
                border: `1px solid ${item.borderColor}`,
                background: item.background,
                boxShadow: '0 12px 24px rgba(26, 26, 26, 0.1)',
              }}
            >
              <p
                style={{
                  margin: 0,
                  color: colors.text.tertiary,
                  fontSize: typography.small.size,
                  letterSpacing: '0.7px',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                }}
              >
                {item.eyebrow}
              </p>
              <h2
                style={{
                  margin: `${spacing.sm} 0 0 0`,
                  color: colors.text.primary,
                  fontSize: typography.h2.size,
                  fontWeight: typography.h2.weight,
                  lineHeight: typography.h2.lineHeight,
                }}
              >
                {item.title}
              </h2>
              <p
                style={{
                  margin: `${spacing.sm} 0 ${spacing.lg}`,
                  color: colors.text.secondary,
                  fontSize: typography.body.size,
                  lineHeight: typography.body.lineHeight,
                }}
              >
                {item.description}
              </p>
              <Button
                variant={item.variant}
                size="lg"
                className="cta-pulse-luxe"
                onClick={item.action}
                style={{ width: '100%' }}
              >
                {item.buttonLabel}
              </Button>
            </Card>
          </ScrollAnimated>
        ))}

        <ScrollAnimated animation="fadeIn" delay={0.3}>
          <Card>
            <h3
              style={{
                margin: 0,
                color: colors.text.primary,
                fontSize: typography.h3.size,
                fontWeight: typography.h3.weight,
              }}
            >
              Informations pratiques
            </h3>
            <p style={{ margin: `${spacing.sm} 0 0`, color: colors.text.secondary, fontSize: typography.body.size }}>
              Ouverture du lundi au samedi, de 09:00 a 18:00.
            </p>
            <p style={{ margin: `${spacing.sm} 0 0`, color: colors.text.secondary, fontSize: typography.body.size }}>
              Vous pouvez annuler jusqu a 2 heures avant votre rendez-vous.
            </p>
          </Card>
        </ScrollAnimated>
      </ScreenContainer>
    </main>
  );
}
