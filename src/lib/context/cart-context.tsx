"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { toast } from "sonner"

export interface CartItem {
  productId: string
  variantId: string
  handle: string
  title: string
  size: string
  color: string
  colorHex: string
  priceInr: number
  quantity: number
  maxStock: number
  image: string
}

interface CartContextValue {
  items: CartItem[]
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void
  updateQuantity: (variantId: string, quantity: number) => void
  removeItem: (variantId: string) => void
  clearCart: () => void
  itemCount: number
  subtotalInr: number
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = "coralis_bag_v1"

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        setItems(JSON.parse(saved))
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [items, hydrated])

  const openCart = () => setIsOpen(true)
  const closeCart = () => setIsOpen(false)

  const addItem = (incoming: Omit<CartItem, "quantity">, quantity = 1) => {
    if (incoming.maxStock <= 0) {
      toast.error("This size is currently sold out.")
      return
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === incoming.variantId)
      if (existing) {
        const nextQty = Math.min(incoming.maxStock, existing.quantity + quantity)
        if (nextQty === existing.quantity) {
          toast.info(`Maximum available stock (${incoming.maxStock}) already in bag.`)
          return prev
        }
        return prev.map((i) =>
          i.variantId === incoming.variantId ? { ...i, quantity: nextQty } : i
        )
      }
      return [...prev, { ...incoming, quantity: Math.min(incoming.maxStock, quantity) }]
    })

    toast.success(`${incoming.title} (${incoming.size}) added to your bag`)
    setIsOpen(true)
  }

  const updateQuantity = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(variantId)
      return
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock, quantity) }
          : i
      )
    )
  }

  const removeItem = (variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId))
  }

  const clearCart = () => setItems([])

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotalInr = items.reduce((sum, i) => sum + i.priceInr * i.quantity, 0)

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        itemCount,
        subtotalInr,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider")
  }
  return ctx
}
