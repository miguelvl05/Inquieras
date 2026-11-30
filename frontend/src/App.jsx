import { useState, useEffect } from 'react'
import { CartProvider } from './context/CartContext.jsx'
import { useStore, StoreProvider } from './context/StoreContext.jsx'
import LoginModal from './components/LoginModal.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Catalog from './pages/Catalog.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import Cart from './pages/Cart.jsx'
import Search from './pages/Search.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Admin from './pages/Admin.jsx'
function AppContent() {
  const [page, setPage] = useState('home')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [catalogFilter, setCatalogFilter] = useState(undefined)
  const store = useStore()
  const navigate = (target, extra) => {
    // El panel de administración solo se abre con sesión iniciada
    if (target === 'admin' && !store.isAdmin) {
      store.setLoginOpen(true)
      return
    }
    if (target === 'catalog' && extra) setCatalogFilter(extra)
    else if (target === 'catalog') setCatalogFilter(undefined)
    setPage(target)
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }
  const viewProduct = (product) => {
    setSelectedProduct(product)
    setPage('product')
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }
  const handleSearch = (q) => {
    setSearchQuery(q)
    setPage('search')
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }
  const listo = !store.cargando && !store.error
  const freshProduct = selectedProduct ? store.products.find((p) => p.id === selectedProduct.id) || null : null
  // Si se cierra la sesión estando en el panel, vuelve a la tienda
  const showAdmin = page === 'admin' && store.isAdmin
  useEffect(() => {
    if (page === 'product' && listo && !freshProduct) setPage('catalog')
    if (page === 'admin' && !store.isAdmin) {
      // la sesión venció (al cerrarla a mano, page ya es 'home')
      setPage('home')
      store.setLoginOpen(true)
    }
  }, [page, store.isAdmin, listo, freshProduct])
  const isAdmin = showAdmin
  return (
    <div className="min-h-screen flex flex-col">
      {!isAdmin && (
        <Header currentPage={page} onNavigate={navigate} searchQuery={searchQuery} onSearch={handleSearch} />
      )}
      <main className="flex-1">
        {!showAdmin && !listo && (
          <div className="py-24 px-4 text-center text-[#7A6671]" role="status">
            {store.cargando ? (
              'Cargando prendas…'
            ) : (
              <>
                <p>No se pudieron cargar las prendas. {store.error}</p>
                <button onClick={store.recargar} className="mt-4 h-11 px-6 rounded-lg bg-[#D6255F] text-white font-600">
                  Reintentar
                </button>
              </>
            )}
          </div>
        )}
        {listo && page === 'home' && <Home onNavigate={navigate} onViewProduct={viewProduct} onSearch={handleSearch} />}
        {listo && page === 'catalog' && (
          <Catalog
            key={catalogFilter || 'todos'}
            onNavigate={navigate}
            onViewProduct={viewProduct}
            initialFilter={catalogFilter}
          />
        )}
        {page === 'product' && freshProduct && (
          <ProductDetail
            key={freshProduct.id}
            product={freshProduct}
            onNavigate={navigate}
            onViewProduct={viewProduct}
          />
        )}
        {listo && page === 'cart' && <Cart onNavigate={navigate} />}
        {listo && page === 'search' && (
          <Search
            query={searchQuery}
            onSearch={(q) => setSearchQuery(q)}
            onNavigate={navigate}
            onViewProduct={viewProduct}
          />
        )}
        {listo && page === 'about' && <About onNavigate={navigate} />}
        {listo && page === 'contact' && <Contact onNavigate={navigate} />}
        {showAdmin && <Admin onNavigate={navigate} />}
      </main>
      {!isAdmin && <Footer onNavigate={navigate} />}
      {store.loginOpen && (
        <LoginModal
          onSuccess={() => {
            setPage('admin')
            window.scrollTo({
              top: 0,
            })
          }}
        />
      )}
    </div>
  )
}
export default function App() {
  return (
    <StoreProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </StoreProvider>
  )
}
