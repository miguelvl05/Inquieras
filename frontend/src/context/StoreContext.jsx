import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../api/index.js'
import { leerToken } from '../api.js'
import { aVista } from '../api/adaptador.js'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [productos, setProductos] = useState(null)
  const [error, setError] = useState('')
  const [usuario, setUsuario] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)

  const recargar = useCallback(async () => {
    try {
      setProductos(await api.listarProductos())
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    recargar()
    const vencida = () => setUsuario(null)
    window.addEventListener('sesion-vencida', vencida)
    // si el token guardado ya no sirve, api() lo borra
    if (leerToken()) api.obtenerSesion().then(setUsuario, () => {})
    return () => window.removeEventListener('sesion-vencida', vencida)
  }, [recargar])

  const products = useMemo(() => (productos || []).map(aVista), [productos])

  const value = {
    products,
    cargando: !productos && !error,
    error: productos ? '' : error,
    recargar,
    usuario,
    isAdmin: !!usuario,
    login: async (correo, password) => setUsuario(await api.login(correo, password)),
    logout: () => {
      api.logout()
      setUsuario(null)
    },
    loginOpen,
    setLoginOpen,
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider')
  return ctx
}
