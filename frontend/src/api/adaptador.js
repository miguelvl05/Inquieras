// Convierte un Producto del backend en lo que pintan las pantallas de la tienda.
import { artImages } from '../art.js'
import { ofertaVigente, precioVigente } from './index.js'

const GENERO = { nina: 'niña', nino: 'niño', unisex: 'unisex' }
export const USOS = {
  diario: 'Diario',
  fiesta: 'Fiesta',
  pijama: 'Pijama',
  deportivo: 'Deportivo',
  escolar: 'Escolar',
  otro: 'Otro',
}
const POCAS_UNIDADES = 5
const DIAS_NUEVO = 30

export function estadoDe(producto) {
  const unidades = producto.inventario.reduce((s, i) => s + i.stock, 0)
  return unidades === 0 ? 'agotado' : unidades <= POCAS_UNIDADES ? 'pocas-unidades' : 'disponible'
}

const cacheArte = new Map()
export function imagenesDe(producto) {
  if (producto.imagenes.length) return producto.imagenes.map((i) => i.url)
  const { art, colores } = producto.presentacion
  if (!art || !colores[0]) return []
  const clave = JSON.stringify([art, colores[0]])
  if (!cacheArte.has(clave)) cacheArte.set(clave, artImages(art, colores[0].hex, colores[0].name))
  return cacheArte.get(clave)
}

function rangoEdad(min, max) {
  return min % 12 || max % 12 ? `${min}-${max} meses` : `${min / 12}-${max / 12} años`
}

export function aVista(p) {
  const oferta = ofertaVigente(p)
  const conStock = p.inventario.filter((i) => i.stock > 0)
  return {
    id: p.id,
    ref: p.referencia,
    name: p.nombre,
    category: p.categoria,
    gender: GENERO[p.genero],
    uso: USOS[p.uso],
    price: precioVigente(p),
    originalPrice: oferta ? Number(p.precio) : undefined,
    sizes: (conStock.length ? conStock : p.inventario).map((i) => i.talla),
    stock: Object.fromEntries(p.inventario.map((i) => [i.talla, i.stock])),
    tallaIds: Object.fromEntries(p.inventario.map((i) => [i.talla, i.id])),
    ageRange: rangoEdad(p.edad_min_meses, p.edad_max_meses),
    colors: p.presentacion.colores.length ? p.presentacion.colores : [{ name: 'Único', hex: '#F4E3EE' }],
    art: p.presentacion.art,
    status: estadoDe(p),
    images: imagenesDe(p),
    description: p.descripcion,
    isNew: Date.now() - Date.parse(p.fecha_creacion) < DIAS_NUEVO * 864e5,
    isBestSeller: p.presentacion.destacado,
    isOnSale: oferta,
  }
}
