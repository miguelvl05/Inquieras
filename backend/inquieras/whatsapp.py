"""Armado del mensaje y del enlace de WhatsApp a partir de un carrito guardado."""
import re
from decimal import Decimal
from urllib.parse import quote

from .models import Carrito, Configuracion

SALUDO_POR_DEFECTO = "Hola, quiero hacer este pedido:"


def formatear_pesos(valor) -> str:
    """Decimal -> "$45.000" (o "$45.000,50" si hay centavos)."""
    valor = Decimal(valor).quantize(Decimal("0.01"))
    entero = int(valor)
    centavos = int((valor - entero) * 100)
    texto = f"{entero:,}".replace(",", ".")
    return f"${texto},{centavos:02d}" if centavos else f"${texto}"


def codificar_uri_componente(texto: str) -> str:
    """Equivalente exacto a encodeURIComponent de JavaScript (UTF-8)."""
    return quote(texto, safe="-_.!~*'()")


def construir_mensaje_whatsapp(carrito: Carrito) -> str:
    """Texto plano (sin codificar) con el número de carrito, los productos y el total."""
    saludo = Configuracion.obtener(Configuracion.MENSAJE_SALUDO, SALUDO_POR_DEFECTO)
    lineas = [saludo, "", f"*Pedido #{carrito.pk}*"]
    if carrito.nombre_cliente:
        lineas.append(f"Cliente: {carrito.nombre_cliente}")
    if carrito.telefono_cliente:
        lineas.append(f"Teléfono: {carrito.telefono_cliente}")
    lineas.append("")

    items = carrito.items.select_related("producto_talla__producto", "producto_talla__talla")
    for n, item in enumerate(items, start=1):
        producto = item.producto_talla.producto
        lineas += [
            f"{n}. {producto.nombre}",
            f"   Ref: {producto.referencia} | Talla: {item.producto_talla.talla.nombre}",
            f"   Cantidad: {item.cantidad} x {formatear_pesos(item.precio_unitario)}"
            f" = {formatear_pesos(item.subtotal)}",
        ]
    lineas += ["", f"*Total: {formatear_pesos(carrito.total)}*"]
    return "\n".join(lineas)


def mensaje_whatsapp_codificado(carrito: Carrito) -> str:
    return codificar_uri_componente(construir_mensaje_whatsapp(carrito))


def url_whatsapp(carrito: Carrito) -> str:
    """https://wa.me/<numero>?text=<mensaje codificado>. El número sale de Configuracion."""
    numero = re.sub(r"\D", "", Configuracion.obtener(Configuracion.WHATSAPP_EMPRESA, ""))
    if not numero:
        raise ValueError("Falta configurar 'whatsapp_empresa' en Configuracion.")
    return f"https://wa.me/{numero}?text={mensaje_whatsapp_codificado(carrito)}"
