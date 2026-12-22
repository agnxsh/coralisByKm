import { ensureDbReady } from "./client"

export interface ProductVariantRecord {
  id: string
  productId: string
  sku: string
  size: string
  color: string
  colorHex: string
  stock: number
  lowStockThreshold: number
}

export interface ProductRecord {
  id: string
  handle: string
  title: string
  subtitle: string | null
  description: string
  category: string
  collection: string
  priceInr: number
  compareAtPriceInr: number | null
  images: string[]
  fabricCare: string | null
  badge: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  variants: ProductVariantRecord[]
  totalStock: number
}

export interface OrderItemRecord {
  productId: string
  variantId: string
  title: string
  size: string
  color: string
  priceInr: number
  quantity: number
  image: string
}

export interface OrderRecord {
  id: string
  orderNumber: string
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
  items: OrderItemRecord[]
  subtotalInr: number
  shippingInr: number
  totalInr: number
  paymentMethod: string
  status: string
  notes: string | null
  createdAt: string
}

function mapProductRow(
  row: Record<string, unknown>,
  variants: ProductVariantRecord[]
): ProductRecord {
  let images: string[] = []
  try {
    images = JSON.parse(String(row.images || "[]"))
  } catch {
    images = []
  }

  return {
    id: String(row.id),
    handle: String(row.handle),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : null,
    description: String(row.description),
    category: String(row.category),
    collection: String(row.collection),
    priceInr: Number(row.price_inr),
    compareAtPriceInr:
      row.compare_at_price_inr !== null && row.compare_at_price_inr !== undefined
        ? Number(row.compare_at_price_inr)
        : null,
    images,
    fabricCare: row.fabric_care ? String(row.fabric_care) : null,
    badge: row.badge ? String(row.badge) : null,
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    variants,
    totalStock: variants.reduce((sum, v) => sum + v.stock, 0),
  }
}

function mapVariantRow(row: Record<string, unknown>): ProductVariantRecord {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    sku: String(row.sku),
    size: String(row.size),
    color: String(row.color),
    colorHex: String(row.color_hex),
    stock: Number(row.stock),
    lowStockThreshold: Number(row.low_stock_threshold ?? 3),
  }
}

export async function listAllProducts(options?: {
  includeInactive?: boolean
  category?: string
  collection?: string
  search?: string
}): Promise<ProductRecord[]> {
  const db = await ensureDbReady()
  const conditions: string[] = []
  const args: (string | number)[] = []

  if (!options?.includeInactive) {
    conditions.push("is_active = 1")
  }
  if (options?.category && options.category !== "All") {
    conditions.push("category = ?")
    args.push(options.category)
  }
  if (options?.collection && options.collection !== "All") {
    conditions.push("collection = ?")
    args.push(options.collection)
  }
  if (options?.search) {
    conditions.push("(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(collection) LIKE ?)")
    const q = `%${options.search.toLowerCase()}%`
    args.push(q, q, q)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""
  const productsRes = await db.execute({
    sql: `SELECT * FROM products ${whereClause} ORDER BY created_at DESC`,
    args,
  })

  const variantsRes = await db.execute("SELECT * FROM product_variants ORDER BY id ASC")
  const variantsByProduct = new Map<string, ProductVariantRecord[]>()

  for (const row of variantsRes.rows) {
    const v = mapVariantRow(row as unknown as Record<string, unknown>)
    const list = variantsByProduct.get(v.productId) || []
    list.push(v)
    variantsByProduct.set(v.productId, list)
  }

  return productsRes.rows.map((row) => {
    const r = row as unknown as Record<string, unknown>
    return mapProductRow(r, variantsByProduct.get(String(r.id)) || [])
  })
}

export async function getProductByHandle(handle: string): Promise<ProductRecord | null> {
  const db = await ensureDbReady()
  const res = await db.execute({
    sql: "SELECT * FROM products WHERE handle = ? LIMIT 1",
    args: [handle],
  })
  if (res.rows.length === 0) return null

  const row = res.rows[0] as unknown as Record<string, unknown>
  const variantsRes = await db.execute({
    sql: "SELECT * FROM product_variants WHERE product_id = ? ORDER BY id ASC",
    args: [String(row.id)],
  })
  const variants = variantsRes.rows.map((v) =>
    mapVariantRow(v as unknown as Record<string, unknown>)
  )
  return mapProductRow(row, variants)
}

export async function getProductById(id: string): Promise<ProductRecord | null> {
  const db = await ensureDbReady()
  const res = await db.execute({
    sql: "SELECT * FROM products WHERE id = ? LIMIT 1",
    args: [id],
  })
  if (res.rows.length === 0) return null

  const row = res.rows[0] as unknown as Record<string, unknown>
  const variantsRes = await db.execute({
    sql: "SELECT * FROM product_variants WHERE product_id = ? ORDER BY id ASC",
    args: [id],
  })
  const variants = variantsRes.rows.map((v) =>
    mapVariantRow(v as unknown as Record<string, unknown>)
  )
  return mapProductRow(row, variants)
}

export async function listAllOrders(): Promise<OrderRecord[]> {
  const db = await ensureDbReady()
  const res = await db.execute("SELECT * FROM orders ORDER BY created_at DESC")
  return res.rows.map((r) => {
    const row = r as unknown as Record<string, unknown>
    return {
      id: String(row.id),
      orderNumber: String(row.order_number),
      customerName: String(row.customer_name),
      customerEmail: String(row.customer_email),
      customerPhone: String(row.customer_phone),
      shippingAddress: JSON.parse(String(row.shipping_address)),
      items: JSON.parse(String(row.items)),
      subtotalInr: Number(row.subtotal_inr),
      shippingInr: Number(row.shipping_inr),
      totalInr: Number(row.total_inr),
      paymentMethod: String(row.payment_method),
      status: String(row.status),
      notes: row.notes ? String(row.notes) : null,
      createdAt: String(row.created_at),
    }
  })
}
