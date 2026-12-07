import { waUrl } from '../contacto.js'
import { useStore } from '../context/StoreContext.jsx'
export default function About({ onNavigate }) {
  const { products } = useStore()
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mb-8">
        <button onClick={() => onNavigate('home')} className="hover:text-[var(--primary)]">
          Inicio
        </button>
        <span>›</span>
        <span className="font-600 text-[var(--foreground)]">Nosotros</span>
      </div>
      <div className="relative rounded-2xl overflow-hidden h-72 mb-12">
        <div className="absolute inset-0 grid grid-cols-4" aria-hidden="true">
          {[0, 10, 13, 2].map((i) => (
            <img key={i} src={(products[i] || products[0])?.images[0]} alt="" className="w-full h-full object-cover" />
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--primary)]/70 to-transparent flex items-center">
          <div className="px-10">
            <p className="text-white/80 text-sm font-700 uppercase tracking-widest mb-2">Nuestra historia</p>
            <h1 className="font-800 text-white text-4xl leading-tight max-w-xs">Moda infantil hecha con amor</h1>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-14">
        <div>
          <h2 className="font-700 text-2xl text-[var(--foreground)] mb-4">¿Quiénes somos?</h2>
          <p className="text-sm text-[var(--ink-soft)] leading-relaxed mb-4">
            INQUIERAS nació en Bogotá, Colombia, en 2018, como una apuesta por la moda infantil de calidad, accesible y
            con identidad propia. Somos una empresa familiar apasionada por vestir a los más pequeños con prendas que
            combinan comodidad, estilo y durabilidad.
          </p>
          <p className="text-sm text-[var(--ink-soft)] leading-relaxed mb-4">
            Nuestro nombre refleja la esencia de nuestra marca: los niños y niñas que curiosamente exploran, que
            preguntan todo, que no tienen miedo de descubrir el mundo. Creemos que la ropa debe acompañar esa energía.
          </p>
          <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
            Cada prenda que diseñamos pasa por rigurosos controles de calidad. Usamos telas certificadas, libres de
            químicos dañinos, pensadas para piel sensible. Porque los bebés y niños merecen lo mejor.
          </p>
        </div>
        <div className="space-y-4">
          <div className="bg-[var(--muted)] rounded-2xl p-6">
            <h3 className="font-700 text-lg text-[var(--foreground)] mb-2">Misión</h3>
            <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
              Ofrecer moda infantil colombiana de alta calidad, diseñada con amor y sostenibilidad, que permita a los
              niños expresarse libremente y moverse con total comodidad.
            </p>
          </div>
          <div className="bg-[var(--muted)] rounded-2xl p-6">
            <h3 className="font-700 text-lg text-[var(--foreground)] mb-2">Visión</h3>
            <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
              Ser la marca de moda infantil colombiana más reconocida por su calidad, innovación y compromiso con el
              bienestar de los niños y sus familias.
            </p>
          </div>
        </div>
      </div>
      <div className="mb-14">
        <h2 className="font-700 text-2xl text-[var(--foreground)] mb-6 text-center">Nuestros valores</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: '',
              title: 'Calidad',
              desc: 'Materiales premium y confección impecable en cada prenda.',
            },
            {
              icon: '',
              title: 'Responsabilidad',
              desc: 'Producción local y uso de materiales sostenibles.',
            },
            {
              icon: '',
              title: 'Amor',
              desc: 'Cada diseño nace del amor por los niños y sus familias.',
            },
            {
              icon: '',
              title: 'Innovación',
              desc: 'Colecciones que siguen las tendencias sin perder comodidad.',
            },
          ].map((v) => (
            <div key={v.title} className="bg-white rounded-2xl p-5 border border-[var(--border)] text-center shadow-sm">
              <div className="w-8 h-1 bg-[#D6255F] rounded mb-4" />
              <h4 className="font-700 text-base text-[var(--foreground)] mb-2">{v.title}</h4>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] rounded-2xl p-10 text-center">
        <h3 className="font-800 text-white text-2xl mb-3">¿Tienes preguntas? ¡Escríbenos!</h3>
        <p className="text-white/80 text-sm mb-6">
          Nuestro equipo está listo para ayudarte a elegir las mejores prendas para tus niños.
        </p>
        <div className="flex justify-center gap-3 flex-wrap">
          <a
            href={waUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-white text-[var(--foreground)] rounded-lg font-700 text-sm hover:opacity-90 transition shadow-md"
          >
            WhatsApp
          </a>
          <button
            onClick={() => onNavigate('contact')}
            className="px-6 py-3 bg-transparent text-white border-2 border-white rounded-lg font-700 text-sm hover:bg-white/10 transition"
          >
            Contáctanos
          </button>
        </div>
      </div>
    </div>
  )
}
