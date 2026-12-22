import { NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@lib/auth/admin-auth"
import { ensureDbReady } from "@lib/db/client"

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const body = (await request.json()) as {
      stock?: number
      lowStockThreshold?: number
    }

    const db = await ensureDbReady()
    const updates: string[] = []
    const args: number[] = []

    if (body.stock !== undefined) {
      updates.push("stock = ?")
      args.push(Math.max(0, Math.floor(Number(body.stock))))
    }
    if (body.lowStockThreshold !== undefined) {
      updates.push("low_stock_threshold = ?")
      args.push(Math.max(1, Math.floor(Number(body.lowStockThreshold))))
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 })
    }

    await db.execute({
      sql: `UPDATE product_variants SET ${updates.join(", ")} WHERE id = ?`,
      args: [...args, id],
    })

    const res = await db.execute({
      sql: "SELECT * FROM product_variants WHERE id = ? LIMIT 1",
      args: [id],
    })
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 })
    }

    return NextResponse.json({ variant: res.rows[0] })
  } catch (error) {
    console.error("[PATCH /api/admin/variants/[id]]", error)
    return NextResponse.json({ error: "Failed to update stock" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const db = await ensureDbReady()
    await db.execute({ sql: "DELETE FROM product_variants WHERE id = ?", args: [id] })
    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error("[DELETE /api/admin/variants/[id]]", error)
    return NextResponse.json({ error: "Failed to delete variant" }, { status: 500 })
  }
}
