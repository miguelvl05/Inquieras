import { waUrl } from '../contacto.js'
import { useState, useMemo } from 'react'
import { formatPrice } from '../formato.js'
import { useStore } from '../context/StoreContext.jsx'
import SizeGuide, { SIZE_CHART } from '../components/SizeGuide.jsx'
import Mannequin3D from '../components/Mannequin3D.jsx'
import ModelControls from '../components/ModelControls.jsx'
import { artImages } from '../art.js'
import { useCart } from '../context/CartContext.jsx'
import ProductCard from '../components/ProductCard.jsx'
const STATUS_STYLES = {
  disponible: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'pocas-unidades': 'bg-amber-50 text-amber-700 border-amber-200',
  agotado: 'bg-red-50 text-red-600 border-red-200',
}
const STATUS_LABELS = {
  disponible: 'Disponible',
  'pocas-unidades': 'Quedan pocas unidades',
  agotado: 'Agotado',
}
export default function ProductDetail({ product, onNavigate, onViewProduct }) {
  var _a
  const { add, restante } = useCart()
  const [aviso, setAviso] = useState('')
  const [selectedImg, setSelectedImg] = useState(0)
  const [selectedSize, setSelectedSize] = useState(null)
  const [selectedColor, setSelectedColor] = useState(product.colors[0])
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [sizeError, setSizeError] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [view, setView] = useState('fotos')
  const [model, setModel] = useState({
    heightCm: 107,
    build: 1,
    gender: product.gender === 'niña' ? 'niña' : 'niño',
  })
  // largo de la prenda según la talla elegida (si no hay talla, le queda a la medida)
  const sizeRow = selectedSize ? SIZE_CHART.find((r) => r.size === selectedSize) : null
  const garmentCm = sizeRow
    ? Math.min(model.heightCm * 1.12, Math.max(model.heightCm * 0.86, (sizeRow.min + sizeRow.max) / 2 + 2))
    : model.heightCm
  const artMode = !!product.art && !!product.images[0]?.startsWith('data:image/svg+xml')
  const gallery = useMemo(
    () => (artMode ? artImages(product.art, selectedColor.hex, selectedColor.name) : product.images),
    [artMode, product, selectedColor],
  )
  const { products: PRODUCTS } = useStore()
  const related = PRODUCTS.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.gender === product.gender),
  ).slice(0, 4)
  const elegirTalla = (t) => {
    setSelectedSize(t)
    setAviso('')
    setQty((q) => Math.max(1, Math.min(q, product.stock[t])))
  }
  const handleAdd = () => {
    if (!selectedSize) {
      setSizeError(true)
      return
    }
    setSizeError(false)
    if (!add(product, selectedSize, selectedColor, qty)) {
      const n = restante(product, selectedSize)
      setAviso(
        n > 0
          ? `Solo puedes agregar ${n} más de esta talla.`
          : 'Ya tienes en el pedido todas las unidades de esta talla.',
      )
      return
    }
    setAviso('')
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }
  const handleBuyNow = () => {
    if (!selectedSize) {
      setSizeError(true)
      return
    }
    setSizeError(false)
    if (!add(product, selectedSize, selectedColor, qty)) {
      const n = restante(product, selectedSize)
      setAviso(
        n > 0
          ? `Solo puedes agregar ${n} más de esta talla.`
          : 'Ya tienes en el pedido todas las unidades de esta talla.',
      )
      return
    }
    setAviso('')
    onNavigate('cart')
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mb-6 flex-wrap">
        <button onClick={() => onNavigate('home')} className="hover:text-[var(--primary)]">
          Inicio
        </button>
        <span>›</span>
        <button onClick={() => onNavigate('catalog')} className="hover:text-[var(--primary)]">
          Catálogo
        </button>
        <span>›</span>
        <span className="text-[var(--foreground)] font-600 truncate max-w-[200px]">{product.name}</span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <div role="tablist" aria-label="Vista de la prenda" className="inline-flex gap-1 bg-[#FBF3F7] p-1 rounded-lg">
            {[
              ['fotos', 'Fotos'],
              ['3d', 'Vista 3D'],
            ].map(([v, l]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`h-9 px-4 rounded-md text-sm font-500 inline-flex items-center gap-1.5 ${view === v ? 'bg-white text-[#3B1232] shadow-[0_1px_2px_rgba(59,18,50,.12)]' : 'text-[#7A6671] hover:text-[#3B1232]'}`}
              >
                {v === '3d' && (
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
                    <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
                  </svg>
                )}
                {l}
                {v === '3d' && (
                  <span className="text-[11px] font-600 text-white bg-[#D6255F] rounded px-1.5 leading-4">Nuevo</span>
                )}
              </button>
            ))}
          </div>
          <div className="aspect-[4/5] bg-[var(--muted)] rounded-2xl overflow-hidden relative">
            {view === '3d' ? (
              <Mannequin3D
                product={product}
                colorHex={selectedColor.hex}
                colorName={selectedColor.name}
                settings={model}
                garmentHeightCm={garmentCm}
              />
            ) : (
              <img src={gallery[selectedImg] || gallery[0]} alt={product.name} className="w-full h-full object-cover" />
            )}
            {view === 'fotos' && product.isNew && (
              <span className="absolute top-4 left-4 bg-[var(--secondary)] text-[#3B1232] text-xs font-800 px-3 py-1 rounded-lg">
                Nuevo
              </span>
            )}
            {view === 'fotos' && product.isOnSale && (
              <span className="absolute top-4 left-4 bg-[#FCE4EE] text-red-600 text-xs font-800 px-3 py-1 rounded-lg">
                Oferta
              </span>
            )}
          </div>
          {view === '3d' && (
            <ModelControls
              settings={model}
              onChange={setModel}
              available={product.sizes}
              selectedSize={selectedSize}
              onPickSize={(sz) => {
                elegirTalla(sz)
                setSizeError(false)
              }}
            />
          )}
          {view === 'fotos' && gallery.length > 1 && (
            <div className="flex gap-3">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImg(i)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${i === selectedImg ? 'border-[var(--primary)]' : 'border-[var(--border)]'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div>
            <p className="text-xs font-700 uppercase tracking-widest text-[var(--muted-foreground)]">
              {product.ref}
              {' · '}
              {product.category}
            </p>
            <h1 className="font-800 text-3xl text-[var(--foreground)] mt-2 leading-tight">{product.name}</h1>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-800 text-3xl text-[var(--foreground)]">{formatPrice(product.price)}</span>
            {product.originalPrice && (
              <span className="text-lg text-[var(--muted-foreground)] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            {product.originalPrice && (
              <span className="bg-red-50 text-red-600 text-xs font-700 px-2 py-0.5 rounded-lg">
                -{Math.round((1 - product.price / product.originalPrice) * 100)}% off
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center text-xs font-700 px-3 py-1.5 rounded-lg border ${STATUS_STYLES[product.status]}`}
            >
              {STATUS_LABELS[product.status]}
            </span>
            <span className="text-xs bg-[var(--muted)] text-[var(--muted-foreground)] px-3 py-1.5 rounded-lg font-600">
              {'Edad: '}
              {product.ageRange}
            </span>
          </div>
          <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{product.description}</p>
          <div>
            <p className="text-sm font-700 text-[var(--foreground)] mb-2">
              {'Color: '}
              <span className="font-400 text-[var(--muted-foreground)]">{selectedColor.name}</span>
              {view === 'fotos' && (
                <button
                  type="button"
                  onClick={() => setView('3d')}
                  className="ml-3 font-500 text-[#D6255F] hover:underline underline-offset-4"
                >
                  Ver cómo queda puesta en 3D
                </button>
              )}
            </p>
            <div className="flex gap-2 flex-wrap">
              {product.colors.map((color) => (
                <button
                  key={color.name}
                  onClick={() => setSelectedColor(color)}
                  aria-label={`Color ${color.name}`}
                  aria-pressed={selectedColor.name === color.name}
                  className={`w-9 h-9 rounded-full border-4 transition-all hover:scale-115 ${selectedColor.name === color.name ? 'border-[var(--foreground)] scale-110' : 'border-white shadow'}`}
                  style={{
                    background: color.hex,
                  }}
                  title={color.name}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className={`text-sm font-600 ${sizeError ? 'text-[#B42318]' : 'text-[#3B1232]'}`}>
                Talla (años){sizeError && <span className="font-400">: elige una talla para continuar</span>}
              </p>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-sm font-600 text-[#D6255F] hover:text-[#AE1A4B] underline underline-offset-4 decoration-[#D6255F]/40"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M3 8h18v8H3z" />
                  <path d="M7 8v3M11 8v4M15 8v3M19 8v4" />
                </svg>
                Guía de tallas
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => {
                    elegirTalla(size)
                    setSizeError(false)
                  }}
                  aria-pressed={selectedSize === size}
                  className={`w-12 h-12 rounded-lg font-600 text-[15px] border transition-all hover:-translate-y-0.5 ${selectedSize === size ? 'bg-[#3B1232] text-white border-[#3B1232]' : 'bg-white text-[#2B1A25] border-[#F0E3EA] hover:border-[#3B1232]'}`}
                >
                  {size}
                </button>
              ))}
            </div>
            {selectedSize &&
              SIZE_CHART.find((r) => r.size === selectedSize) &&
              (() => {
                const r = SIZE_CHART.find((x) => x.size === selectedSize)
                return (
                  <p className="mt-2 text-sm text-[#7A6671]">
                    {'Talla '}
                    {r.size}
                    {': para niños de '}
                    {r.min}
                    {' a '}
                    {r.max}
                    {' cm de estatura, pecho '}
                    {r.chest}
                    {' cm. '}
                    {product.stock[r.size] <= 3 && `Quedan ${product.stock[r.size]}.`}
                  </p>
                )
              })()}
            {!selectedSize && (
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="mt-2 text-sm text-[#7A6671] hover:text-[#3B1232]"
              >
                ¿No sabes cuál pedir? Escribe la estatura y te decimos la talla.
              </button>
            )}
          </div>
          {guideOpen && (
            <SizeGuide
              productName={product.name}
              available={product.sizes}
              selected={selectedSize}
              onPick={(sz) => {
                elegirTalla(sz)
                setSizeError(false)
              }}
              onClose={() => setGuideOpen(false)}
            />
          )}
          <div>
            <p className="text-sm font-700 text-[var(--foreground)] mb-2">Cantidad</p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-full bg-[var(--muted)] text-[var(--foreground)] font-700 text-xl hover:bg-[var(--border)] transition-colors flex items-center justify-center"
              >
                −
              </button>
              <span className="w-10 text-center font-700 text-lg">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(q + 1, selectedSize ? product.stock[selectedSize] : 99))}
                className="w-10 h-10 rounded-full bg-[var(--muted)] text-[var(--foreground)] font-700 text-xl hover:bg-[var(--border)] transition-colors flex items-center justify-center"
              >
                +
              </button>
            </div>
          </div>
          {aviso && (
            <p role="alert" className="text-sm text-[#B42318]">
              {aviso}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={product.status === 'agotado'}
              className={`shine flex-1 py-4 rounded-lg font-700 text-sm transition-all ${product.status === 'agotado' ? 'bg-[var(--muted)] text-[var(--muted-foreground)] cursor-not-allowed' : added ? 'bg-[#3B1232] text-white' : 'bg-[var(--primary)] text-white hover:bg-[#AE1A4B] hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(214,37,95,.7)] shadow-md'}`}
            >
              {product.status === 'agotado' ? 'Agotado' : added ? 'Agregado al pedido' : 'Agregar al pedido'}
            </button>
            <button
              onClick={handleBuyNow}
              disabled={product.status === 'agotado'}
              className="shine flex-1 py-4 rounded-lg font-700 text-sm bg-[#3B1232] text-white hover:bg-[#521A45] hover:-translate-y-0.5 transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Comprar ahora
            </button>
          </div>
          <a
            href={waUrl(`Hola, me interesa el producto ${product.name} (${product.ref}) de INQUIERAS`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 rounded-lg border border-[#25D366] text-[#25D366] font-700 text-sm hover:bg-[#25D366] hover:text-white transition-all"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Consultar por WhatsApp
          </a>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="font-700 text-2xl text-[var(--foreground)] mb-6">También te puede gustar</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} onView={onViewProduct} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
