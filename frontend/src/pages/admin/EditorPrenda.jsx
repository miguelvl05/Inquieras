import { useState } from 'react'
import * as api from '../../api/index.js'
import { USOS, imagenesDe } from '../../api/adaptador.js'
import { useStore } from '../../context/StoreContext.jsx'
import { campo, tarjeta } from './estilos.js'

const TALLAS = ['2', '3', '4', '5', '6', '7', '8']
const GENEROS = { nina: 'Niña', nino: 'Niño', unisex: 'Unisex' }

export const prendaVacia = () => ({
  id: null,
  nombre: '',
  referencia: '',
  categoria: 'Vestidos',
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
  inventario: [],
  imagenes: [],
  presentacion: {
    colores: [{ name: 'Blanco', hex: '#F8F8F8' }],
    art: { kind: 'tshirt', pattern: 'jersey' },
    destacado: false,
  },
})

/** Reduce la foto antes de guardarla para que quepa en el navegador. */
async function reducir(archivo, max = 800) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) throw new Error('Solo fotos JPG, PNG o WEBP.')
  const bmp = await createImageBitmap(archivo)
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(bmp.width * escala)
  lienzo.height = Math.round(bmp.height * escala)
  const ctx = lienzo.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  ctx.drawImage(bmp, 0, 0, lienzo.width, lienzo.height)
  return lienzo.toDataURL('image/jpeg', 0.8)
}

function Campo({ label, error, children }) {
  return (
    <label className="block text-sm font-500">
      <span className="block mb-1.5">{label}</span>
      {children}
      {error && <span className="block mt-1 text-[#B42318]">{error}</span>}
    </label>
  )
}

export default function EditorPrenda({ inicial, onCancelar, onGuardada, avisar }) {
  const { categorias } = useStore()
  const [p, setP] = useState(inicial)
  const [errores, setErrores] = useState({})
  const set = (cambios) => setP((x) => ({ ...x, ...cambios }))
  const setPres = (cambios) => set({ presentacion: { ...p.presentacion, ...cambios } })
  const { colores } = p.presentacion
  const anios = (meses) => (Number.isNaN(meses) ? '' : meses / 12)
  const vista = imagenesDe(p)

  const guardar = async (e) => {
    e.preventDefault()
    try {
      await api.guardarProducto(p)
    } catch (err) {
      setErrores(err.campos || {})
      avisar(err.message, true)
      return
    }
    onGuardada()
  }
  const subir = async (e) => {
    const archivos = [...e.target.files]
    e.target.value = ''
    try {
      const urls = await Promise.all(archivos.map((a) => reducir(a)))
      setP((x) => ({ ...x, imagenes: [...x.imagenes, ...urls.map((url) => ({ url }))] }))
    } catch {
      avisar('No se pudo leer la foto. Usa JPG, PNG o WEBP.', true)
    }
  }
  const stock = (talla, valor) =>
    set({
      inventario:
        valor === ''
          ? p.inventario.filter((i) => i.talla !== talla)
          : TALLAS.flatMap((t) => {
              const previo = p.inventario.find((i) => i.talla === t)
              return t === talla ? [{ ...previo, talla, stock: Number(valor) }] : previo ? [previo] : []
            }),
    })

  return (
    <form onSubmit={guardar} noValidate>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-700">{p.id ? 'Editar prenda' : 'Nueva prenda'}</h1>
        <div className="flex gap-2">
          <button type="button" onClick={onCancelar} className="h-11 px-5 rounded-lg border border-[#DEC8D4] bg-white">
            Cancelar
          </button>
          <button className="h-11 px-6 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B]">Guardar</button>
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
                {categorias.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Para">
              <select className={campo} value={p.genero} onChange={(e) => set({ genero: e.target.value })}>
                {Object.entries(GENEROS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo label="Uso">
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
                <Campo key={k} label={l} error={k === 'edad_min_meses' ? errores.edad : ''}>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    className={campo}
                    value={anios(p[k])}
                    onChange={(e) =>
                      set({ [k]: e.target.value === '' ? NaN : Math.round(Number(e.target.value) * 12) })
                    }
                  />
                </Campo>
              ))}
            </div>
            <div className="sm:col-span-2">
              <Campo label="Descripción">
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
            <p className="text-sm text-[#7A6671] mb-4">Deja vacías las tallas que no maneja; 0 significa agotada.</p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {TALLAS.map((t) => (
                <label key={t} className="text-center text-sm">
                  Talla {t}
                  <input
                    type="number"
                    min={0}
                    className={`${campo} text-center px-1`}
                    value={p.inventario.find((i) => i.talla === t)?.stock ?? ''}
                    onChange={(e) => stock(t, e.target.value)}
                  />
                </label>
              ))}
            </div>
            {errores.inventario && <p className="mt-2 text-sm text-[#B42318]">{errores.inventario}</p>}
          </div>

          <div className={`${tarjeta} p-6`}>
            <h2 className="text-lg font-600">Fotos</h2>
            <p className="text-sm text-[#7A6671] mb-4">
              La primera es la principal. Sin fotos se muestra la ilustración.
            </p>
            <div className="flex flex-wrap gap-3">
              {p.imagenes.map((img, i) => (
                <div key={i} className="w-28">
                  <img src={img.url} alt={`Foto ${i + 1}`} className="aspect-[4/5] w-full object-cover rounded-lg" />
                  <div className="flex justify-between text-xs mt-1">
                    {i === 0 ? (
                      <span>Principal</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => set({ imagenes: [img, ...p.imagenes.filter((x) => x !== img)] })}
                        className="text-[#D6255F]"
                      >
                        Hacer principal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => set({ imagenes: p.imagenes.filter((x) => x !== img) })}
                      className="text-[#B42318]"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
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
            </div>
          </div>

          <div className={`${tarjeta} p-6`}>
            <h2 className="text-lg font-600">Colores</h2>
            <p className="text-sm text-[#7A6671] mb-4">Dato temporal: el backend todavía no guarda colores.</p>
            {colores.map((c, i) => {
              const cambiar = (x) => setPres({ colores: colores.map((o, j) => (j === i ? { ...o, ...x } : o)) })
              return (
                <div key={i} className="flex gap-2 mb-2">
                  <input
                    type="color"
                    value={c.hex}
                    aria-label={`Tono ${i + 1}`}
                    onChange={(e) => cambiar({ hex: e.target.value })}
                    className="w-11 h-11 shrink-0"
                  />
                  <input
                    value={c.name}
                    aria-label={`Nombre del color ${i + 1}`}
                    onChange={(e) => cambiar({ name: e.target.value })}
                    className={campo}
                  />
                  <button
                    type="button"
                    disabled={colores.length === 1}
                    onClick={() => setPres({ colores: colores.filter((_, j) => j !== i) })}
                    className="px-3 text-sm text-[#B42318] disabled:opacity-30"
                  >
                    Quitar
                  </button>
                </div>
              )
            })}
            {errores.colores && <p className="text-sm text-[#B42318]">{errores.colores}</p>}
            <button
              type="button"
              onClick={() => setPres({ colores: [...colores, { name: '', hex: '#D6255F' }] })}
              className="mt-1 text-sm font-600 text-[#D6255F]"
            >
              Agregar color
            </button>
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
            <Campo label="Oferta desde">
              <input
                type="date"
                className={campo}
                value={p.fecha_inicio_oferta || ''}
                onChange={(e) => set({ fecha_inicio_oferta: e.target.value || null })}
              />
            </Campo>
            <Campo label="Oferta hasta (inclusive)" error={errores.fechas}>
              <input
                type="date"
                className={campo}
                value={p.fecha_fin_oferta || ''}
                onChange={(e) => set({ fecha_fin_oferta: e.target.value || null })}
              />
            </Campo>
          </div>
          <div className={`${tarjeta} p-6 space-y-3 text-[15px]`}>
            <label className="flex gap-3">
              <input type="checkbox" checked={p.activo} onChange={(e) => set({ activo: e.target.checked })} /> Visible
              en la tienda
            </label>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={p.presentacion.destacado}
                onChange={(e) => setPres({ destacado: e.target.checked })}
              />{' '}
              Destacar en el inicio
            </label>
          </div>
          <div className={`${tarjeta} p-6`}>
            <h2 className="text-lg font-600 mb-4">Vista previa</h2>
            {vista[0] && <img src={vista[0]} alt="" className="aspect-[4/5] w-full object-cover rounded-lg" />}
          </div>
        </div>
      </div>
    </form>
  )
}
