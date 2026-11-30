import { waUrl } from '../contacto.js'
import { useState } from 'react'
import ProductCard from '../components/ProductCard.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { IconWhatsApp } from '../icons.jsx'
const SIZES = ['2', '3', '4', '5', '6', '7', '8']
const TABS = [
  {
    id: 'todos',
    label: 'Todos',
  },
  {
    id: 'ninas',
    label: 'Niñas',
  },
  {
    id: 'ninos',
    label: 'Niños',
  },
  {
    id: 'nuevos',
    label: 'Recién llegados',
  },
]
export default function Home({ onNavigate, onViewProduct }) {
  const [tab, setTab] = useState('todos')
  const [m, setM] = useState({
    x: 0,
    y: 0,
  })
  const { products: PRODUCTS } = useStore()
  const pic = (i) => {
    var _a
    return (PRODUCTS[i] || PRODUCTS[0])?.images[0] || ''
  }
  const byTab = PRODUCTS.filter((p) =>
    tab === 'ninas' ? p.gender === 'niña' : tab === 'ninos' ? p.gender === 'niño' : tab === 'nuevos' ? p.isNew : true,
  )
  const featured = (
    tab === 'todos' ? [...byTab.filter((p) => p.isBestSeller), ...byTab.filter((p) => !p.isBestSeller)] : byTab
  ).slice(0, 8)
  const categories = Array.from(new Set(PRODUCTS.map((p) => p.category)))
    .map((c) => ({
      name: c,
      count: PRODUCTS.filter((p) => p.category === c).length,
    }))
    .sort((a, b) => b.count - a.count)
  const sizeCount = (s) => PRODUCTS.filter((p) => p.sizes.includes(s) && p.status !== 'agotado').length
  return (
    <div>
      <section
        className="relative bg-[#FBF3F7] overflow-hidden"
        onMouseMove={(e) => {
          const rc = e.currentTarget.getBoundingClientRect()
          setM({
            x: (e.clientX - rc.left) / rc.width - 0.5,
            y: (e.clientY - rc.top) / rc.height - 0.5,
          })
        }}
        onMouseLeave={() =>
          setM({
            x: 0,
            y: 0,
          })
        }
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 pt-14 pb-16 lg:py-0 lg:min-h-[560px]">
          <div className="lg:col-span-6 rise">
            <p className="text-[15px] font-500 text-[#D6255F] mb-4">Colección de temporada, tallas 2 a 8</p>
            <h1 className="text-[2.6rem] sm:text-6xl font-800 text-[#3B1232] leading-[1.02] tracking-[-0.035em] max-w-[13ch]">
              Ropa que aguanta todo lo que juegan
            </h1>
            <p className="mt-6 text-lg text-[#5B4954] leading-relaxed max-w-[46ch]">
              Vestidos, conjuntos y básicos en algodón para niñas y niños, confeccionados en Colombia. Pide por WhatsApp
              y te lo enviamos a casa.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('catalog')}
                className="shine h-12 px-7 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B] transition-colors"
              >
                Ver catálogo
              </button>
              <a
                href={waUrl('Hola, quiero ayuda para elegir una talla')}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-6 rounded-lg border border-[#3B1232] text-[#3B1232] font-600 inline-flex items-center gap-2 hover:bg-[#3B1232] hover:text-white"
              >
                <IconWhatsApp className="w-5 h-5" />
                {' Pedir por WhatsApp'}
              </a>
            </div>
          </div>
          <div className="lg:col-span-6 relative h-[380px] sm:h-[460px] lg:h-[560px] rise rise-2" aria-hidden="true">
            <div
              className="absolute right-[6%] top-[12%] w-[62%] aspect-square rounded-full bg-[#D6255F] transition-transform duration-300 ease-out"
              style={{
                transform: `translate(${m.x * -18}px, ${m.y * -14}px)`,
              }}
            />
            <div
              className="absolute right-[2%] bottom-[8%] w-24 h-24 rounded-full border-[10px] border-[#3B1232]/10 transition-transform duration-300 ease-out"
              style={{
                transform: `translate(${m.x * 40}px, ${m.y * 30}px) rotate(${m.x * 40}deg)`,
              }}
            />
            <img
              src={pic(0)}
              alt=""
              className="absolute left-[8%] lg:left-[4%] bottom-0 w-[46%] h-[86%] object-cover rounded-t-full shadow-[0_30px_60px_-30px_rgba(59,18,50,.45)] transition-transform duration-300 ease-out"
              style={{
                transform: `translate(${m.x * 14}px, ${m.y * 8}px)`,
              }}
            />
            <img
              src={pic(7)}
              alt=""
              className="absolute right-[10%] bottom-0 w-[40%] h-[70%] object-cover rounded-t-full border-[6px] border-[#FBF3F7] transition-transform duration-300 ease-out"
              style={{
                transform: `translate(${m.x * 28}px, ${m.y * 16}px)`,
              }}
            />
          </div>
        </div>
      </section>
      <section className="cinta" aria-labelledby="cinta-titulo">
        <div className="cinta-ticks" />
        <div className="cinta-ticks cinta-ticks-bottom" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-9 flex flex-col md:flex-row md:items-center gap-6">
          <div className="md:w-56 shrink-0">
            <h2 id="cinta-titulo" className="text-white text-2xl font-700">
              Compra por talla
            </h2>
            <p className="text-white/60 text-sm mt-1">La talla es la edad en años.</p>
          </div>
          <div className="flex-1 grid grid-cols-7">
            {SIZES.map((s) => (
              <button
                key={s}
                onClick={() => onNavigate('catalog', `talla-${s}`)}
                className="cinta-stop pt-6 pb-2 text-center border-l border-white/15 last:border-r"
                aria-label={`Ver prendas talla ${s}, ${sizeCount(s)} disponibles`}
              >
                <span className="cinta-num block text-4xl sm:text-5xl font-800 leading-none text-white transition-colors">
                  {s}
                </span>
                <span className="block mt-2 text-[12px] sm:text-[13px] text-white/60">
                  {sizeCount(s)}
                  {' prendas'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16" data-reveal>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-700 mr-3">Categorías</h2>
          {categories.map((c) => (
            <button
              key={c.name}
              onClick={() => onNavigate('catalog', `cat-${c.name}`)}
              className="group/cat h-10 px-4 rounded-lg border border-[#F0E3EA] text-[15px] text-[#2B1A25] hover:bg-[#3B1232] hover:border-[#3B1232] hover:text-white hover:-translate-y-0.5 transition-all inline-flex items-center gap-2"
            >
              {c.name}
              <span className="text-[13px] text-[#7A6671] group-hover/cat:text-white/70 transition-colors">
                {c.count}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8" data-reveal>
          <div>
            <h2 className="text-3xl sm:text-4xl font-700">Lo más pedido</h2>
            <p className="mt-2 text-[#7A6671]">Las favoritas de la colección, en todas las tallas.</p>
          </div>
          <div
            role="tablist"
            className="flex gap-1 bg-[#FBF3F7] p-1 rounded-lg self-start sm:self-auto overflow-x-auto"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`h-9 px-4 rounded-md text-sm font-500 whitespace-nowrap ${tab === t.id ? 'bg-white text-[#3B1232] shadow-[0_1px_2px_rgba(59,18,50,.12)]' : 'text-[#7A6671] hover:text-[#3B1232]'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {featured.map((product, i) => (
            <div
              key={`${tab}-${product.id}`}
              data-reveal
              style={{
                transitionDelay: `${(i % 4) * 70}ms`,
              }}
            >
              <ProductCard product={product} onView={onViewProduct} />
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <button
            onClick={() => onNavigate('catalog')}
            className="shine h-12 px-8 rounded-lg border border-[#F0E3EA] text-[#3B1232] font-600 hover:border-[#3B1232] hover:bg-[#3B1232] hover:text-white transition-colors"
          >
            {'Ver las '}
            {PRODUCTS.length}
            {' prendas del catálogo'}
          </button>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            id: 'ninas',
            title: 'Niñas',
            desc: 'Vestidos, faldas de tul, blusas bordadas y conjuntos para todos los días.',
            img: pic(0),
            bg: 'bg-[#FCE4EE]',
          },
          {
            id: 'ninos',
            title: 'Niños',
            desc: 'Camisas, pantalones cargo, bermudas y conjuntos que resisten el recreo.',
            img: pic(8),
            bg: 'bg-[#F4E3EE]',
          },
        ].map((c) => (
          <button
            key={c.id}
            onClick={() => onNavigate('catalog', c.id)}
            data-reveal
            className={`group relative overflow-hidden rounded-2xl ${c.bg} text-left grid grid-cols-5 min-h-[260px] hover:shadow-[0_24px_50px_-28px_rgba(59,18,50,.5)] transition-shadow`}
          >
            <div className="col-span-3 p-7 sm:p-9 flex flex-col justify-center">
              <h3 className="text-3xl sm:text-4xl font-800">{c.title}</h3>
              <p className="mt-3 text-[15px] text-[#5B4954] leading-relaxed">{c.desc}</p>
              <span className="mt-6 self-start h-10 px-5 rounded-lg bg-[#3B1232] text-white text-sm font-600 inline-flex items-center group-hover:bg-[#D6255F]">
                {'Ver '}
                {c.title.toLowerCase()}
              </span>
            </div>
            <div className="col-span-2 relative">
              <img
                src={c.img}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 group-hover:rotate-2"
              />
            </div>
          </button>
        ))}
      </section>
    </div>
  )
}
