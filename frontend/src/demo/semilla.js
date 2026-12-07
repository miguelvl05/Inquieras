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
  return { productos, carritos: historial(productos) }
}

/** 90 días de pedidos de ejemplo para que el tablero de ventas tenga qué mostrar. */
function historial(productos) {
  let semilla = 7
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646
  const elegir = (lista) => lista[Math.floor(azar() * lista.length)]
  const carritos = []
  const ahora = Date.now()
  for (let dia = 89; dia >= 0; dia--) {
    const n = Math.floor(azar() * (dia < 30 ? 4 : 3))
    for (let k = 0; k < n; k++) {
      const creado = ahora - dia * 864e5 - azar() * 8 * 36e5
      const items = []
      for (let j = 0, m = 1 + Math.floor(azar() * 2); j < m; j++) {
        const p = elegir(productos)
        const t = elegir(p.tallas)
        if (items.some((i) => i.producto_talla_id === t.producto_talla_id)) continue
        const precio = p.precio_oferta || p.precio
        items.push({
          producto_talla_id: t.producto_talla_id,
          cantidad: 1 + Math.floor(azar() * 2),
          precio_unitario: precio,
        })
      }
      const r = azar()
      const estado =
        dia < 3 && r < 0.6
          ? 'pendiente'
          : r < 0.78
            ? 'vendido'
            : r < 0.9
              ? 'descartado'
              : dia < 6
                ? 'pendiente'
                : 'vendido'
      const gestion =
        estado === 'pendiente' ? null : new Date(Math.min(ahora, creado + azar() * 2 * 864e5)).toISOString()
      carritos.push({
        id: carritos.length + 1,
        estado,
        nombre_cliente: elegir(['Laura', 'Camila', 'Andrés', 'Valentina', 'Juan', null]),
        telefono_cliente: null,
        total: items.reduce((a, i) => a + Number(i.precio_unitario) * i.cantidad, 0).toFixed(2),
        fecha_creacion: new Date(creado).toISOString(),
        fecha_gestion: gestion,
        gestionado_por: gestion ? 'Administrador de prueba' : null,
        items,
      })
    }
  }
  return carritos
}
