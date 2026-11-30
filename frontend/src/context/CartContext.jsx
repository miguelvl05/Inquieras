import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext.jsx'

const CLAVE = 'inquieras-carrito-v2'
// límites de POST carritos/
const MAX_UNIDADES = 1000
const MAX_LINEAS = 100
const CartContext = createContext(null)

function leer() {
  try {
    const lineas = JSON.parse(localStorage.getItem(CLAVE))
    return Array.isArray(lineas) ? lineas : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const { products } = useStore()
  // Solo se guarda {id: producto_talla_id, cantidad}: precio y stock salen del catálogo actual.
  const [lineas, setLineas] = useState(leer)
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(lineas))
    } catch {
      /* sin almacenamiento */
    }
  }, [lineas])

  const items = useMemo(() => {
    const tallas = new Map(
      products.flatMap((product) =>
        product.allSizes.map((size) => [product.tallaIds[size], { product, size, stock: product.stock[size] }]),
      ),
    )
    return lineas.flatMap(({ id, cantidad }) => (tallas.has(id) ? [{ id, quantity: cantidad, ...tallas.get(id) }] : []))
  }, [lineas, products])

  /** Unidades que aún se pueden agregar de una talla. */
  const restante = (product, size) => {
    const enCarrito = lineas.find((l) => l.id === product.tallaIds[size])?.cantidad || 0
    if (!enCarrito && items.length >= MAX_LINEAS) return 0
    return Math.min(product.stock[size] || 0, MAX_UNIDADES) - enCarrito
  }

  const value = {
    items,
    restante,
    add: (product, size, cantidad) => {
      if (restante(product, size) < cantidad) return false
      const id = product.tallaIds[size]
      setLineas((prev) =>
        prev.some((l) => l.id === id)
          ? prev.map((l) => (l.id === id ? { ...l, cantidad: l.cantidad + cantidad } : l))
          : [...prev, { id, cantidad }],
      )
      return true
    },
    remove: (id) => setLineas((prev) => prev.filter((l) => l.id !== id)),
    updateQty: (id, cantidad) =>
      setLineas((prev) => prev.map((l) => (l.id === id ? { ...l, cantidad } : l)).filter((l) => l.cantidad > 0)),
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
