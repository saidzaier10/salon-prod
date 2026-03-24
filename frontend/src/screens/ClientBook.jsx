import { useState } from 'react';
import {
  Button,
  Card,
  Field,
  HairdresserOptionButton,
  Header,
  LabeledValueRow,
  ScreenContainer,
  SelectableOptionCard,
} from '../components/index.jsx';
import { ScrollAnimated } from '../components/ScrollAnimation.jsx';
import { DESIGN_TOKENS } from '../tokens/design-tokens.js';
import { apiService } from '../services/apiService.js';
import { validateBookingStep } from '../utils/bookingValidation.js';
import { APP_CONFIG, HAIRDRESSERS, SERVICES, HOURS, fmtDate } from '../config/appConfig.js';

const { colors, spacing, typography } = DESIGN_TOKENS;

export function ClientBook({ onBack, onSuccess, onError }) {
  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState({
    hId: null,
    svcId: null,
    date: null,
    time: null,
    name: '',
    phone: '',
    email: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const updateBooking = (key, val) => {
    setBooking((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleNext = async () => {
    const validation = validateBookingStep(step, booking);
    if (!validation.valid) {
      if (Object.keys(validation.errors).length > 0) {
        setErrors((prev) => ({ ...prev, ...validation.errors }));
      }
      if (validation.userMessage) {
        onError(validation.userMessage);
      }
      return;
    }

    if (step === 4) {
      setLoading(true);
      try {
        const result = await apiService.bookAppointment(booking);
        setConfirmation(result);
        setStep(5);
      } catch (error) {
        onError(error.message || 'Erreur de réservation');
      } finally {
        setLoading(false);
      }
      return;
    }

    setStep(step + 1);
  };

  const steps = [
    {
      title: 'Coiffeur',
      subtitle: 'Choisissez votre coiffeur',
      content: (
        <div className="grid grid-cols-2 gap-3">
          {Object.values(HAIRDRESSERS).map((hairdresser) => (
            <HairdresserOptionButton
              key={hairdresser.id}
              hairdresser={hairdresser}
              isActive={booking.hId === hairdresser.id}
              onClick={() => updateBooking('hId', hairdresser.id)}
            />
          ))}
        </div>
      ),
    },
    {
      title: 'Service',
      subtitle: 'Sélectionnez un service',
      content: (
        <div className="flex flex-col gap-3">
          {SERVICES.map((service) => (
            <SelectableOptionCard
              key={service.id}
              align="left"
              onClick={() => updateBooking('svcId', service.id)}
              isActive={booking.svcId === service.id}
              title={service.label}
              subtitle={`${service.duration} min • ${service.priceLabel}`}
            />
          ))}
        </div>
      ),
    },
    {
      title: 'Date',
      subtitle: 'Choisissez un jour',
      content: (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: APP_CONFIG.openDays }).map((_, index) => {
            const date = new Date();
            date.setDate(date.getDate() + index);
            const dateStr = date.toISOString().split('T')[0];

            return (
              <SelectableOptionCard
                key={dateStr}
                compact
                onClick={() => updateBooking('date', dateStr)}
                isActive={booking.date === dateStr}
                title={date.toLocaleDateString('fr-FR', {
                  weekday: 'short',
                  day: 'numeric',
                })}
                style={{ minHeight: '56px' }}
              />
            );
          })}
        </div>
      ),
    },
    {
      title: 'Heure',
      subtitle: 'Sélectionnez un créneau',
      content: (
        <div className="grid grid-cols-3 gap-2">
          {HOURS.map((hour) => (
            <SelectableOptionCard
              key={hour}
              compact
              onClick={() => updateBooking('time', hour)}
              isActive={booking.time === hour}
              title={hour}
              style={{ minHeight: '56px' }}
            />
          ))}
        </div>
      ),
    },
    {
      title: 'Informations',
      subtitle: 'Vos coordonnées',
      content: (
        <div className="flex flex-col gap-4">
          <Field
            label="Nom complet"
            value={booking.name}
            onChange={(val) => updateBooking('name', val)}
            error={errors.name}
            required
            autoFocus
          />
          <Field
            label="Téléphone"
            value={booking.phone}
            onChange={(val) => updateBooking('phone', val)}
            error={errors.phone}
            type="tel"
            hint="Optionnel mais utile pour confirmation"
          />
          <Field
            label="Email"
            value={booking.email}
            onChange={(val) => updateBooking('email', val)}
            error={errors.email}
            type="email"
            hint="Optionnel"
          />

          <Card padding="md" className="text-left-zone" style={{ backgroundColor: colors.background }}>
            <div style={{ display: 'grid', gap: spacing.sm }}>
              <LabeledValueRow label="Coiffeur:" value={HAIRDRESSERS[booking.hId]?.name} />
              <LabeledValueRow
                label="Service:"
                value={SERVICES.find((service) => service.id === booking.svcId)?.label}
              />
              <LabeledValueRow label="Date:" value={fmtDate(booking.date)} />
              <LabeledValueRow label="Heure:" value={booking.time} />
            </div>
          </Card>
        </div>
      ),
    },
    {
      title: 'Confirmation',
      subtitle: 'RDV réservé!',
      content: (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: spacing.lg,
            textAlign: 'center',
            padding: spacing.xl,
          }}
        >
          <div>
            <h2 style={{ ...typography.h2, color: colors.success, margin: 0 }}>
              RDV confirmé!
            </h2>
            <p
              style={{
                ...typography.body,
                color: colors.text.secondary,
                margin: `${spacing.md} 0 0 0`,
              }}
            >
              Votre réservation est enregistrée
            </p>
          </div>

          <Card padding="lg" style={{ backgroundColor: colors.background, width: '100%' }}>
            <div style={{ ...typography.label, color: colors.text.secondary }}>
              Référence
            </div>
            <div
              style={{
                ...typography.h2,
                color: colors.primary,
                margin: `${spacing.md} 0`,
                fontFamily: 'monospace',
                wordBreak: 'break-all',
              }}
            >
              {confirmation?.reference}
            </div>
            <p
              style={{
                ...typography.small,
                color: colors.text.secondary,
                margin: 0,
              }}
            >
              Conservez cette référence pour modification/annulation
            </p>
          </Card>

          <div
            style={{
              ...typography.small,
              color: colors.text.secondary,
              lineHeight: 1.6,
            }}
          >
            Vous pouvez annuler au plus tard {APP_CONFIG.cancelDeadlineHours}h avant le rendez-vous.
          </div>
        </div>
      ),
    },
  ];

  const currentStep = steps[step];

  return (
    <div className="mobile-screen-shell">
      <Header
        title={currentStep.title}
        subtitle={currentStep.subtitle}
        showBack={step === 0}
        onBack={onBack}
        steps={5}
        currentStep={step + 1}
      />

      <ScreenContainer style={{ paddingTop: spacing.md }}>
        <ScrollAnimated animation="fadeIn" delay={0.06}>
          <div className="fade-in">{currentStep.content}</div>
        </ScrollAnimated>

        {step < steps.length - 1 && (
          <div className="mt-8 flex gap-3">
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep(step - 1)}>
                Retour
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={loading}
              loading={loading}
              className="cta-pulse-luxe"
              style={{ flex: 1 }}
            >
              {step === 4 ? 'Réserver' : 'Suivant'}
            </Button>
          </div>
        )}

        {step === steps.length - 1 && (
          <Button
            onClick={onSuccess}
            className="cta-pulse-luxe"
            style={{ width: '100%', marginTop: spacing.xxl }}
          >
            Retour à l'accueil
          </Button>
        )}
      </ScreenContainer>
    </div>
  );
}
