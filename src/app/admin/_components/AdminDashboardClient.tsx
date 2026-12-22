"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  LogOut,
  Minus,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import type { OrderRecord, ProductRecord } from "@lib/db/store-queries"
import type { AdminSession } from "@lib/auth/admin-auth"

interface Props {
  initialAdmin: AdminSession
  initialProducts: ProductRecord[]
  initialOrders: OrderRecord[]
}

const CATEGORIES = ["All", "Swimwear", "Resort Wear", "Cover-Ups", "Accessories"]
const PRESET_IMAGES = [
  "/landing1.jpg",
  "/landing2.jpg",
  "/kanyaka.jpeg",
  "/floaty.jpg",
  "/beach-banner.jpg",
  "/inspirations/inspo1.png",
  "/inspirations/inspo2.png",
]

export default function AdminDashboardClient({
  initialAdmin,
  initialProducts,
  initialOrders,
}: Props) {
  const router = useRouter()
  const [admin, setAdmin] = useState(initialAdmin)
  const [products, setProducts] = useState<ProductRecord[]>(initialProducts)
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders)
  const [activeTab, setActiveTab] = useState<"inventory" | "orders" | "settings">("inventory")

  // Filters
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("All")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null)

  // New Product Modal
  const [showNewModal, setShowNewModal] = useState(false)
  const [creatingProduct, setCreatingProduct] = useState(false)
  const [newProd, setNewProd] = useState({
    title: "",
    subtitle: "",
    description: "",
    category: "Swimwear",
    collection: "Sunset Swim",
    priceInr: "5400",
    compareAtPriceInr: "",
    imageUrl: "/landing1.jpg",
    fabricCare: "Hand wash cold, dry flat in shade.",
    badge: "New Arrival",
    color: "Coral Blush",
    colorHex: "#A66F6F",
    sizes: [
      { size: "XS", stock: 4 },
      { size: "S", stock: 8 },
      { size: "M", stock: 8 },
      { size: "L", stock: 4 },
    ],
  })

  // Add Variant Modal
  const [addVariantProduct, setAddVariantProduct] = useState<ProductRecord | null>(null)
  const [newVariantForm, setNewVariantForm] = useState({
    size: "M",
    color: "Seafoam",
    colorHex: "#8EB8B2",
    stock: 5,
  })

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    displayName: admin.displayName,
    email: admin.email,
    currentPassword: "",
    newPassword: "",
  })
  const [savingSettings, setSavingSettings] = useState(false)

  const stats = useMemo(() => {
    let totalUnits = 0
    let lowStockVariants = 0
    let outOfStockVariants = 0

    for (const p of products) {
      for (const v of p.variants) {
        totalUnits += v.stock
        if (v.stock === 0) outOfStockVariants++
        else if (v.stock <= v.lowStockThreshold) lowStockVariants++
      }
    }

    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.totalInr, 0)

    return {
      totalProducts: products.length,
      totalUnits,
      lowStockVariants,
      outOfStockVariants,
      totalOrders: orders.length,
      totalRevenue,
    }
  }, [products, orders])

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false
      if (
        search.trim() &&
        !p.title.toLowerCase().includes(search.toLowerCase()) &&
        !p.collection.toLowerCase().includes(search.toLowerCase())
      ) {
        return false
      }
      if (lowStockOnly) {
        return p.variants.some((v) => v.stock <= v.lowStockThreshold)
      }
      return true
    })
  }, [products, categoryFilter, search, lowStockOnly])

  async function updateVariantStock(productId: string, variantId: string, nextStock: number) {
    const safeStock = Math.max(0, Math.floor(nextStock))
    setSavingVariantId(variantId)

    // Optimistic update
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p
        const variants = p.variants.map((v) =>
          v.id === variantId ? { ...v, stock: safeStock } : v
        )
        return {
          ...p,
          variants,
          totalStock: variants.reduce((s, v) => s + v.stock, 0),
        }
      })
    )

    try {
      const res = await fetch(`/api/admin/variants/${variantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: safeStock }),
      })
      if (!res.ok) throw new Error("Failed")
      toast.success("Inventory updated")
    } catch {
      toast.error("Could not save stock change")
    } finally {
      setSavingVariantId(null)
    }
  }

  async function toggleProductActive(product: ProductRecord) {
    const nextActive = !product.isActive
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, isActive: nextActive } : p))
    )
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      })
      if (!res.ok) throw new Error("Failed")
      toast.success(nextActive ? "Product is now live" : "Product hidden from store")
    } catch {
      toast.error("Failed to update visibility")
    }
  }

  async function deleteProduct(product: ProductRecord) {
    if (!confirm(`Delete "${product.title}" permanently?`)) return
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed")
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      toast.success("Product deleted")
    } catch {
      toast.error("Failed to delete product")
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!newProd.title.trim() || !newProd.description.trim()) {
      toast.error("Please enter a title and description.")
      return
    }
    setCreatingProduct(true)
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newProd.title,
          subtitle: newProd.subtitle,
          description: newProd.description,
          category: newProd.category,
          collection: newProd.collection,
          priceInr: Number(newProd.priceInr),
          compareAtPriceInr: newProd.compareAtPriceInr
            ? Number(newProd.compareAtPriceInr)
            : null,
          images: [newProd.imageUrl || "/landing1.jpg"],
          fabricCare: newProd.fabricCare,
          badge: newProd.badge || null,
          variants: newProd.sizes.map((s) => ({
            size: s.size,
            color: newProd.color,
            colorHex: newProd.colorHex,
            stock: s.stock,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to create product")
        return
      }
      setProducts((prev) => [data.product, ...prev])
      setShowNewModal(false)
      setNewProd({
        title: "",
        subtitle: "",
        description: "",
        category: "Swimwear",
        collection: "Sunset Swim",
        priceInr: "5400",
        compareAtPriceInr: "",
        imageUrl: "/landing1.jpg",
        fabricCare: "Hand wash cold, dry flat in shade.",
        badge: "New Arrival",
        color: "Coral Blush",
        colorHex: "#A66F6F",
        sizes: [
          { size: "XS", stock: 4 },
          { size: "S", stock: 8 },
          { size: "M", stock: 8 },
          { size: "L", stock: 4 },
        ],
      })
      toast.success("New piece added to Coralis catalog!")
    } catch {
      toast.error("Network error while creating product")
    } finally {
      setCreatingProduct(false)
    }
  }

  async function handleAddVariant(e: React.FormEvent) {
    e.preventDefault()
    if (!addVariantProduct) return
    try {
      const res = await fetch(`/api/admin/products/${addVariantProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newVariant: newVariantForm }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed")
      setProducts((prev) =>
        prev.map((p) => (p.id === addVariantProduct.id ? data.product : p))
      )
      setAddVariantProduct(null)
      toast.success("Variant added")
    } catch {
      toast.error("Failed to add variant")
    }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    )
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      })
      if (!res.ok) throw new Error("Failed")
      toast.success(`Order marked as ${status}`)
    } catch {
      toast.error("Failed to update order status")
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    try {
      const res = await fetch("/api/admin/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: settingsForm.displayName,
          email: settingsForm.email,
          ...(settingsForm.newPassword
            ? {
                currentPassword: settingsForm.currentPassword,
                newPassword: settingsForm.newPassword,
              }
            : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to update settings")
        return
      }
      setAdmin((prev) => ({
        ...prev,
        displayName: data.admin.displayName,
        email: data.admin.email,
      }))
      setSettingsForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }))
      toast.success("Account & 2FA email updated!")
    } catch {
      toast.error("Failed to save settings")
    } finally {
      setSavingSettings(false)
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    router.push("/admin/login")
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f4fbfc] via-white to-[#fdf7f5] text-slate-800">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#A66F6F] font-semibold">
                Coralis By KM
              </p>
              <h1 className="font-seasons text-2xl sm:text-3xl text-[#1E2D30]">
                Atelier Inventory
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/store"
              className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#A66F6F] hover:text-[#A66F6F] transition-colors"
            >
              View Live Store
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-[#A66F6F] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-5 shadow-sm">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Catalog Pieces</p>
            <p className="text-2xl sm:text-3xl font-light text-[#1E2D30] mt-1">
              {stats.totalProducts}
            </p>
            <p className="text-xs text-teal-700 mt-1">{stats.totalUnits} total units</p>
          </div>

          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-5 shadow-sm">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Stock Alerts</p>
            <p className="text-2xl sm:text-3xl font-light text-amber-600 mt-1">
              {stats.lowStockVariants + stats.outOfStockVariants}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.outOfStockVariants} out · {stats.lowStockVariants} low
            </p>
          </div>

          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-5 shadow-sm">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Orders</p>
            <p className="text-2xl sm:text-3xl font-light text-[#1E2D30] mt-1">
              {stats.totalOrders}
            </p>
            <p className="text-xs text-slate-500 mt-1">Direct storefront orders</p>
          </div>

          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-5 shadow-sm">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Revenue</p>
            <p className="text-2xl sm:text-3xl font-light text-[#A66F6F] mt-1">
              ₹{stats.totalRevenue.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-500 mt-1">Confirmed &amp; fulfilled</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            {[
              { id: "inventory", label: "Inventory", icon: Package },
              { id: "orders", label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: "settings", label: "2FA & Account", icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all ${
                    active
                      ? "bg-[#1E2D30] text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {activeTab === "inventory" && (
            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#A66F6F] hover:bg-[#8d5a5a] text-white text-xs uppercase tracking-[0.15em] font-medium shadow-md transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add New Piece
            </button>
          )}
        </div>

        {/* INVENTORY TAB */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search pieces or collections..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#A66F6F]/25"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs transition-colors ${
                      categoryFilter === cat
                        ? "bg-teal-900 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  onClick={() => setLowStockOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-colors ${
                    lowStockOnly
                      ? "bg-amber-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-amber-300"
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Low Stock
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className={`bg-white/95 border rounded-2xl p-5 shadow-sm transition-all ${
                    product.isActive ? "border-slate-200/80" : "border-slate-200 opacity-70"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-start gap-4">
                      <img
                        src={product.images[0] || "/landing1.jpg"}
                        alt={product.title}
                        className="w-20 h-24 object-cover rounded-xl bg-slate-100 shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-medium text-lg text-[#1E2D30]">
                            {product.title}
                          </h3>
                          {product.badge && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-rose-50 text-[#A66F6F] border border-rose-200">
                              {product.badge}
                            </span>
                          )}
                          {!product.isActive && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-slate-100 text-slate-500">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {product.category} · {product.collection}
                        </p>
                        <p className="text-sm font-semibold text-[#1E2D30] mt-2">
                          ₹{product.priceInr.toLocaleString("en-IN")}
                          {product.compareAtPriceInr && (
                            <span className="ml-2 text-xs text-slate-400 line-through font-normal">
                              ₹{product.compareAtPriceInr.toLocaleString("en-IN")}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setAddVariantProduct(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Size
                      </button>
                      <button
                        onClick={() => toggleProductActive(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        {product.isActive ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-teal-600" />
                            Live
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            Hidden
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => deleteProduct(product)}
                        className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Variants Grid */}
                  <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {product.variants.map((v) => {
                      const isOut = v.stock === 0
                      const isLow = v.stock > 0 && v.stock <= v.lowStockThreshold
                      return (
                        <div
                          key={v.id}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                            isOut
                              ? "bg-red-50/50 border-red-200"
                              : isLow
                              ? "bg-amber-50/50 border-amber-200"
                              : "bg-slate-50/60 border-slate-200/80"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                                style={{ backgroundColor: v.colorHex }}
                              />
                              <span className="text-sm font-medium text-slate-800">
                                {v.size}
                              </span>
                              <span className="text-xs text-slate-500 truncate">
                                {v.color}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                              {v.sku}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() =>
                                updateVariantStock(product.id, v.id, v.stock - 1)
                              }
                              disabled={v.stock <= 0 || savingVariantId === v.id}
                              className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
                              aria-label="Decrease stock"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={v.stock}
                              onChange={(e) =>
                                updateVariantStock(
                                  product.id,
                                  v.id,
                                  Number(e.target.value || 0)
                                )
                              }
                              className="w-12 text-center py-1 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-800"
                            />
                            <button
                              onClick={() =>
                                updateVariantStock(product.id, v.id, v.stock + 1)
                              }
                              disabled={savingVariantId === v.id}
                              className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
                              aria-label="Increase stock"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}

              {filteredProducts.length === 0 && (
                <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm">
                  No pieces match your current filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm">
                No customer orders yet. Once a shopper completes checkout, orders appear here automatically.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#1E2D30]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleString()} ·{" "}
                        {order.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-semibold text-[#A66F6F]">
                        ₹{order.totalInr.toLocaleString("en-IN")}
                      </span>
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium border border-slate-200 bg-slate-50"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
                    <div>
                      <p className="font-semibold text-slate-800 mb-1">Customer</p>
                      <p>{order.customerName}</p>
                      <p>{order.customerEmail} · {order.customerPhone}</p>
                      <p className="mt-1 text-slate-500">
                        {order.shippingAddress.address}, {order.shippingAddress.city},{" "}
                        {order.shippingAddress.state} {order.shippingAddress.postalCode},{" "}
                        {order.shippingAddress.country}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 mb-1">Items</p>
                      <ul className="space-y-1">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span>
                              {item.quantity}× {item.title} ({item.size}, {item.color})
                            </span>
                            <span className="font-medium">
                              ₹{(item.priceInr * item.quantity).toLocaleString("en-IN")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
            <h2 className="font-seasons text-2xl text-[#1E2D30] mb-1">
              Admin Security &amp; 2FA Email
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Update where 2FA login codes are sent or change your atelier password.
            </p>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={settingsForm.displayName}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, displayName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  2FA Email Address
                </label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  6-digit verification codes will be sent to this email on every login.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-3">
                  Change Password (Optional)
                </p>
                <div className="space-y-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={settingsForm.currentPassword}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="password"
                    placeholder="New password (min 8 chars)"
                    value={settingsForm.newPassword}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.15em] font-medium transition-colors"
              >
                <Check className="w-4 h-4" />
                {savingSettings ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* ADD NEW PRODUCT MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-seasons text-2xl text-[#1E2D30] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#A66F6F]" />
                Add New Coralis Piece
              </h2>
              <button
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={newProd.title}
                  onChange={(e) => setNewProd({ ...newProd, title: e.target.value })}
                  placeholder="e.g., Sunset Reef Wrap Dress"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option>Swimwear</option>
                    <option>Resort Wear</option>
                    <option>Cover-Ups</option>
                    <option>Accessories</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Collection
                  </label>
                  <input
                    type="text"
                    value={newProd.collection}
                    onChange={(e) => setNewProd({ ...newProd, collection: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Price (₹ INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={newProd.priceInr}
                    onChange={(e) => setNewProd({ ...newProd, priceInr: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Badge (Optional)
                  </label>
                  <input
                    type="text"
                    value={newProd.badge}
                    onChange={(e) => setNewProd({ ...newProd, badge: e.target.value })}
                    placeholder="New Arrival"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Image URL or Preset
                </label>
                <input
                  type="text"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 mb-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      type="button"
                      key={img}
                      onClick={() => setNewProd({ ...newProd, imageUrl: img })}
                      className={`text-[11px] px-2 py-1 rounded-md border ${
                        newProd.imageUrl === img
                          ? "border-[#A66F6F] bg-rose-50 text-[#A66F6F]"
                          : "border-slate-200 text-slate-500"
                      }`}
                    >
                      {img.split("/").pop()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  placeholder="Describe the silhouette, fabric, and coastal feel..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Color Name
                  </label>
                  <input
                    type="text"
                    value={newProd.color}
                    onChange={(e) => setNewProd({ ...newProd, color: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Color Swatch
                  </label>
                  <input
                    type="color"
                    value={newProd.colorHex}
                    onChange={(e) => setNewProd({ ...newProd, colorHex: e.target.value })}
                    className="w-full h-9 rounded-xl border border-slate-200 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Initial Stock by Size
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {newProd.sizes.map((s, idx) => (
                    <div key={s.size} className="p-2 rounded-xl border border-slate-200 text-center">
                      <span className="text-xs font-semibold block mb-1">{s.size}</span>
                      <input
                        type="number"
                        min={0}
                        value={s.stock}
                        onChange={(e) => {
                          const next = [...newProd.sizes]
                          next[idx] = { ...s, stock: Number(e.target.value || 0) }
                          setNewProd({ ...newProd, sizes: next })
                        }}
                        className="w-full text-center py-1 rounded border border-slate-200 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingProduct}
                className="w-full py-3 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors"
              >
                {creatingProduct ? "Publishing..." : "Publish Piece"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD VARIANT MODAL */}
      {addVariantProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-slate-900">
                Add Size / Color to {addVariantProduct.title}
              </h3>
              <button
                onClick={() => setAddVariantProduct(null)}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddVariant} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Size</label>
                <input
                  type="text"
                  required
                  value={newVariantForm.size}
                  onChange={(e) =>
                    setNewVariantForm({ ...newVariantForm, size: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Color</label>
                  <input
                    type="text"
                    required
                    value={newVariantForm.color}
                    onChange={(e) =>
                      setNewVariantForm({ ...newVariantForm, color: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Swatch</label>
                  <input
                    type="color"
                    value={newVariantForm.colorHex}
                    onChange={(e) =>
                      setNewVariantForm({ ...newVariantForm, colorHex: e.target.value })
                    }
                    className="w-full h-9 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Initial Stock</label>
                <input
                  type="number"
                  min={0}
                  value={newVariantForm.stock}
                  onChange={(e) =>
                    setNewVariantForm({
                      ...newVariantForm,
                      stock: Number(e.target.value || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#1E2D30] text-white text-xs uppercase tracking-widest"
              >
                Add Variant
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
