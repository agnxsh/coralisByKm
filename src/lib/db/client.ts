import { createClient, type Client } from "@libsql/client"
import crypto from "crypto"

let client: Client | null = null
let initPromise: Promise<void> | null = null

export function getDbClient(): Client {
  if (!client) {
    const defaultUrl = process.env.VERCEL ? "file:/tmp/coralis.db" : "file:coralis.db"
    const url = process.env.DATABASE_URL || defaultUrl
    const authToken = process.env.DATABASE_AUTH_TOKEN || undefined
    client = createClient({
      url,
      ...(authToken ? { authToken } : {}),
    })
  }
  return client
}

export function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex")
  const derived = crypto.scryptSync(password, salt, 64).toString("hex")
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":")
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(keyHex, "hex")
  if (derived.length !== keyBuf.length) return false
  return crypto.timingSafeEqual(new Uint8Array(derived), new Uint8Array(keyBuf))
}

async function runSchemaAndSeed(): Promise<void> {
  const db = getDbClient()

  await db.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      handle TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      collection TEXT NOT NULL,
      price_inr INTEGER NOT NULL,
      compare_at_price_inr INTEGER,
      images TEXT NOT NULL,
      fabric_care TEXT,
      badge TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      sku TEXT UNIQUE NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 3
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_otp_codes (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      items TEXT NOT NULL,
      subtotal_inr INTEGER NOT NULL,
      shipping_inr INTEGER NOT NULL,
      total_inr INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL
    );
  `)

  // Seed default admin if none exists
  const adminCountRes = await db.execute("SELECT COUNT(*) as cnt FROM admin_users")
  const adminCount = Number(adminCountRes.rows[0]?.cnt ?? 0)
  const defaultEmail = process.env.ADMIN_DEFAULT_EMAIL || "kanyaka.mukherjee03@gmail.com"

  if (adminCount === 0) {
    const now = new Date().toISOString()
    const defaultUsername = process.env.ADMIN_DEFAULT_USERNAME || "coralis_admin"
    const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || "Coralis@2026!"

    await db.execute({
      sql: `INSERT INTO admin_users (id, username, email, password_hash, display_name, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        defaultUsername,
        defaultEmail,
        hashPassword(defaultPassword),
        "KM Atelier Admin",
        now,
        now,
      ],
    })
  } else {
    // Migrate legacy placeholder email if still present
    await db.execute({
      sql: "UPDATE admin_users SET email = ? WHERE email = 'km@coralisbykm.com'",
      args: [defaultEmail],
    })
  }

  // Seed initial Coralis luxury resort-wear catalog if empty
  const productCountRes = await db.execute("SELECT COUNT(*) as cnt FROM products")
  const productCount = Number(productCountRes.rows[0]?.cnt ?? 0)

  if (productCount === 0) {
    const now = new Date().toISOString()
    const seedProducts = [
      {
        id: "prod_coral_horizon_bikini",
        handle: "coral-horizon-sculpt-bikini",
        title: "Coral Horizon Sculpt Bikini",
        subtitle: "Sun-kissed ribbed Italian swim",
        description:
          "Hand-finished in small batches with double-lined Italian Econyl® regenerated nylon. Designed to move effortlessly from morning swims to golden-hour cocktails with sculptural bust support and a flattering high-cut leg.",
        category: "Swimwear",
        collection: "Sunset Swim",
        priceInr: 5400,
        compareAtPriceInr: 6200,
        images: ["/landing1.jpg", "/floaty.jpg", "/inspirations/inspo1.png"],
        fabricCare: "78% Recycled Polyamide, 22% Elastane. Hand wash cold with mild soap, dry flat in shade.",
        badge: "Bestseller",
        variants: [
          { size: "XS", color: "Coral Blush", colorHex: "#C97B78", stock: 6 },
          { size: "S", color: "Coral Blush", colorHex: "#C97B78", stock: 12 },
          { size: "M", color: "Coral Blush", colorHex: "#C97B78", stock: 9 },
          { size: "L", color: "Coral Blush", colorHex: "#C97B78", stock: 4 },
          { size: "S", color: "Seafoam Pearl", colorHex: "#8EB8B2", stock: 2 },
          { size: "M", color: "Seafoam Pearl", colorHex: "#8EB8B2", stock: 7 },
        ],
      },
      {
        id: "prod_kanyaka_linen_kaftan",
        handle: "kanyaka-draped-linen-kaftan",
        title: "Kanyaka Draped Linen Kaftan",
        subtitle: "Breezy coastal resort silhouette",
        description:
          "Cut from featherlight 100% European flax linen that softens with every tide. Features delicate mother-of-pearl shell buttons, billowing kimono sleeves, and an adjustable waist tie for effortless resort elegance.",
        category: "Resort Wear",
        collection: "Tidal Linen",
        priceInr: 7200,
        compareAtPriceInr: null,
        images: ["/kanyaka.jpeg", "/beach-banner.jpg", "/inspirations/inspo2.png"],
        fabricCare: "100% European Flax Linen. Gentle machine wash cold, line dry, warm steam.",
        badge: "New Arrival",
        variants: [
          { size: "XS", color: "Ivory Sand", colorHex: "#EFE6DA", stock: 5 },
          { size: "S", color: "Ivory Sand", colorHex: "#EFE6DA", stock: 8 },
          { size: "M", color: "Ivory Sand", colorHex: "#EFE6DA", stock: 10 },
          { size: "L", color: "Ivory Sand", colorHex: "#EFE6DA", stock: 6 },
          { size: "XL", color: "Ivory Sand", colorHex: "#EFE6DA", stock: 3 },
        ],
      },
      {
        id: "prod_lagoon_silk_sarong",
        handle: "lagoon-silk-wrap-sarong",
        title: "Lagoon Hand-Rolled Silk Sarong",
        subtitle: "Translucent ocean-dyed habotai silk",
        description:
          "Artisanal hand-dyed silk wrap inspired by shallow coral reefs at noon. Style it as a high-slit beach skirt, halter dress, or evening shawl over your swimwear.",
        category: "Cover-Ups",
        collection: "Coral Silk",
        priceInr: 4200,
        compareAtPriceInr: 4800,
        images: ["/landing2.jpg", "/water2.jpg", "/inspirations/shopping-page-inspo.png"],
        fabricCare: "100% Mulberry Habotai Silk. Dry clean or gentle cold hand wash with silk detergent.",
        badge: "Limited",
        variants: [
          { size: "One Size", color: "Deep Lagoon", colorHex: "#2F6F6D", stock: 14 },
          { size: "One Size", color: "Sunset Rose", colorHex: "#D98A82", stock: 2 },
        ],
      },
      {
        id: "prod_sirena_one_piece",
        handle: "sirena-cutout-one-piece",
        title: "Sirena Architectural One-Piece",
        subtitle: "Sculpted open-back resort swimsuit",
        description:
          "Minimalist coastal tailoring meets sleek swimwear. Features an asymmetrical twisted bodice, gold-plated saltwater-resistant hardware, and a luminous matte sheen.",
        category: "Swimwear",
        collection: "Sunset Swim",
        priceInr: 6400,
        compareAtPriceInr: null,
        images: ["/floaty.jpg", "/landing1.jpg", "/inspirations/shopping-page-inspo2.png"],
        fabricCare: "80% Recycled Nylon, 20% Lycra Xtra Life. Rinse in fresh water after swimming.",
        badge: "Atelier Pick",
        variants: [
          { size: "XS", color: "Midnight Tide", colorHex: "#1E2D30", stock: 4 },
          { size: "S", color: "Midnight Tide", colorHex: "#1E2D30", stock: 9 },
          { size: "M", color: "Midnight Tide", colorHex: "#1E2D30", stock: 6 },
          { size: "L", color: "Midnight Tide", colorHex: "#1E2D30", stock: 0 },
          { size: "S", color: "Terracotta Coral", colorHex: "#A66F6F", stock: 5 },
          { size: "M", color: "Terracotta Coral", colorHex: "#A66F6F", stock: 7 },
        ],
      },
      {
        id: "prod_marina_resort_set",
        handle: "marina-linen-co-ord-set",
        title: "Marina Cropped Linen Co-ord",
        subtitle: "Relaxed wide-leg trouser & bralette",
        description:
          "Designed for sunlit boardwalks and island dinners. Includes our softly structured tie-back bralette and high-waisted wide-leg palazzo trousers with deep pockets.",
        category: "Resort Wear",
        collection: "Tidal Linen",
        priceInr: 8600,
        compareAtPriceInr: 9500,
        images: ["/beach-banner.jpg", "/kanyaka.jpeg"],
        fabricCare: "100% Organic Linen. Cold wash separately, air dry.",
        badge: "Bestseller",
        variants: [
          { size: "XS", color: "Sea Salt", colorHex: "#F4EFEA", stock: 3 },
          { size: "S", color: "Sea Salt", colorHex: "#F4EFEA", stock: 8 },
          { size: "M", color: "Sea Salt", colorHex: "#F4EFEA", stock: 5 },
          { size: "L", color: "Sea Salt", colorHex: "#F4EFEA", stock: 2 },
        ],
      },
      {
        id: "prod_pearl_shell_tote",
        handle: "riviera-woven-palm-tote",
        title: "Riviera Handwoven Palm Tote",
        subtitle: "Artisanal beach carryall with linen pouch",
        description:
          "Hand-braided by coastal artisans using sustainably harvested palm leaf, finished with supple vegan leather handles and a removable drawstring organic linen inner pouch.",
        category: "Accessories",
        collection: "Atelier",
        priceInr: 3800,
        compareAtPriceInr: null,
        images: ["/kanyaka.jpeg", "/landing2.jpg"],
        fabricCare: "Natural palm & organic cotton lining. Wipe clean with a damp cloth.",
        badge: null,
        variants: [
          { size: "One Size", color: "Natural Raffia", colorHex: "#D8C3A5", stock: 11 },
        ],
      },
    ]

    for (const p of seedProducts) {
      await db.execute({
        sql: `INSERT INTO products (id, handle, title, subtitle, description, category, collection, price_inr, compare_at_price_inr, images, fabric_care, badge, is_active, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        args: [
          p.id,
          p.handle,
          p.title,
          p.subtitle,
          p.description,
          p.category,
          p.collection,
          p.priceInr,
          p.compareAtPriceInr,
          JSON.stringify(p.images),
          p.fabricCare,
          p.badge,
          now,
          now,
        ],
      })

      for (let idx = 0; idx < p.variants.length; idx++) {
        const v = p.variants[idx]
        const sku = `${p.handle.slice(0, 6).toUpperCase()}-${v.size.replace(/\s+/g, "")}-${idx + 1}`
        await db.execute({
          sql: `INSERT INTO product_variants (id, product_id, sku, size, color, color_hex, stock, low_stock_threshold)
                VALUES (?, ?, ?, ?, ?, ?, ?, 3)`,
          args: [`var_${p.id}_${idx}`, p.id, sku, v.size, v.color, v.colorHex, v.stock],
        })
      }
    }
  }
}

export async function ensureDbReady(): Promise<Client> {
  if (!initPromise) {
    initPromise = runSchemaAndSeed().catch((err) => {
      initPromise = null
      throw err
    })
  }
  await initPromise
  return getDbClient()
}
