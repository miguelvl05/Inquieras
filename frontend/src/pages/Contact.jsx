import { waUrl, telefono } from '../contacto.js'
import { IconPin, IconMail, IconClock, IconCheck } from '../icons.jsx'
import { useState } from 'react'
export default function Contact({ onNavigate }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [sent, setSent] = useState(false)
  const handleSubmit = (e) => {
    e.preventDefault()
    // Simulate sending via WhatsApp
    const msg = `Hola INQUIERAS, soy ${form.name}. ${form.message}${form.phone ? ` Mi teléfono es ${form.phone}.` : ''}`
    window.open(`${waUrl(msg)}`, '_blank', 'noopener')
    setSent(true)
  }
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mb-8">
        <button onClick={() => onNavigate('home')} className="hover:text-[var(--primary)]">
          Inicio
        </button>
        <span>›</span>
        <span className="font-600 text-[var(--foreground)]">Contacto</span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <h1 className="font-800 text-4xl text-[var(--foreground)] mb-4 leading-tight">Estamos aquí para ayudarte</h1>
          <p className="text-sm text-[var(--ink-soft)] leading-relaxed mb-8">
            ¿Tienes preguntas sobre tallas, disponibilidad o envíos? Nuestro equipo está listo para asesorarte y hacer
            tu experiencia de compra increíble.
          </p>
          <div className="space-y-5">
            {[
              {
                icon: (
                  <svg className="w-5 h-5 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                ),
                label: 'WhatsApp',
                value: telefono(),
                href: waUrl(),
              },
              {
                icon: <IconPin className="w-5 h-5" />,
                label: 'Dirección',
                value: 'Cúcuta, Colombia',
                href: null,
              },
              {
                icon: <IconMail className="w-5 h-5" />,
                label: 'Email',
                value: 'hola@inquieras.co',
                href: 'mailto:hola@inquieras.co',
              },
              {
                icon: <IconClock className="w-5 h-5" />,
                label: 'Horario',
                value: 'Lun–Vie 8am–6pm · Sáb 9am–2pm',
                href: null,
              },
            ].map((item) => (
              <div key={item.label} className="flex gap-4 items-start">
                <div className="w-11 h-11 rounded-full bg-[var(--muted)] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-700 text-[var(--muted-foreground)] uppercase tracking-wider">
                    {item.label}
                  </p>
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-600 text-[var(--foreground)] hover:text-[var(--primary)] transition"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="text-sm font-600 text-[var(--foreground)]">{item.value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <p className="text-xs font-700 text-[var(--muted-foreground)] uppercase tracking-wider mb-3">Síguenos</p>
            <div className="flex gap-3">
              <a
                href="https://instagram.com/inquieras"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#f09433] to-[#cc2366] text-white text-xs font-700 hover:opacity-90 transition"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
                @inquieras
              </a>
              <a
                href="https://facebook.com/inquieras"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-700 hover:opacity-90 transition"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                INQUIERAS
              </a>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 shadow-sm">
          {sent ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#D6255F] text-white grid place-items-center">
                <IconCheck className="w-7 h-7" />
              </div>
              <h3 className="font-700 text-xl text-[var(--foreground)] mb-2">¡Mensaje enviado!</h3>
              <p className="text-sm text-[var(--muted-foreground)] mb-6">
                Te hemos redirigido a WhatsApp. Pronto te responderemos.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-6 py-3 bg-[var(--primary)] text-white rounded-lg font-700 text-sm hover:opacity-90 transition"
              >
                Enviar otro mensaje
              </button>
            </div>
          ) : (
            <>
              <h3 className="font-700 text-xl text-[var(--foreground)] mb-6">Envíanos un mensaje</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-700 text-[var(--foreground)] mb-1.5 uppercase tracking-wider">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Tu nombre completo"
                    className="w-full px-4 py-3 bg-[var(--muted)] rounded-xl text-sm outline-none focus:ring-2 focus:ring-[var(--primary)] transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-700 text-[var(--foreground)] mb-1.5 uppercase tracking-wider">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="+57 300 000 0000"
                    className="w-full px-4 py-3 bg-[var(--muted)] rounded-xl text-sm outline-none focus:ring-2 focus:ring-[var(--primary)] transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-700 text-[var(--foreground)] mb-1.5 uppercase tracking-wider">
                    Mensaje *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        message: e.target.value,
                      }))
                    }
                    placeholder="¿En qué podemos ayudarte?"
                    className="w-full px-4 py-3 bg-[var(--muted)] rounded-xl text-sm outline-none focus:ring-2 focus:ring-[var(--primary)] transition resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-4 bg-[#25D366] text-white rounded-lg font-700 text-sm hover:bg-[#20bb5a] transition flex items-center justify-center gap-2 shadow-md"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  Enviar por WhatsApp
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
