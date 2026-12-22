import { NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@lib/auth/admin-auth"
import { ensureDbReady } from "@lib/db/client"
import { listAllOrders } from "@lib/db/store-queries"

export async function GET() {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const orders = await listAllOrders()
    return NextResponse.json({ orders })
  } catch (error) {
    console.error("[GET /api/admin/orders]", error)
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { orderId, status } = (await request.json()) as {
      orderId?: string
      status?: string
    }

    const validStatuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"]
    if (!orderId || !status || !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid order status update" }, { status: 400 })
    }

    const db = await ensureDbReady()
    await db.execute({
      sql: "UPDATE orders SET status = ? WHERE id = ?",
      args: [status, orderId],
    })

    return NextResponse.json({ updated: true, orderId, status })
  } catch (error) {
    console.error("[PATCH /api/admin/orders]", error)
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 })
  }
}
