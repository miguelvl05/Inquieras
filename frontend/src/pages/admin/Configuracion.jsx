import { useEffect, useState } from 'react'
import * as api from '../../api/index.js'
import { API_URL, apiGet } from '../../api.js'
import { useStore } from '../../context/StoreContext.jsx'
import { campo, tarjeta } from './estilos.js'

export default function Configuracion({ ejecutar, onReiniciar }) {
  const { configuracion } = useStore()
  const [datos, setDatos] = useState(configuracion)
  const [salud, setSalud] = useState('Comprobando…')

  useEffect(() => setDatos(configuracion), [configuracion])
  useEffect(() => {
    apiGet('/api/health/')
      .then(() => setSalud('Conectado, con base de datos'))
      .catch((e) => setSalud(e.data ? 'Responde, pero sin base de datos' : 'No está encendido'))
  }, [])

  return (
    <section className="max-w-2xl">
      <h1 className="text-3xl font-700">Configuración</h1>
      <form
        className={`${tarjeta} mt-6 p-6 space-y-4`}
        onSubmit={(e) => {
          e.preventDefault()
          ejecutar(() => api.guardarConfiguracion(datos), 'Configuración guardada')
        }}
      >
        <label className="block text-sm font-500">
          WhatsApp de la empresa (con indicativo, sin +)
          <input
            type="tel"
            value={datos.whatsapp_empresa}
            onChange={(e) => setDatos({ ...datos, whatsapp_empresa: e.target.value })}
            className={`${campo} mt-1.5`}
          />
        </label>
        <label className="block text-sm font-500">
          Saludo del mensaje
          <textarea
            rows={3}
            required
            value={datos.mensaje_saludo}
            onChange={(e) => setDatos({ ...datos, mensaje_saludo: e.target.value })}
            className={`${campo} h-auto py-3 mt-1.5`}
          />
        </label>
        <button className="h-11 px-6 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B]">Guardar</button>
      </form>
      <div className={`${tarjeta} mt-6 p-6`}>
        <h2 className="text-lg font-600">Desarrollo</h2>
        <p className="mt-2 text-sm">
          Backend de Django ({API_URL}): <b className="font-600">{salud}</b>
        </p>
        <button onClick={onReiniciar} className="mt-4 text-sm text-[#B42318] underline underline-offset-4">
          Restaurar los datos de prueba
        </button>
      </div>
    </section>
  )
}
