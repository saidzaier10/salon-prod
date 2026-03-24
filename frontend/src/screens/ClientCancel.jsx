import { useState } from 'react';
import { Badge, Button, Card, Field, Header, LabeledValueRow, ScreenContainer } from '../components/index.jsx';
import { ScrollAnimated } from '../components/ScrollAnimation.jsx';
import { DESIGN_TOKENS } from '../tokens/design-tokens.js';
import { apiService } from '../services/apiService.js';
import { APP_CONFIG } from '../config/appConfig.js';

const { colors, spacing, typography } = DESIGN_TOKENS;

export function ClientCancel({ onBack, onSuccess, onError }) {
  const [ref, setRef] = useState('');
  const [found, setFound] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLookup = async () => {
    if (!ref) {
      onError('Veuillez entrer une référence');
      return;
    }

    setLoading(true);
    try {
      const booking = await apiService.getBookingByRef(ref);
      setFound(booking);
    } catch {
      onError('Référence non trouvée');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setLoading(true);
    try {
      await apiService.cancelBooking(ref);
      onSuccess('Votre RDV a été annulé');
    } catch {
      onError('Erreur lors de l\'annulation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mobile-screen-shell">
      <Header title="Annuler RDV" subtitle="Gérez votre réservation" showBack onBack={onBack} />

      <ScreenContainer>
        {!found ? (
          <ScrollAnimated animation="fadeIn" delay={0.06}>
            <div className="fade-in">
            <Field
              label="Référence de réservation"
              value={ref}
              onChange={setRef}
              placeholder="Ex: ATL-ABC123"
              autoFocus
            />

            <div className="text-left-zone" style={{ ...typography.small, color: colors.text.secondary, marginBottom: spacing.lg }}>
              Vous pouvez annuler au plus tard {APP_CONFIG.cancelDeadlineHours}h avant votre rendez-vous.
            </div>

            <Button
              onClick={handleLookup}
              disabled={loading}
              loading={loading}
              className="cta-pulse-luxe"
              style={{ width: '100%' }}
            >
              Rechercher
            </Button>
            </div>
          </ScrollAnimated>
        ) : (
          <ScrollAnimated animation="fadeIn" delay={0.04}>
            <div className="fade-in">
            <Card
              padding="lg"
              className="text-left-zone"
              style={{ backgroundColor: colors.background, marginBottom: spacing.lg }}
            >
              <div style={{ display: 'grid', gap: spacing.md }}>
                <LabeledValueRow label="Référence" value={found.reference} valueColor={colors.primary} />
                <div>
                  <span style={{ ...typography.label, color: colors.text.secondary }}>Statut</span>
                  <div style={{ margin: `${spacing.sm} 0 0 0` }}>
                    <Badge status={found.status} />
                  </div>
                </div>
              </div>
            </Card>

            <div style={{ display: 'flex', gap: spacing.md }}>
              <Button variant="secondary" onClick={() => setFound(null)} style={{ flex: 1 }}>
                Retour
              </Button>
              <Button
                variant="danger"
                onClick={handleCancel}
                disabled={loading}
                loading={loading}
                className="cta-pulse-luxe"
                style={{ flex: 1 }}
              >
                Annuler RDV
              </Button>
            </div>
            </div>
          </ScrollAnimated>
        )}
      </ScreenContainer>
    </div>
  );
}
