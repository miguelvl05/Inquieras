/*
 * Servidor de demostración (npm run dev:demo). Responde como la API del backend, pero guarda
 * los datos en este navegador. No se incluye en la versión de producción.
 */
import { crearSemilla, hoyISO } from './semilla.js'

const CLAVE = 'inquieras-demo-v4'
const TOKEN = 'token-demo'
const ADMIN = { id: 1, nombre: 'Administrador de prueba', correo: 'admin@inquieras.test' }
const CLAVE_ADMIN = 'Inquieras.2026'
const CATEGORIAS = ['Blusas', 'Camisas', 'Camisetas', 'Conjuntos', 'Faldas', 'Pantalones', 'Shorts', 'Vestidos']
const TALLAS = ['2', '3', '4', '5', '6', '7', '8']
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const REQUERIDOS = ['nombre', 'referencia', 'categoria', 'genero', 'uso', 'edad_min_meses', 'edad_max_meses', 'precio']

class Http extends Error {
  constructor(status, data) {
    super()
    this.status = status
    this.data = typeof data === 'string' ? { detail: data } : data
  }
}
function lanzar404() {
  throw new Http(404, 'No encontrado.')
}

let memoria = null
function leer() {
  const texto = localStorage.getItem(CLAVE)
  return texto ? JSON.parse(texto) : structuredClone((memoria ??= crearSemilla()))
}
const siguiente = (lista) => lista.reduce((m, x) => Math.max(m, x.id), 0) + 1

function enOferta(p) {
  const hoy = hoyISO()
  return (
    p.precio_oferta != null &&
    Number(p.precio_oferta) < Number(p.precio) &&
    !(p.fecha_inicio_oferta && hoy < p.fecha_inicio_oferta) &&
    !(p.fecha_fin_oferta && hoy > p.fecha_fin_oferta)
  )
}
const verProducto = (p) => ({
  ...p,
  en_oferta: enOferta(p),
  precio_vigente: enOferta(p) ? p.precio_oferta : p.precio,
  disponible: p.tallas.some((t) => t.stock > 0),
})
function buscarTalla(db, id) {
  for (const producto of db.productos) {
    const pt = producto.tallas.find((t) => t.producto_talla_id === id)
    if (pt) return { producto, pt }
  }
  return null
}
const verCarrito = (db, c) => ({
  ...c,
  items: c.items.map((i) => {
    const { producto, pt } = buscarTalla(db, i.producto_talla_id)
    return {
      ...i,
      producto: producto.nombre,
      referencia: producto.referencia,
      talla: pt.talla,
      subtotal: (Number(i.precio_unitario) * i.cantidad).toFixed(2),
      stock_actual: pt.stock,
    }
  }),
})
function paginar(lista, q) {
  const tam = Math.min(Number(q.get('page_size')) || 24, 100)
  const page = Number(q.get('page')) || 1
  if (page > 1 && (page - 1) * tam >= lista.length) throw new Http(404, 'Página inválida.')
  return {
    count: lista.length,
    next: page * tam < lista.length ? `?page=${page + 1}` : null,
    previous: page > 1 ? `?page=${page - 1}` : null,
    results: lista.slice((page - 1) * tam, page * tam),
  }
}
function exigirStock(db, items) {
  const faltantes = items.flatMap(({ producto_talla_id, cantidad }) => {
    const { producto, pt } = buscarTalla(db, producto_talla_id)
    if (pt.stock >= cantidad) return []
    return [
      {
        producto_talla_id,
        producto: producto.nombre,
        referencia: producto.referencia,
        talla: pt.talla,
        solicitado: cantidad,
        disponible: pt.stock,
      },
    ]
  })
  if (!faltantes.length) return
  const detalle = faltantes.map(
    (f) => `${f.producto} (Ref. ${f.referencia}) talla ${f.talla}: pediste ${f.solicitado}, hay ${f.disponible}`,
  )
  throw new Http(409, { detail: `Stock insuficiente: ${detalle.join('; ')}`, faltantes })
}

function crearCarrito(db, datos) {
  if (!datos.items?.length) throw new Http(400, { items: { non_field_errors: ['Esta lista no puede estar vacía.'] } })
  if (datos.items.some((i) => !buscarTalla(db, i.producto_talla_id)?.producto.activo))
    throw new Http(400, 'Hay productos que ya no están disponibles.')
  exigirStock(db, datos.items)
  const items = datos.items.map(({ producto_talla_id, cantidad }) => ({
    producto_talla_id,
    cantidad,
    precio_unitario: verProducto(buscarTalla(db, producto_talla_id).producto).precio_vigente,
  }))
  const c = {
    id: siguiente(db.carritos),
    estado: 'pendiente',
    nombre_cliente: datos.nombre_cliente || null,
    telefono_cliente: datos.telefono_cliente || null,
    total: items.reduce((s, i) => s + Number(i.precio_unitario) * i.cantidad, 0).toFixed(2),
    fecha_creacion: new Date().toISOString(),
    fecha_gestion: null,
    gestionado_por: null,
    items,
  }
  db.carritos.push(c)
  const lineas = verCarrito(db, c).items.map((i) => `${i.cantidad} x ${i.producto} (${i.referencia}), talla ${i.talla}`)
  const texto = [`Hola, quiero hacer este pedido:`, `*Pedido #${c.id}*`, ...lineas, `*Total: $${c.total}*`].join('\n')
  return {
    id: c.id,
    estado: c.estado,
    total: c.total,
    whatsapp_url: `https://wa.me/573213212981?text=${encodeURIComponent(texto)}`,
  }
}

async function leerDatos(datos) {
  if (!(datos instanceof FormData)) return { ...datos, imagenes: [] }
  const d = Object.fromEntries([...datos].filter(([k]) => k !== 'imagenes'))
  if (d.tallas) d.tallas = JSON.parse(d.tallas)
  if ('activo' in d) d.activo = d.activo === 'true'
  for (const k of ['precio_oferta', 'fecha_inicio_oferta', 'fecha_fin_oferta']) if (d[k] === '') d[k] = null
  d.imagenes = await Promise.all(
    datos.getAll('imagenes').map(async (f) => {
      if (!TIPOS.includes(f.type))
        throw new Http(400, { imagenes: [`${f.name}: Formato no permitido. Solo JPG, PNG o WEBP.`] })
      if (f.size > 2 * 1024 * 1024) throw new Http(400, { imagenes: [`${f.name}: pesa más de 2 MB.`] })
      let binario = ''
      for (const b of new Uint8Array(await f.arrayBuffer())) binario += String.fromCharCode(b)
      return `data:${f.type};base64,${btoa(binario)}`
    }),
  )
  return d
}

function guardarProducto(db, { imagenes, tallas = [], principal = 0, ...campos }, anterior) {
  const p = {
    descripcion: '',
    precio_oferta: null,
    fecha_inicio_oferta: null,
    fecha_fin_oferta: null,
    activo: true,
    tallas: [],
    imagenes: [],
    ...structuredClone(anterior || {}),
    ...campos,
  }
  const e = {}
  for (const k of REQUERIDOS) if (p[k] == null || String(p[k]).trim() === '') e[k] = ['Este campo es requerido.']
  if (db.productos.some((o) => o.id !== p.id && o.referencia.toLowerCase() === String(p.referencia).toLowerCase()))
    e.referencia = ['Ya existe un/a producto con este/a referencia.']
  if (p.categoria && !CATEGORIAS.includes(p.categoria)) e.categoria = [`Objeto con nombre=${p.categoria} no existe.`]
  if (!(Number(p.precio) > 0)) e.precio ??= ['Debe ser mayor que 0.']
  if (p.precio_oferta != null && !(Number(p.precio_oferta) > 0 && Number(p.precio_oferta) < Number(p.precio)))
    e.precio_oferta = ['Debe ser mayor que 0 y menor que el precio.']
  if (Number(p.edad_min_meses) > Number(p.edad_max_meses)) e.edad_min_meses = ['No puede ser mayor que la máxima.']
  if (p.fecha_inicio_oferta && p.fecha_fin_oferta && p.fecha_inicio_oferta > p.fecha_fin_oferta)
    e.fecha_fin_oferta = ['No puede ser anterior a la fecha inicial.']
  if (!anterior && !tallas.length) e.tallas = ['Este campo es requerido.']
  tallas.forEach((t, i) => {
    if (!TALLAS.includes(t.talla)) e.tallas = { [i]: { talla: [`Objeto con nombre=${t.talla} no existe.`] } }
    else if (!Number.isInteger(t.stock) || t.stock < 0 || t.stock > 100000)
      e.tallas = { [i]: { stock: ['Stock inválido.'] } }
  })
  if (!anterior && !imagenes.length) e.imagenes = ['Este campo es requerido.']
  if (p.imagenes.length + imagenes.length > 8) e.imagenes = ['Máximo 8 imágenes.']
  if (Object.keys(e).length) throw new Http(400, e)

  let idTalla = Math.max(0, ...db.productos.flatMap((x) => x.tallas.map((t) => t.producto_talla_id))) + 1
  for (const { talla, stock } of tallas) {
    const t = p.tallas.find((x) => x.talla === talla)
    if (t) t.stock = stock
    else p.tallas.push({ producto_talla_id: idTalla++, talla, stock })
  }
  p.tallas.sort((a, b) => a.talla - b.talla)
  let idImagen = siguiente(db.productos.flatMap((x) => x.imagenes))
  imagenes.forEach((url, i) =>
    p.imagenes.push({
      id: idImagen++,
      url,
      orden: p.imagenes.length,
      es_principal: !anterior && i === Number(principal),
    }),
  )
  const ahora = new Date().toISOString()
  Object.assign(p, {
    id: p.id ?? siguiente(db.productos),
    precio: Number(p.precio).toFixed(2),
    precio_oferta: p.precio_oferta == null ? null : Number(p.precio_oferta).toFixed(2),
    edad_min_meses: Number(p.edad_min_meses),
    edad_max_meses: Number(p.edad_max_meses),
    fecha_creacion: p.fecha_creacion ?? ahora,
    fecha_actualizacion: ahora,
  })
  if (anterior) db.productos[db.productos.indexOf(anterior)] = p
  else db.productos.unshift(p)
  return verProducto(p)
}

/** Devuelve el cuerpo, o [estado, cuerpo] si no es 200. */
async function atender(db, ruta, metodo, datos, token) {
  if (token && token !== TOKEN) throw new Http(401, 'Token inválido o expirado.')
  const { pathname, searchParams: q } = new URL(ruta, 'http://demo/')
  const [recurso, id, accion] = pathname.split('/').filter(Boolean)
  const clave = [metodo, recurso, id && (recurso === 'auth' ? id : ':id'), accion].filter(Boolean).join(' ')
  const publicas = [
    'POST auth login',
    'GET categorias',
    'GET tallas',
    'GET productos',
    'GET productos :id',
    'POST carritos',
  ]
  if (!token && !publicas.includes(clave)) throw new Http(401, 'Las credenciales de autenticación no se proveyeron.')
  const uno = (lista) => lista.find((x) => x.id === Number(id)) || lanzar404()
  const visibles = db.productos.filter((p) => token || p.activo)

  switch (clave) {
    case 'POST auth login':
      if (datos.correo.trim().toLowerCase() !== ADMIN.correo || datos.password !== CLAVE_ADMIN)
        throw new Http(401, 'Correo o contraseña incorrectos.')
      return { token: TOKEN, usuario: ADMIN }
    case 'GET auth sesion':
      return { usuario: ADMIN }
    case 'GET categorias':
      return CATEGORIAS.map((nombre, i) => ({ id: i + 1, nombre }))
    case 'GET tallas':
      return TALLAS.map((nombre, i) => ({ id: i + 1, nombre, orden: i + 1 }))
    case 'GET productos':
      return paginar(visibles.map(verProducto), q)
    case 'GET productos :id':
      return verProducto(uno(visibles))
    case 'POST productos':
      return [201, guardarProducto(db, await leerDatos(datos))]
    case 'PATCH productos :id':
      return guardarProducto(db, await leerDatos(datos), uno(db.productos))
    case 'DELETE productos :id': {
      const p = uno(db.productos)
      const ids = p.tallas.map((t) => t.producto_talla_id)
      if (db.carritos.some((c) => c.items.some((i) => ids.includes(i.producto_talla_id))))
        throw new Http(409, 'El producto aparece en carritos y no se puede eliminar.')
      db.productos = db.productos.filter((x) => x !== p)
      return [204, null]
    }
    case 'POST imagenes :id principal':
    case 'DELETE imagenes :id': {
      const p = db.productos.find((x) => x.imagenes.some((i) => i.id === Number(id))) || lanzar404()
      if (accion) {
        for (const i of p.imagenes) i.es_principal = i.id === Number(id)
        return { id: Number(id), es_principal: true }
      }
      p.imagenes = p.imagenes.filter((i) => i.id !== Number(id))
      if (p.imagenes.length && !p.imagenes.some((i) => i.es_principal)) p.imagenes[0].es_principal = true
      return [204, null]
    }
    case 'POST carritos':
      return [201, crearCarrito(db, datos)]
    case 'GET carritos': {
      const estado = q.get('estado')
      const lista = db.carritos.filter((c) => !estado || c.estado === estado).map((c) => verCarrito(db, c))
      return paginar(lista.reverse(), q)
    }
    case 'GET carritos :id':
      return verCarrito(db, uno(db.carritos))
    case 'POST carritos :id vender':
    case 'POST carritos :id descartar':
    case 'POST carritos :id revertir': {
      const c = uno(db.carritos)
      const esperado = accion === 'revertir' ? 'vendido' : 'pendiente'
      if (c.estado !== esperado) throw new Http(409, `El carrito #${c.id} está ${c.estado}.`)
      if (accion === 'vender') exigirStock(db, c.items)
      const signo = { vender: -1, descartar: 0, revertir: 1 }[accion]
      for (const i of c.items) buscarTalla(db, i.producto_talla_id).pt.stock += signo * i.cantidad
      c.estado = accion === 'vender' ? 'vendido' : 'descartado'
      c.fecha_gestion = new Date().toISOString()
      c.gestionado_por = ADMIN.nombre
      return verCarrito(db, c)
    }
    default:
      return lanzar404()
  }
}

/** Responde { status, data }. Si hay error no se guarda nada. */
export async function responder(ruta, metodo, datos, token) {
  const db = leer()
  try {
    const r = await atender(db, ruta, metodo, datos, token)
    if (metodo !== 'GET') {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(db))
      } catch {
        throw new Http(400, 'No hay espacio en este navegador para guardar más datos de la demo.')
      }
    }
    const [status, data] = Array.isArray(r) && typeof r[0] === 'number' ? r : [200, r]
    return { status, data: structuredClone(data) }
  } catch (e) {
    if (e instanceof Http) return { status: e.status, data: e.data }
    throw e
  }
}
