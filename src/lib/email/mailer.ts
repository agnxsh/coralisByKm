import nodemailer from "nodemailer"
import { Resend } from "resend"

export interface OtpEmailResult {
  sent: boolean
  provider: "resend" | "smtp" | "console"
  devOtp?: string
}

export async function sendAdminOtpEmail(
  toEmail: string,
  otpCode: string,
  displayName: string
): Promise<OtpEmailResult> {
  const subject = `Your Coralis Atelier 2FA Code: ${otpCode}`
  const html = `
    <div style="font-family: 'Montserrat', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f7feff; border: 1px solid #d9ecec; border-radius: 16px;">
      <p style="font-size: 11px; letter-spacing: 0.25em; text-transform: uppercase; color: #2E3F3C; margin: 0 0 8px;">CORALIS BY KM</p>
      <h2 style="font-weight: 400; color: #1e2d30; margin: 0 0 16px;">Admin Verification Code</h2>
      <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">
        Hi ${displayName}, use the one-time verification code below to access your Coralis Inventory & Atelier Dashboard. This code expires in <strong>10 minutes</strong>.
      </p>
      <div style="margin: 24px 0; padding: 20px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: 600; letter-spacing: 0.35em; color: #A66F6F;">${otpCode}</span>
      </div>
      <p style="color: #6b7280; font-size: 12px; margin: 0;">
        If you didn't request this login, you can safely ignore this email.
      </p>
    </div>
  `

  // Option 1: Resend (Free tier: 3,000 emails/month)
  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const fromAddress = process.env.EMAIL_FROM || "Coralis Atelier <onboarding@resend.dev>"
    await resend.emails.send({
      from: fromAddress,
      to: [toEmail],
      subject,
      html,
    })
    return { sent: true, provider: "resend" }
  }

  // Option 2: Nodemailer SMTP (e.g., Gmail App Password - $0/month)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject,
      html,
    })
    return { sent: true, provider: "smtp" }
  }

  // Option 3: Local / Unconfigured dev fallback
  console.log("\n==================================================")
  console.log(`[CORALIS 2FA] Email provider not configured.`)
  console.log(`[CORALIS 2FA] Target Email: ${toEmail}`)
  console.log(`[CORALIS 2FA] 6-Digit Code: ${otpCode}`)
  console.log("==================================================\n")

  return {
    sent: true,
    provider: "console",
    devOtp: process.env.NODE_ENV !== "production" ? otpCode : undefined,
  }
}
