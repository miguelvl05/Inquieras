"""
Reglas de negocio de carritos.

Orden de bloqueo (para evitar interbloqueos): primero la fila del carrito,
luego las filas de producto_talla ordenadas por id.
"""
from collections import OrderedDict
from dataclasses import dataclass
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import Carrito, CarritoItem, ProductoTalla, Usuario


# --- Errores -----------------------------------------------------------------
class ErrorCarrito(Exception):
    """Error de negocio que se puede mostrar al usuario."""


class CarritoVacio(ErrorCarrito):
    pass


class ItemsInvalidos(ErrorCarrito):
    def __init__(self, detalles: list[str]):
        self.detalles = detalles
        super().__init__("Hay productos que ya no están disponibles: " + "; ".join(detalles))


@dataclass(frozen=True)
class Faltante:
    producto_talla_id: int
    referencia: str
    producto: str
    talla: str
    solicitado: int
    disponible: int

    def __str__(self):
        return (
            f"{self.producto} (Ref. {self.referencia}) talla {self.talla}: "
            f"pediste {self.solicitado}, hay {self.disponible}"
        )


class StockInsuficiente(ErrorCarrito):
    def __init__(self, faltantes: list[Faltante]):
        self.faltantes = faltantes
        super().__init__("Stock insuficiente: " + "; ".join(str(f) for f in faltantes))


class EstadoInvalido(ErrorCarrito):
    pass


class UsuarioNoAutorizado(ErrorCarrito):
    pass


# --- Creación del carrito (cliente) -------------------------------------------
def _normalizar_items(items) -> "OrderedDict[int, int]":
    """Une líneas repetidas y valida cantidades. items: [{"producto_talla_id": int, "cantidad": int}]."""
    cantidades: OrderedDict[int, int] = OrderedDict()
    for item in items or []:
        try:
            pt_id = int(item["producto_talla_id"])
            cantidad = int(item["cantidad"])
        except (KeyError, TypeError, ValueError):
            raise ItemsInvalidos(["formato de producto inválido"]) from None
        if cantidad <= 0:
            raise ItemsInvalidos([f"la cantidad debe ser mayor que 0 (producto_talla {pt_id})"])
        cantidades[pt_id] = cantidades.get(pt_id, 0) + cantidad
    if not cantidades:
        raise CarritoVacio("El carrito está vacío.")
    return cantidades


def crear_carrito(items, nombre_cliente=None, telefono_cliente=None) -> Carrito:
    """
    Guarda el carrito cuando el cliente pulsa "Enviar por WhatsApp".

    No confía en el navegador: precios y stock salen de la base de datos.
    No descuenta stock. Lanza StockInsuficiente (con el detalle) si algo no alcanza,
    para avisar al cliente antes de abrir WhatsApp.
    """
    cantidades = _normalizar_items(items)
    hoy = timezone.localdate()

    with transaction.atomic():
        inventario = {
            pt.id: pt
            for pt in ProductoTalla.objects.select_related("producto", "talla").filter(
                id__in=cantidades.keys()
            )
        }

        invalidos = []
        for pt_id in cantidades:
            pt = inventario.get(pt_id)
            if pt is None:
                invalidos.append(f"producto_talla {pt_id} no existe")
            elif not pt.producto.activo:
                invalidos.append(f"{pt.producto.nombre} (Ref. {pt.producto.referencia})")
        if invalidos:
            raise ItemsInvalidos(invalidos)

        faltantes = [
            Faltante(pt.id, pt.producto.referencia, pt.producto.nombre, pt.talla.nombre, cant, pt.stock)
            for pt_id, cant in cantidades.items()
            if (pt := inventario[pt_id]).stock < cant
        ]
        if faltantes:
            raise StockInsuficiente(faltantes)

        carrito = Carrito.objects.create(
            nombre_cliente=(nombre_cliente or "").strip() or None,
            telefono_cliente=(telefono_cliente or "").strip() or None,
        )
        lineas = [
            CarritoItem(
                carrito=carrito,
                producto_talla=inventario[pt_id],
                cantidad=cant,
                precio_unitario=inventario[pt_id].producto.precio_vigente(hoy),
            )
            for pt_id, cant in cantidades.items()
        ]
        CarritoItem.objects.bulk_create(lineas)
        carrito.total = sum((linea.subtotal for linea in lineas), Decimal("0"))
        carrito.save(update_fields=["total"])
    return carrito


# --- Gestión del carrito (administrador) --------------------------------------
def _validar_usuario(usuario: Usuario):
    if usuario is None or not getattr(usuario, "pk", None) or not usuario.activo:
        raise UsuarioNoAutorizado("Solo un administrador activo puede gestionar carritos.")


def _bloquear_carrito(carrito, estado_esperado: str) -> Carrito:
    """Bloquea la fila (SELECT ... FOR UPDATE) y verifica el estado dentro de la transacción."""
    pk = carrito.pk if isinstance(carrito, Carrito) else carrito
    bloqueado = Carrito.objects.select_for_update().get(pk=pk)
    if bloqueado.estado != estado_esperado:
        raise EstadoInvalido(
            f"El carrito #{bloqueado.pk} está {bloqueado.get_estado_display().lower()}; "
            f"solo se puede gestionar si está {Carrito.Estado(estado_esperado).label.lower()}."
        )
    return bloqueado


def _bloquear_inventario(carrito: Carrito):
    items = list(carrito.items.select_related("producto_talla__producto", "producto_talla__talla"))
    ids = sorted({item.producto_talla_id for item in items})
    stock = dict(
        ProductoTalla.objects.select_for_update().filter(id__in=ids).order_by("id").values_list("id", "stock")
    )
    return items, stock


def _cerrar(carrito: Carrito, estado: str, usuario: Usuario) -> Carrito:
    carrito.estado = estado
    carrito.fecha_gestion = timezone.now()
    carrito.usuario_gestion = usuario
    carrito.save(update_fields=["estado", "fecha_gestion", "usuario_gestion"])
    return carrito


def marcar_vendido(carrito, usuario: Usuario) -> Carrito:
    """
    Pendiente -> vendido. Valida que todas las tallas tengan stock y descuenta.
    Si alguna no alcanza, no descuenta nada y lanza StockInsuficiente con los productos que fallaron.
    """
    _validar_usuario(usuario)
    with transaction.atomic():
        carrito = _bloquear_carrito(carrito, Carrito.Estado.PENDIENTE)
        items, stock = _bloquear_inventario(carrito)

        faltantes = [
            Faltante(
                item.producto_talla_id,
                item.producto_talla.producto.referencia,
                item.producto_talla.producto.nombre,
                item.producto_talla.talla.nombre,
                item.cantidad,
                stock[item.producto_talla_id],
            )
            for item in items
            if stock[item.producto_talla_id] < item.cantidad
        ]
        if faltantes:
            raise StockInsuficiente(faltantes)

        for item in items:
            ProductoTalla.objects.filter(pk=item.producto_talla_id).update(
                stock=F("stock") - item.cantidad
            )
        return _cerrar(carrito, Carrito.Estado.VENDIDO, usuario)


def marcar_descartado(carrito, usuario: Usuario) -> Carrito:
    """Pendiente -> descartado. No toca el stock."""
    _validar_usuario(usuario)
    with transaction.atomic():
        carrito = _bloquear_carrito(carrito, Carrito.Estado.PENDIENTE)
        return _cerrar(carrito, Carrito.Estado.DESCARTADO, usuario)


def revertir_venta(carrito, usuario: Usuario) -> Carrito:
    """Vendido -> descartado (única excepción a "solo se gestionan pendientes"). Devuelve el stock."""
    _validar_usuario(usuario)
    with transaction.atomic():
        carrito = _bloquear_carrito(carrito, Carrito.Estado.VENDIDO)
        items, _ = _bloquear_inventario(carrito)
        for item in items:
            ProductoTalla.objects.filter(pk=item.producto_talla_id).update(
                stock=F("stock") + item.cantidad
            )
        return _cerrar(carrito, Carrito.Estado.DESCARTADO, usuario)
