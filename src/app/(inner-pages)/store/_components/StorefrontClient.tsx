"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowUpRight,
  Eye,
  Search,
  ShoppingBag,
  Sparkles,
  Waves,
  X,
} from "lucide-react"
import type { ProductRecord, ProductVariantRecord } from "@lib/db/store-queries"
import { useCart } from "@lib/context/cart-context"

const CATEGORIES = ["All", "Swimwear", "Resort Wear", "Cover-Ups", "Accessories"]
const COLLECTIONS = ["All", "Sunset Swim", "Tidal Linen", "Coral Silk", "Atelier"]

export default function StorefrontClient({
  initialProducts,
}: {
  initialProducts: ProductRecord[]
}) {
  const { addItem } = useCart()
  const [category, setCategory] = useState("All")
  const [collection, setCollection] = useState("All")
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured")

  // Quick View state
  const [quickViewProduct, setQuickViewProduct] = useState<ProductRecord | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantRecord | null>(null)

  const filtered = useMemo(() => {
    const list = initialProducts.filter((p) => {
      if (category !== "All" && p.category !== category) return false
      if (collection !== "All" && p.collection !== collection) return false
      if (
        search.trim() &&
        !p.title.toLowerCase().includes(search.toLowerCase()) &&
        !p.description.toLowerCase().includes(search.toLowerCase())
      ) {
        return false
      }
      return true
    })

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceInr - b.priceInr)
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceInr - a.priceInr)
    }
    return list
  }, [initialProducts, category, collection, search, sortBy])

  function openQuickView(product: ProductRecord) {
    setQuickViewProduct(product)
    const firstInStock =
      product.variants.find((v) => v.stock > 0) || product.variants[0] || null
    setSelectedVariant(firstInStock)
  }

  function handleQuickAdd() {
    if (!quickViewProduct || !selectedVariant) return
    addItem({
      productId: quickViewProduct.id,
      variantId: selectedVariant.id,
      handle: quickViewProduct.handle,
      title: quickViewProduct.title,
      size: selectedVariant.size,
      color: selectedVariant.color,
      colorHex: selectedVariant.colorHex,
      priceInr: quickViewProduct.priceInr,
      maxStock: selectedVariant.stock,
      image: quickViewProduct.images[0] || "/landing1.jpg",
    })
    setQuickViewProduct(null)
  }

  return (
    <main className="pt-24 sm:pt-28">
      {/* Immersive Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-14">
        <div className="relative rounded-[2rem] overflow-hidden min-h-[420px] sm:min-h-[500px] flex items-end p-6 sm:p-12 shadow-2xl shadow-teal-950/10 bg-[#162326]">
          <img
            src="/beach-banner.jpg"
            alt="Coralis Resort Collection"
            className="absolute inset-0 w-full h-full object-cover scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(15, 29, 32, 0.90) 0%, rgba(15, 29, 32, 0.52) 55%, rgba(15, 29, 32, 0.25) 100%)",
            }}
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="relative z-10 max-w-2xl text-white space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] uppercase tracking-[0.25em]">
              <Waves className="w-3.5 h-3.5 text-[#f4b3ac]" />
              Resort 2026 Capsule
            </div>
            <h1 className="font-seasons text-4xl sm:text-6xl leading-[1.05]">
              Quiet Luxury, Shaped by the Tide
            </h1>
            <p className="text-sm sm:text-base text-white/80 font-light max-w-lg leading-relaxed">
              Small-batch Italian swimwear, breathable European flax linen, and hand-dyed coastal silks crafted for sunlit escapes.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#1E2D30] hover:bg-[#A66F6F] hover:text-white text-xs uppercase tracking-[0.2em] font-medium transition-all duration-300"
              >
                Explore Collection
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <Link
                href="/home"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 text-xs uppercase tracking-[0.2em] transition-all"
              >
                Ocean Experience
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/80 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-4 sm:p-5 shadow-sm">
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] transition-all ${
                  category === cat
                    ? "bg-[#1E2D30] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pieces..."
                className="w-full sm:w-56 pl-10 pr-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#A66F6F]/25"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Collection Mood Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400 shrink-0 mr-2">
            Mood:
          </span>
          {COLLECTIONS.map((col) => (
            <button
              key={col}
              onClick={() => setCollection(col)}
              className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 border transition-all ${
                collection === col
                  ? "border-[#A66F6F] bg-rose-50 text-[#A66F6F] font-medium"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {col}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pt-2">
          {filtered.map((product, idx) => {
            const primaryImg = product.images[0] || "/landing1.jpg"
            const secondaryImg = product.images[1] || primaryImg
            const soldOut = product.totalStock === 0
            const lowStock = product.totalStock > 0 && product.totalStock <= 5

            return (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2) }}
                className="group bg-white/85 backdrop-blur-sm rounded-3xl border border-slate-200/70 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-500 flex flex-col"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
                  <Link href={`/products/${product.handle}`} className="block w-full h-full">
                    <img
                      src={primaryImg}
                      alt={product.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    {secondaryImg !== primaryImg && (
                      <img
                        src={secondaryImg}
                        alt={product.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                      />
                    )}
                  </Link>

                  {/* Badges */}
                  <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5">
                    {product.badge && (
                      <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] uppercase tracking-[0.18em] text-[#1E2D30] font-medium shadow-sm">
                        {product.badge}
                      </span>
                    )}
                    {soldOut ? (
                      <span className="px-3 py-1 rounded-full bg-slate-900/85 text-white text-[10px] uppercase tracking-[0.18em]">
                        Sold Out
                      </span>
                    ) : (
                      lowStock && (
                        <span className="px-3 py-1 rounded-full bg-[#A66F6F]/90 text-white text-[10px] uppercase tracking-[0.18em]">
                          Only {product.totalStock} Left
                        </span>
                      )
                    )}
                  </div>

                  {/* Quick View Button */}
                  <button
                    onClick={() => openQuickView(product)}
                    className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 hover:bg-[#1E2D30] text-[#1E2D30] hover:text-white backdrop-blur-md text-[11px] uppercase tracking-[0.15em] font-medium shadow-md sm:opacity-0 sm:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Quick Shop
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                      <span>{product.collection}</span>
                      <span>{product.category}</span>
                    </div>
                    <Link href={`/products/${product.handle}`}>
                      <h2 className="font-seasons text-2xl text-[#1E2D30] mt-1 group-hover:text-[#A66F6F] transition-colors">
                        {product.title}
                      </h2>
                    </Link>
                    {product.subtitle && (
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {product.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-semibold text-[#1E2D30]">
                        ₹{product.priceInr.toLocaleString("en-IN")}
                      </span>
                      {product.compareAtPriceInr && (
                        <span className="text-xs text-slate-400 line-through">
                          ₹{product.compareAtPriceInr.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    {/* Available Colors */}
                    <div className="flex items-center gap-1.5">
                      {Array.from(
                        new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()
                      ).map(([colorName, hex]) => (
                        <span
                          key={colorName}
                          title={colorName}
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.article>
            )
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 bg-white/80 rounded-3xl border border-slate-200/70">
            <Sparkles className="w-8 h-8 text-[#A66F6F] mx-auto mb-3" />
            <p className="font-seasons text-2xl text-[#1E2D30]">No pieces found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your filters or searching for another coastal style.
            </p>
            <button
              onClick={() => {
                setCategory("All")
                setCollection("All")
                setSearch("")
              }}
              className="mt-4 px-5 py-2 rounded-full bg-[#1E2D30] text-white text-xs uppercase tracking-widest"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* QUICK VIEW MODAL */}
      <AnimatePresence>
        {quickViewProduct && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickViewProduct(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setQuickViewProduct(null)}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/90 hover:bg-slate-100 shadow-sm"
                aria-label="Close quick view"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="aspect-[3/4] md:aspect-auto bg-slate-100">
                <img
                  src={quickViewProduct.images[0] || "/landing1.jpg"}
                  alt={quickViewProduct.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#A66F6F]">
                    {quickViewProduct.collection}
                  </p>
                  <h3 className="font-seasons text-3xl text-[#1E2D30]">
                    {quickViewProduct.title}
                  </h3>
                  <p className="text-lg font-semibold text-[#1E2D30]">
                    ₹{quickViewProduct.priceInr.toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {quickViewProduct.description}
                  </p>

                  {/* Variant Selector */}
                  <div className="pt-2">
                    <p className="text-xs font-medium text-slate-700 mb-2">
                      Select Size &amp; Shade
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickViewProduct.variants.map((v) => {
                        const active = selectedVariant?.id === v.id
                        const out = v.stock === 0
                        return (
                          <button
                            key={v.id}
                            disabled={out}
                            onClick={() => setSelectedVariant(v)}
                            className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-1.5 transition-all ${
                              out
                                ? "opacity-40 line-through border-slate-200 cursor-not-allowed"
                                : active
                                ? "border-[#1E2D30] bg-[#1E2D30] text-white"
                                : "border-slate-200 hover:border-[#A66F6F]"
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: v.colorHex }}
                            />
                            <span>{v.size}</span>
                            <span className="opacity-70">({v.color})</span>
                          </button>
                        )
                      })}
                    </div>
                    {selectedVariant && (
                      <p className="text-[11px] text-teal-700 mt-2">
                        {selectedVariant.stock > 0
                          ? `${selectedVariant.stock} pieces ready to ship`
                          : "Currently sold out"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <button
                    onClick={handleQuickAdd}
                    disabled={!selectedVariant || selectedVariant.stock === 0}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors disabled:opacity-50"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Add to Bag
                  </button>
                  <Link
                    href={`/products/${quickViewProduct.handle}`}
                    className="block text-center text-xs text-slate-500 hover:text-[#1E2D30] underline underline-offset-4"
                  >
                    View Full Details &amp; Size Guide
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  )
}
