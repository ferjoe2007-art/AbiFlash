/* ABIFlash – Email Service (Nodemailer) */
const nodemailer = require('nodemailer');

// ─── SMTP CONFIGURATION ───
// Configure these environment variables for production:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, APP_URL
//
// For development/testing, emails are logged to console if no SMTP configured.

const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = parseInt(process.env.SMTP_PORT) || 587;
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || 'ABIFlash <noreply@abiflash.de>';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

let transporter = null;

if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS
        }
    });
    console.log(`📧 E-Mail konfiguriert via ${SMTP_HOST}`);
} else {
    console.log('📧 Kein SMTP konfiguriert – E-Mails werden in der Konsole angezeigt');
}

async function sendVerificationEmail(email, username, token) {
    const verifyUrl = `${APP_URL}/api/auth/verify/${token}`;

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="de">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0;padding:0;background:#0f1117;font-family:'Inter','Segoe UI',Roboto,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f1117;padding:40px 20px;">
            <tr>
                <td align="center">
                    <table width="480" cellpadding="0" cellspacing="0" style="background:#1a1c28;border-radius:16px;border:1px solid rgba(139,92,246,0.2);overflow:hidden;">
                        <!-- Header -->
                        <tr>
                            <td style="background:linear-gradient(135deg,#8b5cf6,#6d28d9);padding:32px;text-align:center;">
                                <h1 style="margin:0;color:#fff;font-size:28px;font-weight:800;">⚡ ABIFlash</h1>
                                <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">E-Mail-Bestätigung</p>
                            </td>
                        </tr>
                        <!-- Body -->
                        <tr>
                            <td style="padding:32px;">
                                <p style="color:#e4e6f0;font-size:16px;margin:0 0 8px;">Hallo <strong>${username}</strong>,</p>
                                <p style="color:#9ca3af;font-size:14px;line-height:1.6;margin:0 0 24px;">
                                    vielen Dank für deine Registrierung bei ABIFlash! Bitte bestätige deine E-Mail-Adresse, um deinen Account zu aktivieren.
                                </p>
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center" style="padding:12px 0;">
                                            <a href="${verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;padding:14px 40px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
                                                ✉️ E-Mail bestätigen
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                                <p style="color:#6b7280;font-size:12px;margin:24px 0 0;line-height:1.5;">
                                    Oder kopiere diesen Link:<br>
                                    <a href="${verifyUrl}" style="color:#8b5cf6;word-break:break-all;">${verifyUrl}</a>
                                </p>
                                <p style="color:#6b7280;font-size:12px;margin:16px 0 0;">
                                    Dieser Link ist 24 Stunden gültig. Falls du dich nicht registriert hast, ignoriere diese E-Mail einfach.
                                </p>
                            </td>
                        </tr>
                        <!-- Footer -->
                        <tr>
                            <td style="padding:20px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
                                <p style="color:#4b5563;font-size:11px;margin:0;">© ABIFlash – Deine Lernplattform fürs Abitur</p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>`;

    if (transporter) {
        await transporter.sendMail({
            from: SMTP_FROM,
            to: email,
            subject: '✉️ ABIFlash – Bestätige deine E-Mail-Adresse',
            html: htmlContent
        });
        console.log(`📧 Bestätigungs-E-Mail gesendet an: ${email}`);
    } else {
        // Dev mode: log to console
        console.log('\n' + '='.repeat(60));
        console.log('📧 BESTÄTIGUNGS-E-MAIL (Dev-Modus)');
        console.log('='.repeat(60));
        console.log(`An: ${email}`);
        console.log(`Benutzer: ${username}`);
        console.log(`Bestätigungslink: ${verifyUrl}`);
        console.log('='.repeat(60) + '\n');
    }
}

module.exports = { sendVerificationEmail };
