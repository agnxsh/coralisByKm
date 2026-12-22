"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Check, ChevronDown, Ruler, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react"
import type { ProductRecord, ProductVariantRecord } from "@lib/db/store-queries"
import { useCart } from "@lib/context/cart-context"

export default function ProductDetailClient({
  product,
  relatedProducts,
}: {
  product: ProductRecord
  relatedProducts: ProductRecord[]
}) {
  const { addItem } = useCart()
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantRecord | null>(
    product.variants.find((v) => v.stock > 0) || product.variants[0] || null
  )
  const [openSection, setOpenSection] = useState<"care" | "size" | null>("care")

  const images = product.images.length > 0 ? product.images : ["/landing1.jpg"]

  function handleAddToBag() {
    if (!selectedVariant) return
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      handle: product.handle,
      title: product.title,
      size: selectedVariant.size,
      color: selectedVariant.color,
      colorHex: selectedVariant.colorHex,
      priceInr: product.priceInr,
      maxStock: selectedVariant.stock,
      image: images[0],
    })
  }

  return (
    <main className="pt-24 sm:pt-28 pb-24 sm:pb-12 max-w-7xl mx-auto px-4 sm:px-6">
      <Link
        href="/store"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-500 hover:text-[#1E2D30] mb-8 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Store
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[3/4] rounded-3xl overflow-hidden bg-slate-100 shadow-lg">
            <img
              src={images[activeImageIdx]}
              alt={product.title}
              className="w-full h-full object-cover transition-all duration-500"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all ${
                    activeImageIdx === idx
                      ? "border-[#A66F6F] shadow-md"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#A66F6F]">
              <span>{product.collection}</span>
              <span>·</span>
              <span>{product.category}</span>
            </div>
            <h1 className="font-seasons text-4xl sm:text-5xl text-[#1E2D30] leading-tight">
              {product.title}
            </h1>
            {product.subtitle && (
              <p className="text-sm text-slate-500">{product.subtitle}</p>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-semibold text-[#1E2D30]">
              ₹{product.priceInr.toLocaleString("en-IN")}
            </span>
            {product.compareAtPriceInr && (
              <span className="text-sm text-slate-400 line-through">
                ₹{product.compareAtPriceInr.toLocaleString("en-IN")}
              </span>
            )}
            <span className="text-xs text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
              Incl. taxes
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {product.description}
          </p>

          {/* Variant Selector */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-slate-700">
                Size &amp; Shade
              </span>
              {selectedVariant && (
                <span
                  className={
                    selectedVariant.stock === 0
                      ? "text-red-500 font-medium"
                      : selectedVariant.stock <= selectedVariant.lowStockThreshold
                      ? "text-amber-600 font-medium"
                      : "text-teal-700"
                  }
                >
                  {selectedVariant.stock === 0
                    ? "Out of stock"
                    : selectedVariant.stock <= selectedVariant.lowStockThreshold
                    ? `Only ${selectedVariant.stock} left`
                    : `${selectedVariant.stock} in stock`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.variants.map((v) => {
                const active = selectedVariant?.id === v.id
                const out = v.stock === 0
                return (
                  <button
                    key={v.id}
                    disabled={out}
                    onClick={() => setSelectedVariant(v)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      out
                        ? "opacity-45 border-slate-200 bg-slate-50 cursor-not-allowed"
                        : active
                        ? "border-[#1E2D30] bg-[#1E2D30] text-white shadow-md"
                        : "border-slate-200 bg-white hover:border-[#A66F6F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{v.size}</span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 truncate ${
                        active ? "text-white/80" : "text-slate-500"
                      }`}
                    >
                      {v.color}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Desktop Add to Bag */}
          <button
            onClick={handleAddToBag}
            disabled={!selectedVariant || selectedVariant.stock === 0}
            className="hidden sm:flex w-full items-center justify-center gap-2.5 py-4 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.22em] font-medium transition-all duration-300 shadow-lg disabled:opacity-50"
          >
            <ShoppingBag className="w-4 h-4" />
            {selectedVariant?.stock === 0
              ? "Sold Out"
              : `Add to Bag · ₹${product.priceInr.toLocaleString("en-IN")}`}
          </button>

          {/* Trust Badges */}
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-white border border-slate-200/70">
              <Sparkles className="w-4 h-4 text-[#A66F6F] shrink-0" />
              <span>Small-batch crafted</span>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-white border border-slate-200/70">
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Free shipping ₹5,000+</span>
            </div>
          </div>

          {/* Accordions */}
          <div className="border-t border-slate-200 pt-2 divide-y divide-slate-200">
            <div>
              <button
                onClick={() =>
                  setOpenSection(openSection === "care" ? null : "care")
                }
                className="w-full py-4 flex items-center justify-between text-xs uppercase tracking-[0.18em] font-medium text-[#1E2D30]"
              >
                <span>Fabric &amp; Care</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openSection === "care" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSection === "care" && (
                <p className="pb-4 text-xs text-slate-600 leading-relaxed">
                  {product.fabricCare ||
                    "Hand wash cold with mild detergent. Dry flat in shade to preserve color and elasticity."}
                </p>
              )}
            </div>

            <div>
              <button
                onClick={() =>
                  setOpenSection(openSection === "size" ? null : "size")
                }
                className="w-full py-4 flex items-center justify-between text-xs uppercase tracking-[0.18em] font-medium text-[#1E2D30]"
              >
                <span className="inline-flex items-center gap-2">
                  <Ruler className="w-3.5 h-3.5" />
                  Size &amp; Fit Guide
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openSection === "size" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSection === "size" && (
                <div className="pb-4 text-xs text-slate-600 space-y-1.5">
                  <p className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-teal-600" />
                    True to size. If between sizes, size up for a relaxed resort drape.
                  </p>
                  <p className="text-slate-500">
                    XS (Bust 31-32&quot;) · S (33-34&quot;) · M (35-36&quot;) · L (37-39&quot;)
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Pieces */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-12 border-t border-slate-200/80">
          <h2 className="font-seasons text-3xl text-[#1E2D30] mb-8">
            Complete the Coastal Look
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <Link
                key={rel.id}
                href={`/products/${rel.handle}`}
                className="group bg-white rounded-3xl border border-slate-200/70 overflow-hidden shadow-sm hover:shadow-lg transition-all"
              >
                <div className="aspect-[4/5] overflow-hidden bg-slate-100">
                  <img
                    src={rel.images[0] || "/landing1.jpg"}
                    alt={rel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-seasons text-xl text-[#1E2D30] group-hover:text-[#A66F6F]">
                    {rel.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-600 mt-1">
                    ₹{rel.priceInr.toLocaleString("en-IN")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Add to Bag Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-4 shadow-2xl">
        <div>
          <p className="text-xs text-slate-500">
            {selectedVariant ? `${selectedVariant.size} · ${selectedVariant.color}` : "Select size"}
          </p>
          <p className="text-base font-semibold text-[#1E2D30]">
            ₹{product.priceInr.toLocaleString("en-IN")}
          </p>
        </div>
        <button
          onClick={handleAddToBag}
          disabled={!selectedVariant || selectedVariant.stock === 0}
          className="flex-1 py-3 rounded-full bg-[#1E2D30] text-white text-xs uppercase tracking-[0.18em] font-medium disabled:opacity-50"
        >
          {selectedVariant?.stock === 0 ? "Sold Out" : "Add to Bag"}
        </button>
      </div>
    </main>
  )
}
