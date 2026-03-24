const PHONE_REGEX = /^[\d\s+\-.]{10,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateBookingStep(step, booking) {
  switch (step) {
    case 0:
      return booking.hId
        ? { valid: true, errors: {} }
        : { valid: false, errors: {}, userMessage: 'Veuillez sélectionner un coiffeur' };
    case 1:
      return booking.svcId
        ? { valid: true, errors: {} }
        : { valid: false, errors: {}, userMessage: 'Veuillez sélectionner un service' };
    case 2:
      return booking.date
        ? { valid: true, errors: {} }
        : { valid: false, errors: {}, userMessage: 'Veuillez sélectionner une date' };
    case 3:
      return booking.time
        ? { valid: true, errors: {} }
        : { valid: false, errors: {}, userMessage: 'Veuillez sélectionner une heure' };
    case 4:
      return validateCustomerInfo(booking);
    default:
      return { valid: true, errors: {} };
  }
}

function validateCustomerInfo(booking) {
  const errors = {};
  const name = String(booking.name || '').trim();
  const phone = String(booking.phone || '').trim();
  const email = String(booking.email || '').trim();

  if (name.length < 2) {
    errors.name = 'Minimum 2 caractères';
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = 'Téléphone invalide';
  }

  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = 'Email invalide';
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      errors,
      userMessage: 'Veuillez corriger les informations saisies',
    };
  }

  return { valid: true, errors: {} };
}
