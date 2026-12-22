"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { Menu, ShoppingBag, X } from "lucide-react"
import { useCart } from "@lib/context/cart-context"

const NAV_LINKS = [
  { label: "Home", href: "/home" },
  { label: "Store", href: "/store" },
  { label: "About", href: "/about" },
]

export default function MinimalNavbar({ darkText = true }: { darkText?: boolean }) {
  const pathname = usePathname()
  const { itemCount, openCart } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 px-4 sm:px-8 py-4 pointer-events-none">
        <nav className="max-w-7xl mx-auto flex items-center justify-between px-5 py-3 rounded-full bg-white/65 backdrop-blur-xl border border-white/70 shadow-lg shadow-teal-950/5 pointer-events-auto">
          <Link
            href="/home"
            className={`font-seasons text-xl sm:text-2xl tracking-wide transition-colors ${
              darkText ? "text-[#1E2D30]" : "text-[#1E2D30]"
            }`}
          >
            Coralis
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href === "/store" && pathname?.startsWith("/products"))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-xs uppercase tracking-[0.2em] transition-all duration-200 px-3 py-1.5 rounded-full ${
                    isActive
                      ? "bg-[#1E2D30] text-white"
                      : "text-[#2E3F3C]/80 hover:text-[#1E2D30] hover:bg-black/5"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={openCart}
              className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.15em] transition-colors"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bag</span>
              {itemCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#A66F6F] text-white text-[10px] font-semibold">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-full hover:bg-black/5 text-[#1E2D30]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[90] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="relative z-10 w-72 max-w-[80vw] h-full bg-[#f7feff] p-6 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-teal-100">
                  <span className="font-seasons text-2xl text-[#1E2D30]">
                    Coralis By KM
                  </span>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="p-2 rounded-full hover:bg-slate-100"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-8 flex flex-col gap-3">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-3 rounded-2xl text-sm uppercase tracking-[0.2em] text-[#1E2D30] hover:bg-white transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-3 rounded-2xl text-xs uppercase tracking-[0.2em] text-slate-500 hover:bg-white transition-colors"
                  >
                    Atelier Admin
                  </Link>
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                Sea it, be it · Handcrafted Resort Wear
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
