import { notFound } from "next/navigation"
import { getProductByHandle, listAllProducts } from "@lib/db/store-queries"
import MinimalNavbar from "app/_components/MinimalNavbar"
import StorefrontFooter from "app/_components/StorefrontFooter"
import ProductDetailClient from "./_components/ProductDetailClient"

export const dynamic = "force-dynamic"

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ handle: string }>
}) {
  const { handle } = await params
  const product = await getProductByHandle(handle)

  if (!product || !product.isActive) {
    notFound()
  }

  const related = (await listAllProducts({ includeInactive: false }))
    .filter((p) => p.id !== product.id)
    .slice(0, 3)

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f3fbfc] via-white to-[#fdf7f5]">
      <MinimalNavbar />
      <ProductDetailClient product={product} relatedProducts={related} />
      <StorefrontFooter />
    </div>
  )
}
