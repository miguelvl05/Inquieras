import { sizeForHeight, SIZE_CHART } from './SizeGuide.jsx'
const BUILD_LABEL = (b) => (b < 0.94 ? 'Delgada' : b > 1.08 ? 'Robusta' : 'Media')
/** Cómo le queda la talla elegida a un niño de esta estatura. */
export function fitFor(heightCm, size) {
  var _a
  if (!size) return null
  const rec = sizeForHeight(heightCm)?.row.size
  if (!rec) return null
  const diff = SIZE_CHART.findIndex((r) => r.size === size) - SIZE_CHART.findIndex((r) => r.size === rec)
  if (diff <= -2)
    return {
      tone: 'bad',
      label: 'Le quedaría muy pequeña',
      pos: 0.08,
    }
  if (diff === -1)
    return {
      tone: 'warn',
      label: 'Le quedaría justa',
      pos: 0.3,
    }
  if (diff === 0)
    return {
      tone: 'good',
      label: 'Le queda perfecta',
      pos: 0.5,
    }
  if (diff === 1)
    return {
      tone: 'good',
      label: 'Le queda holgada, le durará más',
      pos: 0.7,
    }
  return {
    tone: 'warn',
    label: 'Le quedaría muy grande',
    pos: 0.92,
  }
}
export default function ModelControls({ settings, onChange, available, selectedSize, onPickSize }) {
  var _a
  const set = (patch) =>
    onChange({
      ...settings,
      ...patch,
    })
  const rec = sizeForHeight(settings.heightCm)
  const recSize = rec === null || rec === void 0 ? void 0 : rec.row.size
  const fit = fitFor(settings.heightCm, selectedSize)
  const row = SIZE_CHART.find((r) => settings.heightCm >= r.min && settings.heightCm <= r.max)
  const age = row ? Number(row.size) : settings.heightCm < SIZE_CHART[0].min ? 2 : 8
  return (
    <div className="rounded-2xl border border-[#F0E3EA] bg-white p-5 space-y-5 rise">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-lg font-700 tracking-normal">Ajusta el maniquí</h3>
        <div role="radiogroup" aria-label="Maniquí" className="inline-flex gap-1 bg-[#FBF3F7] p-1 rounded-lg">
          {['niña', 'niño'].map((g) => (
            <button
              key={g}
              role="radio"
              aria-checked={settings.gender === g}
              onClick={() =>
                set({
                  gender: g,
                })
              }
              className={`h-9 px-4 rounded-md text-sm font-500 capitalize transition-all ${settings.gender === g ? 'bg-white text-[#3B1232] shadow-[0_1px_2px_rgba(59,18,50,.12)]' : 'text-[#7A6671] hover:text-[#3B1232]'}`}
            >
              {g === 'niña' ? 'Niña' : 'Niño'}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="flex justify-between items-baseline mb-2">
          <label htmlFor="m-alto" className="text-sm font-600 text-[#3B1232]">
            Estatura
          </label>
          <span className="text-sm text-[#7A6671]">
            <span className="text-[#3B1232] font-700 text-base">
              {settings.heightCm}
              {' cm'}
            </span>
            {', cerca de '}
            {age}
            {' años'}
          </span>
        </div>
        <input
          id="m-alto"
          type="range"
          min={80}
          max={130}
          step={1}
          value={settings.heightCm}
          onChange={(e) =>
            set({
              heightCm: +e.target.value,
            })
          }
          className="w-full slider-pro"
          style={{
            ['--fill']: `${((settings.heightCm - 80) / 50) * 100}%`,
          }}
        />
        <div className="flex justify-between text-[12px] text-[#7A6671] mt-1">
          <span>80 cm</span>
          <span>130 cm</span>
        </div>
      </div>
      <div>
        <div className="flex justify-between items-baseline mb-2">
          <label htmlFor="m-ancho" className="text-sm font-600 text-[#3B1232]">
            Contextura
          </label>
          <span className="text-sm font-600 text-[#3B1232]">{BUILD_LABEL(settings.build)}</span>
        </div>
        <input
          id="m-ancho"
          type="range"
          min={0.86}
          max={1.2}
          step={0.01}
          value={settings.build}
          onChange={(e) =>
            set({
              build: +e.target.value,
            })
          }
          className="w-full slider-pro"
          style={{
            ['--fill']: `${((settings.build - 0.86) / 0.34) * 100}%`,
          }}
        />
        <div className="flex justify-between text-[12px] text-[#7A6671] mt-1">
          <span>Delgada</span>
          <span>Media</span>
          <span>Robusta</span>
        </div>
      </div>
      <div className="rounded-xl bg-[#FBF3F7] p-4">
        <p className="text-[15px] text-[#2B1A25]">
          {'Para '}
          {settings.heightCm}
          {' cm te recomendamos la '}
          <span className="font-700 text-[#D6255F]">
            {'talla '}
            {recSize}
          </span>
          {recSize && !available.includes(recSize) && (
            <span className="text-[#B42318]">, que no viene en esta prenda</span>
          )}
          .
        </p>
        {selectedSize ? (
          <div className="mt-3">
            <div className="flex justify-between text-sm mb-1.5">
              <span className="text-[#5B4954]">
                {'Con la talla '}
                {selectedSize}:
              </span>
              <span
                className={`font-600 ${(fit === null || fit === void 0 ? void 0 : fit.tone) === 'good' ? 'text-[#1F8A4C]' : (fit === null || fit === void 0 ? void 0 : fit.tone) === 'warn' ? 'text-[#B36B00]' : 'text-[#B42318]'}`}
              >
                {fit === null || fit === void 0 ? void 0 : fit.label}
              </span>
            </div>
            <div
              className="relative h-2 rounded-full bg-gradient-to-r from-[#F4B7B0] via-[#BFE5C9] to-[#F6D79B]"
              aria-hidden="true"
            >
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#3B1232] ring-2 ring-white transition-[left] duration-500"
                style={{
                  left: `${((_a = fit === null || fit === void 0 ? void 0 : fit.pos) !== null && _a !== void 0 ? _a : 0.5) * 100}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[12px] text-[#7A6671] mt-1">
              <span>Pequeña</span>
              <span>Perfecta</span>
              <span>Grande</span>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-sm text-[#7A6671]">Elige una talla y mira en el maniquí cómo le queda.</p>
        )}
        {recSize && available.includes(recSize) && recSize !== selectedSize && (
          <button
            onClick={() => onPickSize(recSize)}
            className="mt-3 h-10 px-4 rounded-lg bg-[#D6255F] text-white text-sm font-600 hover:bg-[#AE1A4B] active:scale-[.97] transition"
          >
            {'Elegir talla '}
            {recSize}
          </button>
        )}
      </div>
    </div>
  )
}
