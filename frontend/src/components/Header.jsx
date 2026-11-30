import { waUrl, telefono } from '../contacto.js'
import { useState, useRef, useEffect } from 'react'
import { useCart } from '../context/CartContext.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { LOGO_SRC } from '../logo.js'
import { IconPhone, IconTruck, IconSearch, IconWhatsApp, IconUser, IconBag, IconClose, IconMenu } from '../icons.jsx'
const NAV_LINKS = [
  {
    label: 'Inicio',
    page: 'home',
  },
  {
    label: 'Niñas',
    page: 'catalog',
    extra: 'ninas',
  },
  {
    label: 'Niños',
    page: 'catalog',
    extra: 'ninos',
  },
  {
    label: 'Conjuntos',
    page: 'catalog',
    extra: 'conjuntos',
  },
  {
    label: 'Ofertas',
    page: 'catalog',
    extra: 'ofertas',
  },
  {
    label: 'Nosotros',
    page: 'about',
  },
  {
    label: 'Contacto',
    page: 'contact',
  },
]
export default function Header({ currentPage, onNavigate, searchQuery, onSearch }) {
  const { count } = useCart()
  const { isAdmin } = useStore()
  // el carrito se sacude cuando se agrega algo
  const [shake, setShake] = useState(0)
  const prevCount = useRef(count)
  useEffect(() => {
    if (count > prevCount.current) setShake((k) => k + 1)
    prevCount.current = count
  }, [count])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [localQuery, setLocalQuery] = useState(searchQuery)
  const handleSearch = (e) => {
    e.preventDefault()
    if (localQuery.trim()) {
      onSearch(localQuery)
      setMobileOpen(false)
    }
  }
  return (
    <header className="sticky top-0 z-50 bg-white">
      <div className="bg-[#3B1232] text-white/85 text-[13px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <a
            href={waUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 hover:text-white"
          >
            <IconPhone className="w-3.5 h-3.5" /> {telefono()}
          </a>
          <p className="flex items-center gap-1.5 mx-auto sm:mx-0">
            <IconTruck className="w-4 h-4 text-[#D6255F]" />
            Envíos a toda Colombia. Gratis desde $250.000
          </p>
          <span className="hidden md:block">Lun a sáb, 8:00 a 18:00</span>
        </div>
      </div>
      <div className="border-b border-[#F0E3EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-6 h-[72px]">
            <button onClick={() => onNavigate('home')} className="shrink-0 jelly" aria-label="Ir al inicio">
              <img src={LOGO_SRC} alt="Inquieras" className="h-10 sm:h-11 w-auto" />
            </button>
            <nav className="hidden lg:flex items-center gap-1 ml-2" aria-label="Principal">
              {NAV_LINKS.map((l) => {
                const active = currentPage === l.page && l.page !== 'catalog'
                return (
                  <button
                    key={l.label}
                    onClick={() => onNavigate(l.page, l.extra)}
                    aria-current={active ? 'page' : undefined}
                    className={`nav-link relative px-3 py-2 text-[15px] font-500 ${active || l.label === 'Ofertas' ? 'text-[#D6255F]' : 'text-[#2B1A25] hover:text-[#D6255F]'}`}
                  >
                    {l.label}
                  </button>
                )
              })}
            </nav>
            <div className="flex-1" />
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center h-11 w-64 xl:w-72 border border-[#F0E3EA] rounded-lg focus-within:border-[#3B1232] overflow-hidden"
            >
              <label htmlFor="buscar" className="sr-only">
                Buscar prendas
              </label>
              <input
                id="buscar"
                type="search"
                placeholder="Buscar vestidos, shorts, tallas…"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                className="flex-1 h-full px-3.5 text-sm outline-none bg-transparent placeholder-[#7A6671]"
              />
              <button
                type="submit"
                className="h-full w-11 grid place-items-center bg-[#3B1232] text-white hover:bg-[#D6255F]"
                aria-label="Buscar"
              >
                <IconSearch className="w-[18px] h-[18px]" />
              </button>
            </form>
            <div className="flex items-center gap-1">
              <a
                href={waUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:grid w-10 h-10 place-items-center rounded-lg text-[#2B1A25] hover:text-[#1FA855]"
                title="Escríbenos por WhatsApp"
              >
                <IconWhatsApp className="w-[22px] h-[22px]" />
              </a>
              <button
                onClick={() => onNavigate('admin')}
                className="relative grid w-10 h-10 place-items-center rounded-lg text-[#2B1A25] hover:text-[#D6255F]"
                title={isAdmin ? 'Ir al panel de administración' : 'Iniciar sesión como administrador'}
                aria-label={isAdmin ? 'Ir al panel de administración' : 'Iniciar sesión como administrador'}
              >
                <IconUser className="w-[22px] h-[22px]" />
                {isAdmin && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#1FA855] ring-2 ring-white" />
                )}
              </button>
              <button
                onClick={() => onNavigate('cart')}
                className="relative w-10 h-10 grid place-items-center rounded-lg text-[#2B1A25] hover:text-[#D6255F]"
                aria-label={`Ver pedido, ${count} prendas`}
              >
                <IconBag key={shake} className={`w-[22px] h-[22px] ${shake ? 'shake' : ''}`} />
                {count > 0 && (
                  <span className="badge-pop absolute top-0.5 right-0 min-w-[18px] h-[18px] bg-[#D6255F] text-white text-[11px] font-700 rounded-full grid place-items-center px-1">
                    {count}
                  </span>
                )}
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden w-10 h-10 grid place-items-center rounded-lg text-[#3B1232]"
                aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <IconClose className="w-6 h-6" /> : <IconMenu className="w-6 h-6" />}
              </button>
            </div>
          </div>
          {mobileOpen && (
            <div className="lg:hidden border-t border-[#F0E3EA] py-4">
              <form
                onSubmit={handleSearch}
                className="flex items-center h-11 border border-[#F0E3EA] rounded-lg overflow-hidden mb-3"
              >
                <input
                  type="search"
                  placeholder="Buscar prendas…"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  className="flex-1 h-full px-3.5 text-sm outline-none"
                />
                <button
                  type="submit"
                  className="h-full w-11 grid place-items-center bg-[#3B1232] text-white"
                  aria-label="Buscar"
                >
                  <IconSearch className="w-[18px] h-[18px]" />
                </button>
              </form>
              {NAV_LINKS.map((l) => (
                <button
                  key={l.label}
                  onClick={() => {
                    onNavigate(l.page, l.extra)
                    setMobileOpen(false)
                  }}
                  className="block w-full text-left px-2 py-2.5 text-[15px] font-500 text-[#2B1A25] border-b border-[#FBF3F7] last:border-0"
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
