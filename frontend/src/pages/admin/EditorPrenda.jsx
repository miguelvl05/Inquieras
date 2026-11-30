import { useEffect, useState } from 'react'
import * as api from '../../api/index.js'
import { textoError } from '../../api.js'
import { USOS } from '../../api/adaptador.js'
import { campo, tarjeta } from './estilos.js'

const GENEROS = { nina: 'Niña', nino: 'Niño', unisex: 'Unisex' }
const MAX_IMAGENES = 8
const MAX_BYTES = 2 * 1024 * 1024
const CAMPOS = [
  'nombre',
  'referencia',
  'categoria',
  'genero',
  'uso',
  'edad_min_meses',
  'edad_max_meses',
  'descripcion',
  'precio',
  'precio_oferta',
  'fecha_inicio_oferta',
  'fecha_fin_oferta',
  'activo',
]
const NUMERICOS = ['precio', 'precio_oferta']

export const prendaVacia = () => ({
  id: null,
  nombre: '',
  referencia: '',
  categoria: '',
  genero: 'nina',
  uso: 'diario',
  edad_min_meses: 24,
  edad_max_meses: 96,
  descripcion: '',
  precio: '',
  precio_oferta: null,
  fecha_inicio_oferta: null,
  fecha_fin_oferta: null,
  activo: true,
  tallas: [],
  imagenes: [],
})

/** Reduce la foto a JPG para que cargue rápido y no pase de 2 MB. */
async function reducir(archivo, max = 1200) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) throw new Error('tipo')
  const bmp = await createImageBitmap(archivo)
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(bmp.width * escala)
  lienzo.height = Math.round(bmp.height * escala)
  const ctx = lienzo.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  ctx.drawImage(bmp, 0, 0, lienzo.width, lienzo.height)
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.85))
  if (!blob || blob.size > MAX_BYTES) throw new Error('peso')
  const file = new File([blob], archivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  return { file, url: URL.createObjectURL(file) }
}

const igual = (k, a, b) => (NUMERICOS.includes(k) && a && b ? Number(a) === Number(b) : a === b)

/** Solo lo que cambió (PATCH) o todo (POST). Con fotos nuevas va en FormData; si no, en JSON. */
function armarPeticion(p, inicial, nuevas) {
  const datos = {}
  for (const k of CAMPOS) if (!p.id || !igual(k, p[k], inicial[k])) datos[k] = p[k]
  const previas = new Map(inicial.tallas.map((t) => [t.talla, t.stock]))
  const tallas = p.tallas.filter((t) => previas.get(t.talla) !== t.stock).map(({ talla, stock }) => ({ talla, stock }))
  if (tallas.length) datos.tallas = tallas
  if (!nuevas.length) return Object.keys(datos).length ? datos : null

  const form = new FormData()
  for (const [k, v] of Object.entries(datos)) form.append(k, k === 'tallas' ? JSON.stringify(v) : (v ?? ''))
  // un booleano ausente en FormData se puede interpretar como false
  form.set('activo', p.activo)
  for (const n of nuevas) form.append('imagenes', n.file)
  if (!p.id) form.append('principal', 0)
  return form
}

function validar(p, nuevas) {
  const e = {}
  if (!p.nombre.trim()) e.nombre = 'Escribe el nombre de la prenda.'
  if (!p.referencia.trim()) e.referencia = 'Escribe la referencia.'
  if (!p.categoria) e.categoria = 'Elige una categoría.'
  if (!(Number(p.precio) > 0)) e.precio = 'El precio debe ser mayor que cero.'
  if (p.precio_oferta !== null && !(Number(p.precio_oferta) > 0 && Number(p.precio_oferta) < Number(p.precio)))
    e.precio_oferta = 'Debe ser mayor que cero y menor que el precio.'
  if (p.fecha_inicio_oferta && p.fecha_fin_oferta && p.fecha_inicio_oferta > p.fecha_fin_oferta)
    e.fecha_fin_oferta = 'No puede ser anterior a la fecha inicial.'
  const edades = [p.edad_min_meses, p.edad_max_meses]
  if (edades.some((x) => !Number.isInteger(x) || x < 0) || edades[0] > edades[1])
    e.edad_min_meses = 'La edad mínima no puede ser mayor que la máxima.'
  if (!p.tallas.length) e.tallas = 'Escribe las unidades de al menos una talla.'
  else if (p.tallas.some((t) => !Number.isInteger(t.stock) || t.stock < 0 || t.stock > 100000))
    e.tallas = 'Las unidades deben ser números enteros entre 0 y 100.000.'
  if (!p.imagenes.length && !nuevas.length) e.imagenes = 'Agrega al menos una foto.'
  return e
}

function Campo({ label, error, children }) {
  return (
    <label className="block text-sm font-500">
      <span className="block mb-1.5">{label}</span>
      {children}
      {error && <span className="block mt-1 text-[#B42318]">{textoError(error)}</span>}
    </label>
  )
}

export default function EditorPrenda({ inicial, onCancelar, onGuardada, onCambio, avisar }) {
  const [p, setP] = useState(inicial)
  const [nuevas, setNuevas] = useState([])
  const [opciones, setOpciones] = useState({ categorias: [], tallas: [] })
  const [errores, setErrores] = useState({})
  const [ocupado, setOcupado] = useState(false)
  const set = (cambios) => setP((x) => ({ ...x, ...cambios }))
  const total = p.imagenes.length + nuevas.length
  const fotos = [...p.imagenes].sort((a, b) => b.es_principal - a.es_principal || a.orden - b.orden)

  useEffect(() => {
    Promise.all([api.listarCategorias(), api.listarTallas()])
      .then(([categorias, tallas]) =>
        setOpciones({ categorias: categorias.map((c) => c.nombre), tallas: tallas.map((t) => t.nombre) }),
      )
      .catch((e) => avisar(e.message, true))
  }, [avisar])

  const guardar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    const locales = validar(p, nuevas)
    setErrores(locales)
    if (Object.keys(locales).length) {
      avisar('Revisa los campos marcados.', true)
      return
    }
    const datos = armarPeticion({ ...p, nombre: p.nombre.trim(), referencia: p.referencia.trim() }, inicial, nuevas)
    if (!datos) {
      onCancelar()
      return
    }
    setOcupado(true)
    try {
      if (p.id) await api.editarProducto(p.id, datos)
      else await api.crearProducto(datos)
    } catch (err) {
      setErrores(err.campos)
      avisar(err.message, true)
      setOcupado(false)
      return
    }
    onGuardada()
  }

  const subir = async (e) => {
    const archivos = [...e.target.files]
    e.target.value = ''
    if (total + archivos.length > MAX_IMAGENES) {
      avisar(`Máximo ${MAX_IMAGENES} fotos por prenda.`, true)
      return
    }
    try {
      const listas = await Promise.all(archivos.map((a) => reducir(a)))
      setNuevas((x) => [...x, ...listas])
    } catch {
      avisar('No se pudo usar la foto. Debe ser JPG, PNG o WEBP.', true)
    }
  }

  /** Portada y borrado de fotos ya guardadas: se aplican de inmediato en el servidor. */
  const cambiarFoto = async (accion, mensaje) => {
    if (ocupado) return
    setOcupado(true)
    try {
      await accion()
      const { imagenes } = await api.obtenerProducto(p.id)
      set({ imagenes })
      onCambio()
      avisar(mensaje)
    } catch (err) {
      avisar(err.message, true)
    } finally {
      setOcupado(false)
    }
  }

  const yaExiste = (talla) => inicial.tallas.some((t) => t.talla === talla)
  const stock = (talla, valor) => {
    const resto = p.tallas.filter((t) => t.talla !== talla)
    // una talla guardada no se puede quitar: vacía equivale a 0
    if (valor === '' && !yaExiste(talla)) set({ tallas: resto })
    else set({ tallas: [...resto, { talla, stock: Number(valor) }] })
  }

  return (
    <form onSubmit={guardar} noValidate>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-700">{p.id ? 'Editar prenda' : 'Nueva prenda'}</h1>
        <div className="flex gap-2">
          <button type="button" onClick={onCancelar} className="h-11 px-5 rounded-lg border border-[#DEC8D4] bg-white">
            Cancelar
          </button>
          <button
            disabled={ocupado}
            className="h-11 px-6 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B] disabled:opacity-50"
          >
            {ocupado ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className={`${tarjeta} p-6 grid sm:grid-cols-2 gap-4`}>
            <h2 className="text-lg font-600 sm:col-span-2">Datos básicos</h2>
            <Campo label="Nombre" error={errores.nombre}>
              <input
                className={campo}
                maxLength={150}
                value={p.nombre}
                onChange={(e) => set({ nombre: e.target.value })}
              />
            </Campo>
            <Campo label="Referencia" error={errores.referencia}>
              <input
                className={campo}
                maxLength={50}
                value={p.referencia}
                onChange={(e) => set({ referencia: e.target.value })}
              />
            </Campo>
            <Campo label="Categoría" error={errores.categoria}>
              <select className={campo} value={p.categoria} onChange={(e) => set({ categoria: e.target.value })}>
                <option value="">Elige una</option>
                {[...new Set([...opciones.categorias, p.categoria])].filter(Boolean).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Para" error={errores.genero}>
              <select className={campo} value={p.genero} onChange={(e) => set({ genero: e.target.value })}>
                {Object.entries(GENEROS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo label="Uso" error={errores.uso}>
              <select className={campo} value={p.uso} onChange={(e) => set({ uso: e.target.value })}>
                {Object.entries(USOS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['edad_min_meses', 'Edad mínima (años)'],
                ['edad_max_meses', 'Edad máxima (años)'],
              ].map(([k, l]) => (
                <Campo key={k} label={l} error={errores[k]}>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    className={campo}
                    value={Number.isNaN(p[k]) ? '' : Math.round((p[k] / 12) * 100) / 100}
                    onChange={(e) =>
                      set({ [k]: e.target.value === '' ? NaN : Math.round(Number(e.target.value) * 12) })
                    }
                  />
                </Campo>
              ))}
            </div>
            <div className="sm:col-span-2">
              <Campo label="Descripción" error={errores.descripcion}>
                <textarea
                  rows={4}
                  className={`${campo} h-auto py-3`}
                  value={p.descripcion}
                  onChange={(e) => set({ descripcion: e.target.value })}
                />
              </Campo>
            </div>
          </div>

          <div className={`${tarjeta} p-6`}>
            <h2 className="text-lg font-600">Unidades por talla</h2>
            <p className="text-sm text-[#7A6671] mb-4">
              Escribe el total que queda. Deja vacías las tallas que no maneja; 0 significa agotada.
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {[...new Set([...opciones.tallas, ...inicial.tallas.map((t) => t.talla)])].map((t) => (
                <label key={t} className="text-center text-sm">
                  Talla {t}
                  <input
                    type="number"
                    min={0}
                    className={`${campo} text-center px-1`}
                    value={p.tallas.find((x) => x.talla === t)?.stock ?? ''}
                    onChange={(e) => stock(t, e.target.value)}
                  />
                </label>
              ))}
            </div>
            {errores.tallas && <p className="mt-2 text-sm text-[#B42318]">{textoError(errores.tallas)}</p>}
          </div>

          <div className={`${tarjeta} p-6`}>
            <h2 className="text-lg font-600">Fotos</h2>
            <p className="text-sm text-[#7A6671] mb-4">
              De 1 a {MAX_IMAGENES}.{' '}
              {p.id
                ? 'Cambiar la portada o quitar una foto guardada se aplica de inmediato.'
                : 'La primera es la portada.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {fotos.map((img) => (
                <div key={img.id} className="w-28">
                  <img src={img.url} alt="" className="aspect-[4/5] w-full object-cover rounded-lg" />
                  <div className="flex justify-between text-xs mt-1">
                    {img.es_principal ? (
                      <span>Portada</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => cambiarFoto(() => api.hacerPrincipal(img.id), 'Portada cambiada')}
                        className="text-[#D6255F]"
                      >
                        Portada
                      </button>
                    )}
                    {p.imagenes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => cambiarFoto(() => api.eliminarImagen(img.id), 'Foto eliminada')}
                        className="text-[#B42318]"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {nuevas.map((n) => (
                <div key={n.url} className="w-28">
                  <img
                    src={n.url}
                    alt=""
                    className="aspect-[4/5] w-full object-cover rounded-lg ring-2 ring-[#D6255F]"
                  />
                  <div className="flex justify-between text-xs mt-1">
                    <span>{!p.id && n === nuevas[0] ? 'Portada' : 'Nueva'}</span>
                    <button
                      type="button"
                      onClick={() => setNuevas(nuevas.filter((x) => x !== n))}
                      className="text-[#B42318]"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
              {total < MAX_IMAGENES && (
                <label className="w-28 aspect-[4/5] rounded-lg border-2 border-dashed border-[#DEC8D4] grid place-items-center text-sm cursor-pointer hover:border-[#D6255F] focus-within:border-[#D6255F]">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={subir}
                  />
                  + Subir fotos
                </label>
              )}
            </div>
            {errores.imagenes && <p className="mt-2 text-sm text-[#B42318]">{textoError(errores.imagenes)}</p>}
          </div>
        </div>

        <div className="space-y-6">
          <div className={`${tarjeta} p-6 space-y-4`}>
            <h2 className="text-lg font-600">Precio</h2>
            <Campo label="Precio (COP)" error={errores.precio}>
              <input
                type="number"
                min={0}
                className={campo}
                value={p.precio === '' ? '' : Number(p.precio)}
                onChange={(e) => set({ precio: e.target.value })}
              />
            </Campo>
            <Campo label="Precio de oferta (opcional)" error={errores.precio_oferta}>
              <input
                type="number"
                min={0}
                className={campo}
                value={p.precio_oferta === null ? '' : Number(p.precio_oferta)}
                onChange={(e) => set({ precio_oferta: e.target.value === '' ? null : e.target.value })}
              />
            </Campo>
            <Campo label="Oferta desde" error={errores.fecha_inicio_oferta}>
              <input
                type="date"
                className={campo}
                value={p.fecha_inicio_oferta || ''}
                onChange={(e) => set({ fecha_inicio_oferta: e.target.value || null })}
              />
            </Campo>
            <Campo label="Oferta hasta (inclusive)" error={errores.fecha_fin_oferta}>
              <input
                type="date"
                className={campo}
                value={p.fecha_fin_oferta || ''}
                onChange={(e) => set({ fecha_fin_oferta: e.target.value || null })}
              />
            </Campo>
          </div>
          <label className={`${tarjeta} p-6 flex gap-3 text-[15px]`}>
            <input type="checkbox" checked={p.activo} onChange={(e) => set({ activo: e.target.checked })} /> Visible en
            la tienda
          </label>
        </div>
      </div>
    </form>
  )
}
