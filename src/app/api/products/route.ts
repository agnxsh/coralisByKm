import { NextRequest, NextResponse } from "next/server"
import { listAllProducts } from "@lib/db/store-queries"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category") || undefined
    const collection = searchParams.get("collection") || undefined
    const search = searchParams.get("search") || undefined

    const products = await listAllProducts({
      includeInactive: false,
      category,
      collection,
      search,
    })

    return NextResponse.json({ products })
  } catch (error) {
    console.error("[GET /api/products]", error)
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    )
  }
}
