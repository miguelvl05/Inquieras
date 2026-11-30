import { useState } from 'react'
import * as api from '../../api/index.js'
import { formatPrice } from '../../formato.js'
import { tarjeta } from './estilos.js'

const FILTROS = { pendiente: 'Pendientes', vendido: 'Vendidos', descartado: 'Descartados' }
const fecha = (iso) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })

export default function Pedidos({ carritos, ejecutar, pedirConfirmacion }) {
  const [estado, setEstado] = useState('pendiente')
  const lista = carritos.filter((c) => c.estado === estado)
  const boton = 'h-10 px-4 rounded-lg text-sm font-600'

  return (
    <section>
      <h1 className="text-3xl font-700">Pedidos</h1>
      <p className="mt-1 text-[#7A6671]">Al marcar un pedido como vendido se descuentan las unidades.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(FILTROS).map(([v, l]) => (
          <button
            key={v}
            aria-pressed={estado === v}
            onClick={() => setEstado(v)}
            className={`${boton} border ${estado === v ? 'bg-[#3B1232] border-[#3B1232] text-white' : 'bg-white border-[#F0E3EA]'}`}
          >
            {l} ({carritos.filter((c) => c.estado === v).length})
          </button>
        ))}
      </div>
      {lista.length === 0 && <p className={`${tarjeta} mt-5 p-12 text-center text-[#7A6671]`}>No hay pedidos aquí.</p>}
      <div className="mt-5 grid lg:grid-cols-2 gap-4 items-start">
        {lista.map((c) => (
          <article key={c.id} className={`${tarjeta} p-5`}>
            <div className="flex justify-between gap-3">
              <div>
                <h2 className="text-lg font-700">Pedido #{c.id}</h2>
                <p className="text-sm text-[#7A6671]">{fecha(c.fecha_creacion)}</p>
              </div>
              <p className="text-xl font-700 text-[#D6255F]">{formatPrice(Number(c.total))}</p>
            </div>
            <p className="mt-2 text-sm">
              {c.nombre_cliente || 'Cliente sin nombre'}
              {c.telefono_cliente && `, ${c.telefono_cliente}`}
            </p>
            <ul className="mt-3 divide-y divide-[#F0E3EA] border-y border-[#F0E3EA]">
              {c.items.map((i) => (
                <li key={i.id} className="py-2.5 text-sm flex justify-between gap-3">
                  <span>
                    <b className="font-600">
                      {i.cantidad} × {i.producto}
                    </b>
                    <span className="block text-[#7A6671]">
                      {i.referencia}, talla {i.talla}
                      {i.colores.length > 0 && `, ${i.colores.join(' y ')}`}
                    </span>
                    {estado === 'pendiente' && i.stock < i.cantidad && (
                      <span className="block text-[#B42318]">Solo hay {i.stock} unidades</span>
                    )}
                  </span>
                  <span>{formatPrice(Number(i.precio_unitario) * i.cantidad)}</span>
                </li>
              ))}
            </ul>
            {estado === 'pendiente' ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => ejecutar(() => api.marcarVendido(c.id), `Pedido #${c.id} vendido`)}
                  className={`${boton} bg-[#D6255F] text-white hover:bg-[#AE1A4B]`}
                >
                  Marcar vendido
                </button>
                <button
                  onClick={() =>
                    pedirConfirmacion({
                      titulo: `¿Descartar el pedido #${c.id}?`,
                      accion: 'Descartar',
                      hacer: () => ejecutar(() => api.marcarDescartado(c.id), `Pedido #${c.id} descartado`),
                    })
                  }
                  className={`${boton} border border-[#DEC8D4]`}
                >
                  Descartar
                </button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#7A6671]">
                Gestionado el {fecha(c.fecha_gestion)} por {c.usuario_gestion}
              </p>
            )}
            {estado === 'vendido' && (
              <button
                onClick={() =>
                  pedirConfirmacion({
                    titulo: `¿Revertir la venta #${c.id}? Se devuelve el stock.`,
                    accion: 'Revertir venta',
                    hacer: () => ejecutar(() => api.revertirVenta(c.id), 'Venta revertida y stock devuelto'),
                  })
                }
                className={`${boton} mt-3 border border-[#B42318] text-[#B42318]`}
              >
                Revertir venta
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
