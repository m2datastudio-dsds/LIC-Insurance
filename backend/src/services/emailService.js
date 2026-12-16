import 'dotenv/config';
import nodemailer from 'nodemailer';

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const notificationEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
const gatewayUrl = process.env.EMAIL_GATEWAY_URL?.trim()
  || 'http://127.0.0.1:2525/api/email/send';
const gmailUser = process.env.GMAIL_USER?.trim();
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
const brevoApiKey = process.env.BREVO_API_KEY?.trim();
const brevoSenderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
const brevoSenderName = process.env.BREVO_SENDER_NAME?.trim() || 'LIC Insurance Website';
const gmailTransporter = gmailUser && gmailAppPassword
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailAppPassword },
    })
  : null;

export async function sendEnquiryNotification(enquiry) {
  if (!notificationEmail) {
    console.warn('Email notification skipped: ADMIN_NOTIFICATION_EMAIL is not configured.');
    return { sent: false, reason: 'not_configured' };
  }

  const name = enquiry.customerName || enquiry.name || 'Website visitor';
  const subject = enquiry.subject || 'New website enquiry';
  const message = enquiry.message || enquiry.question || '';
  const replyTo = enquiry.email || undefined;

  const email = {
    subject: `[LIC Website] ${subject}`,
    text: `New enquiry received\n\nName: ${name}\nEmail: ${enquiry.email || '-'}\nMobile: ${enquiry.mobile || '-'}\nSubject: ${subject}\n\nMessage:\n${message}`,
    html: `<h2>New website enquiry</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(enquiry.email || '-')}</p><p><strong>Mobile:</strong> ${escapeHtml(enquiry.mobile || '-')}</p><p><strong>Subject:</strong> ${escapeHtml(subject)}</p><p><strong>Message:</strong></p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    replyTo,
  };

  // GoDaddy blocks outbound Gmail SMTP on port 465. Brevo sends over HTTPS
  // port 443, so use it first whenever its credentials are configured.
  if (brevoApiKey && brevoSenderEmail) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': brevoApiKey,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        sender: { name: brevoSenderName, email: brevoSenderEmail },
        to: [{ email: notificationEmail }],
        subject: email.subject,
        htmlContent: email.html,
        replyTo: replyTo ? { email: replyTo } : undefined,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(`Brevo email API failed: ${result.message || `HTTP ${response.status}`}`);
    }
    return { sent: true, messageId: result.messageId, transport: 'brevo' };
  }

  // Prefer authenticated Gmail SMTP. The GoDaddy gateway can generate a
  // random sender at the website domain, which hurts sender recognition and
  // may cause enquiry notifications to be classified as spam.
  if (gmailTransporter) {
    const info = await gmailTransporter.sendMail({
      ...email,
      from: `LIC Insurance Website <${gmailUser}>`,
      to: notificationEmail,
    });
    return { sent: true, messageId: info.messageId, transport: 'gmail' };
  }

  const response = await fetch(gatewayUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({ ...email, to: [notificationEmail] }),
  });

  const responseText = await response.text();
  let result;
  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    result = { message: responseText };
  }

  if (!response.ok || result.success === false) {
    const detail = result.error || result.message || `HTTP ${response.status}`;
    throw new Error(`GoDaddy email gateway failed: ${detail}`);
  }

  return { sent: true, messageId: result.messageId, transport: 'godaddy' };
}

export async function verifyEmailConnection() {
  if (!notificationEmail) throw new Error('ADMIN_NOTIFICATION_EMAIL must be configured');
  new URL(gatewayUrl);
  if (gmailTransporter) await gmailTransporter.verify();
  return true;
}
