import { useState, useRef, useEffect } from 'react'
import { useStore } from '../context/StoreContext.jsx'
import { DEMO } from '../api.js'

// Solo existe en modo demo: en producción queda fuera del código.
const ADMIN_PRUEBA = DEMO ? { correo: 'admin@inquieras.test', password: 'Inquieras.2026' } : null
import { IconClose, IconUser } from '../icons.jsx'
import { LOGO_SRC } from '../logo.js'
export default function LoginModal({ onSuccess }) {
  const { login, setLoginOpen } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const emailRef = useRef(null)
  const close = () => setLoginOpen(false)
  useEffect(() => {
    var _a
    emailRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const [enviando, setEnviando] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (enviando) return
    if (!email.trim() || !password) {
      setError('Escribe el correo y la contraseña.')
      return
    }
    setEnviando(true)
    try {
      await login(email, password)
      setLoginOpen(false)
      onSuccess()
    } catch (err) {
      setError(err.status === 401 ? 'El correo o la contraseña no coinciden.' : err.message)
    } finally {
      setEnviando(false)
    }
  }
  const fillDemo = () => {
    setEmail(ADMIN_PRUEBA.correo)
    setPassword(ADMIN_PRUEBA.password)
    setError('')
  }
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-titulo"
    >
      <div className="absolute inset-0 bg-[#3B1232]/60 backdrop-blur-[2px]" onClick={close} />
      <div className="relative w-full max-w-[420px] bg-white rounded-2xl shadow-[0_30px_80px_-20px_rgba(59,18,50,.5)] overflow-hidden rise">
        <div className="bg-[#FBF3F7] px-7 pt-7 pb-6 border-b border-[#F0E3EA]">
          <button
            onClick={close}
            className="absolute top-4 right-4 w-9 h-9 grid place-items-center rounded-lg text-[#7A6671] hover:bg-white hover:text-[#3B1232]"
            aria-label="Cerrar"
          >
            <IconClose className="w-5 h-5" />
          </button>
          <img src={LOGO_SRC} alt="Inquieras" className="h-9 w-auto" />
          <h2 id="login-titulo" className="mt-5 text-2xl font-700">
            Acceso de administrador
          </h2>
          <p className="mt-1 text-[15px] text-[#7A6671]">Entra para editar prendas, precios y disponibilidad.</p>
        </div>
        <form onSubmit={submit} className="px-7 py-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-500 text-[#3B1232] mb-1.5">
              Correo
            </label>
            <input
              ref={emailRef}
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
              }}
              className="w-full h-12 px-3.5 rounded-lg border border-[#F0E3EA] outline-none focus:border-[#3B1232] text-[15px]"
              placeholder="tucorreo@inquieras.co"
            />
          </div>
          <div>
            <label htmlFor="login-pass" className="block text-sm font-500 text-[#3B1232] mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                className="w-full h-12 pl-3.5 pr-20 rounded-lg border border-[#F0E3EA] outline-none focus:border-[#3B1232] text-[15px]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 px-2.5 rounded-md text-[13px] font-500 text-[#7A6671] hover:text-[#3B1232]"
              >
                {showPass ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-[#B42318] bg-[#FCE4EE] rounded-lg px-3 py-2.5">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full h-12 rounded-lg bg-[#D6255F] text-white font-600 hover:bg-[#AE1A4B] inline-flex items-center justify-center gap-2"
          >
            <IconUser className="w-5 h-5" />
            {' Iniciar sesión'}
          </button>
          {ADMIN_PRUEBA && (
            <div className="rounded-lg border border-dashed border-[#DEC8D4] p-3.5 text-sm text-[#5B4954]">
              <p className="font-600 text-[#3B1232]">Datos de prueba</p>
              <p className="mt-1">
                {'Correo: '}
                <span className="font-500 text-[#3B1232] select-all">{ADMIN_PRUEBA.correo}</span>
              </p>
              <p>
                {'Contraseña: '}
                <span className="font-500 text-[#3B1232] select-all">{ADMIN_PRUEBA.password}</span>
              </p>
              <button type="button" onClick={fillDemo} className="mt-2 text-[#D6255F] font-600 hover:underline">
                Llenar con los datos de prueba
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
