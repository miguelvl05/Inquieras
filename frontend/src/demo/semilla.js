/*
 * Prendas de la demo con las fotos reales del catálogo.
 * Referencias, precios, tallas y unidades son de EJEMPLO: el catálogo no los trae.
 */
export function hoyISO(dias = 0) {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// foto = página del catálogo. Van de la más reciente a la más antigua, como en la API.
const PRENDAS = [
  {
    foto: '07',
    nombre: 'Conjunto Miracles',
    genero: 'nina',
    precio: 79900,
    descripcion: 'Camiseta blanca con estampado de niña y sombrilla, y short de flores lilas con boleros y cordón.',
  },
  {
    foto: '11',
    nombre: 'Conjunto Safari naranja',
    genero: 'nino',
    precio: 84900,
    descripcion: 'Camiseta naranja con franja y bolsillo estampados, y jogger de animales de la selva.',
  },
  {
    foto: '09',
    nombre: 'Conjunto Cutie',
    genero: 'nina',
    precio: 89900,
    oferta: 74900,
    descripcion: 'Blusa corta con boleros en las mangas y estampado de flores, short cargo y bolsito a juego.',
  },
  {
    foto: '01',
    nombre: 'Conjunto Dinosaurios azul',
    genero: 'nino',
    precio: 74900,
    descripcion: 'Camiseta azul con estampado de dinosaurios, cuello amarillo y bermuda cargo gris.',
  },
  {
    foto: '10',
    nombre: 'Conjunto Safari verde',
    genero: 'nino',
    precio: 84900,
    descripcion: 'Camiseta verde con franja y bolsillo estampados, y jogger de animales con cordón amarillo.',
  },
  {
    foto: '04',
    nombre: 'Conjunto Roaaar',
    genero: 'nino',
    precio: 74900,
    oferta: 64900,
    descripcion: 'Camiseta aguamarina con dinosaurios y bolsillo, y bermuda cargo gris.',
  },
  {
    foto: '02',
    nombre: 'Conjunto Transportes',
    genero: 'nino',
    precio: 74900,
    descripcion: 'Camiseta beige con carros, aviones y barcos, cuello rojo y bermuda cargo roja.',
  },
  {
    foto: '06',
    nombre: 'Conjunto Safari azul',
    genero: 'nino',
    precio: 84900,
    descripcion: 'Camiseta azul oscuro con franja y bolsillo estampados, y jogger de animales de la selva.',
  },
  {
    foto: '03',
    nombre: 'Conjunto Limited Range verde',
    genero: 'nino',
    precio: 79900,
    descripcion: 'Camiseta blanca con estampado Limited Range y bermuda cargo verde militar.',
  },
  {
    foto: '05',
    nombre: 'Conjunto Limited Range terracota',
    genero: 'nino',
    precio: 79900,
    descripcion: 'Camiseta blanca con estampado Limited Range y bermuda cargo terracota con cordón.',
  },
  {
    foto: '08',
    nombre: 'Conjunto Limited Range azul',
    genero: 'nino',
    precio: 79900,
    descripcion: 'Camiseta blanca con estampado Limited Range y bermuda cargo azul oscuro.',
  },
]
const TALLAS = ['2', '3', '4', '5', '6', '7', '8']

export function crearSemilla() {
  const productos = PRENDAS.map((p, i) => {
    const fecha = `${hoyISO(-5 - i * 6)}T12:00:00.000Z`
    // ruta del servidor de desarrollo, sin importarlas: así no entran en la versión de producción
    const urls = ['', '-detalle'].map((tipo) => `/src/demo/fotos/prenda-${p.foto}${tipo}.webp`)
    return {
      id: i + 1,
      nombre: p.nombre,
      referencia: `DEMO-${p.foto}`,
      categoria: 'Conjuntos',
      genero: p.genero,
      uso: 'diario',
      edad_min_meses: 24,
      edad_max_meses: 96,
      descripcion: p.descripcion,
      precio: p.precio.toFixed(2),
      precio_oferta: p.oferta ? p.oferta.toFixed(2) : null,
      fecha_inicio_oferta: null,
      fecha_fin_oferta: null,
      activo: true,
      fecha_creacion: fecha,
      fecha_actualizacion: fecha,
      tallas: TALLAS.map((talla, t) => ({ producto_talla_id: i * 10 + t + 1, talla, stock: (i * 2 + t * 3) % 6 })),
      imagenes: urls.map((url, orden) => ({ id: i * 10 + orden + 1, url, orden, es_principal: orden === 0 })),
    }
  })
  return { productos, carritos: [] }
}
