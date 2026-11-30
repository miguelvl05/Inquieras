import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../api/index.js'
import { aVista } from '../api/adaptador.js'
import { fijarNumero } from '../contacto.js'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [usuario, setUsuario] = useState(api.sesionActual)
  const [loginOpen, setLoginOpen] = useState(false)

  const recargar = useCallback(async () => {
    try {
      const [productos, categorias, configuracion] = await Promise.all([
        api.listarProductos(),
        api.listarCategorias(),
        api.obtenerConfiguracion(),
      ])
      fijarNumero(configuracion.whatsapp_empresa)
      setDatos({ productos, categorias, configuracion })
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    recargar()
    // otra pestaña cambió los datos temporales
    window.addEventListener('storage', recargar)
    return () => window.removeEventListener('storage', recargar)
  }, [recargar])

  const products = useMemo(() => (datos?.productos || []).filter((p) => p.activo).map(aVista), [datos])

  if (!datos)
    return (
      <p className="min-h-screen grid place-items-center text-[#7A6671]" role="status">
        {error ? `No se pudo cargar la tienda: ${error}` : 'Cargando…'}
      </p>
    )

  const value = {
    ...datos,
    products,
    recargar,
    usuario,
    isAdmin: !!usuario,
    login: async (correo, password) => setUsuario(await api.login(correo, password)),
    logout: async () => {
      await api.logout()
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
