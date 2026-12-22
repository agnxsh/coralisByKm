import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { ensureDbReady } from "@lib/db/client"

interface CheckoutItemInput {
  productId: string
  variantId: string
  quantity: number
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items,
      paymentMethod = "upi",
      notes,
    } = body as {
      customerName: string
      customerEmail: string
      customerPhone: string
      shippingAddress: {
        address: string
        city: string
        state: string
        postalCode: string
        country: string
      }
      items: CheckoutItemInput[]
      paymentMethod?: string
      notes?: string
    }

    if (
      !customerName?.trim() ||
      !customerEmail?.trim() ||
      !customerPhone?.trim() ||
      !shippingAddress?.address?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "Please complete all required customer and shipping fields." },
        { status: 400 }
      )
    }

    const db = await ensureDbReady()
    const verifiedItems: Array<{
      productId: string
      variantId: string
      title: string
      size: string
      color: string
      priceInr: number
      quantity: number
      image: string
    }> = []

    let subtotalInr = 0

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)))
      const res = await db.execute({
        sql: `SELECT p.id as product_id, p.title, p.price_inr, p.images, p.is_active,
                     v.id as variant_id, v.size, v.color, v.stock
              FROM product_variants v
              JOIN products p ON p.id = v.product_id
              WHERE v.id = ? AND p.id = ?
              LIMIT 1`,
        args: [item.variantId, item.productId],
      })

      if (res.rows.length === 0) {
        return NextResponse.json(
          { error: "One of the selected items is no longer available." },
          { status: 400 }
        )
      }

      const row = res.rows[0] as unknown as Record<string, unknown>
      if (Number(row.is_active) !== 1) {
        return NextResponse.json(
          { error: `${row.title} is currently unavailable.` },
          { status: 400 }
        )
      }

      const availableStock = Number(row.stock)
      if (availableStock < qty) {
        return NextResponse.json(
          {
            error: `Only ${availableStock} left in stock for ${row.title} (${row.size} / ${row.color}).`,
          },
          { status: 409 }
        )
      }

      let images: string[] = []
      try {
        images = JSON.parse(String(row.images || "[]"))
      } catch {
        images = []
      }

      const priceInr = Number(row.price_inr)
      subtotalInr += priceInr * qty

      verifiedItems.push({
        productId: String(row.product_id),
        variantId: String(row.variant_id),
        title: String(row.title),
        size: String(row.size),
        color: String(row.color),
        priceInr,
        quantity: qty,
        image: images[0] || "/landing1.jpg",
      })
    }

    // Decrement inventory
    for (const item of verifiedItems) {
      await db.execute({
        sql: "UPDATE product_variants SET stock = MAX(0, stock - ?) WHERE id = ?",
        args: [item.quantity, item.variantId],
      })
    }

    const shippingInr = subtotalInr >= 5000 ? 0 : 250
    const totalInr = subtotalInr + shippingInr
    const orderId = crypto.randomUUID()
    const orderNumber = `COR-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`
    const now = new Date().toISOString()

    await db.execute({
      sql: `INSERT INTO orders (
              id, order_number, customer_name, customer_email, customer_phone,
              shipping_address, items, subtotal_inr, shipping_inr, total_inr,
              payment_method, status, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)`,
      args: [
        orderId,
        orderNumber,
        customerName.trim(),
        customerEmail.trim(),
        customerPhone.trim(),
        JSON.stringify(shippingAddress),
        JSON.stringify(verifiedItems),
        subtotalInr,
        shippingInr,
        totalInr,
        paymentMethod,
        notes?.trim() || null,
        now,
      ],
    })

    return NextResponse.json(
      {
        order: {
          id: orderId,
          orderNumber,
          subtotalInr,
          shippingInr,
          totalInr,
          items: verifiedItems,
          status: "confirmed",
          createdAt: now,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("[POST /api/orders]", error)
    return NextResponse.json(
      { error: "Failed to place order. Please try again." },
      { status: 500 }
    )
  }
}
