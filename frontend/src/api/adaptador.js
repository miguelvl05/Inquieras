// Convierte un producto de la API en lo que pintan las pantallas de la tienda.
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

export const unidades = (p) => p.tallas.reduce((s, t) => s + t.stock, 0)
export const estadoDe = (p) =>
  !p.disponible ? 'agotado' : unidades(p) <= POCAS_UNIDADES ? 'pocas-unidades' : 'disponible'

/** La portada primero y el resto en su orden. */
export const imagenesDe = (p) =>
  [...p.imagenes].sort((a, b) => b.es_principal - a.es_principal || a.orden - b.orden).map((i) => i.url)

const rangoEdad = (min, max) => (min % 12 || max % 12 ? `${min}-${max} meses` : `${min / 12}-${max / 12} años`)

export function aVista(p) {
  const conStock = p.tallas.filter((t) => t.stock > 0)
  return {
    id: p.id,
    ref: p.referencia,
    name: p.nombre,
    category: p.categoria,
    gender: GENERO[p.genero],
    uso: USOS[p.uso] || p.uso,
    price: Number(p.precio_vigente),
    originalPrice: p.en_oferta ? Number(p.precio) : undefined,
    sizes: (conStock.length ? conStock : p.tallas).map((t) => t.talla),
    allSizes: p.tallas.map((t) => t.talla),
    stock: Object.fromEntries(p.tallas.map((t) => [t.talla, t.stock])),
    tallaIds: Object.fromEntries(p.tallas.map((t) => [t.talla, t.producto_talla_id])),
    ageRange: rangoEdad(p.edad_min_meses, p.edad_max_meses),
    status: estadoDe(p),
    images: imagenesDe(p),
    description: p.descripcion,
    isNew: Date.now() - Date.parse(p.fecha_creacion) < DIAS_NUEVO * 864e5,
    isOnSale: p.en_oferta,
  }
}
