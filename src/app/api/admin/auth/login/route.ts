import { NextRequest, NextResponse } from "next/server"
import { ensureDbReady, verifyPassword } from "@lib/db/client"
import {
  ADMIN_PENDING_2FA_COOKIE,
  createOtpForAdmin,
  createSignedToken,
  maskEmail,
} from "@lib/auth/admin-auth"
import { sendAdminOtpEmail } from "@lib/email/mailer"

export async function POST(request: NextRequest) {
  try {
    const { username, password } = (await request.json()) as {
      username?: string
      password?: string
    }

    if (!username?.trim() || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      )
    }

    const db = await ensureDbReady()
    const res = await db.execute({
      sql: "SELECT * FROM admin_users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1",
      args: [username.trim(), username.trim()],
    })

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      )
    }

    const admin = res.rows[0] as unknown as Record<string, unknown>
    const valid = verifyPassword(password, String(admin.password_hash))

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      )
    }

    const adminId = String(admin.id)
    const email = String(admin.email)
    const displayName = String(admin.display_name)
    const { otpId, code } = await createOtpForAdmin(adminId)

    const mailResult = await sendAdminOtpEmail(email, code, displayName)

    const pendingToken = createSignedToken(
      {
        type: "pending_2fa",
        adminId,
        otpId,
        username: String(admin.username),
        email,
        displayName,
      },
      10 * 60
    )

    const response = NextResponse.json({
      requires2fa: true,
      maskedEmail: maskEmail(email),
      provider: mailResult.provider,
      ...(mailResult.devOtp ? { devOtp: mailResult.devOtp } : {}),
    })

    response.cookies.set(ADMIN_PENDING_2FA_COOKIE, pendingToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    })

    return response
  } catch (error) {
    console.error("[POST /api/admin/auth/login]", error)
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    )
  }
}
