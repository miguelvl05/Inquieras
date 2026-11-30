import { useState, useMemo } from 'react'
import ProductCard from '../components/ProductCard.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { IconClose, IconSearch, IconFilter } from '../icons.jsx'
const SORT_OPTIONS = [
  {
    value: 'destacados',
    label: 'Destacados',
  },
  {
    value: 'precio-asc',
    label: 'Precio: menor a mayor',
  },
  {
    value: 'precio-desc',
    label: 'Precio: mayor a menor',
  },
  {
    value: 'nuevos',
    label: 'Más nuevos',
  },
]
const GENDER_OPTIONS = ['Todos', 'Niñas', 'Niños', 'Unisex']
const SIZE_OPTIONS = ['2', '3', '4', '5', '6', '7', '8']
const STATUS_OPTIONS = ['Todos', 'Disponible', 'Pocas unidades', 'Agotado']
const COLLECTION_OPTIONS = ['Todos', 'Nuevos', 'Más vendidos', 'Ofertas']
const Group = ({ title, children }) => (
  <fieldset className="py-5 border-b border-[#F0E3EA] last:border-0">
    <legend className="text-[15px] font-600 text-[#3B1232] mb-3 float-left w-full">{title}</legend>
    <div className="clear-both">{children}</div>
  </fieldset>
)
const Radios = ({ name, options, value, onChange, counts }) => (
  <div className="flex flex-col gap-1">
    {options.map((o) => (
      <label
        key={o}
        className={`flex items-center justify-between gap-2 cursor-pointer rounded-md px-2 py-1.5 -mx-2 text-[15px] ${value === o ? 'text-[#D6255F] font-500' : 'text-[#2B1A25] hover:bg-[#FBF3F7]'}`}
      >
        <span className="flex items-center gap-2.5">
          <input
            type="radio"
            name={name}
            checked={value === o}
            onChange={() => onChange(o)}
            className="accent-[#D6255F] w-4 h-4"
          />
          {o}
        </span>
        {counts && o !== 'Todos' && <span className="text-[13px] text-[#7A6671]">{counts(o)}</span>}
      </label>
    ))}
  </div>
)
export default function Catalog({ onNavigate, onViewProduct, initialFilter }) {
  const { products: PRODUCTS } = useStore()
  const USO_OPTIONS = ['Todos', ...new Set(PRODUCTS.map((p) => p.uso))]
  const CATEGORY_OPTIONS = ['Todos', ...Array.from(new Set(PRODUCTS.map((p) => p.category)))]
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('destacados')
  const f = initialFilter || ''
  const [filterGender, setFilterGender] = useState(f === 'ninas' ? 'Niñas' : f === 'ninos' ? 'Niños' : 'Todos')
  const [filterCategory, setFilterCategory] = useState(
    f.startsWith('cat-') ? f.slice(4) : f === 'vestidos' ? 'Vestidos' : f === 'conjuntos' ? 'Conjuntos' : 'Todos',
  )
  const [filterSizes, setFilterSizes] = useState(f.startsWith('talla-') ? [f.slice(6)] : [])
  const [filterUso, setFilterUso] = useState('Todos')
  const [filterStatus, setFilterStatus] = useState('Todos')
  const [filterCollection, setFilterCollection] = useState(
    f === 'nuevos' ? 'Nuevos' : f === 'ofertas' ? 'Ofertas' : 'Todos',
  )
  const [priceMax, setPriceMax] = useState(200000)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const toggleSize = (s) => setFilterSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  const filtered = useMemo(() => {
    let result = [...PRODUCTS]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.ref.toLowerCase().includes(q) || p.category.toLowerCase().includes(q),
      )
    }
    if (filterGender !== 'Todos') {
      const map = {
        Niñas: 'niña',
        Niños: 'niño',
        Unisex: 'unisex',
      }
      result = result.filter((p) => p.gender === map[filterGender])
    }
    if (filterCategory !== 'Todos') {
      result = result.filter((p) => p.category === filterCategory)
    }
    if (filterSizes.length > 0) {
      result = result.filter((p) => filterSizes.some((s) => p.sizes.includes(s)))
    }
    if (filterUso !== 'Todos') result = result.filter((p) => p.uso === filterUso)
    if (filterStatus !== 'Todos') {
      const map = {
        Disponible: 'disponible',
        'Pocas unidades': 'pocas-unidades',
        Agotado: 'agotado',
      }
      result = result.filter((p) => p.status === map[filterStatus])
    }
    if (filterCollection !== 'Todos') {
      if (filterCollection === 'Nuevos') result = result.filter((p) => p.isNew)
      if (filterCollection === 'Más vendidos') result = result.filter((p) => p.isBestSeller)
      if (filterCollection === 'Ofertas') result = result.filter((p) => p.isOnSale)
    }
    result = result.filter((p) => p.price <= priceMax)
    if (sort === 'precio-asc') result.sort((a, b) => a.price - b.price)
    if (sort === 'precio-desc') result.sort((a, b) => b.price - a.price)
    if (sort === 'nuevos') result = [...result.filter((p) => p.isNew), ...result.filter((p) => !p.isNew)]
    if (sort === 'destacados')
      result = [...result.filter((p) => p.isBestSeller), ...result.filter((p) => !p.isBestSeller)]
    return result
  }, [
    PRODUCTS,
    search,
    sort,
    filterGender,
    filterCategory,
    filterSizes,
    filterUso,
    filterStatus,
    filterCollection,
    priceMax,
  ])
  const activeCount = [
    filterGender !== 'Todos',
    filterCategory !== 'Todos',
    filterSizes.length > 0,
    filterUso !== 'Todos',
    filterStatus !== 'Todos',
    filterCollection !== 'Todos',
    priceMax < 200000,
  ].filter(Boolean).length
  const resetFilters = () => {
    setFilterGender('Todos')
    setFilterCategory('Todos')
    setFilterSizes([])
    setFilterUso('Todos')
    setFilterStatus('Todos')
    setFilterCollection('Todos')
    setPriceMax(200000)
    setSearch('')
  }
  const panel = (
    <div>
      <Group title="Categoría">
        <Radios
          name="category"
          options={CATEGORY_OPTIONS}
          value={filterCategory}
          onChange={setFilterCategory}
          counts={(o) => PRODUCTS.filter((p) => p.category === o).length}
        />
      </Group>
      <Group title="Para">
        <Radios name="gender" options={GENDER_OPTIONS} value={filterGender} onChange={setFilterGender} />
      </Group>
      <Group title="Uso">
        <Radios name="uso" options={USO_OPTIONS} value={filterUso} onChange={setFilterUso} />
      </Group>
      <Group title="Talla (años)">
        <div className="grid grid-cols-4 gap-1.5">
          {SIZE_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => toggleSize(s)}
              aria-pressed={filterSizes.includes(s)}
              className={`h-10 rounded-md text-[15px] font-600 border ${filterSizes.includes(s) ? 'bg-[#3B1232] text-white border-[#3B1232]' : 'bg-white text-[#2B1A25] border-[#F0E3EA] hover:border-[#3B1232]'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Precio">
        <div className="flex justify-between text-sm text-[#7A6671] mb-3">
          <span>Hasta</span>
          <span className="font-600 text-[#3B1232]">${priceMax.toLocaleString('es-CO')}</span>
        </div>
        <input
          type="range"
          min={30000}
          max={200000}
          step={5000}
          value={priceMax}
          onChange={(e) => setPriceMax(+e.target.value)}
          className="w-full"
          aria-label="Precio máximo"
        />
      </Group>
      <Group title="Colección">
        <Radios
          name="collection"
          options={COLLECTION_OPTIONS}
          value={filterCollection}
          onChange={setFilterCollection}
        />
      </Group>
      <Group title="Disponibilidad">
        <Radios name="status" options={STATUS_OPTIONS} value={filterStatus} onChange={setFilterStatus} />
      </Group>
      {activeCount > 0 && (
        <button
          onClick={resetFilters}
          className="mt-4 w-full h-11 rounded-lg border border-[#3B1232] text-[#3B1232] text-sm font-600 hover:bg-[#3B1232] hover:text-white"
        >
          Quitar filtros ({activeCount})
        </button>
      )}
    </div>
  )
  const title =
    filterGender !== 'Todos' && filterCategory === 'Todos'
      ? `Ropa para ${filterGender.toLowerCase()}`
      : filterCategory !== 'Todos'
        ? filterCategory
        : filterCollection === 'Ofertas'
          ? 'Ofertas'
          : filterCollection === 'Nuevos'
            ? 'Recién llegados'
            : filterSizes.length === 1
              ? `Talla ${filterSizes[0]}`
              : 'Catálogo'
  return (
    <div>
      <section className="bg-[#FBF3F7] border-b border-[#F0E3EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <nav className="flex items-center gap-2 text-sm text-[#7A6671] mb-3" aria-label="Ruta">
            <button onClick={() => onNavigate('home')} className="hover:text-[#D6255F]">
              Inicio
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#3B1232]">Catálogo</span>
          </nav>
          <h1 className="text-4xl sm:text-5xl font-800">{title}</h1>
          <p className="mt-2 text-[#5B4954]">
            Filtra por talla, categoría o precio para encontrar la prenda que buscas.
          </p>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex gap-10">
        <aside className="hidden lg:block w-64 shrink-0" aria-label="Filtros">
          <div className="sticky top-32">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-lg font-700">Filtrar</h2>
              {activeCount > 0 && (
                <span className="text-sm text-[#D6255F] font-600">
                  {activeCount}
                  {' activos'}
                </span>
              )}
            </div>
            {panel}
          </div>
        </aside>
        {filtersOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
            <div className="absolute inset-0 bg-[#3B1232]/50" onClick={() => setFiltersOpen(false)} />
            <div className="absolute right-0 top-0 bottom-0 w-[86%] max-w-sm bg-white overflow-y-auto px-6 pb-8">
              <div className="sticky top-0 bg-white flex items-center justify-between py-5 border-b border-[#F0E3EA]">
                <h2 className="text-lg font-700">Filtrar</h2>
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="w-10 h-10 grid place-items-center rounded-lg bg-[#FBF3F7]"
                  aria-label="Cerrar filtros"
                >
                  <IconClose className="w-5 h-5" />
                </button>
              </div>
              {panel}
              <button
                onClick={() => setFiltersOpen(false)}
                className="mt-6 w-full h-12 rounded-lg bg-[#D6255F] text-white font-600"
              >
                {'Ver '}
                {filtered.length}
                {' prendas'}
              </button>
            </div>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-8">
            <p className="text-[15px] text-[#7A6671] mr-auto">
              <span className="font-600 text-[#3B1232]">{filtered.length}</span>{' '}
              {filtered.length === 1 ? 'prenda' : 'prendas'}
            </p>
            <div className="relative order-last sm:order-none w-full sm:w-auto">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7A6671]" />
              <input
                type="search"
                placeholder="Buscar en el catálogo"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar en el catálogo"
                className="pl-9 pr-3 h-11 w-full sm:w-60 border border-[#F0E3EA] rounded-lg text-sm outline-none focus:border-[#3B1232]"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#7A6671]">
              <span className="hidden sm:inline">Ordenar por</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-11 px-3 border border-[#F0E3EA] rounded-lg text-sm text-[#3B1232] font-500 outline-none focus:border-[#3B1232] bg-white cursor-pointer"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => setFiltersOpen(true)}
              className="lg:hidden h-11 px-4 rounded-lg bg-[#3B1232] text-white text-sm font-600 inline-flex items-center gap-2"
            >
              <IconFilter className="w-4 h-4" />
              {' Filtrar '}
              {activeCount > 0 && `(${activeCount})`}
            </button>
          </div>
          {filtered.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-[#DEC8D4] rounded-xl">
              <h3 className="text-xl font-700 mb-2">Ninguna prenda coincide con estos filtros</h3>
              <p className="text-[#7A6671] mb-6">Prueba con otra talla o sube el precio máximo.</p>
              <button
                onClick={resetFilters}
                className="h-11 px-6 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B]"
              >
                Quitar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10">
              {filtered.map((product, i) => (
                <div
                  key={product.id}
                  data-reveal
                  style={{
                    transitionDelay: `${(i % 3) * 70}ms`,
                  }}
                >
                  <ProductCard product={product} onView={onViewProduct} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
