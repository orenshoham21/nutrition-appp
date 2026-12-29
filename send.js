// Runs on GitHub (see .github/workflows/reminder.yml), not on the phone.
// Sends the daily signal to the phone. The text of the notification is written on the phone by sw.js,
// so nothing from the diary passes through here.

if (!process.env.PUSH) {
  console.log('No PUSH secret yet, so no notification was sent.');
  process.exit(0);
}
let setup;
try { setup = JSON.parse(process.env.PUSH); } catch (error) {
  console.log('The PUSH secret is not complete. Copy the code from the app again and update the secret.');
  process.exit(1);
}

// The hour on the user's clock at the time this run was planned for. GitHub often starts a few minutes late
function plannedHour(cron, now, timeZone) {
  const planned = new Date(now);
  planned.setUTCHours(Number(cron.split(' ')[1]), 0, 0, 0);
  if (planned > now) planned.setUTCDate(planned.getUTCDate() - 1);
  return Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(planned));
}

async function send() {
  const webpush = require('web-push');
  await webpush.sendNotification(setup.subscription, 'reminder', {
    TTL: 3 * 60 * 60, urgency: 'high',
    vapidDetails: { subject: setup.site, publicKey: setup.publicKey, privateKey: setup.privateKey }
  });
}

const cron = process.env.SCHEDULE;           // empty when the run was started by hand
if (cron && plannedHour(cron, new Date(), setup.timeZone) !== setup.hour) {
  console.log('Not the reminder hour.');
} else {
  send().then(() => console.log('Sent.')).catch((error) => {
    const gone = error.statusCode === 404 || error.statusCode === 410;
    console.log(gone ? 'The phone is no longer registered. In the app: Reminders, turn on again, copy the code and update the PUSH secret.'
      : `Not sent (${error.statusCode || error.code || error.name}).`);
    process.exit(1);
  });
}
