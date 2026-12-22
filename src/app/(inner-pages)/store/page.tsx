import { listAllProducts } from "@lib/db/store-queries"
import MinimalNavbar from "app/_components/MinimalNavbar"
import StorefrontFooter from "app/_components/StorefrontFooter"
import StorefrontClient from "./_components/StorefrontClient"

export const dynamic = "force-dynamic"

export default async function StorePage() {
  const products = await listAllProducts({ includeInactive: false })

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f3fbfc] via-white to-[#fdf7f5]">
      <MinimalNavbar />
      <StorefrontClient initialProducts={products} />
      <StorefrontFooter />
    </div>
  )
}
