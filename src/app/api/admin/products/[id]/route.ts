import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@lib/auth/admin-auth"
import { ensureDbReady } from "@lib/db/client"
import { getProductById } from "@lib/db/store-queries"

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
      title?: string
      subtitle?: string | null
      description?: string
      category?: string
      collection?: string
      priceInr?: number
      compareAtPriceInr?: number | null
      images?: string[]
      fabricCare?: string | null
      badge?: string | null
      isActive?: boolean
      newVariant?: {
        size: string
        color: string
        colorHex?: string
        stock: number
      }
    }

    const existing = await getProductById(id)
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    const db = await ensureDbReady()
    const now = new Date().toISOString()

    await db.execute({
      sql: `UPDATE products
            SET title = ?, subtitle = ?, description = ?, category = ?, collection = ?,
                price_inr = ?, compare_at_price_inr = ?, images = ?, fabric_care = ?,
                badge = ?, is_active = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        body.title?.trim() ?? existing.title,
        body.subtitle !== undefined ? body.subtitle : existing.subtitle,
        body.description?.trim() ?? existing.description,
        body.category ?? existing.category,
        body.collection ?? existing.collection,
        body.priceInr !== undefined ? Math.round(Number(body.priceInr)) : existing.priceInr,
        body.compareAtPriceInr !== undefined
          ? body.compareAtPriceInr
            ? Math.round(Number(body.compareAtPriceInr))
            : null
          : existing.compareAtPriceInr,
        body.images ? JSON.stringify(body.images) : JSON.stringify(existing.images),
        body.fabricCare !== undefined ? body.fabricCare : existing.fabricCare,
        body.badge !== undefined ? body.badge : existing.badge,
        body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
        now,
        id,
      ],
    })

    if (body.newVariant) {
      const v = body.newVariant
      const sku = `${existing.handle.slice(0, 6).toUpperCase()}-${v.size.replace(/\s+/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
      await db.execute({
        sql: `INSERT INTO product_variants (id, product_id, sku, size, color, color_hex, stock, low_stock_threshold)
              VALUES (?, ?, ?, ?, ?, ?, ?, 3)`,
        args: [
          `var_${crypto.randomUUID().slice(0, 8)}`,
          id,
          sku,
          v.size,
          v.color,
          v.colorHex || "#A66F6F",
          Math.max(0, Math.floor(Number(v.stock ?? 0))),
        ],
      })
    }

    const updated = await getProductById(id)
    return NextResponse.json({ product: updated })
  } catch (error) {
    console.error("[PATCH /api/admin/products/[id]]", error)
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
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
    await db.execute({ sql: "DELETE FROM products WHERE id = ?", args: [id] })
    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error("[DELETE /api/admin/products/[id]]", error)
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 })
  }
}
