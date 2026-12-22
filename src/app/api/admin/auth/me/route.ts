import { NextRequest, NextResponse } from "next/server"
import {
  ADMIN_SESSION_COOKIE,
  createSignedToken,
  getAdminSession,
} from "@lib/auth/admin-auth"
import { ensureDbReady, hashPassword, verifyPassword } from "@lib/db/client"

export async function GET() {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
  return NextResponse.json({ authenticated: true, admin: session })
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = (await request.json()) as {
      displayName?: string
      email?: string
      currentPassword?: string
      newPassword?: string
    }

    const db = await ensureDbReady()
    const res = await db.execute({
      sql: "SELECT * FROM admin_users WHERE id = ? LIMIT 1",
      args: [session.adminId],
    })
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Admin user not found" }, { status: 404 })
    }

    const admin = res.rows[0] as unknown as Record<string, unknown>
    const updates: string[] = []
    const args: (string | number)[] = []

    if (body.displayName?.trim()) {
      updates.push("display_name = ?")
      args.push(body.displayName.trim())
    }

    if (body.email?.trim()) {
      updates.push("email = ?")
      args.push(body.email.trim())
    }

    if (body.newPassword) {
      if (!body.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to set a new password." },
          { status: 400 }
        )
      }
      if (!verifyPassword(body.currentPassword, String(admin.password_hash))) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 401 }
        )
      }
      if (body.newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters." },
          { status: 400 }
        )
      }
      updates.push("password_hash = ?")
      args.push(hashPassword(body.newPassword))
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No changes provided." }, { status: 400 })
    }

    const now = new Date().toISOString()
    updates.push("updated_at = ?")
    args.push(now, session.adminId)

    await db.execute({
      sql: `UPDATE admin_users SET ${updates.join(", ")} WHERE id = ?`,
      args,
    })

    const updatedEmail = body.email?.trim() || session.email
    const updatedDisplayName = body.displayName?.trim() || session.displayName

    const sessionToken = createSignedToken(
      {
        type: "admin_session",
        adminId: session.adminId,
        username: session.username,
        email: updatedEmail,
        displayName: updatedDisplayName,
      },
      60 * 60 * 24 * 7
    )

    const response = NextResponse.json({
      updated: true,
      admin: {
        username: session.username,
        email: updatedEmail,
        displayName: updatedDisplayName,
      },
    })

    response.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error("[PATCH /api/admin/auth/me]", error)
    return NextResponse.json(
      { error: "Failed to update admin profile." },
      { status: 500 }
    )
  }
}
