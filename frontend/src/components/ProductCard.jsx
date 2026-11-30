import { useState } from 'react'
import { formatPrice } from '../formato.js'
import { useCart } from '../context/CartContext.jsx'
import { IconCheck } from '../icons.jsx'
import { artImages } from '../art.js'
export default function ProductCard({ product, onView }) {
  var _a
  const { add } = useCart()
  const [lleno, setLleno] = useState(false)
  const [selectedSize, setSelectedSize] = useState(null)
  const [added, setAdded] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [preview, setPreview] = useState(null)
  const artMode = !!product.art && !!product.images[0]?.startsWith('data:image/svg+xml')
  const showColor = (i) => {
    if (!artMode || i === 0) {
      setPreview(null)
      return
    }
    const c = product.colors[i]
    setPreview(artImages(product.art, c.hex, c.name)[0])
  }
  const soldOut = product.status === 'agotado'
  const discount = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0
  const handleAdd = (e) => {
    e.stopPropagation()
    if (soldOut) return
    if (!selectedSize) {
      setSelectedSize(product.sizes[0])
      return
    }
    if (!add(product, selectedSize, product.colors[0], 1)) {
      setLleno(true)
      setTimeout(() => setLleno(false), 2200)
      return
    }
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }
  return (
    <article
      className="lift group flex flex-col cursor-pointer"
      onClick={() => onView(product)}
      onMouseLeave={() => setPreview(null)}
    >
      <div className="lift-img relative aspect-[4/5] rounded-xl bg-[#FBF3F7] overflow-hidden">
        {!imgError ? (
          <img
            src={preview || product.images[0]}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${soldOut ? 'grayscale opacity-70' : ''}`}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-[#7A6671] text-sm">Sin foto</div>
        )}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="bg-[#D6255F] text-white text-xs font-700 px-2 py-1 rounded-md">-{discount}%</span>
          )}
          {product.isNew && (
            <span className="bg-white text-[#3B1232] text-xs font-600 px-2 py-1 rounded-md">Nuevo</span>
          )}
          {soldOut && <span className="bg-[#3B1232] text-white text-xs font-600 px-2 py-1 rounded-md">Agotado</span>}
          {product.status === 'pocas-unidades' && (
            <span className="bg-white text-[#AE1A4B] text-xs font-600 px-2 py-1 rounded-md">Quedan pocas</span>
          )}
        </div>
        {!soldOut && (
          <div
            className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#3B1232]/70 to-transparent translate-y-full group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-300 hidden sm:block"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-white text-xs font-500 mb-1.5">Elige la talla</p>
            <div className="flex flex-wrap gap-1">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={selectedSize === size}
                  className={`min-w-8 h-8 px-1.5 rounded-md text-sm font-600 ${selectedSize === size ? 'bg-[#D6255F] text-white' : 'bg-white text-[#3B1232] hover:bg-[#FCE4EE]'}`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="pt-3.5 flex flex-col flex-1">
        <p className="flex justify-between gap-2 text-[13px] text-[#7A6671]">
          <span>{product.category}</span>
          <span>{product.ageRange}</span>
        </p>
        <h3 className="mt-0.5 text-[16px] font-500 text-[#2B1A25] tracking-normal leading-snug line-clamp-2">
          {product.name}
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5">
          {product.colors.slice(0, 4).map((c, i) => (
            <button
              key={c.name}
              type="button"
              title={c.name}
              aria-label={`Ver en color ${c.name}`}
              onMouseEnter={() => showColor(i)}
              onFocus={() => showColor(i)}
              onClick={(e) => {
                e.stopPropagation()
                showColor(i)
              }}
              className="w-4 h-4 rounded-full ring-1 ring-[#F0E3EA] hover:ring-2 hover:ring-[#3B1232] hover:scale-125 transition-all"
              style={{
                background: c.hex,
              }}
            />
          ))}
        </div>
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div className="leading-tight">
            <p className="text-lg font-700 text-[#D6255F]">{formatPrice(product.price)}</p>
            {product.originalPrice && (
              <p className="text-[13px] text-[#7A6671] line-through">{formatPrice(product.originalPrice)}</p>
            )}
          </div>
          <button
            onClick={handleAdd}
            disabled={soldOut}
            className={`h-9 px-3.5 rounded-md text-[13px] font-600 whitespace-nowrap ${soldOut ? 'bg-[#FBF3F7] text-[#7A6671] cursor-not-allowed' : added ? 'bg-[#3B1232] text-white' : 'bg-[#D6255F] text-white hover:bg-[#AE1A4B]'}`}
          >
            {soldOut ? (
              'Agotado'
            ) : lleno ? (
              'Sin más unidades'
            ) : added ? (
              <span className="flex items-center gap-1">
                <IconCheck className="w-4 h-4" />
                {' Agregado'}
              </span>
            ) : selectedSize ? (
              `Agregar talla ${selectedSize}`
            ) : (
              'Agregar'
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
