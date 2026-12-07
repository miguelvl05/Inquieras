import { waUrl, telefono } from '../contacto.js'
import {
  IconNeedle,
  IconShield,
  IconChat,
  IconWhatsApp,
  IconInstagram,
  IconFacebook,
  IconPin,
  IconPhone,
  IconMail,
  IconClock,
} from '../icons.jsx'
import { LOGO_SRC } from '../logo.js'
const PROMISES = [
  {
    icon: IconNeedle,
    title: 'Costuras que aguantan el juego',
    desc: 'Telas de algodón suave, revisadas prenda por prenda antes de salir del taller.',
  },
  {
    icon: IconShield,
    title: 'Cambio de talla sin costo',
    desc: 'Si no le quedó, la cambias dentro de los 15 días siguientes a recibirla.',
  },
  {
    icon: IconChat,
    title: 'Te ayudamos a elegir la talla',
    desc: 'Envíanos la edad y la estatura por WhatsApp y te decimos cuál pedir.',
  },
]
export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-24 bg-[#3B1232] text-white relative overflow-hidden">
      <div aria-hidden="true" className="absolute -top-40 -right-32 w-[420px] h-[420px] rounded-full bg-[#D6255F]" />
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16">
        <h2 className="text-white text-3xl sm:text-4xl font-700 max-w-md">Nuestro compromiso con tu familia</h2>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          {PROMISES.map((p) => (
            <div key={p.title} className="group flex gap-4" data-reveal>
              <div className="w-12 h-12 shrink-0 rounded-lg bg-white/8 border border-white/15 grid place-items-center text-[#D6255F] transition-all duration-300 group-hover:bg-[#D6255F] group-hover:text-white group-hover:-rotate-6 group-hover:scale-110">
                <p.icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-white text-lg font-600 tracking-normal">{p.title}</h3>
                <p className="mt-1.5 text-white/65 text-[15px] leading-relaxed max-w-xs">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <div className="relative border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-2 md:grid-cols-12 gap-10">
          <div className="col-span-2 md:col-span-4">
            <img src={LOGO_SRC} alt="Inquieras" className="h-12 w-auto" />
            <p className="mt-4 text-[15px] text-white/65 leading-relaxed max-w-xs">
              Ropa para niñas y niños de 2 a 8 años, diseñada y confeccionada en Colombia.
            </p>
            <div className="flex items-center gap-2 mt-6">
              {[
                {
                  href: waUrl(),
                  icon: IconWhatsApp,
                  label: 'WhatsApp',
                },
                {
                  href: 'https://instagram.com/inquieras',
                  icon: IconInstagram,
                  label: 'Instagram',
                },
                {
                  href: 'https://facebook.com/inquieras',
                  icon: IconFacebook,
                  label: 'Facebook',
                },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="float-hover w-10 h-10 rounded-lg border border-white/15 grid place-items-center text-white/80 hover:bg-[#D6255F] hover:border-[#D6255F] hover:text-white"
                >
                  <s.icon className="w-[18px] h-[18px]" />
                </a>
              ))}
            </div>
          </div>
          <div className="md:col-span-2">
            <h4 className="text-white text-base font-600 mb-4 tracking-normal">Tienda</h4>
            <ul className="space-y-2.5 text-[15px] text-white/65">
              <li>
                <button onClick={() => onNavigate('catalog', 'ninas')} className="hover:text-white">
                  Niñas
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('catalog', 'ninos')} className="hover:text-white">
                  Niños
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('catalog', 'nuevos')} className="hover:text-white">
                  Recién llegados
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('catalog', 'ofertas')} className="hover:text-white">
                  Ofertas
                </button>
              </li>
            </ul>
          </div>
          <div className="md:col-span-2">
            <h4 className="text-white text-base font-600 mb-4 tracking-normal">Ayuda</h4>
            <ul className="space-y-2.5 text-[15px] text-white/65">
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-white">
                  Quiénes somos
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('contact')} className="hover:text-white">
                  Contacto
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('cart')} className="hover:text-white">
                  Mi pedido
                </button>
              </li>
            </ul>
          </div>
          <div className="col-span-2 md:col-span-4">
            <h4 className="text-white text-base font-600 mb-4 tracking-normal">Contacto</h4>
            <ul className="space-y-3 text-[15px] text-white/65">
              <li className="flex items-center gap-2.5">
                <IconPin className="w-[18px] h-[18px] text-[#D6255F]" />
                {' Bogotá, Colombia'}
              </li>
              <li className="flex items-center gap-2.5">
                <IconPhone className="w-[18px] h-[18px] text-[#D6255F]" /> {telefono()}
              </li>
              <li className="flex items-center gap-2.5">
                <IconMail className="w-[18px] h-[18px] text-[#D6255F]" />
                {' hola@inquieras.co'}
              </li>
              <li className="flex items-center gap-2.5">
                <IconClock className="w-[18px] h-[18px] text-[#D6255F]" />
                {' Lunes a sábado, 8:00 a 18:00'}
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p className="max-w-7xl mx-auto px-4 sm:px-6 py-5 text-sm text-white/45">
          © 2026 Inquieras. Hecho en Colombia.
        </p>
      </div>
    </footer>
  )
}
