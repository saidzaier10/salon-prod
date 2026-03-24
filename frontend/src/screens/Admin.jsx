import { useState } from 'react';
import { Button, Card, Empty, Field, HairdresserOptionButton, Header, ScreenContainer } from '../components/index.jsx';
import { ScrollAnimated } from '../components/ScrollAnimation.jsx';
import { DESIGN_TOKENS } from '../tokens/design-tokens.js';
import { HAIRDRESSERS } from '../config/appConfig.js';
import { apiService } from '../services/apiService.js';

const { colors, spacing, typography } = DESIGN_TOKENS;

export function Admin({ onBack, onError }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [hId, setHId] = useState(null);
  const [tab, setTab] = useState('availability');
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [loadingLogout, setLoadingLogout] = useState(false);

  const tabStyle = (isActive) => ({
    background: 'none',
    border: 'none',
    padding: `${spacing.sm} ${spacing.md}`,
    cursor: 'pointer',
    borderBottom: isActive ? `2px solid ${colors.primary}` : 'none',
    color: isActive ? colors.primary : colors.text.secondary,
    fontWeight: 500,
  });

  const handleAuth = async () => {
    if (!hId) {
      onError('Sélectionnez un coiffeur');
      return;
    }

    setLoadingAuth(true);
    try {
      await apiService.adminLogin({ hairdresserId: hId, pin });
      setAuthenticated(true);
    } catch (error) {
      onError(error.message || 'Échec de connexion admin.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleLogout = async () => {
    setLoadingLogout(true);
    try {
      await apiService.adminLogout();
    } catch {
      // Même si la déconnexion serveur échoue, on purge l'état local.
    } finally {
      setLoadingLogout(false);
      setAuthenticated(false);
      setPin('');
      setTab('availability');
    }
  };

  if (!authenticated) {
    return (
      <div className="mobile-screen-shell">
        <Header title="Admin" subtitle="Accès réservé" showBack onBack={onBack} />

        <ScreenContainer>
          <ScrollAnimated animation="fadeIn" delay={0.06}>
            <div className="fade-in">
            <Card
              padding="lg"
              className="text-left-zone"
              style={{ marginBottom: spacing.lg, backgroundColor: colors.background }}
            >
              <h3 style={{ ...typography.h3, color: colors.text.primary, marginBottom: spacing.md }}>
                Sélectionnez un coiffeur
              </h3>
              <div style={{ display: 'grid', gap: spacing.sm, gridTemplateColumns: '1fr 1fr' }}>
                {Object.values(HAIRDRESSERS).map((hairdresser) => (
                  <HairdresserOptionButton
                    key={hairdresser.id}
                    hairdresser={hairdresser}
                    isActive={hId === hairdresser.id}
                    onClick={() => setHId(hairdresser.id)}
                  />
                ))}
              </div>
            </Card>

            <Card
              padding="lg"
              className="text-left-zone"
              style={{
                marginTop: spacing.xl,
                background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F4EE 100%)',
                border: `1px solid ${colors.divider}`,
              }}
            >
              <Field
                label="Code PIN"
                value={pin}
                onChange={setPin}
                type="password"
                placeholder="••••"
                maxLength="4"
                inputMode="numeric"
                autoFocus
              />

              <Button
                onClick={handleAuth}
                disabled={!hId || pin.length < 4 || loadingAuth}
                loading={loadingAuth}
                className="cta-pulse-luxe"
                style={{ width: '100%', marginTop: spacing.sm }}
              >
                Accéder au tableau de bord
              </Button>
            </Card>
            </div>
          </ScrollAnimated>
        </ScreenContainer>
      </div>
    );
  }

  return (
    <div className="mobile-screen-shell">
      <Header
        title={`Admin • ${HAIRDRESSERS[hId].name}`}
        showBack
        onBack={onBack}
        action={
          <Button
            variant="ghost"
            onClick={handleLogout}
            disabled={loadingLogout}
            loading={loadingLogout}
            size="sm"
          >
            Déconnexion
          </Button>
        }
      />

      <ScreenContainer>
        <div
          style={{
            display: 'flex',
            gap: spacing.md,
            marginBottom: spacing.xl,
            borderBottom: `1px solid ${colors.divider}`,
            paddingBottom: spacing.md,
          }}
        >
          <button
            type="button"
            onClick={() => setTab('availability')}
            aria-current={tab === 'availability' ? 'page' : undefined}
            style={tabStyle(tab === 'availability')}
          >
            Disponibilités
          </button>
          <button
            type="button"
            onClick={() => setTab('bookings')}
            aria-current={tab === 'bookings' ? 'page' : undefined}
            style={tabStyle(tab === 'bookings')}
          >
            Réservations
          </button>
        </div>

        {tab === 'availability' && (
          <ScrollAnimated animation="fadeIn" delay={0.04}>
            <div className="fade-in text-left-zone">
            <p style={{ ...typography.body, color: colors.text.secondary, marginBottom: spacing.lg }}>
              Gestion des créneaux horaires (démo non fonctionnelle)
            </p>
            <Empty
              title="Fonctionnalité admin avancée"
              description="Intégration API requise pour gérer les disponibilités en temps réel"
            />
            </div>
          </ScrollAnimated>
        )}

        {tab === 'bookings' && (
          <ScrollAnimated animation="fadeIn" delay={0.04}>
            <div className="fade-in text-left-zone">
            <p style={{ ...typography.body, color: colors.text.secondary, marginBottom: spacing.lg }}>
              Aucune réservation enregistrée en démo
            </p>
            <Empty
              title="Aucune réservation"
              description="Les réservations apparaîtront ici"
            />
            </div>
          </ScrollAnimated>
        )}
      </ScreenContainer>
    </div>
  );
}
