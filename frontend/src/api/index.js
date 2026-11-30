// Endpoints de la API de Inquieras (según la guía de la API del backend).
import { api, borrarToken, guardarToken } from '../api.js'

/** Recorre todas las páginas de un listado. */
async function todas(ruta, auth) {
  const lista = []
  for (let page = 1; ; page++) {
    const pagina = await api(`${ruta}/?${new URLSearchParams({ page, page_size: 100 })}`, { auth })
    lista.push(...pagina.results)
    if (!pagina.next || !pagina.results.length) break
  }
  // si algo se crea mientras se pagina, un elemento puede repetirse
  return [...new Map(lista.map((x) => [x.id, x])).values()]
}

// --- Tienda (sin token) ---
export const listarProductos = () => todas('productos', false)
export const listarCategorias = () => api('categorias/')
export const listarTallas = () => api('tallas/')
export const crearCarrito = (datos) => api('carritos/', { metodo: 'POST', datos })

// --- Sesión ---
export async function login(correo, password) {
  const { token, usuario } = await api('auth/login/', { metodo: 'POST', datos: { correo, password } })
  guardarToken(token)
  return usuario
}
export const obtenerSesion = async () => (await api('auth/sesion/', { auth: true })).usuario
export const logout = borrarToken // no hay endpoint: basta con olvidar el token

// --- Panel (con token) ---
const post = (ruta) => api(ruta, { metodo: 'POST', auth: true })
const borrar = (ruta) => api(ruta, { metodo: 'DELETE', auth: true })

export const listarProductosPanel = () => todas('productos', true)
export const obtenerProducto = (id) => api(`productos/${id}/`, { auth: true })
export const crearProducto = (datos) => api('productos/', { metodo: 'POST', datos, auth: true })
export const editarProducto = (id, datos) => api(`productos/${id}/`, { metodo: 'PATCH', datos, auth: true })
export const eliminarProducto = (id) => borrar(`productos/${id}/`)
export const hacerPrincipal = (id) => post(`imagenes/${id}/principal/`)
export const eliminarImagen = (id) => borrar(`imagenes/${id}/`)

export const listarCarritos = () => todas('carritos', true)
export const vender = (id) => post(`carritos/${id}/vender/`)
export const descartar = (id) => post(`carritos/${id}/descartar/`)
export const revertir = (id) => post(`carritos/${id}/revertir/`)
