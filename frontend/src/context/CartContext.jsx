import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext.jsx'

const CLAVE = 'inquieras-carrito'
const CartContext = createContext(null)

function leer() {
  try {
    const lineas = JSON.parse(localStorage.getItem(CLAVE))
    return Array.isArray(lineas) ? lineas : []
  } catch {
    return []
  }
}
const misma = (l, id, size, color) => l.productId === id && l.size === size && l.color === color

export function CartProvider({ children }) {
  const { products } = useStore()
  // Solo se guardan referencias: precio y stock salen siempre del catálogo actual.
  const [lineas, setLineas] = useState(leer)
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(lineas))
    } catch {
      /* sin almacenamiento */
    }
  }, [lineas])

  const items = useMemo(
    () =>
      lineas.flatMap((l) => {
        const product = products.find((p) => p.id === l.productId)
        if (!product || !(l.size in product.stock)) return []
        const color = product.colors.find((c) => c.name === l.color) || product.colors[0]
        return [{ product, size: l.size, color, colorKey: l.color, quantity: l.quantity }]
      }),
    [lineas, products],
  )

  /** Unidades que aún se pueden agregar de una talla (todos los colores comparten stock). */
  const restante = (product, size) =>
    (product.stock[size] || 0) -
    lineas.filter((l) => l.productId === product.id && l.size === size).reduce((s, l) => s + l.quantity, 0)

  const value = {
    items,
    restante,
    add: (product, size, color, quantity) => {
      if (restante(product, size) < quantity) return false
      setLineas((prev) =>
        prev.some((l) => misma(l, product.id, size, color.name))
          ? prev.map((l) => (misma(l, product.id, size, color.name) ? { ...l, quantity: l.quantity + quantity } : l))
          : [...prev, { productId: product.id, size, color: color.name, quantity }],
      )
      return true
    },
    remove: (id, size, color) => setLineas((prev) => prev.filter((l) => !misma(l, id, size, color))),
    updateQty: (id, size, color, quantity) =>
      setLineas((prev) =>
        prev.map((l) => (misma(l, id, size, color) ? { ...l, quantity } : l)).filter((l) => l.quantity > 0),
      ),
    clear: () => setLineas([]),
    total: items.reduce((s, i) => s + i.product.price * i.quantity, 0),
    count: items.reduce((s, i) => s + i.quantity, 0),
  }
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider')
  return ctx
}
