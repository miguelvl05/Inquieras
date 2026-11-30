// Número de WhatsApp de la tienda. StoreContext lo actualiza con Configuracion.whatsapp_empresa.
let numero = '573138759196'

export const fijarNumero = (n) => {
  numero = n
}
export const waUrl = (texto) => `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
export const telefono = () => numero.replace(/^57(\d{3})(\d{3})(\d{4})$/, '+57 $1 $2 $3')
