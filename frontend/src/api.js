// Cliente base para hablar con el backend de Django.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
// `npm run dev:demo`: datos de ejemplo en el navegador, sin backend.
export const DEMO = import.meta.env.MODE === 'demo'

const TOKEN = 'token'
export const leerToken = () => localStorage.getItem(TOKEN)
export const guardarToken = (token) => localStorage.setItem(TOKEN, token)
export const borrarToken = () => localStorage.removeItem(TOKEN)

export class ErrorApi extends Error {
  constructor(status, data) {
    super(mensajeDe(status, data))
    this.status = status
    this.campos = status === 400 && data && typeof data === 'object' ? data : {}
    this.faltantes = data?.faltantes || []
  }
}

/** Primer texto de un error, que puede venir anidado: {tallas: {0: {talla: ['...']}}}. */
export function textoError(valor) {
  if (valor == null) return ''
  if (typeof valor !== 'object') return String(valor)
  return Object.values(valor).map(textoError).find(Boolean) || ''
}

function mensajeDe(status, data) {
  if (status === 0) return 'No se pudo conectar con el servidor. Intenta de nuevo en un momento.'
  if (status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  if (status === 503) return 'La tienda aún no tiene configurado su WhatsApp. Avisa al administrador.'
  if (status >= 500) return 'El servidor tuvo un problema. Intenta de nuevo.'
  if (data?.detail) return textoError(data.detail)
  if (status === 404) return 'No encontrado.'
  return textoError(data) || `Error ${status}`
}

async function pedirHttp(ruta, metodo, datos, token) {
  const headers = {}
  const esFormulario = datos instanceof FormData
  if (token) headers.Authorization = `Bearer ${token}`
  // Con FormData NO se pone Content-Type: lo agrega el navegador.
  if (datos && !esFormulario) headers['Content-Type'] = 'application/json'
  try {
    const res = await fetch(`${API_URL}/api/inquieras/${ruta}`, {
      method: metodo,
      headers,
      body: esFormulario ? datos : datos && JSON.stringify(datos),
    })
    // Los 204 (eliminar) no traen cuerpo
    if (res.status === 204) return { status: 204, data: null }
    const data = await res.json().catch(() => null)
    // Un 200 que no es JSON no viene de la API (por ejemplo, VITE_API_URL mal puesta)
    return { status: res.ok && data === null ? 0 : res.status, data }
  } catch {
    return { status: 0, data: null }
  }
}

/** Usa auth solo en el panel: con un token vencido hasta las rutas públicas responden 401. */
export async function api(ruta, { metodo = 'GET', datos, auth = false } = {}) {
  const token = auth ? leerToken() : null
  const { status, data } = DEMO
    ? await (await import('./demo/servidor.js')).responder(ruta, metodo, datos, token)
    : await pedirHttp(ruta, metodo, datos, token)
  if (status >= 200 && status < 300) return data
  if (status === 401 && auth && leerToken() === token) {
    borrarToken()
    window.dispatchEvent(new Event('sesion-vencida'))
  }
  throw new ErrorApi(status, data)
}
