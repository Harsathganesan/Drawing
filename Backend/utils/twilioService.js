// utils/twilioService.js
// Sends customer SMS notifications via Twilio REST API using environment credentials.

/**
 * Normalize phone number to E.164 format.
 * Defaults 10-digit numbers to India (+91) if no country code is present.
 */
function formatPhoneNumber(rawPhone) {
  if (!rawPhone) return '';
  const trimmed = String(rawPhone).trim();
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/\D/g, '');
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length > 10) {
    return `+${digits}`;
  }
  return '';
}

/**
 * Send SMS notification to customer after order Accept or Decline.
 * Only reports sent: true when Twilio API returns a valid message SID.
 */
async function sendOrderStatusSms(order, decisionStatus) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    console.warn('⚠️ Twilio credentials are not configured. Skipping customer SMS.');
    return {
      sent: false,
      status: 'not_configured',
      error: 'Twilio environment variables (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER) are missing.'
    };
  }

  const toNumber = formatPhoneNumber(order.customerPhone || order.phone);
  if (!toNumber) {
    return {
      sent: false,
      status: 'failed',
      error: 'Customer phone number is missing or invalid for SMS.'
    };
  }

  const orderRef = order.orderNumber || String(order._id).slice(-6);
  const bodyText =
    decisionStatus === 'Accepted'
      ? `Hi ${order.customerName}, your Harsath Arts drawing order (${orderRef}) for ${order.drawingType} has been ACCEPTED! We will begin working on it shortly.`
      : `Hi ${order.customerName}, unfortunately your Harsath Arts drawing order (${orderRef}) has been DECLINED. Please contact us for more details.`;

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
  const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const formBody = new URLSearchParams({
    To: toNumber,
    From: fromNumber,
    Body: bodyText
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formBody.toString(),
      signal: controller.signal
    });

    clearTimeout(timeout);
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.sid) {
      const twilioErr = data.message || `Twilio HTTP ${response.status}`;
      console.error('❌ Twilio SMS failed:', twilioErr);
      return {
        sent: false,
        status: 'failed',
        error: twilioErr
      };
    }

    console.log(`✅ Twilio SMS accepted by Twilio (SID: ${data.sid}, status: ${data.status})`);
    return {
      sent: true,
      status: 'sent',
      sid: data.sid,
      twilioStatus: data.status
    };
  } catch (error) {
    clearTimeout(timeout);
    console.error('❌ Twilio SMS request error:', error.message);
    return {
      sent: false,
      status: 'failed',
      error: error.message
    };
  }
}

module.exports = { sendOrderStatusSms, formatPhoneNumber };
