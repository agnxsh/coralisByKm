import crypto from "crypto"
import { cookies } from "next/headers"
import { ensureDbReady } from "../db/client"

export const ADMIN_SESSION_COOKIE = "coralis_admin_session"
export const ADMIN_PENDING_2FA_COOKIE = "coralis_admin_pending_2fa"

function getAuthSecret(): string {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    process.env.COOKIE_SECRET ||
    "coralis-dev-secret-change-in-production-2026"
  )
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(payloadB64)
    .digest("base64url")
}

export function createSignedToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  }
  const b64 = Buffer.from(JSON.stringify(data)).toString("base64url")
  const sig = signPayload(b64)
  return `${b64}.${sig}`
}

export function verifySignedToken<T>(token: string): T | null {
  try {
    const [b64, sig] = token.split(".")
    if (!b64 || !sig) return null
    const expectedSig = signPayload(b64)
    const sigBuf = Buffer.from(sig)
    const expectedBuf = Buffer.from(expectedSig)
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(new Uint8Array(sigBuf), new Uint8Array(expectedBuf))
    ) {
      return null
    }
    const decoded = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as T & {
      exp?: number
    }
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export interface AdminSession {
  adminId: string
  username: string
  email: string
  displayName: string
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  if (!raw) return null
  const decoded = verifySignedToken<AdminSession & { type?: string }>(raw)
  if (!decoded || decoded.type !== "admin_session") return null
  return {
    adminId: decoded.adminId,
    username: decoded.username,
    email: decoded.email,
    displayName: decoded.displayName,
  }
}

export function hashOtp(otp: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(otp)
    .digest("hex")
}

export async function createOtpForAdmin(adminId: string): Promise<{ otpId: string; code: string }> {
  const db = await ensureDbReady()
  // Invalidate older unused OTPs for this admin
  await db.execute({
    sql: "UPDATE admin_otp_codes SET used = 1 WHERE admin_id = ? AND used = 0",
    args: [adminId],
  })

  const code = String(crypto.randomInt(100000, 1000000))
  const otpId = crypto.randomUUID()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString()

  await db.execute({
    sql: `INSERT INTO admin_otp_codes (id, admin_id, code_hash, attempts, expires_at, used, created_at)
          VALUES (?, ?, ?, 0, ?, 0, ?)`,
    args: [otpId, adminId, hashOtp(code), expiresAt, now.toISOString()],
  })

  return { otpId, code }
}

export async function verifyOtpForAdmin(
  adminId: string,
  otpId: string,
  submittedCode: string
): Promise<{ ok: boolean; error?: string }> {
  const db = await ensureDbReady()
  const res = await db.execute({
    sql: "SELECT * FROM admin_otp_codes WHERE id = ? AND admin_id = ? LIMIT 1",
    args: [otpId, adminId],
  })

  if (res.rows.length === 0) {
    return { ok: false, error: "Verification session not found. Please log in again." }
  }

  const row = res.rows[0] as unknown as Record<string, unknown>
  if (Number(row.used) === 1) {
    return { ok: false, error: "This code has already been used. Please request a new one." }
  }

  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    return { ok: false, error: "This code has expired. Please request a new one." }
  }

  const attempts = Number(row.attempts ?? 0)
  if (attempts >= 5) {
    return { ok: false, error: "Too many incorrect attempts. Please request a new code." }
  }

  const submittedHash = hashOtp(submittedCode.trim())
  const storedHash = String(row.code_hash)
  const isMatch =
    submittedHash.length === storedHash.length &&
    crypto.timingSafeEqual(
      new Uint8Array(Buffer.from(submittedHash)),
      new Uint8Array(Buffer.from(storedHash))
    )

  if (!isMatch) {
    await db.execute({
      sql: "UPDATE admin_otp_codes SET attempts = attempts + 1 WHERE id = ?",
      args: [otpId],
    })
    return { ok: false, error: `Invalid verification code (${4 - attempts} attempts left).` }
  }

  await db.execute({
    sql: "UPDATE admin_otp_codes SET used = 1 WHERE id = ?",
    args: [otpId],
  })

  return { ok: true }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@")
  if (!local || !domain) return email
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2)
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`
}
