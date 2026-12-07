import { useMemo, useState } from 'react'
import { formatPrice } from '../../formato.js'
import { tarjeta } from './estilos.js'

/*
 * Tablero de ventas. Todo se calcula en el navegador con los pedidos y las prendas
 * que ya trae el panel. Una venta cuenta el día en que se marcó como vendida.
 */
const DIA = 864e5
const PERIODOS = [
  { id: '7', nombre: '7 días', dias: 7 },
  { id: '30', nombre: '30 días', dias: 30 },
  { id: '90', nombre: '90 días', dias: 90 },
  { id: 'anio', nombre: 'Este año' },
  { id: 'todo', nombre: 'Todo' },
]
const GENEROS = { nina: 'Niña', nino: 'Niño', unisex: 'Unisex' }
const TALLAS = ['2', '3', '4', '5', '6', '7', '8']
// Colores de estado: siempre van con su nombre escrito, nunca solos.
const ESTADOS = [
  { id: 'vendido', nombre: 'Vendidos', color: '#0AAC23', texto: '#fff' },
  { id: 'pendiente', nombre: 'Pendientes', color: '#FBB315', texto: '#2B1A25' },
  { id: 'descartado', nombre: 'Descartados', color: '#A99AA3', texto: '#2B1A25' },
]
const DIAS_ALERTA = 2

const inicioDia = (t) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const compacto = (v) =>
  v >= 1e6
    ? `$${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`
    : v >= 1e3
      ? `$${Math.round(v / 1e3).toLocaleString('es-CO')} mil`
      : `$${Math.round(v)}`
const numero = (v) => v.toLocaleString('es-CO')
const pct = (v) => `${Math.round(v * 100)}%`

function rango(id, ahora, carritos) {
  const hoy = inicioDia(ahora)
  if (id === 'todo') {
    const primero = Math.min(ahora, ...carritos.map((c) => Date.parse(c.fecha_creacion)))
    return { desde: inicioDia(primero), hasta: ahora + 1, anterior: null }
  }
  const desde = id === 'anio' ? new Date(new Date(ahora).getFullYear(), 0, 1).getTime() : hoy - (Number(id) - 1) * DIA
  const largo = hoy + DIA - desde
  return { desde, hasta: ahora + 1, anterior: { desde: desde - largo, hasta: desde } }
}

/** Escala de 0 a un máximo "redondo" con 4 marcas. */
function marcas(max) {
  if (max <= 0) return [0]
  const paso0 = max / 4
  const mag = 10 ** Math.floor(Math.log10(paso0))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= paso0)
  return [0, 1, 2, 3, 4].map((i) => i * paso)
}

function calcular(carritos, productos, periodo, ahora) {
  const { desde, hasta, anterior } = rango(periodo, ahora, carritos)
  const dentro = (t, r) => t >= r.desde && t < r.hasta
  const gestion = (c) => (c.fecha_gestion ? Date.parse(c.fecha_gestion) : NaN)
  const vendidos = (r) => carritos.filter((c) => c.estado === 'vendido' && dentro(gestion(c), r))
  const suma = (lista) => lista.reduce((s, c) => s + Number(c.total), 0)
  const r = { desde, hasta }

  const v = vendidos(r)
  const ingresos = suma(v)
  const previo = anterior ? suma(vendidos(anterior)) : null
  const descartados = carritos.filter((c) => c.estado === 'descartado' && dentro(gestion(c), r)).length
  const lineas = v.flatMap((c) => c.items)
  const unidades = lineas.reduce((s, i) => s + i.cantidad, 0)

  // ventas por día (o por mes en periodos largos)
  const porMes = hasta - desde > 120 * DIA
  const clave = (t) => {
    const d = new Date(t)
    return porMes ? `${d.getFullYear()}-${d.getMonth()}` : inicioDia(t)
  }
  const cubetas = new Map()
  for (let t = desde; t < hasta; t += porMes ? 28 * DIA : DIA) cubetas.set(clave(t), { t, valor: 0, pedidos: 0 })
  cubetas.set(clave(ahora), cubetas.get(clave(ahora)) || { t: ahora, valor: 0, pedidos: 0 })
  for (const c of v) {
    const k = cubetas.get(clave(gestion(c)))
    if (k) {
      k.valor += Number(c.total)
      k.pedidos++
    }
  }
  const fmtFecha = (t) =>
    new Date(t).toLocaleDateString(
      'es-CO',
      porMes ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' },
    )
  const serie = [...cubetas.values()]
    .sort((a, b) => a.t - b.t)
    .map((k) => ({
      etiqueta: fmtFecha(k.t),
      valor: k.valor,
      detalle: `${k.pedidos} ${k.pedidos === 1 ? 'pedido' : 'pedidos'}`,
    }))

  // por prenda, talla y género
  const genero = new Map(productos.map((p) => [p.referencia, p.genero]))
  const prendas = new Map()
  const tallas = new Map(TALLAS.map((t) => [t, 0]))
  const generos = new Map()
  for (const i of lineas) {
    const p = prendas.get(i.referencia) || { nombre: i.producto, unidades: 0, ingresos: 0 }
    p.unidades += i.cantidad
    p.ingresos += Number(i.subtotal)
    prendas.set(i.referencia, p)
    tallas.set(i.talla, (tallas.get(i.talla) || 0) + i.cantidad)
    const g = GENEROS[genero.get(i.referencia)] || 'Prenda eliminada'
    generos.set(g, (generos.get(g) || 0) + Number(i.subtotal))
  }
  const top = [...prendas.values()].sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos)

  // pedidos recibidos en el periodo, por estado
  const recibidos = carritos.filter((c) => dentro(Date.parse(c.fecha_creacion), r))
  const porEstado = ESTADOS.map((e) => ({ ...e, valor: recibidos.filter((c) => c.estado === e.id).length }))

  // pendientes (no dependen del periodo: son trabajo por hacer)
  const pendientes = carritos.filter((c) => c.estado === 'pendiente')
  const viejos = pendientes.filter((c) => ahora - Date.parse(c.fecha_creacion) > DIAS_ALERTA * DIA)
  const sinStock = pendientes.filter((c) => c.items.some((i) => i.stock_actual < i.cantidad))

  // inventario actual
  const activos = productos.filter((p) => p.activo)
  const stock = activos.reduce((s, p) => s + p.tallas.reduce((a, t) => a + t.stock, 0), 0)
  const valorStock = activos.reduce(
    (s, p) => s + Number(p.precio_vigente) * p.tallas.reduce((a, t) => a + t.stock, 0),
    0,
  )
  const vendidasRefs = new Set(prendas.keys())
  const sinMovimiento = activos.filter((p) => !vendidasRefs.has(p.referencia))
  const tallasAgotadas = activos.flatMap((p) =>
    p.tallas.filter((t) => t.stock === 0).map((t) => `${p.nombre}, talla ${t.talla}`),
  )

  return {
    ingresos,
    previo,
    pedidos: v.length,
    ticket: v.length ? ingresos / v.length : 0,
    unidades,
    cierre: v.length + descartados ? v.length / (v.length + descartados) : null,
    serie,
    porMes,
    top: top.slice(0, 6).map((p) => ({ etiqueta: p.nombre, valor: p.unidades, detalle: formatPrice(p.ingresos) })),
    tallas: [...tallas].map(([t, u]) => ({ etiqueta: `Talla ${t}`, valor: u })),
    generos: [...generos].sort((a, b) => b[1] - a[1]).map(([g, x]) => ({ etiqueta: g, valor: x })),
    porEstado,
    recibidos: recibidos.length,
    pendientes,
    viejos,
    sinStock,
    stock,
    valorStock,
    sinMovimiento,
    tallasAgotadas,
  }
}

/* ---------------- piezas ---------------- */

function Tip({ tip }) {
  if (!tip) return null
  return (
    <div
      role="tooltip"
      className="fixed z-[96] pointer-events-none bg-[#2B1A25] text-white rounded-lg px-3 py-2 text-sm shadow-lg -translate-x-1/2 -translate-y-full"
      style={{ left: tip.x, top: tip.y - 10 }}
    >
      <p className="font-700">{tip.valor}</p>
      <p className="text-white/75">{tip.titulo}</p>
      {tip.detalle && <p className="text-white/75">{tip.detalle}</p>}
    </div>
  )
}

/** Props para que una marca muestre su dato al pasar el puntero o al enfocarla con el teclado. */
const conTip = (setTip, d) => ({
  tabIndex: 0,
  'aria-label': `${d.titulo}: ${d.valor}${d.detalle ? `, ${d.detalle}` : ''}`,
  onPointerMove: (e) => setTip({ ...d, x: e.clientX, y: e.clientY }),
  onPointerLeave: () => setTip(null),
  onFocus: (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ ...d, x: r.left + r.width / 2, y: r.top })
  },
  onBlur: () => setTip(null),
})

function Tabla({ filas, columnas }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer text-[#7A6671] hover:text-[#3B1232] w-fit">Ver como tabla</summary>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-left text-[#7A6671] border-b border-[#F0E3EA]">
            {columnas.map((c) => (
              <th key={c} className="py-1.5 font-500">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {filas.map((f, i) => (
            <tr key={i} className="border-b border-[#F0E3EA] last:border-0">
              {f.map((x, j) => (
                <td key={j} className="py-1.5">
                  {x}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function Tarjeta({ titulo, subtitulo, children, className = '' }) {
  return (
    <section className={`${tarjeta} p-5 sm:p-6 min-w-0 ${className}`}>
      <h2 className="text-lg font-600">{titulo}</h2>
      {subtitulo && <p className="text-sm text-[#7A6671]">{subtitulo}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

const Vacio = ({ children }) => <p className="py-10 text-center text-sm text-[#7A6671]">{children}</p>

/** Columnas sobre un mismo eje, una por día o mes. */
function Columnas({ datos, formato, setTip, alto = 200 }) {
  const ticks = marcas(Math.max(...datos.map((d) => d.valor)))
  const max = ticks.at(-1) || 1
  // pocas fechas y repartidas: la primera y la última pegadas a los bordes para que no se salgan
  const cuantas = Math.min(datos.length, 5)
  const etiquetas = [
    ...new Set(
      Array.from({ length: cuantas }, (_, k) => Math.round((k * (datos.length - 1)) / Math.max(1, cuantas - 1))),
    ),
  ]
  return (
    <div className="flex gap-2" style={{ height: alto + 24 }}>
      <div className="relative w-14 shrink-0 text-right text-xs text-[#7A6671] tabular-nums" style={{ height: alto }}>
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: alto - (t / max) * alto }}>
            {formato(t)}
          </span>
        ))}
      </div>
      <div className="relative flex-1 min-w-0">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 h-px bg-[#F0E3EA]" style={{ top: alto - (t / max) * alto }} />
        ))}
        <div className="absolute inset-x-0 top-0 flex" style={{ height: alto }}>
          {datos.map((d, i) => (
            <div
              key={i}
              className="group flex-1 h-full flex items-end justify-center outline-none"
              {...conTip(setTip, { titulo: d.etiqueta, valor: formato(d.valor), detalle: d.detalle })}
            >
              <div
                className="w-[min(70%,24px)] rounded-t bg-[#D6255F] group-hover:bg-[#AE1A4B] group-focus-visible:bg-[#AE1A4B]"
                style={{ height: d.valor ? `max(2px, ${(d.valor / max) * 100}%)` : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 text-[11px] text-[#7A6671] whitespace-nowrap" style={{ top: alto + 6 }}>
          {etiquetas.map((i, k) => {
            const centro = ((i + 0.5) / datos.length) * 100
            const borde = i === 0 ? 'left-0' : i === datos.length - 1 ? 'right-0' : '-translate-x-1/2'
            // en pantallas angostas solo la primera, la del medio y la última
            const angosta = k % 2 ? 'hidden sm:inline' : ''
            return (
              <span
                key={i}
                className={`absolute ${borde} ${angosta}`}
                style={i && i < datos.length - 1 ? { left: `${centro}%` } : undefined}
              >
                {datos[i].etiqueta}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Barras horizontales, de mayor a menor (o en su orden natural, como las tallas). */
function Barras({ datos, formato, setTip }) {
  const max = Math.max(...datos.map((d) => d.valor), 1)
  return (
    <ul className="space-y-3">
      {datos.map((d) => (
        <li
          key={d.etiqueta}
          className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-center outline-none rounded"
          {...conTip(setTip, { titulo: d.etiqueta, valor: formato(d.valor), detalle: d.detalle })}
        >
          <span className="text-sm truncate">{d.etiqueta}</span>
          <span className="text-sm font-600 tabular-nums">{formato(d.valor)}</span>
          <div className="col-span-2 h-3 rounded-r bg-[#FBF3F7]">
            <div
              className="h-full rounded-r bg-[#D6255F] group-hover:bg-[#AE1A4B] group-focus-visible:bg-[#AE1A4B]"
              style={{ width: d.valor ? `max(2px, ${(d.valor / max) * 100}%)` : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Indicador({ titulo, valor, nota, tono }) {
  return (
    <div className={`${tarjeta} p-5`}>
      <p className="text-sm text-[#7A6671]">{titulo}</p>
      <p className="mt-1 text-3xl font-700 text-[#3B1232]">{valor}</p>
      {nota && <p className={`mt-1 text-sm ${tono || 'text-[#7A6671]'}`}>{nota}</p>}
    </div>
  )
}

/* ---------------- tablero ---------------- */

export default function Ventas({ carritos, productos, irAPedidos }) {
  const [periodo, setPeriodo] = useState('30')
  const [tip, setTip] = useState(null)
  const [ahora] = useState(() => Date.now())
  const d = useMemo(() => calcular(carritos, productos, periodo, ahora), [carritos, productos, periodo, ahora])
  const nombre = PERIODOS.find((p) => p.id === periodo).nombre.toLowerCase()

  let delta = null
  if (d.previo !== null) {
    if (d.previo === 0) delta = d.ingresos ? { texto: 'Sin ventas en el periodo anterior', tono: '' } : null
    else {
      const cambio = (d.ingresos - d.previo) / d.previo
      delta = {
        texto: `${cambio >= 0 ? '▲' : '▼'} ${pct(Math.abs(cambio))} frente al periodo anterior (${compacto(d.previo)})`,
        tono: cambio >= 0 ? 'text-[#1F8A4C]' : 'text-[#B42318]',
      }
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-700">Ventas</h1>
          <p className="mt-1 text-[#7A6671]">Una venta cuenta el día en que la marcas como vendida.</p>
        </div>
        <div
          role="radiogroup"
          aria-label="Periodo"
          className="flex flex-wrap gap-1 bg-white border border-[#F0E3EA] p-1 rounded-lg"
        >
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              role="radio"
              aria-checked={periodo === p.id}
              onClick={() => setPeriodo(p.id)}
              className={`h-9 px-3.5 rounded-md text-sm font-500 ${periodo === p.id ? 'bg-[#3B1232] text-white' : 'text-[#5B4954] hover:bg-[#FBF3F7]'}`}
            >
              {p.nombre}
            </button>
          ))}
        </div>
      </div>

      {(d.viejos.length > 0 || d.sinStock.length > 0) && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-[#F6D79B] bg-[#FFF8E8] p-4 flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <span aria-hidden="true" className="text-lg">
            ⚠
          </span>
          <p className="flex-1 min-w-[220px] text-[15px] text-[#5B3A00]">
            {d.viejos.length > 0 &&
              `${d.viejos.length} ${d.viejos.length === 1 ? 'pedido lleva' : 'pedidos llevan'} más de ${DIAS_ALERTA} días sin gestionar. `}
            {d.sinStock.length > 0 &&
              `${d.sinStock.length} ${d.sinStock.length === 1 ? 'pedido pendiente no se puede' : 'pedidos pendientes no se pueden'} vender: ya no hay unidades.`}
          </p>
          <button onClick={irAPedidos} className="h-9 px-4 rounded-lg bg-[#3B1232] text-white text-sm font-600">
            Ver pedidos
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_repeat(3,1fr)] sm:grid-cols-2">
        <div className={`${tarjeta} p-5 sm:col-span-2 lg:col-span-1`}>
          <p className="text-sm text-[#7A6671]">Ingresos por ventas, {nombre}</p>
          <p className="mt-1 text-5xl font-800 text-[#3B1232] tracking-tight">{formatPrice(d.ingresos)}</p>
          {delta && <p className={`mt-2 text-sm ${delta.tono || 'text-[#7A6671]'}`}>{delta.texto}</p>}
        </div>
        <Indicador titulo="Pedidos vendidos" valor={numero(d.pedidos)} nota={`${numero(d.unidades)} prendas`} />
        <Indicador titulo="Ticket promedio" valor={d.pedidos ? formatPrice(d.ticket) : '—'} nota="por pedido vendido" />
        <Indicador
          titulo="Tasa de cierre"
          valor={d.cierre === null ? '—' : pct(d.cierre)}
          nota="de los pedidos gestionados, se vendieron"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Indicador
          titulo="Por cobrar en pendientes"
          valor={formatPrice(d.pendientes.reduce((s, c) => s + Number(c.total), 0))}
          nota={`${d.pendientes.length} ${d.pendientes.length === 1 ? 'pedido' : 'pedidos'} esperando respuesta`}
        />
        <Indicador
          titulo="Valor del inventario"
          valor={compacto(d.valorStock)}
          nota={`${numero(d.stock)} prendas en bodega, a precio de venta`}
        />
        <Indicador
          titulo="Tallas agotadas"
          valor={numero(d.tallasAgotadas.length)}
          nota={d.tallasAgotadas.length ? 'revisa la lista abajo' : 'todas las tallas tienen unidades'}
          tono={d.tallasAgotadas.length ? 'text-[#B42318]' : 'text-[#1F8A4C]'}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta
          titulo={d.porMes ? 'Ingresos por mes' : 'Ingresos por día'}
          subtitulo="Pasa el puntero sobre una columna para ver el detalle"
          className="lg:col-span-2"
        >
          {d.pedidos ? (
            <>
              <Columnas datos={d.serie} formato={compacto} setTip={setTip} />
              <Tabla
                columnas={['Fecha', 'Ingresos', 'Pedidos']}
                filas={d.serie.map((x) => [x.etiqueta, formatPrice(x.valor), x.detalle])}
              />
            </>
          ) : (
            <Vacio>Todavía no hay ventas en este periodo. Aparecen al marcar pedidos como vendidos.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Pedidos recibidos" subtitulo={`${numero(d.recibidos)} en el periodo, según su estado actual`}>
          {d.recibidos ? (
            <>
              <div
                className="flex h-7 gap-0.5"
                role="img"
                aria-label={d.porEstado.map((e) => `${e.nombre}: ${e.valor}`).join(', ')}
              >
                {d.porEstado
                  .filter((e) => e.valor)
                  .map((e) => (
                    <div
                      key={e.id}
                      className="rounded flex items-center px-2 text-xs font-700 overflow-hidden"
                      style={{ flexGrow: e.valor, background: e.color, color: e.texto }}
                      {...conTip(setTip, {
                        titulo: e.nombre,
                        valor: numero(e.valor),
                        detalle: pct(e.valor / d.recibidos),
                      })}
                    >
                      {e.valor / d.recibidos >= 0.12 ? pct(e.valor / d.recibidos) : ''}
                    </div>
                  ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {d.porEstado.map((e) => (
                  <li key={e.id} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ background: e.color }} aria-hidden="true" />
                    <span className="flex-1">{e.nombre}</span>
                    <span className="font-600 tabular-nums">{numero(e.valor)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Vacio>No llegaron pedidos en este periodo.</Vacio>
          )}
        </Tarjeta>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta titulo="Prendas más vendidas" subtitulo="Unidades vendidas">
          {d.top.length ? (
            <>
              <Barras datos={d.top} formato={numero} setTip={setTip} />
              <Tabla
                columnas={['Prenda', 'Unidades', 'Ingresos']}
                filas={d.top.map((x) => [x.etiqueta, x.valor, x.detalle])}
              />
            </>
          ) : (
            <Vacio>Sin ventas en el periodo.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Ventas por talla" subtitulo="Unidades vendidas, de la talla 2 a la 8">
          {d.unidades ? (
            <>
              <Barras datos={d.tallas} formato={numero} setTip={setTip} />
              <Tabla columnas={['Talla', 'Unidades']} filas={d.tallas.map((x) => [x.etiqueta, x.valor])} />
            </>
          ) : (
            <Vacio>Sin ventas en el periodo.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Ingresos por público" subtitulo="Según para quién es la prenda">
          {d.generos.length ? (
            <>
              <Barras datos={d.generos} formato={compacto} setTip={setTip} />
              <Tabla
                columnas={['Público', 'Ingresos']}
                filas={d.generos.map((x) => [x.etiqueta, formatPrice(x.valor)])}
              />
            </>
          ) : (
            <Vacio>Sin ventas en el periodo.</Vacio>
          )}
        </Tarjeta>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Prendas sin ventas en el periodo" subtitulo="Candidatas a promoción o a revisar foto y precio">
          {d.sinMovimiento.length ? (
            <ul className="divide-y divide-[#F0E3EA] text-sm">
              {d.sinMovimiento.slice(0, 8).map((p) => (
                <li key={p.id} className="py-2 flex justify-between gap-3">
                  <span className="truncate">{p.nombre}</span>
                  <span className="text-[#7A6671] tabular-nums shrink-0">
                    {numero(p.tallas.reduce((a, t) => a + t.stock, 0))} und.
                  </span>
                </li>
              ))}
              {d.sinMovimiento.length > 8 && (
                <li className="py-2 text-[#7A6671]">y {d.sinMovimiento.length - 8} más</li>
              )}
            </ul>
          ) : (
            <Vacio>Todas las prendas visibles tuvieron ventas.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Tallas agotadas" subtitulo="Prendas visibles con una talla en 0 unidades">
          {d.tallasAgotadas.length ? (
            <ul className="divide-y divide-[#F0E3EA] text-sm">
              {d.tallasAgotadas.slice(0, 8).map((t) => (
                <li key={t} className="py-2">
                  {t}
                </li>
              ))}
              {d.tallasAgotadas.length > 8 && (
                <li className="py-2 text-[#7A6671]">y {d.tallasAgotadas.length - 8} más</li>
              )}
            </ul>
          ) : (
            <Vacio>No hay tallas agotadas.</Vacio>
          )}
        </Tarjeta>
      </div>
      <Tip tip={tip} />
    </section>
  )
}
