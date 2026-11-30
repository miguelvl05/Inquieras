import { useState } from 'react'
import { useCart } from '../context/CartContext.jsx'
import { formatPrice } from '../formato.js'
import WhatsAppModal from '../components/WhatsAppModal.jsx'
export default function Cart({ onNavigate }) {
  const { items, remove, updateQty, restante, total, count } = useCart()
  const [showModal, setShowModal] = useState(false)
  if (count === 0 && !showModal) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="font-700 text-3xl text-[var(--foreground)] mb-3">Tu carrito está vacío</h2>
        <p className="text-[var(--muted-foreground)] mb-8">
          Explora nuestro catálogo y agrega las prendas que más te gusten.
        </p>
        <button
          onClick={() => onNavigate('catalog')}
          className="px-8 py-4 bg-[var(--primary)] text-white rounded-lg font-700 hover:opacity-90 transition shadow-md"
        >
          Explorar catálogo
        </button>
      </div>
    )
  }
  return (
    <>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mb-6">
          <button onClick={() => onNavigate('home')} className="hover:text-[var(--primary)]">
            Inicio
          </button>
          <span>›</span>
          <span className="text-[var(--foreground)] font-600">Carrito</span>
        </div>
        <h1 className="font-700 text-3xl text-[var(--foreground)] mb-8">
          {'Tu carrito '}
          <span className="text-[var(--primary)]">
            ({count} {count === 1 ? 'artículo' : 'artículos'})
          </span>
        </h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-[var(--border)] p-4 flex gap-4 shadow-sm">
                <img
                  src={item.product.images[0]}
                  alt={item.product.name}
                  className="w-24 h-28 rounded-xl object-cover bg-[var(--muted)] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-700 uppercase text-[var(--muted-foreground)] tracking-widest">
                        {item.product.ref}
                      </p>
                      <h3 className="font-700 text-base text-[var(--foreground)] mt-0.5">{item.product.name}</h3>
                    </div>
                    <button
                      onClick={() => remove(item.product.id, item.size, item.colorKey)}
                      aria-label={`Quitar ${item.product.name}`}
                      className="shrink-0 w-7 h-7 rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-colors text-xs"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="bg-[var(--muted)] text-[var(--muted-foreground)] text-xs font-600 px-2.5 py-1 rounded-lg">
                      {'Talla '}
                      {item.size}
                    </span>
                    <span className="flex items-center gap-1 bg-[var(--muted)] text-[var(--muted-foreground)] text-xs font-600 px-2.5 py-1 rounded-lg">
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{
                          background: item.color.hex,
                        }}
                      />
                      {item.color.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item.product.id, item.size, item.colorKey, item.quantity - 1)}
                        aria-label="Quitar una unidad"
                        className="w-7 h-7 rounded-full bg-[var(--muted)] font-700 text-base flex items-center justify-center hover:bg-[var(--border)] transition-colors disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-700 text-sm">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product.id, item.size, item.colorKey, item.quantity + 1)}
                        disabled={restante(item.product, item.size) <= 0}
                        aria-label="Agregar una unidad"
                        className="w-7 h-7 rounded-full bg-[var(--muted)] font-700 text-base flex items-center justify-center hover:bg-[var(--border)] transition-colors disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-800 text-base text-[var(--foreground)]">
                        {formatPrice(item.product.price * item.quantity)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {formatPrice(item.product.price)}
                          {' c/u'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-[var(--border)] p-6 sticky top-24 shadow-sm">
              <h3 className="font-700 text-xl text-[var(--foreground)] mb-5">Resumen del pedido</h3>
              <div className="space-y-3 mb-5">
                {items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-[var(--muted-foreground)] truncate flex-1 mr-2">
                      {item.product.name}
                      {' ×'}
                      {item.quantity}
                    </span>
                    <span className="font-700 shrink-0">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[var(--border)] pt-4 mb-6">
                <div className="flex items-center justify-between">
                  <span className="font-700 text-base">Total</span>
                  <span className="font-800 text-2xl text-[var(--primary)]">{formatPrice(total)}</span>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">* Envío calculado al confirmar el pedido</p>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => setShowModal(true)}
                  className="w-full py-4 rounded-lg bg-[#25D366] text-white font-700 text-sm hover:bg-[#20bb5a] transition-all flex items-center justify-center gap-2 shadow-md"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  Enviar pedido por WhatsApp
                </button>
                <button
                  onClick={() => onNavigate('catalog')}
                  className="w-full py-3 rounded-lg border border-[var(--border)] text-sm font-700 text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
                >
                  Seguir comprando
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showModal && <WhatsAppModal onClose={() => setShowModal(false)} />}
    </>
  )
}
