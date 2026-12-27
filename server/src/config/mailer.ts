import nodemailer from "nodemailer";

export interface SendOtpEmailParams {
  to: string;
  fullName: string;
  otp: string;
  referenceId: string;
  expiresMinutes: number;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

/**
 * Sends a bilingual HTML one-time verification code email via SMTP when configured.
 * Returns { sent: true } on delivery or { sent: false } so callers fall back safely in dev mode.
 */
export async function sendOtpEmail(
  params: SendOtpEmailParams
): Promise<{ sent: boolean; channel: "email" | "notification" }> {
  if (!isSmtpConfigured()) {
    return { sent: false, channel: "notification" };
  }

  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim(),
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER?.trim(),
        pass: process.env.SMTP_PASS?.trim(),
      },
    });

    const from =
      process.env.SMTP_FROM?.trim() || `"Services Portal" <${process.env.SMTP_USER?.trim()}>`;

    await transporter.sendMail({
      from,
      to: params.to,
      subject: `Verification Code: ${params.otp} (${params.referenceId})`,
      text: `Hello ${params.fullName},\n\nYour one-time verification code is: ${params.otp}\nReference: ${params.referenceId}\nExpires in ${params.expiresMinutes} minutes.\n\nIf you did not request this login, contact your administrator immediately.`,
      html: `
        <div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <div style="background:#0B6E4F;color:#ffffff;padding:20px 24px;">
            <h2 style="margin:0;font-size:18px;">One-Time Verification Code</h2>
            <p style="margin:4px 0 0;font-size:12px;opacity:0.85;">رمز التحقق لمرة واحدة</p>
          </div>
          <div style="padding:24px;color:#0f172a;background:#ffffff;">
            <p style="margin:0 0 12px;font-size:14px;">Hello <strong>${params.fullName}</strong>,</p>
            <p style="margin:0 0 16px;font-size:13px;color:#475569;">Use the one-time code below to complete your sign-in:</p>
            <div style="background:#f1f5f9;border-radius:12px;padding:16px;text-align:center;margin-bottom:16px;">
              <div style="font-family:monospace;font-size:30px;font-weight:700;letter-spacing:8px;color:#0B6E4F;">${params.otp}</div>
              <div style="margin-top:6px;font-size:11px;color:#64748b;">Ref: ${params.referenceId} • Valid for ${params.expiresMinutes} minutes</div>
            </div>
            <p style="margin:0;font-size:12px;color:#64748b;direction:rtl;">استخدم الرمز أعلاه لإتمام تسجيل الدخول. صالح لمدة ${params.expiresMinutes} دقائق.</p>
          </div>
        </div>
      `,
    });

    return { sent: true, channel: "email" };
  } catch (err) {
    console.warn("[mailer] SMTP email send failed; falling back:", err);
    return { sent: false, channel: "notification" };
  }
}
