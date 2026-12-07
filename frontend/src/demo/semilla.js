// Datos temporales: las 16 prendas del diseño + los 10 productos de seed.py (feat/Backend).
import { PRENDAS_DISENO, ART } from './prendas.js'
import { artImages } from './ilustraciones.js'

export function hoyISO(dias = 0) {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// [referencia, nombre, categoría, género, uso, edad_min, edad_max, precio, oferta, días, stock, color, ilustración]
const SEED = [
  ['CJ-001', 'Conjunto deportivo azul', 'Conjuntos', 'nino', 'deportivo', 24, 72, 89900, null, null,
    { 2: 3, 3: 5, 4: 4, 5: 2, 6: 0 }, ['Azul', '#4A86C5'], ['set-sailor', 'jersey']],
  ['CJ-002', 'Conjunto jean y camiseta', 'Conjuntos', 'nino', 'diario', 36, 96, 109900, 89900, [-3, 10],
    { 3: 2, 4: 6, 5: 6, 6: 3, 7: 1 }, ['Azul jean', '#5A82B0'], ['set-sailor', 'denim']],
  ['CJ-003', 'Conjunto leggins flores', 'Conjuntos', 'nina', 'diario', 24, 60, 74900, 59900, null,
    { 2: 4, 3: 4, 4: 2 }, ['Rosa', '#F3A9C2'], ['set-tee-leggings', 'floral']],
  ['CJ-004', 'Sudadera unisex gris', 'Conjuntos', 'unisex', 'deportivo', 48, 108, 79900, null, null,
    { 4: 5, 5: 5, 6: 5, 7: 4, 8: 2 }, ['Gris', '#A9A7AE'], ['jogger', 'fleece']],
  ['VE-001', 'Vestido de fiesta tul rosa', 'Vestidos', 'nina', 'fiesta', 24, 84, 149900, 119900, [-1, 15],
    { 2: 1, 3: 2, 4: 3, 5: 2, 6: 1, 7: 1 }, ['Rosa', '#F3A9C2'], ['party-dress', 'satin']],
  ['VE-002', 'Vestido casual rayas', 'Vestidos', 'nina', 'diario', 36, 96, 69900, null, null,
    { 3: 3, 4: 3, 5: 3, 6: 3 }, ['Azul-Blanco', '#A8C8E8'], ['dress', 'stripes']],
  ['VE-003', 'Enterizo de jean', 'Vestidos', 'nina', 'diario', 48, 108, 99900, 79900, [-30, -5],
    { 5: 2, 6: 2, 7: 2, 8: 2 }, ['Azul jean', '#5A82B0'], ['dress', 'denim']],
  ['PI-001', 'Pijama dinosaurios', 'Conjuntos', 'nino', 'pijama', 24, 72, 59900, null, null,
    { 2: 6, 3: 6, 4: 6, 5: 4, 6: 2 }, ['Verde', '#8CC3A0'], ['set-tee-leggings', 'jersey']],
  ['PI-002', 'Pijama unicornios', 'Conjuntos', 'nina', 'pijama', 24, 72, 59900, 49900, [5, 20],
    { 2: 5, 3: 5, 4: 5, 5: 3 }, ['Lila', '#C7B3F0'], ['set-tee-leggings', 'watercolor']],
  ['PI-003', 'Pijama térmica estrellas', 'Conjuntos', 'unisex', 'pijama', 36, 108, 64900, null, null,
    { 3: 0, 4: 0, 5: 0 }, ['Azul noche', '#3A4A78'], ['set-tee-leggings', 'fleece']],
]
const USOS = { p008: 'fiesta', p011: 'escolar', p012: 'deportivo', p014: 'fiesta', p003: 'fiesta' }

export function crearSemilla() {
  let idProducto = 1
  let idTalla = 1
  let idImagen = 1
  const armar = (p, stock, color, art, creadoHace) => ({
    id: idProducto++,
    ...p,
    precio: p.precio.toFixed(2),
    precio_oferta: p.precio_oferta == null ? null : p.precio_oferta.toFixed(2),
    activo: true,
    fecha_creacion: `${hoyISO(-creadoHace)}T12:00:00.000Z`,
    fecha_actualizacion: `${hoyISO(-creadoHace)}T12:00:00.000Z`,
    tallas: stock.map(([talla, n]) => ({ producto_talla_id: idTalla++, talla, stock: n })),
    imagenes: artImages(art, color.hex, color.name).map((url, orden) => ({
      id: idImagen++,
      url,
      orden,
      es_principal: orden === 0,
    })),
  })

  const diseno = PRENDAS_DISENO.map((p) => {
    const [min, max] = p.ageRange.match(/\d+/g).map(Number)
    const unidades = (i) => (p.status === 'agotado' ? 0 : p.status === 'disponible' ? 3 + (i % 4) : i < 5 ? 1 : 0)
    return armar(
      {
        nombre: p.name,
        referencia: p.ref,
        categoria: p.category,
        genero: p.gender.replace('ñ', 'n'),
        uso: USOS[p.id] || 'diario',
        edad_min_meses: min * 12,
        edad_max_meses: max * 12,
        descripcion: p.description,
        precio: p.originalPrice || p.price,
        precio_oferta: p.originalPrice ? p.price : null,
        fecha_inicio_oferta: null,
        fecha_fin_oferta: null,
      },
      p.sizes.map((t, i) => [t, unidades(i)]),
      p.colors[0],
      ART[p.id],
      p.isNew ? 5 : 90,
    )
  })

  const seed = SEED.map(([ref, nombre, categoria, genero, uso, min, max, precio, oferta, dias, stock, color, art]) =>
    armar(
      {
        nombre,
        referencia: ref,
        categoria,
        genero,
        uso,
        edad_min_meses: min,
        edad_max_meses: max,
        descripcion: `${nombre}. Producto de prueba.`,
        precio,
        precio_oferta: oferta,
        fecha_inicio_oferta: dias ? hoyISO(dias[0]) : null,
        fecha_fin_oferta: dias ? hoyISO(dias[1]) : null,
      },
      Object.entries(stock),
      { name: color[0], hex: color[1] },
      { kind: art[0], pattern: art[1] },
      60,
    ),
  )

  // como la API: del más reciente al más antiguo
  const productos = [...diseno, ...seed].sort((a, b) => b.fecha_creacion.localeCompare(a.fecha_creacion))
  return { productos, carritos: [] }
}
