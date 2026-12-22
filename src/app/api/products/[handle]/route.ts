import { NextRequest, NextResponse } from "next/server"
import { getProductByHandle } from "@lib/db/store-queries"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await context.params
    const product = await getProductByHandle(handle)
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }
    return NextResponse.json({ product })
  } catch (error) {
    console.error("[GET /api/products/[handle]]", error)
    return NextResponse.json(
      { error: "Failed to load product" },
      { status: 500 }
    )
  }
}
