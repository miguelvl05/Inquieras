/*
 * BACKEND TEMPORAL (solo para desarrollo).
 *
 * Imita la rama feat/Backend (models.py, services.py, whatsapp.py, validators.py y seed.py)
 * y guarda todo en este navegador. Cuando existan los endpoints, se reemplaza en api/index.js.
 * `presentacion` (colores, ilustración, destacado) NO existe en el backend.
 */
import { crearSemilla, hoyISO } from './semilla.js'

const CLAVE = 'inquieras-mock-v1'
const SESION = 'inquieras-mock-sesion'
export const ADMIN_PRUEBA = { correo: 'admin@inquieras.test', password: 'Inquieras.2026' }
const IMAGEN_MAX_BYTES = 2 * 1024 * 1024
const copia = (x) => JSON.parse(JSON.stringify(x))

export class ErrorApi extends Error {
  constructor(mensaje, campos = {}) {
    super(mensaje)
    this.campos = campos
  }
}

// --- Almacenamiento ---------------------------------------------------------
let memoria = null
function leer() {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado) return JSON.parse(guardado)
  } catch {
    /* almacenamiento bloqueado o dañado: se usa la semilla */
  }
  if (!memoria) {
    memoria = crearSemilla()
    sembrarCarritos(memoria)
  }
  return copia(memoria)
}
function guardar(db) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(db))
  } catch (e) {
    if (e.name === 'QuotaExceededError')
      throw new ErrorApi('No hay espacio en este navegador para guardar. Usa menos fotos o más livianas.')
    memoria = copia(db)
  }
}
/** Como transaction.atomic(): si fn lanza un error no se guarda nada. */
async function transaccion(fn) {
  const db = leer()
  const resultado = fn(db)
  guardar(db)
  return copia(resultado ?? null)
}
const siguienteId = (lista) => lista.reduce((m, x) => Math.max(m, x.id), 0) + 1

// --- Reglas de Producto -----------------------------------------------------
export function ofertaVigente(p, hoy = hoyISO()) {
  if (p.precio_oferta == null || Number(p.precio_oferta) >= Number(p.precio)) return false
  if (p.fecha_inicio_oferta && hoy < p.fecha_inicio_oferta) return false
  return !(p.fecha_fin_oferta && hoy > p.fecha_fin_oferta)
}
export const precioVigente = (p) => Number(ofertaVigente(p) ? p.precio_oferta : p.precio)

function buscarTalla(db, id) {
  for (const producto of db.productos) {
    const pt = producto.inventario.find((x) => x.id === id)
    if (pt) return { producto, pt }
  }
  return null
}

// --- Carritos (services.py) -------------------------------------------------
function crearEn(db, items, nombre, telefono) {
  const cantidades = new Map()
  const colores = new Map()
  for (const { producto_talla_id, cantidad, color } of items || []) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) throw new ErrorApi('La cantidad debe ser mayor que 0.')
    cantidades.set(producto_talla_id, (cantidades.get(producto_talla_id) || 0) + cantidad)
    if (color) colores.set(producto_talla_id, [...(colores.get(producto_talla_id) || []), `${cantidad} ${color}`])
  }
  if (!cantidades.size) throw new ErrorApi('El carrito está vacío.')

  const faltantes = []
  const lineas = [...cantidades].map(([id, cantidad], i) => {
    const r = buscarTalla(db, id)
    if (!r || !r.producto.activo) throw new ErrorApi('Hay productos que ya no están disponibles. Revisa tu carrito.')
    if (r.pt.stock < cantidad) faltantes.push(textoFaltante(r, cantidad))
    return {
      id: i + 1,
      producto_talla_id: id,
      cantidad,
      precio_unitario: precioVigente(r.producto).toFixed(2),
      colores: colores.get(id) || [], // extensión temporal: el backend aún no guarda color
    }
  })
  if (faltantes.length) throw new ErrorApi('Stock insuficiente: ' + faltantes.join('; '))

  const carrito = {
    id: siguienteId(db.carritos),
    nombre_cliente: (nombre || '').trim() || null,
    telefono_cliente: (telefono || '').trim() || null,
    fecha_creacion: new Date().toISOString(),
    estado: 'pendiente',
    total: lineas.reduce((s, l) => s + Number(l.precio_unitario) * l.cantidad, 0).toFixed(2),
    fecha_gestion: null,
    usuario_gestion: null,
    items: lineas,
  }
  db.carritos.push(carrito)
  return carrito
}
const textoFaltante = ({ producto, pt }, cantidad) =>
  `${producto.nombre} (Ref. ${producto.referencia}) talla ${pt.talla}: pediste ${cantidad}, hay ${pt.stock}`

function sembrarCarritos(db) {
  const pt = (ref, talla) => db.productos.find((p) => p.referencia === ref).inventario.find((i) => i.talla === talla).id
  crearEn(
    db,
    [
      { producto_talla_id: pt('CJ-002', '4'), cantidad: 2 },
      { producto_talla_id: pt('PI-001', '3'), cantidad: 1 },
    ],
    'Laura Gómez',
    '3105550101',
  )
  crearEn(db, [
    { producto_talla_id: pt('VE-001', '5'), cantidad: 1 },
    { producto_talla_id: pt('CJ-003', '2'), cantidad: 1 },
    { producto_talla_id: pt('PI-002', '3'), cantidad: 2 },
  ])
}

const detallar = (db, carrito) => ({
  ...carrito,
  items: carrito.items.map((item) => {
    const { producto, pt } = buscarTalla(db, item.producto_talla_id)
    return { ...item, producto: producto.nombre, referencia: producto.referencia, talla: pt.talla, stock: pt.stock }
  }),
})

function pesos(valor) {
  const [entero, centavos] = Number(valor).toFixed(2).split('.')
  return '$' + entero.replace(/\B(?=(\d{3})+$)/g, '.') + (centavos === '00' ? '' : ',' + centavos)
}
/** Mismo formato que construir_mensaje_whatsapp (más la línea de color). */
function mensajeWhatsapp(db, carrito) {
  const lineas = [db.configuracion.mensaje_saludo, '', `*Pedido #${carrito.id}*`]
  if (carrito.nombre_cliente) lineas.push(`Cliente: ${carrito.nombre_cliente}`)
  if (carrito.telefono_cliente) lineas.push(`Teléfono: ${carrito.telefono_cliente}`)
  lineas.push('')
  detallar(db, carrito).items.forEach((i, n) => {
    lineas.push(`${n + 1}. ${i.producto}`, `   Ref: ${i.referencia} | Talla: ${i.talla}`)
    if (i.colores.length) lineas.push(`   Color: ${i.colores.join(', ')}`)
    lineas.push(
      `   Cantidad: ${i.cantidad} x ${pesos(i.precio_unitario)} = ${pesos(Number(i.precio_unitario) * i.cantidad)}`,
    )
  })
  lineas.push('', `*Total: ${pesos(carrito.total)}*`)
  return lineas.join('\n')
}

export const crearCarrito = ({ items, nombre_cliente, telefono_cliente }) =>
  transaccion((db) => {
    const carrito = crearEn(db, items, nombre_cliente, telefono_cliente)
    const texto = encodeURIComponent(mensajeWhatsapp(db, carrito))
    return { carrito, url_whatsapp: `https://wa.me/${db.configuracion.whatsapp_empresa}?text=${texto}` }
  })

// --- Sesión -----------------------------------------------------------------
export function sesionActual() {
  try {
    return JSON.parse(sessionStorage.getItem(SESION))
  } catch {
    return null
  }
}
export async function login(correo, password) {
  if (correo.trim().toLowerCase() !== ADMIN_PRUEBA.correo || password !== ADMIN_PRUEBA.password)
    throw new ErrorApi('El correo o la contraseña no coinciden.')
  const usuario = { id: 1, nombre: 'Administrador de prueba', correo: ADMIN_PRUEBA.correo }
  sessionStorage.setItem(SESION, JSON.stringify(usuario))
  return usuario
}
export async function logout() {
  sessionStorage.removeItem(SESION)
}
function exigirAdmin() {
  const usuario = sesionActual()
  if (!usuario) throw new ErrorApi('Tu sesión terminó. Inicia sesión de nuevo.')
  return usuario
}
const transaccionAdmin = (fn) =>
  transaccion((db) => {
    const usuario = exigirAdmin()
    return fn(db, usuario)
  })

// --- Gestión de carritos ----------------------------------------------------
export const listarCarritos = async () => {
  exigirAdmin()
  const db = leer()
  return db.carritos.map((c) => detallar(db, c)).sort((a, b) => b.id - a.id)
}
function gestionar(id, esperado, nuevo, moverStock) {
  return transaccionAdmin((db, usuario) => {
    const carrito = db.carritos.find((c) => c.id === id)
    if (!carrito) throw new ErrorApi('El pedido no existe.')
    if (carrito.estado !== esperado)
      throw new ErrorApi(`El pedido #${id} está ${carrito.estado}; solo se puede gestionar si está ${esperado}.`)
    const filas = carrito.items.map((i) => ({ i, r: buscarTalla(db, i.producto_talla_id) }))
    if (moverStock < 0) {
      const faltan = filas.filter(({ i, r }) => r.pt.stock < i.cantidad).map(({ i, r }) => textoFaltante(r, i.cantidad))
      if (faltan.length) throw new ErrorApi('Stock insuficiente: ' + faltan.join('; '))
    }
    for (const { i, r } of filas) r.pt.stock += moverStock * i.cantidad
    Object.assign(carrito, { estado: nuevo, fecha_gestion: new Date().toISOString(), usuario_gestion: usuario.nombre })
    return carrito
  })
}
export const marcarVendido = (id) => gestionar(id, 'pendiente', 'vendido', -1)
export const marcarDescartado = (id) => gestionar(id, 'pendiente', 'descartado', 0)
export const revertirVenta = (id) => gestionar(id, 'vendido', 'descartado', 1)

// --- Productos --------------------------------------------------------------
export const listarProductos = async () => leer().productos
export const listarCategorias = async () => leer().categorias

function validarImagen(img) {
  if (img.url?.startsWith('data:image/svg+xml')) return // ilustración de prueba
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img.url)) throw new ErrorApi('Solo fotos JPG, PNG o WEBP.')
  if ((img.url.split(',')[1].length * 3) / 4 > IMAGEN_MAX_BYTES)
    throw new ErrorApi('Cada foto puede pesar máximo 2 MB.')
}

/** Valida igual que los CHECK y UNIQUE de models.py. */
export function validarProducto(p, otros = []) {
  const e = {}
  if (!p.nombre.trim()) e.nombre = 'Escribe el nombre de la prenda.'
  if (!p.referencia.trim()) e.referencia = 'Escribe la referencia.'
  else if (otros.some((o) => o.id !== p.id && o.referencia.toLowerCase() === p.referencia.trim().toLowerCase()))
    e.referencia = 'Ya existe una prenda con esa referencia.'
  if (!p.categoria) e.categoria = 'Elige una categoría.'
  if (!(Number(p.precio) > 0)) e.precio = 'El precio debe ser mayor que cero.'
  if (p.precio_oferta !== null && !(Number(p.precio_oferta) > 0)) e.precio_oferta = 'Debe ser mayor que cero.'
  else if (p.precio_oferta !== null && Number(p.precio_oferta) >= Number(p.precio))
    e.precio_oferta = 'Debe ser menor que el precio normal.'
  if (p.fecha_inicio_oferta && p.fecha_fin_oferta && p.fecha_inicio_oferta > p.fecha_fin_oferta)
    e.fechas = 'La fecha inicial no puede ser posterior a la final.'
  const edades = [p.edad_min_meses, p.edad_max_meses]
  if (edades.some((x) => !Number.isInteger(x) || x < 0) || edades[0] > edades[1])
    e.edad = 'La edad mínima no puede ser mayor que la máxima.'
  if (!p.inventario.length) e.inventario = 'Elige al menos una talla.'
  else if (p.inventario.some((i) => !Number.isInteger(i.stock) || i.stock < 0))
    e.inventario = 'Las unidades deben ser números enteros desde 0.'
  if (p.presentacion.colores.some((c) => !c.name.trim())) e.colores = 'Cada color necesita un nombre.'
  return e
}

export const guardarProducto = (p) =>
  transaccionAdmin((db) => {
    const campos = validarProducto(p, db.productos)
    if (Object.keys(campos).length) throw new ErrorApi('Revisa los campos marcados.', campos)
    p.imagenes.forEach(validarImagen)
    const anterior = db.productos.find((x) => x.id === p.id)
    const enCarritos = new Set(db.carritos.flatMap((c) => c.items.map((i) => i.producto_talla_id)))
    const quitada = anterior?.inventario.find(
      (i) => !p.inventario.some((n) => n.talla === i.talla) && enCarritos.has(i.id),
    )
    if (quitada)
      throw new ErrorApi(`La talla ${quitada.talla} aparece en pedidos y no se puede quitar. Déjala con 0 unidades.`)
    let nuevoId = siguienteId(db.productos.flatMap((x) => x.inventario))
    const ahora = new Date().toISOString()
    const producto = {
      ...copia(p),
      id: anterior?.id ?? siguienteId(db.productos),
      nombre: p.nombre.trim(),
      referencia: p.referencia.trim(),
      precio: Number(p.precio).toFixed(2),
      precio_oferta: p.precio_oferta === null ? null : Number(p.precio_oferta).toFixed(2),
      fecha_creacion: anterior?.fecha_creacion ?? ahora,
      fecha_actualizacion: ahora,
      inventario: p.inventario.map((n) => ({
        id: anterior?.inventario.find((i) => i.talla === n.talla)?.id ?? nuevoId++,
        talla: n.talla,
        stock: n.stock,
      })),
      imagenes: p.imagenes.map((img, i) => ({ url: img.url, orden: i, es_principal: i === 0 })),
    }
    if (anterior) db.productos[db.productos.indexOf(anterior)] = producto
    else db.productos.unshift(producto)
    return producto
  })

export const eliminarProducto = (id) =>
  transaccionAdmin((db) => {
    const p = db.productos.find((x) => x.id === id)
    const ids = new Set(p?.inventario.map((i) => i.id))
    if (db.carritos.some((c) => c.items.some((i) => ids.has(i.producto_talla_id))))
      throw new ErrorApi('Esta prenda aparece en pedidos y no se puede borrar. Ocúltala de la tienda.')
    db.productos = db.productos.filter((x) => x.id !== id)
  })

// --- Configuración ----------------------------------------------------------
export const obtenerConfiguracion = async () => leer().configuracion
export const guardarConfiguracion = (datos) =>
  transaccionAdmin((db) => {
    const numero = datos.whatsapp_empresa.replace(/\D/g, '')
    if (numero.length < 10)
      throw new ErrorApi('Escribe el número de WhatsApp con indicativo, por ejemplo 573001234567.')
    db.configuracion = { whatsapp_empresa: numero, mensaje_saludo: datos.mensaje_saludo.trim() }
    return db.configuracion
  })

export async function reiniciar() {
  exigirAdmin()
  memoria = null
  localStorage.removeItem(CLAVE)
}
