import { useState, useMemo } from 'react'
import ProductCard from '../components/ProductCard.jsx'
import { useStore } from '../context/StoreContext.jsx'
export default function Search({ query, onSearch, onNavigate, onViewProduct }) {
  const [localQuery, setLocalQuery] = useState(query)
  const { products: PRODUCTS } = useStore()
  const results = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.ref.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    )
  }, [query, PRODUCTS])
  const handleSubmit = (e) => {
    e.preventDefault()
    onSearch(localQuery)
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mb-6">
        <button onClick={() => onNavigate('home')} className="hover:text-[var(--primary)]">
          Inicio
        </button>
        <span>›</span>
        <span className="text-[var(--foreground)] font-600">Búsqueda</span>
      </div>
      <div className="max-w-xl mb-8">
        <h1 className="font-700 text-3xl text-[var(--foreground)] mb-4">Buscar prendas</h1>
        <form onSubmit={handleSubmit} className="flex gap-3">
          <div className="flex-1 relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted-foreground)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M16.65 16.65A7.5 7.5 0 1116.65 1.65a7.5 7.5 0 010 15z"
              />
            </svg>
            <input
              type="text"
              placeholder="Nombre, referencia o categoría..."
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-[var(--border)] rounded-lg text-sm outline-none focus:ring-2 focus:ring-[var(--primary)] shadow-sm"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3.5 bg-[var(--primary)] text-white rounded-lg font-700 text-sm hover:opacity-90 transition shadow-md"
          >
            Buscar
          </button>
        </form>
      </div>
      {query.trim() === '' ? (
        <div className="text-center py-16">
          <p className="text-[var(--muted-foreground)]">Escribe algo para buscar en el catálogo</p>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16">
          <h3 className="font-700 text-2xl text-[var(--foreground)] mb-3">Sin resultados para "{query}"</h3>
          <p className="text-[var(--muted-foreground)] mb-6 text-sm max-w-md mx-auto">
            Intenta con otros términos como el nombre de la prenda, referencia (ej. INQ-G001) o categoría (vestidos,
            shorts...).
          </p>
          <div className="flex justify-center gap-3 flex-wrap">
            {['Vestidos', 'Conjuntos', 'Camisetas', 'Pantalones'].map((s) => (
              <button
                key={s}
                onClick={() => {
                  onSearch(s)
                }}
                className="px-4 py-2 bg-[var(--muted)] rounded-lg text-sm font-600 hover:bg-[var(--primary)] hover:text-white transition"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-[var(--muted-foreground)] mb-6">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
            {' para '}
            <strong className="text-[var(--foreground)]">"{query}"</strong>
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} onView={onViewProduct} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
