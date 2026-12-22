import { redirect } from "next/navigation"
import { getAdminSession } from "@lib/auth/admin-auth"
import { listAllOrders, listAllProducts } from "@lib/db/store-queries"
import AdminDashboardClient from "./_components/AdminDashboardClient"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  const session = await getAdminSession()
  if (!session) {
    redirect("/admin/login")
  }

  const [products, orders] = await Promise.all([
    listAllProducts({ includeInactive: true }),
    listAllOrders(),
  ])

  return (
    <AdminDashboardClient
      initialAdmin={session}
      initialProducts={products}
      initialOrders={orders}
    />
  )
}
