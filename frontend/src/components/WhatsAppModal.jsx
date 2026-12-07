import { useState } from 'react'
import { crearCarrito } from '../api/index.js'
import { formatPrice } from '../formato.js'
import { IconWhatsApp } from '../icons.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useStore } from '../context/StoreContext.jsx'

// Teléfono opcional; si lo escriben, de 8 a 10 dígitos.
const TEL_MIN = 8
const TEL_MAX = 10

const campo = 'w-full h-11 px-3.5 rounded-lg border border-[#F0E3EA] outline-none focus:border-[#3B1232] text-[15px]'

export default function WhatsAppModal({ onClose }) {
  const { items, total, clear } = useCart()
  const { recargar } = useStore()
  const [nombre, setNombre] = useState('')
  const [tel, setTel] = useState('')
  const [errorTel, setErrorTel] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [faltantes, setFaltantes] = useState([])
  const [pedido, setPedido] = useState(null)

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    if (tel && (tel.length < TEL_MIN || tel.length > TEL_MAX)) {
      setErrorTel(`El teléfono debe tener entre ${TEL_MIN} y ${TEL_MAX} números. Tiene ${tel.length}.`)
      document.getElementById('pedido-tel')?.focus()
      return
    }
    setEnviando(true)
    setError('')
    setFaltantes([])
    try {
      const r = await crearCarrito({
        items: items.map((i) => ({ producto_talla_id: i.id, cantidad: i.quantity })),
        ...(nombre.trim() && { nombre_cliente: nombre.trim() }),
        ...(tel && { telefono_cliente: tel }),
      })
      setPedido(r)
      clear()
      // location y no window.open: el navegador puede bloquear ventanas abiertas tras un await
      window.location.href = r.whatsapp_url
    } catch (err) {
      setError(err.faltantes.length ? '' : err.message)
      setFaltantes(err.faltantes)
      recargar()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pedido-titulo"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#3B1232] p-6 text-white text-center">
          <IconWhatsApp className="w-10 h-10 mx-auto mb-3 text-[#25D366]" />
          <h2 id="pedido-titulo" className="font-700 text-2xl text-white">
            {pedido ? `Pedido #${pedido.id} guardado` : 'Confirma tu pedido'}
          </h2>
          <p className="text-white/80 text-sm mt-1">
            {pedido ? 'Te llevamos a WhatsApp. Si no abrió, usa el botón.' : 'Revisa el resumen antes de enviarlo.'}
          </p>
        </div>

        {pedido ? (
          <div className="p-6 space-y-3">
            <a
              href={pedido.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block py-3.5 rounded-lg bg-[#25D366] text-[#0B3B1E] font-700 text-center hover:bg-[#20bb5a]"
            >
              Abrir WhatsApp
            </a>
            <button onClick={onClose} className="w-full py-3 rounded-lg border border-[#F0E3EA] font-600">
              Volver a la tienda
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-5 space-y-4">
            <ul className="space-y-3 max-h-56 overflow-y-auto">
              {items.map((i) => (
                <li key={i.id} className="flex gap-3 bg-[#FBF3F7] rounded-xl p-3">
                  <img src={i.product.images[0]} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-700 truncate">{i.product.name}</p>
                    <p className="text-[#7A6671]">
                      Ref. {i.product.ref}, talla {i.size}
                    </p>
                    <p className="flex justify-between">
                      <span className="text-[#7A6671]">Cantidad: {i.quantity}</span>
                      <span className="font-700">{formatPrice(i.product.price * i.quantity)}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="flex items-center justify-between pt-3 border-t border-[#F0E3EA]">
              <span className="font-600">Total del pedido</span>
              <span className="font-800 text-xl text-[#D6255F]">{formatPrice(total)}</span>
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-sm">
                Nombre (opcional)
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  maxLength={120}
                  autoComplete="name"
                  className={campo}
                />
              </label>
              <label className="text-sm">
                Teléfono (opcional)
                <input
                  id="pedido-tel"
                  type="tel"
                  inputMode="numeric"
                  value={tel}
                  onChange={(e) => {
                    // solo números: lo demás no se deja escribir
                    setTel(e.target.value.replace(/\D/g, '').slice(0, TEL_MAX))
                    setErrorTel('')
                  }}
                  maxLength={TEL_MAX}
                  autoComplete="tel-national"
                  aria-invalid={!!errorTel}
                  aria-describedby="pedido-tel-ayuda"
                  className={`${campo} ${errorTel ? 'border-[#B42318]' : ''}`}
                />
                <span
                  id="pedido-tel-ayuda"
                  className={`block mt-1 text-xs ${errorTel ? 'text-[#B42318]' : 'text-[#7A6671]'}`}
                >
                  {errorTel || `Solo números, de ${TEL_MIN} a ${TEL_MAX} dígitos.`}
                </span>
              </label>
            </div>
            {faltantes.length > 0 && (
              <div role="alert" className="text-sm text-[#B42318] bg-[#FCE4EE] rounded-lg px-3 py-2.5">
                <p className="font-600">No hay unidades suficientes. Cancela y corrige el carrito:</p>
                {faltantes.map((f) => (
                  <p key={f.producto_talla_id}>
                    {f.producto}, talla {f.talla}: pediste {f.solicitado}, hay {f.disponible}
                  </p>
                ))}
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-[#B42318] bg-[#FCE4EE] rounded-lg px-3 py-2.5">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-lg border border-[#F0E3EA] font-600"
              >
                Cancelar
              </button>
              <button
                disabled={enviando || !items.length}
                className="flex-1 py-3 rounded-lg bg-[#D6255F] text-white font-700 hover:bg-[#AE1A4B] disabled:opacity-50"
              >
                {enviando ? 'Guardando…' : 'Confirmar pedido'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
