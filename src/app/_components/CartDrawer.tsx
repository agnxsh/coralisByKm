"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { useCart } from "@lib/context/cart-context"

const FREE_SHIPPING_THRESHOLD = 5000

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    subtotalInr,
  } = useCart()

  const [view, setView] = useState<"bag" | "checkout" | "confirmed">("bag")
  const [submitting, setSubmitting] = useState(false)
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState("")
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    paymentMethod: "upi",
    notes: "",
  })

  const shippingInr = subtotalInr >= FREE_SHIPPING_THRESHOLD || subtotalInr === 0 ? 0 : 250
  const totalInr = subtotalInr + shippingInr
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotalInr)
  const progressPct = Math.min(100, (subtotalInr / FREE_SHIPPING_THRESHOLD) * 100)

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    if (items.length === 0 || submitting) return

    setSubmitting(true)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          customerName: form.customerName,
          customerEmail: form.customerEmail,
          customerPhone: form.customerPhone,
          shippingAddress: {
            address: form.address,
            city: form.city,
            state: form.state,
            postalCode: form.postalCode,
            country: form.country,
          },
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          paymentMethod: form.paymentMethod,
          notes: form.notes,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Could not complete order")
        return
      }
      setConfirmedOrderNumber(data.order.orderNumber)
      clearCart()
      setView("confirmed")
      toast.success("Order confirmed!")
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.error("Request timed out. Please try placing your order again.")
      } else {
        toast.error("Network error while placing order. Please try again.")
      }
    } finally {
      clearTimeout(timeoutId)
      setSubmitting(false)
    }
  }

  function handleClose() {
    closeCart()
    setTimeout(() => {
      if (view === "confirmed") setView("bag")
    }, 300)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="relative z-10 w-full max-w-md bg-[#f9fdfd] h-full flex flex-col shadow-2xl border-l border-teal-100"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200/70 flex items-center justify-between bg-white/80 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#A66F6F]" />
                <h2 className="font-seasons text-2xl text-[#1E2D30]">
                  {view === "bag"
                    ? "Your Bag"
                    : view === "checkout"
                    ? "Express Checkout"
                    : "Order Confirmed"}
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Nudge */}
            {view === "bag" && items.length > 0 && (
              <div className="px-6 py-3 bg-teal-50/70 border-b border-teal-100/80">
                <p className="text-xs text-[#2E3F3C] mb-1.5">
                  {remainingForFreeShipping === 0
                    ? "You've unlocked complimentary coastal express shipping!"
                    : `Add ₹${remainingForFreeShipping.toLocaleString("en-IN")} more for complimentary shipping`}
                </p>
                <div className="h-1.5 w-full bg-teal-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#A66F6F] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {view === "confirmed" ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-10">
                  <div className="w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center text-teal-600">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h3 className="font-seasons text-3xl text-[#1E2D30]">
                    Thank You for Choosing Coralis
                  </h3>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#A66F6F] font-semibold">
                    Order {confirmedOrderNumber}
                  </p>
                  <p className="text-sm text-slate-600 max-w-xs leading-relaxed">
                    Your resort-wear pieces are being prepared at our atelier. A confirmation has been recorded for {form.customerEmail}.
                  </p>
                  <button
                    onClick={handleClose}
                    className="mt-4 px-8 py-3 rounded-full bg-[#1E2D30] text-white text-xs uppercase tracking-[0.2em]"
                  >
                    Continue Exploring
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
                  <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center text-[#A66F6F]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="font-seasons text-2xl text-[#1E2D30]">Your bag is empty</p>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Explore our sun-kissed swimwear, European linen kaftans, and silk sarongs.
                  </p>
                  <button
                    onClick={handleClose}
                    className="px-6 py-2.5 rounded-full bg-[#1E2D30] text-white text-xs uppercase tracking-[0.2em]"
                  >
                    Discover Pieces
                  </button>
                </div>
              ) : view === "bag" ? (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-4 p-3.5 rounded-2xl bg-white border border-slate-200/70 shadow-sm"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-20 h-24 object-cover rounded-xl bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-medium text-[#1E2D30] truncate">
                              {item.title}
                            </h4>
                            <button
                              onClick={() => removeItem(item.variantId)}
                              className="text-slate-400 hover:text-red-500 p-0.5"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.size} · {item.color}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50">
                            <button
                              onClick={() =>
                                updateQuantity(item.variantId, item.quantity - 1)
                              }
                              className="p-1.5 hover:text-[#A66F6F]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.variantId, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.maxStock}
                              className="p-1.5 hover:text-[#A66F6F] disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-sm font-semibold text-[#1E2D30]">
                            ₹{(item.priceInr * item.quantity).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="coralis-checkout-form" onSubmit={handleCheckout} className="space-y-3.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setView("bag")}
                    className="text-xs text-[#A66F6F] hover:underline mb-2"
                  >
                    ← Back to bag
                  </button>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.customerEmail}
                        onChange={(e) =>
                          setForm({ ...form, customerEmail: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.customerPhone}
                        onChange={(e) =>
                          setForm({ ...form, customerPhone: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Shipping Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="House / Flat, Street, Landmark"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                    />
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                    />
                    <input
                      type="text"
                      required
                      placeholder="PIN"
                      value={form.postalCode}
                      onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                      className="px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={form.paymentMethod}
                      onChange={(e) =>
                        setForm({ ...form, paymentMethod: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
                    >
                      <option value="upi">UPI / Instant Pay</option>
                      <option value="card">Credit / Debit Card</option>
                      <option value="cod">Cash on Delivery</option>
                    </select>
                  </div>
                </form>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && view !== "confirmed" && (
              <div className="p-6 bg-white border-t border-slate-200/80 space-y-3">
                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{subtotalInr.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shippingInr === 0 ? "Complimentary" : `₹${shippingInr}`}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#1E2D30] pt-1.5 border-t border-slate-100">
                    <span>Total</span>
                    <span>₹{totalInr.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {view === "bag" ? (
                  <button
                    onClick={() => setView("checkout")}
                    className="w-full py-3.5 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors shadow-lg"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="coralis-checkout-form"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-full bg-[#A66F6F] hover:bg-[#8d5a5a] text-white text-xs uppercase tracking-[0.2em] font-medium transition-colors shadow-lg disabled:opacity-60"
                  >
                    {submitting
                      ? "Confirming Order..."
                      : `Place Order · ₹${totalInr.toLocaleString("en-IN")}`}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
