export const APP_CONFIG = {
  name: 'NH Barber',
  city: 'Roubaix',
  openDays: 14,
  cancelDeadlineHours: 2,
};

export const HAIRDRESSERS = {
  y: { id: 'y', name: 'Y', title: 'Coiffeur Barbier' },
  z: { id: 'z', name: 'Z', title: 'Coiffeur Barbier' },
};

export const SERVICES = [
  {
    id: 'coupe',
    label: 'Coupe Cheveux',
    shortLabel: 'Coupe',
    duration: 45,
    priceLabel: '20 €',
  },
  {
    id: 'barbe_ch',
    label: 'Barbe + Cheveux',
    shortLabel: 'Barbe + Coupe',
    duration: 60,
    priceLabel: '30 €',
  },
  { id: 'barbe', label: 'Barbe', shortLabel: 'Barbe', duration: 30, priceLabel: '10–20 €' },
  {
    id: 'colo',
    label: 'Coloration',
    shortLabel: 'Coloration',
    duration: 30,
    priceLabel: '5–10 €',
  },
  {
    id: 'lissage',
    label: 'Lissage Brésilien',
    shortLabel: 'Lissage',
    duration: 60,
    priceLabel: '20+ €',
  },
  {
    id: 'liss_cp',
    label: 'Lissage + Coupe',
    shortLabel: 'Lissage + Coupe',
    duration: 120,
    priceLabel: '40+ €',
  },
];

export const HOURS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
];

export const fmtDate = (dateString) =>
  new Date(`${dateString}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
