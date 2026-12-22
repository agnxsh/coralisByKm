import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ADMIN_PENDING_2FA_COOKIE,
  ADMIN_SESSION_COOKIE,
  createSignedToken,
  verifyOtpForAdmin,
  verifySignedToken,
} from "@lib/auth/admin-auth"

export async function POST(request: NextRequest) {
  try {
    const { code } = (await request.json()) as { code?: string }
    if (!code?.trim()) {
      return NextResponse.json(
        { error: "Please enter the 6-digit verification code." },
        { status: 400 }
      )
    }

    const cookieStore = await cookies()
    const pendingRaw = cookieStore.get(ADMIN_PENDING_2FA_COOKIE)?.value
    if (!pendingRaw) {
      return NextResponse.json(
        { error: "2FA session expired. Please sign in with your password again." },
        { status: 401 }
      )
    }

    const pending = verifySignedToken<{
      type: string
      adminId: string
      otpId: string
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

    const result = await verifyOtpForAdmin(pending.adminId, pending.otpId, code)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 })
    }

    const sessionToken = createSignedToken(
      {
        type: "admin_session",
        adminId: pending.adminId,
        username: pending.username,
        email: pending.email,
        displayName: pending.displayName,
      },
      60 * 60 * 24 * 7 // 7 days
    )

    const response = NextResponse.json({
      authenticated: true,
      admin: {
        username: pending.username,
        email: pending.email,
        displayName: pending.displayName,
      },
    })

    response.cookies.delete(ADMIN_PENDING_2FA_COOKIE)
    response.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error("[POST /api/admin/auth/verify-2fa]", error)
    return NextResponse.json(
      { error: "Failed to verify 2FA code." },
      { status: 500 }
    )
  }
}
