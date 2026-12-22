import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ADMIN_PENDING_2FA_COOKIE,
  createOtpForAdmin,
  createSignedToken,
  maskEmail,
  verifySignedToken,
} from "@lib/auth/admin-auth"
import { sendAdminOtpEmail } from "@lib/email/mailer"

export async function POST() {
  try {
    const cookieStore = await cookies()
    const pendingRaw = cookieStore.get(ADMIN_PENDING_2FA_COOKIE)?.value
    if (!pendingRaw) {
      return NextResponse.json(
        { error: "2FA session expired. Please sign in again." },
        { status: 401 }
      )
    }

    const pending = verifySignedToken<{
      type: string
      adminId: string
      username: string
      email: string
      displayName: string
    }>(pendingRaw)

    if (!pending || pending.type !== "pending_2fa") {
      return NextResponse.json(
        { error: "Invalid 2FA session. Please sign in again." },
        { status: 401 }
      )
    }

    const { otpId, code } = await createOtpForAdmin(pending.adminId)
    const mailResult = await sendAdminOtpEmail(
      pending.email,
      code,
      pending.displayName
    )

    const newPendingToken = createSignedToken(
      {
        type: "pending_2fa",
        adminId: pending.adminId,
        otpId,
        username: pending.username,
        email: pending.email,
        displayName: pending.displayName,
      },
      10 * 60
    )

    const response = NextResponse.json({
      resent: true,
      maskedEmail: maskEmail(pending.email),
      provider: mailResult.provider,
      ...(mailResult.devOtp ? { devOtp: mailResult.devOtp } : {}),
    })

    response.cookies.set(ADMIN_PENDING_2FA_COOKIE, newPendingToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    })

    return response
  } catch (error) {
    console.error("[POST /api/admin/auth/resend-2fa]", error)
    return NextResponse.json(
      { error: "Failed to resend verification code." },
      { status: 500 }
    )
  }
}
