// backend/services/notifications.js
// Orchestration des notifications (templates + transports)

const {
  tplBookingConfirmSMS,
  tplCancelSMS,
  tplReminderSMS,
  tplBookingEmail,
  tplCancelEmail,
} = require("./notifications/templates");
const { sendSMS, sendEmail } = require("./notifications/transports");

// ─── API publique ────────────────────────────────────────────────

async function notifyBookingConfirmed(appt, hairdresserName, service) {
  const ctx = {
    name:            appt.client_name,
    hairdresserName,
    service:         service.label,
    date:            new Date(appt.date + "T12:00:00").toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long" }),
    slot:            appt.slot,
    ref:             appt.ref,
    duration:        service.duration,
    priceLabel:      service.priceLabel,
  };

  const promises = [];
  if (appt.client_phone) promises.push(sendSMS(appt.client_phone, tplBookingConfirmSMS(ctx)));
  if (appt.client_email) promises.push(sendEmail(appt.client_email, tplBookingEmail(ctx)));

  await Promise.allSettled(promises); // Ne bloque jamais le booking si notif échoue
}

async function notifyBookingCancelled(appt) {
  const ctx = { name: appt.client_name, ref: appt.ref, date: appt.date, slot: appt.slot };
  const promises = [];
  if (appt.client_phone) promises.push(sendSMS(appt.client_phone, tplCancelSMS(ctx)));
  if (appt.client_email) promises.push(sendEmail(appt.client_email, tplCancelEmail(ctx)));
  await Promise.allSettled(promises);
}

async function notifyReminder(appt, hairdresserName) {
  if (!appt.client_phone) return;
  await sendSMS(appt.client_phone, tplReminderSMS({ name: appt.client_name, hairdresserName, slot: appt.slot, ref: appt.ref }));
}

module.exports = { notifyBookingConfirmed, notifyBookingCancelled, notifyReminder };
