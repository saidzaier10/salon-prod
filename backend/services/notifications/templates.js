function tplBookingConfirmSMS({ name, hairdresserName, service, date, slot, ref }) {
  return (
    `✅ L'Atelier - RDV confirmé !\n` +
    `${name} avec ${hairdresserName}\n` +
    `${service} le ${date} à ${slot}\n` +
    `Réf: ${ref}\n` +
    `Annulation: répondez ANNULER ${ref}`
  );
}

function tplCancelSMS({ name, ref }) {
  return `L'Atelier - RDV ${ref} annulé pour ${name}. À bientôt !`;
}

function tplReminderSMS({ name, hairdresserName, slot, ref }) {
  return (
    `⏰ L'Atelier - Rappel RDV demain\n` +
    `${name} avec ${hairdresserName} à ${slot}\n` +
    `Réf: ${ref}`
  );
}

function tplBookingEmail({ name, hairdresserName, service, date, slot, ref, duration, priceLabel }) {
  return {
    subject: `✅ Votre RDV confirmé – ${date} à ${slot}`,
    html: `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Confirmation RDV</title></head>
<body style="font-family:'Georgia',serif;background:#FAF8F5;margin:0;padding:32px 16px">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
    <div style="background:linear-gradient(135deg,#C17F5A,#E8A87C);padding:32px 32px 24px;text-align:center">
      <div style="font-size:11px;letter-spacing:.3em;color:rgba(255,255,255,.8);text-transform:uppercase;margin-bottom:8px">Salon de Coiffure</div>
      <h1 style="font-size:38px;font-weight:300;color:#fff;margin:0;line-height:1">L'Atelier</h1>
    </div>
    <div style="padding:32px">
      <p style="font-size:16px;color:#1A1410;margin-bottom:24px">Bonjour <strong>${name}</strong>,<br>votre rendez-vous est confirmé !</p>
      <div style="background:#FDF7F0;border-radius:14px;padding:20px;margin-bottom:24px">
        <table style="width:100%;border-collapse:collapse">
          ${[
            ["Coiffeur",    hairdresserName],
            ["Prestation",  service],
            ["Date",        date],
            ["Heure",       slot],
            ["Durée",       `${duration} min`],
            ["Tarif",       priceLabel],
          ].map(([l,v]) => `
          <tr>
            <td style="padding:7px 0;font-size:13px;color:#999;border-bottom:1px solid #F0E8DC">${l}</td>
            <td style="padding:7px 0;font-size:13px;color:#1A1410;font-weight:500;text-align:right;border-bottom:1px solid #F0E8DC">${v}</td>
          </tr>`).join("")}
        </table>
      </div>
      <div style="background:#F5E6D5;border-radius:14px;padding:20px;text-align:center;margin-bottom:24px">
        <div style="font-size:11px;color:#B87340;letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px">Votre référence</div>
        <div style="font-size:28px;color:#B87340;font-weight:bold;letter-spacing:.1em">${ref}</div>
        <div style="font-size:11px;color:#C9A87C;margin-top:6px">Conservez cette référence pour annuler votre RDV</div>
      </div>
      <p style="font-size:12px;color:#AAA;line-height:1.7">
        Pour annuler votre rendez-vous, répondez à cet email avec votre référence,<br>
        ou utilisez l'application jusqu'à ${process.env.CANCEL_DEADLINE_HOURS || 2}h avant le RDV.
      </p>
    </div>
    <div style="background:#F5F0E8;padding:16px;text-align:center;font-size:11px;color:#BBB;letter-spacing:.08em">
      L'ATELIER · PARIS · 01 00 00 00 00
    </div>
  </div>
</body>
</html>`,
  };
}

function tplCancelEmail({ name, ref, date, slot }) {
  return {
    subject: `RDV annulé – Réf. ${ref}`,
    html: `
<div style="font-family:'Georgia',serif;max-width:480px;margin:40px auto;padding:32px;background:#fff;border-radius:18px;box-shadow:0 4px 24px rgba(0,0,0,.08)">
  <h2 style="font-size:28px;font-weight:300;color:#1A1410">RDV annulé</h2>
  <p style="color:#666;line-height:1.7">Bonjour <strong>${name}</strong>,<br>
  votre rendez-vous du <strong>${date} à ${slot}</strong> (réf. <strong>${ref}</strong>) a bien été annulé.</p>
  <p style="color:#999;font-size:12px">À bientôt chez L'Atelier !</p>
</div>`,
  };
}

module.exports = {
  tplBookingConfirmSMS,
  tplCancelSMS,
  tplReminderSMS,
  tplBookingEmail,
  tplCancelEmail,
};
