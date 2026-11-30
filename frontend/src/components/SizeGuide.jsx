import { waUrl } from '../contacto.js'
import { useState, useEffect } from 'react'
import { IconClose, IconWhatsApp } from '../icons.jsx'
/** Medidas de referencia por talla (en centímetros). Ajustar con las medidas reales de Inquieras. */
export const SIZE_CHART = [
  {
    size: '2',
    min: 74,
    max: 89,
    chest: 54,
    hip: 56,
  },
  {
    size: '3',
    min: 90,
    max: 97,
    chest: 55,
    hip: 57,
  },
  {
    size: '4',
    min: 98,
    max: 104,
    chest: 56,
    hip: 59,
  },
  {
    size: '5',
    min: 105,
    max: 110,
    chest: 58,
    hip: 61,
  },
  {
    size: '6',
    min: 111,
    max: 116,
    chest: 60,
    hip: 63,
  },
  {
    size: '7',
    min: 117,
    max: 121,
    chest: 62,
    hip: 65,
  },
  {
    size: '8',
    min: 122,
    max: 126,
    chest: 64,
    hip: 67,
  },
]
/** Talla según la estatura; si queda justo en el límite superior se sugiere la siguiente para que dure más. */
export function sizeForHeight(cm) {
  if (!cm || cm < 60) return null
  if (cm < SIZE_CHART[0].min)
    return {
      row: SIZE_CHART[0],
      note: 'Es menor que nuestra talla más pequeña; la talla 2 le quedará holgada.',
    }
  const last = SIZE_CHART[SIZE_CHART.length - 1]
  if (cm > last.max)
    return {
      row: last,
      note: 'Es mayor que nuestra talla más grande; la talla 8 le podría quedar justa.',
    }
  const i = SIZE_CHART.findIndex((r) => cm >= r.min && cm <= r.max)
  const row = SIZE_CHART[i]
  if (cm >= row.max - 1 && SIZE_CHART[i + 1]) {
    return {
      row: SIZE_CHART[i + 1],
      note: `Está en el límite de la talla ${row.size}, por eso sugerimos la ${SIZE_CHART[i + 1].size}: le durará más.`,
    }
  }
  return {
    row,
    note: '',
  }
}
export default function SizeGuide({ productName, available, selected, onPick, onClose }) {
  const [height, setHeight] = useState('')
  const result = sizeForHeight(Number(height))
  const recommended = result === null || result === void 0 ? void 0 : result.row.size
  const recAvailable = recommended ? available.includes(recommended) : false
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guia-titulo"
    >
      <div className="absolute inset-0 bg-[#3B1232]/60" onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl rise">
        <div className="sticky top-0 bg-white z-10 flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 border-b border-[#F0E3EA]">
          <div>
            <h2 id="guia-titulo" className="text-2xl font-700">
              Guía de tallas
            </h2>
            <p className="text-[15px] text-[#7A6671] mt-0.5">{productName}</p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 shrink-0 grid place-items-center rounded-lg bg-[#FBF3F7] text-[#3B1232]"
            aria-label="Cerrar guía de tallas"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 sm:px-8 py-6">
          <div className="rounded-xl bg-[#FBF3F7] p-5">
            <label htmlFor="estatura" className="block font-600 text-[#3B1232]">
              ¿Cuánto mide el niño o la niña?
            </label>
            <p className="text-sm text-[#7A6671] mt-0.5">
              La estatura es la medida más confiable para elegir la talla.
            </p>
            <div className="mt-3 flex items-center gap-3 flex-wrap">
              <div className="relative">
                <input
                  id="estatura"
                  type="number"
                  inputMode="numeric"
                  min={60}
                  max={150}
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="Ej. 108"
                  className="w-36 h-12 pl-3.5 pr-11 rounded-lg border border-[#DEC8D4] bg-white outline-none focus:border-[#3B1232] text-lg font-600"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A6671]">cm</span>
              </div>
              {result && (
                <div className="flex-1 min-w-[200px]" aria-live="polite">
                  <p className="text-[#2B1A25]">
                    {'Te recomendamos la '}
                    <span className="font-700 text-[#D6255F] text-xl">
                      {'talla '}
                      {recommended}
                    </span>
                  </p>
                  {result.note && <p className="text-sm text-[#7A6671] mt-0.5">{result.note}</p>}
                  {!recAvailable && (
                    <p className="text-sm text-[#B42318] mt-0.5">
                      {'Esta prenda no viene en talla '}
                      {recommended}.
                    </p>
                  )}
                </div>
              )}
            </div>
            {result && recAvailable && (
              <button
                onClick={() => {
                  onPick(recommended)
                  onClose()
                }}
                className="mt-4 h-11 px-5 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B]"
              >
                {'Elegir talla '}
                {recommended}
              </button>
            )}
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <caption className="sr-only">Medidas por talla en centímetros</caption>
              <thead>
                <tr className="text-sm text-[#7A6671] border-b border-[#F0E3EA]">
                  <th scope="col" className="py-2.5 pr-3 font-500">
                    Talla
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-500">
                    Edad
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-500">
                    Estatura
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-500">
                    Pecho
                  </th>
                  <th scope="col" className="py-2.5 pl-3 font-500">
                    Cadera
                  </th>
                </tr>
              </thead>
              <tbody>
                {SIZE_CHART.map((r) => {
                  const has = available.includes(r.size)
                  const isRec = r.size === recommended
                  const isSel = r.size === selected
                  return (
                    <tr
                      key={r.size}
                      className={`border-b border-[#F0E3EA] last:border-0 ${isRec ? 'bg-[#FCE4EE]' : ''} ${has ? '' : 'text-[#B9A6B0]'}`}
                    >
                      <th scope="row" className="py-3 pr-3">
                        <span
                          className={`inline-grid place-items-center w-9 h-9 rounded-md font-700 ${isSel ? 'bg-[#3B1232] text-white' : isRec ? 'bg-[#D6255F] text-white' : has ? 'bg-[#FBF3F7] text-[#3B1232]' : 'bg-transparent'}`}
                        >
                          {r.size}
                        </span>
                      </th>
                      <td className="py-3 px-3">
                        {r.size}
                        {' años'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {r.min}
                        {' a '}
                        {r.max}
                        {' cm'}
                      </td>
                      <td className="py-3 px-3">
                        {r.chest}
                        {' cm'}
                      </td>
                      <td className="py-3 pl-3">
                        {r.hip}
                        {' cm'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-[#7A6671]">Las tallas en gris no están disponibles en esta prenda.</p>
          </div>
          <div className="mt-6 grid sm:grid-cols-3 gap-4">
            {[
              {
                t: 'Estatura',
                d: 'De pie, descalzo y con la espalda contra la pared, desde el talón hasta la coronilla.',
              },
              {
                t: 'Pecho',
                d: 'Rodea la parte más ancha del pecho, por debajo de las axilas, sin apretar.',
              },
              {
                t: 'Cadera',
                d: 'Rodea la parte más ancha de la cadera con los pies juntos.',
              },
            ].map((m) => (
              <div key={m.t}>
                <h3 className="text-base font-600 tracking-normal">{m.t}</h3>
                <p className="mt-1 text-sm text-[#5B4954] leading-relaxed">{m.d}</p>
              </div>
            ))}
          </div>
          <a
            href={`${waUrl(`Hola, necesito ayuda con la talla de: ${productName}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-[15px] font-600 text-[#3B1232] hover:text-[#D6255F]"
          >
            <IconWhatsApp className="w-5 h-5" />
            {' ¿Sigues con dudas? Te ayudamos por WhatsApp'}
          </a>
        </div>
      </div>
    </div>
  )
}
