import { NextResponse } from "next/server"
import {
  ADMIN_PENDING_2FA_COOKIE,
  ADMIN_SESSION_COOKIE,
} from "@lib/auth/admin-auth"

export async function POST() {
  const response = NextResponse.json({ loggedOut: true })
  response.cookies.delete(ADMIN_SESSION_COOKIE)
  response.cookies.delete(ADMIN_PENDING_2FA_COOKIE)
  return response
}
