import { useCallback, useEffect, useState } from 'react'
import * as api from '../api/index.js'
import { API_URL, DEMO } from '../api.js'
import { estadoDe, imagenesDe, unidades } from '../api/adaptador.js'
import { useStore } from '../context/StoreContext.jsx'
import { formatPrice } from '../formato.js'
import { IconCheck, IconSearch } from '../icons.jsx'
import { LOGO_SRC } from '../logo.js'
import EditorPrenda, { prendaVacia } from './admin/EditorPrenda.jsx'
import Pedidos from './admin/Pedidos.jsx'
import Ventas from './admin/Ventas.jsx'
import { campo, tarjeta } from './admin/estilos.js'

const ESTADOS = {
  disponible: ['Disponible', 'bg-[#1FA855]'],
  'pocas-unidades': ['Pocas unidades', 'bg-[#E8A33D]'],
  agotado: ['Agotado', 'bg-[#B42318]'],
}
const VISTAS = { resumen: 'Resumen', ventas: 'Ventas', prendas: 'Prendas', pedidos: 'Pedidos' }

function Estado({ producto }) {
  const [texto, color] = ESTADOS[estadoDe(producto)]
  return (
    <span className="text-sm text-[#5B4954] flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${color}`} /> {texto}, {unidades(producto)} und.
    </span>
  )
}

export default function Admin({ onNavigate }) {
  const { usuario, recargar, logout } = useStore()
  const [vista, setVista] = useState('resumen')
  const [editando, setEditando] = useState(null)
  const [productos, setProductos] = useState([])
  const [carritos, setCarritos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [aviso, setAviso] = useState(null)
  const [confirmar, setConfirmar] = useState(null)

  const avisar = useCallback((texto, esError = false) => setAviso({ texto, esError }), [])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), aviso.esError ? 7000 : 2500)
    return () => clearTimeout(t)
  }, [aviso])

  const refrescar = useCallback(async () => {
    const [prods, carros] = await Promise.all([api.listarProductosPanel(), api.listarCarritos()])
    setProductos(prods)
    setCarritos(carros)
    setCargando(false)
    recargar() // la tienda
  }, [recargar])
  useEffect(() => {
    refrescar().catch((e) => avisar(e.message, true))
  }, [refrescar, avisar])

  /** Ejecuta una acción de la API, refresca los datos y muestra el resultado. */
  const ejecutar = async (accion, mensaje) => {
    if (ocupado) return
    setOcupado(true)
    try {
      await accion()
      await refrescar()
      avisar(mensaje)
    } catch (e) {
      avisar(e.message, true)
      // otro administrador pudo cambiar los datos
      if (e.status === 409 || e.status === 404) refrescar().catch(() => {})
    } finally {
      setOcupado(false)
    }
  }

  const ir = (v) => {
    setVista(v)
    setEditando(null)
    window.scrollTo({ top: 0 })
  }
  const editar = (p) => {
    setEditando(p)
    window.scrollTo({ top: 0 })
  }

  const t = q.trim().toLowerCase()
  const lista = productos.filter(
    (p) =>
      (!t || `${p.nombre} ${p.referencia} ${p.categoria}`.toLowerCase().includes(t)) &&
      (filtro === 'todas' || (filtro === 'ocultas' ? !p.activo : estadoDe(p) === filtro)),
  )
  const atencion = productos.filter((p) => p.activo && estadoDe(p) !== 'disponible')
  const pendientes = carritos.filter((c) => c.estado === 'pendiente')

  return (
    <div className="min-h-screen bg-[#FBF3F7]">
      <header className="bg-[#3B1232] text-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <img src={LOGO_SRC} alt="Inquieras" className="h-9 w-auto" />
          <nav className="order-last md:order-none w-full md:w-auto flex gap-1 overflow-x-auto" aria-label="Panel">
            {Object.entries(VISTAS).map(([v, l]) => (
              <button
                key={v}
                onClick={() => ir(v)}
                aria-current={vista === v ? 'page' : undefined}
                className={`h-9 px-3.5 rounded-md text-sm font-500 whitespace-nowrap ${vista === v ? 'bg-white/12 text-white' : 'text-white/70 hover:text-white'}`}
              >
                {l}
                {v === 'pedidos' && pendientes.length > 0 && (
                  <span className="ml-1.5 px-1.5 rounded-full bg-[#D6255F] text-white text-xs">
                    {pendientes.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="flex-1" />
          <button onClick={() => onNavigate('home')} className="h-9 px-2 text-sm text-white/80 hover:text-white">
            Ver tienda
          </button>
          <button
            onClick={() => {
              logout()
              onNavigate('home')
            }}
            className="h-9 px-3.5 rounded-md text-sm font-500 border border-white/20 hover:bg-white hover:text-[#3B1232]"
          >
            Cerrar sesión
          </button>
        </div>
      </header>
      {DEMO && (
        <p className="bg-[#FCE4EE] text-[#7A1238] text-sm text-center px-4 py-2">
          Modo demo: los datos se guardan solo en este navegador, no en la base de datos.
        </p>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {cargando ? (
          <p role="status" className="py-16 text-center text-[#7A6671]">
            Cargando…{' '}
            <button onClick={() => refrescar().catch((e) => avisar(e.message, true))} className="underline">
              Reintentar
            </button>
          </p>
        ) : editando ? (
          <EditorPrenda
            key={editando.id ?? 'nueva'}
            inicial={editando}
            onCambio={() => refrescar().catch((e) => avisar(e.message, true))}
            onCancelar={() => setEditando(null)}
            onGuardada={async () => {
              setEditando(null)
              setVista('prendas')
              avisar('Prenda guardada')
              await refrescar().catch((e) => avisar(e.message, true))
            }}
            avisar={avisar}
          />
        ) : vista === 'resumen' ? (
          <section>
            <h1 className="text-3xl font-700">Hola, administrador</h1>
            <p className="mt-1 text-[#7A6671]">Sesión iniciada como {usuario.correo}</p>
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['Pedidos pendientes', pendientes.length],
                ['Prendas visibles', productos.filter((p) => p.activo).length],
                ['Pocas unidades', atencion.filter((p) => estadoDe(p) === 'pocas-unidades').length],
                ['Agotadas', atencion.filter((p) => estadoDe(p) === 'agotado').length],
              ].map(([l, v]) => (
                <div key={l} className={`${tarjeta} p-5`}>
                  <p className="text-4xl font-800 text-[#3B1232]">{v}</p>
                  <p className="mt-1 text-sm text-[#7A6671]">{l}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              <button
                onClick={() => ir('pedidos')}
                className="text-left rounded-xl bg-[#D6255F] text-white p-6 hover:bg-[#AE1A4B]"
              >
                <span className="block text-lg font-600">Gestionar pedidos</span>
                <span className="text-sm">Marca ventas y descuenta el stock.</span>
              </button>
              <button
                onClick={() => editar(prendaVacia())}
                className={`${tarjeta} text-left p-6 hover:border-[#3B1232]`}
              >
                <span className="block text-lg font-600 text-[#3B1232]">Agregar prenda</span>
                <span className="text-sm text-[#7A6671]">Fotos, unidades por talla, precio y oferta.</span>
              </button>
            </div>
            {!DEMO && (
              <p className="mt-4 text-sm text-[#7A6671]">
                El WhatsApp de los pedidos se configura en{' '}
                <a href={`${API_URL}/admin/`} target="_blank" rel="noopener noreferrer" className="underline">
                  el admin de Django
                </a>
                .
              </p>
            )}
            {atencion.length > 0 && (
              <div className={`${tarjeta} mt-8`}>
                <h2 className="text-lg font-600 px-5 pt-5 pb-3">Prendas que necesitan atención</h2>
                {atencion.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-3 border-t border-[#F0E3EA]">
                    <img src={imagenesDe(p)[0]} alt="" className="w-11 h-11 rounded-lg object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="font-500 truncate">{p.nombre}</p>
                      <Estado producto={p} />
                    </div>
                    <button onClick={() => editar(p)} className="h-9 px-3.5 text-sm font-600 text-[#D6255F]">
                      Editar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : vista === 'ventas' ? (
          <Ventas carritos={carritos} productos={productos} irAPedidos={() => ir('pedidos')} />
        ) : vista === 'prendas' ? (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-700">Prendas</h1>
                <p className="mt-1 text-[#7A6671]">{productos.length} en el catálogo.</p>
              </div>
              <button
                onClick={() => editar(prendaVacia())}
                className="h-11 px-5 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B]"
              >
                Agregar prenda
              </button>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7A6671]" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar por nombre, referencia o categoría"
                  aria-label="Buscar prendas"
                  className={`${campo} pl-9`}
                />
              </div>
              <select
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                aria-label="Filtrar"
                className={`${campo} max-w-48`}
              >
                <option value="todas">Todas</option>
                {Object.entries(ESTADOS).map(([v, [l]]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
                <option value="ocultas">Ocultas</option>
              </select>
            </div>
            <div className={`${tarjeta} mt-5`}>
              {lista.length === 0 && <p className="p-12 text-center text-[#7A6671]">Ninguna prenda coincide.</p>}
              {lista.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 border-b border-[#F0E3EA] last:border-0"
                >
                  <img
                    src={imagenesDe(p)[0]}
                    alt=""
                    className={`w-14 h-14 rounded-lg object-cover ${p.activo ? '' : 'opacity-40'}`}
                  />
                  <div className="flex-1 min-w-[180px]">
                    <p className="font-500">
                      {p.nombre} {!p.activo && <span className="text-xs text-[#7A6671]">(oculta)</span>}
                    </p>
                    <p className="text-sm text-[#7A6671]">
                      {p.referencia}, {p.categoria}
                    </p>
                  </div>
                  <div className="w-28 leading-tight">
                    <p className="font-600">{formatPrice(Number(p.precio_vigente))}</p>
                    {p.en_oferta && (
                      <p className="text-[13px] text-[#7A6671] line-through">{formatPrice(Number(p.precio))}</p>
                    )}
                  </div>
                  <div className="w-48">
                    <Estado producto={p} />
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => editar(p)}
                      className="h-9 px-3.5 rounded-md text-sm font-600 bg-[#3B1232] text-white hover:bg-[#D6255F]"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() =>
                        ejecutar(
                          () => api.editarProducto(p.id, { activo: !p.activo }),
                          p.activo ? 'Prenda oculta de la tienda' : 'Prenda visible en la tienda',
                        )
                      }
                      className="h-9 px-3 rounded-md text-sm hover:bg-[#FBF3F7]"
                    >
                      {p.activo ? 'Ocultar' : 'Mostrar'}
                    </button>
                    <button
                      onClick={() =>
                        setConfirmar({
                          titulo: `¿Eliminar "${p.nombre}"?`,
                          accion: 'Eliminar prenda',
                          hacer: () => ejecutar(() => api.eliminarProducto(p.id), 'Prenda eliminada'),
                        })
                      }
                      className="h-9 px-3 rounded-md text-sm text-[#B42318] hover:bg-[#FCE4EE]"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <Pedidos carritos={carritos} ejecutar={ejecutar} pedirConfirmacion={setConfirmar} />
        )}
      </div>

      {confirmar && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#3B1232]/60"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirmar-t"
        >
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h2 id="confirmar-t" className="text-xl font-700">
              {confirmar.titulo}
            </h2>
            <div className="mt-6 flex justify-end gap-2">
              <button
                autoFocus
                onClick={() => setConfirmar(null)}
                className="h-11 px-5 rounded-lg border border-[#DEC8D4]"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  confirmar.hacer()
                  setConfirmar(null)
                }}
                className="h-11 px-5 rounded-lg bg-[#B42318] text-white font-600"
              >
                {confirmar.accion}
              </button>
            </div>
          </div>
        </div>
      )}
      {aviso && (
        <div
          role={aviso.esError ? 'alert' : 'status'}
          className={`fixed bottom-6 inset-x-4 mx-auto w-fit max-w-xl z-[95] text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2 text-[15px] ${aviso.esError ? 'bg-[#B42318]' : 'bg-[#3B1232]'}`}
        >
          {!aviso.esError && <IconCheck className="w-5 h-5 shrink-0" />} {aviso.texto}
        </div>
      )}
    </div>
  )
}
