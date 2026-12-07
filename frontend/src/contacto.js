// WhatsApp para consultas. El de los pedidos lo pone el backend en whatsapp_url.
const NUMERO = '573213212981'

export const waUrl = (texto) => `https://wa.me/${NUMERO}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
export const telefono = () => NUMERO.replace(/^57(\d{3})(\d{3})(\d{4})$/, '+57 $1 $2 $3')
