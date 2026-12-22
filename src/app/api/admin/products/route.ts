import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@lib/auth/admin-auth"
import { ensureDbReady } from "@lib/db/client"
import { getProductById, listAllProducts } from "@lib/db/store-queries"

export async function GET() {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const products = await listAllProducts({ includeInactive: true })
    return NextResponse.json({ products })
  } catch (error) {
    console.error("[GET /api/admin/products]", error)
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = (await request.json()) as {
      title: string
      subtitle?: string
      description: string
      category: string
      collection: string
      priceInr: number
      compareAtPriceInr?: number | null
      images?: string[]
      fabricCare?: string
      badge?: string | null
      isActive?: boolean
      variants?: Array<{
        size: string
        color: string
        colorHex?: string
        stock: number
        lowStockThreshold?: number
      }>
    }

    if (!body.title?.trim() || !body.description?.trim() || !body.priceInr) {
      return NextResponse.json(
        { error: "Title, description, and price are required." },
        { status: 400 }
      )
    }

    const db = await ensureDbReady()
    const id = `prod_${crypto.randomUUID().slice(0, 8)}`
    const baseHandle = body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
    const handle = `${baseHandle}-${crypto.randomBytes(2).toString("hex")}`
    const now = new Date().toISOString()

    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images
        : ["/landing1.jpg"]

    await db.execute({
      sql: `INSERT INTO products (
              id, handle, title, subtitle, description, category, collection,
              price_inr, compare_at_price_inr, images, fabric_care, badge,
              is_active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        handle,
        body.title.trim(),
        body.subtitle?.trim() || null,
        body.description.trim(),
        body.category || "Swimwear",
        body.collection || "Sunset Swim",
        Math.round(Number(body.priceInr)),
        body.compareAtPriceInr ? Math.round(Number(body.compareAtPriceInr)) : null,
        JSON.stringify(images),
        body.fabricCare?.trim() || null,
        body.badge?.trim() || null,
        body.isActive === false ? 0 : 1,
        now,
        now,
      ],
    })

    const variants =
      Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants
        : [{ size: "S", color: "Coral Blush", colorHex: "#A66F6F", stock: 5 }]

    for (let i = 0; i < variants.length; i++) {
      const v = variants[i]
      const sku = `${handle.slice(0, 6).toUpperCase()}-${v.size.replace(/\s+/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
      await db.execute({
        sql: `INSERT INTO product_variants (id, product_id, sku, size, color, color_hex, stock, low_stock_threshold)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `var_${crypto.randomUUID().slice(0, 8)}`,
          id,
          sku,
          v.size || "One Size",
          v.color || "Coral Blush",
          v.colorHex || "#A66F6F",
          Math.max(0, Math.floor(Number(v.stock ?? 0))),
          Math.max(1, Math.floor(Number(v.lowStockThreshold ?? 3))),
        ],
      })
    }

    const created = await getProductById(id)
    return NextResponse.json({ product: created }, { status: 201 })
  } catch (error) {
    console.error("[POST /api/admin/products]", error)
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}
