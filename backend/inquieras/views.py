import json

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import update_last_login
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Prefetch, ProtectedError, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, mixins, viewsets
from rest_framework.decorators import (
    action,
    api_view,
    authentication_classes,
    permission_classes,
    throttle_classes,
)
from rest_framework.exceptions import ValidationError as ErrorDeDatos
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from . import services
from .jwt_utils import generar_token
from .models import Carrito, Categoria, Imagen, Producto, ProductoTalla, Talla
from .serializers import (
    CarritoEntradaSerializer,
    CarritoSerializer,
    CategoriaSerializer,
    LoginSerializer,
    ProductoSerializer,
    TallaSerializer,
)
from .validators import validar_imagen
from .whatsapp import url_whatsapp


@api_view(["GET"])
def index(request):
    return Response({"app": "inquieras", "status": "ok"})


# --- Sesión del administrador --------------------------------------------------
class LoginThrottle(AnonRateThrottle):
    scope = "login"
    rate = "10/min"  # por IP, contra fuerza bruta


def _datos_usuario(usuario):
    return {"id": usuario.pk, "nombre": usuario.nombre, "correo": usuario.correo}


@api_view(["POST"])
@authentication_classes([])  # un token vencido en el header no debe impedir volver a entrar
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def login(request):
    datos = LoginSerializer(data=request.data)
    datos.is_valid(raise_exception=True)
    usuario = authenticate(
        request,
        username=datos.validated_data["correo"].lower(),
        password=datos.validated_data["password"],
    )
    if usuario is None:  # también cubre usuarios inactivos
        return Response({"detail": "Correo o contraseña incorrectos."}, status=401)
    token = generar_token(usuario)
    update_last_login(None, usuario)
    return Response({"token": token, "usuario": _datos_usuario(usuario)})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def sesion(request):
    """Devuelve el administrador dueño del token (para recuperar la sesión al recargar)."""
    return Response({"usuario": _datos_usuario(request.user)})


# --- Catálogo -------------------------------------------------------------------
class Paginacion(PageNumberPagination):
    page_size = 24
    page_size_query_param = "page_size"
    max_page_size = 100


class CategoriaLista(generics.ListAPIView):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer
    permission_classes = [AllowAny]


class TallaLista(generics.ListAPIView):
    queryset = Talla.objects.all()
    serializer_class = TallaSerializer
    permission_classes = [AllowAny]


MAX_IMAGENES = 8  # por producto


def _leer_datos(request):
    """
    Datos del producto, vengan en JSON o en un formulario (multipart).

    En un formulario todo llega como texto: `tallas` es un JSON y los campos
    opcionales vacíos significan "sin valor".
    """
    if not hasattr(request.data, "getlist"):
        return request.data
    datos = {k: v for k, v in request.data.items() if k not in request.FILES}
    for campo in ("precio_oferta", "fecha_inicio_oferta", "fecha_fin_oferta"):
        if datos.get(campo) == "":
            datos[campo] = None
    if "tallas" in datos:
        try:
            datos["tallas"] = json.loads(datos["tallas"])
        except ValueError:
            raise ErrorDeDatos({"tallas": ["Debe ser una lista JSON."]}) from None
    return datos


def _leer_imagenes(request):
    """Valida los archivos del campo `imagenes` y la posición de la principal. No guarda nada."""
    archivos = request.FILES.getlist("imagenes")
    if len(archivos) > MAX_IMAGENES:
        raise ErrorDeDatos({"imagenes": [f"Máximo {MAX_IMAGENES} imágenes por producto."]})
    contenidos, errores = [], []
    for archivo in archivos:
        if archivo.size > settings.IMAGEN_MAX_BYTES:
            maximo = settings.IMAGEN_MAX_BYTES / 1048576
            errores.append(f"{archivo.name}: supera el máximo de {maximo:.0f} MB.")
            continue
        contenido = archivo.read()
        try:
            validar_imagen(contenido)
        except ValidationError as exc:
            errores.append(f"{archivo.name}: {' '.join(exc.messages)}")
        contenidos.append(contenido)
    if errores:
        raise ErrorDeDatos({"imagenes": errores})

    principal = request.data.get("principal") if archivos else None
    if principal in (None, ""):
        return contenidos, None
    if str(principal) not in {str(i) for i in range(len(archivos))}:
        raise ErrorDeDatos({"principal": ["Debe ser la posición (desde 0) de una imagen enviada."]})
    return contenidos, int(principal)


def _guardar_imagenes(producto, contenidos, principal):
    # Bloquea el producto para que dos ediciones no dejen dos principales.
    Producto.objects.select_for_update().get(pk=producto.pk)
    actuales = list(Imagen.objects.filter(producto=producto).values_list("orden", flat=True))
    if len(actuales) + len(contenidos) > MAX_IMAGENES:
        raise ErrorDeDatos({"imagenes": [f"Máximo {MAX_IMAGENES} imágenes por producto."]})
    orden = max(actuales, default=-1) + 1
    for i, contenido in enumerate(contenidos):
        Imagen.objects.create(
            producto=producto, datos=contenido, orden=orden + i, es_principal=i == principal
        )


class ProductoViewSet(viewsets.ModelViewSet):
    """Cualquiera puede consultar; crear, editar y eliminar es solo del administrador."""

    serializer_class = ProductoSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    pagination_class = Paginacion
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        qs = (
            Producto.objects.con_disponibilidad()
            .select_related("categoria")
            .prefetch_related(
                Prefetch(
                    "inventario",
                    ProductoTalla.objects.select_related("talla").order_by("talla__orden"),
                ),
                # Sin los bytes: se sirven aparte en imagenes/<id>/.
                Prefetch("imagenes", Imagen.objects.defer("datos").order_by("orden", "id")),
            )
            .order_by("-fecha_creacion", "-id")
        )
        if not self.request.user.is_authenticated:
            qs = qs.activos()
        return self._filtrar(qs) if self.action == "list" else qs

    def _filtrar(self, qs):
        p = self.request.query_params
        for param, campo in (
            ("categoria", "categoria__nombre"),
            ("genero", "genero"),
            ("uso", "uso"),
        ):
            if p.get(param):
                qs = qs.filter(**{campo: p[param]})
        edad = p.get("edad_meses", "")
        if edad.isascii() and edad.isdigit() and len(edad) <= 4:
            qs = qs.filter(edad_min_meses__lte=int(edad), edad_max_meses__gte=int(edad))
        if p.get("talla"):
            qs = qs.filter(inventario__talla__nombre=p["talla"], inventario__stock__gt=0)
        if p.get("buscar"):
            qs = qs.filter(Q(nombre__icontains=p["buscar"]) | Q(referencia__icontains=p["buscar"]))
        return qs

    def _responder(self, pk, status=200):
        # Se vuelve a leer para devolver stock, disponibilidad e imágenes actualizados.
        return Response(self.get_serializer(self.get_queryset().get(pk=pk)).data, status=status)

    def _guardar(self, datos, contenidos, principal):
        """Producto, tallas e imágenes se guardan juntos: o todo, o nada."""
        with transaction.atomic():
            producto = datos.save()
            if contenidos:
                _guardar_imagenes(producto, contenidos, principal)
        return producto.pk

    def create(self, request, *args, **kwargs):
        datos = self.get_serializer(data=_leer_datos(request))
        datos.is_valid(raise_exception=True)
        contenidos, principal = _leer_imagenes(request)
        if not contenidos:
            raise ErrorDeDatos({"imagenes": ["Sube al menos una imagen."]})
        return self._responder(self._guardar(datos, contenidos, principal), status=201)

    def update(self, request, *args, partial=False, **kwargs):
        """Las imágenes enviadas se agregan a las que ya tiene el producto."""
        datos = self.get_serializer(self.get_object(), data=_leer_datos(request), partial=partial)
        datos.is_valid(raise_exception=True)
        contenidos, principal = _leer_imagenes(request)
        return self._responder(self._guardar(datos, contenidos, principal))

    def destroy(self, request, *args, **kwargs):
        producto = self.get_object()
        try:
            with transaction.atomic():
                producto.delete()
        except (ProtectedError, IntegrityError):
            return Response(
                {
                    "detail": "El producto aparece en carritos y no se puede eliminar. "
                    "Desactívalo (activo = false) para ocultarlo del catálogo."
                },
                status=409,
            )
        return Response(status=204)


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def imagen(request, pk):
    """GET: los bytes de la imagen (para <img src>). DELETE: la elimina."""
    if request.method == "GET":
        img = get_object_or_404(Imagen, pk=pk)
        respuesta = HttpResponse(bytes(img.datos), content_type=img.tipo_mime)
        respuesta["Cache-Control"] = "public, max-age=86400"
        return respuesta
    with transaction.atomic():
        img = get_object_or_404(Imagen.objects.defer("datos"), pk=pk)
        Producto.objects.select_for_update().get(pk=img.producto_id)
        img.delete()
        _asegurar_principal(img.producto_id)
    return Response(status=204)


def _asegurar_principal(producto_id):
    imagenes = Imagen.objects.filter(producto_id=producto_id)
    if not imagenes.filter(es_principal=True).exists():
        siguiente = imagenes.order_by("orden", "id").values_list("pk", flat=True).first()
        imagenes.filter(pk=siguiente).update(es_principal=True)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def imagen_principal(request, pk):
    with transaction.atomic():
        img = get_object_or_404(Imagen.objects.defer("datos"), pk=pk)
        Producto.objects.select_for_update().get(pk=img.producto_id)
        Imagen.objects.filter(producto_id=img.producto_id).update(es_principal=False)
        Imagen.objects.filter(pk=pk).update(es_principal=True)
    return Response({"id": pk, "es_principal": True})


# --- Carritos -------------------------------------------------------------------
class CarritoThrottle(AnonRateThrottle):
    scope = "crear_carrito"
    rate = "10/min"  # endpoint público: evita llenar la base de pedidos falsos


def _error_carrito(exc):
    cuerpo = {"detail": str(exc)}
    if isinstance(exc, services.StockInsuficiente):
        cuerpo["faltantes"] = [
            {
                "producto_talla_id": f.producto_talla_id,
                "producto": f.producto,
                "referencia": f.referencia,
                "talla": f.talla,
                "solicitado": f.solicitado,
                "disponible": f.disponible,
            }
            for f in exc.faltantes
        ]
    conflicto = isinstance(exc, (services.StockInsuficiente, services.EstadoInvalido))
    return Response(cuerpo, status=409 if conflicto else 400)


class CarritoViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet
):
    """Cualquiera puede crear un carrito; consultarlos y gestionarlos es del administrador."""

    serializer_class = CarritoSerializer
    pagination_class = Paginacion
    lookup_value_regex = r"\d+"

    def get_authenticators(self):
        # Al crear no se mira el token: uno vencido no debe impedir el pedido.
        if self.request.method == "POST" and self.action_map.get("post") == "create":
            return []
        return super().get_authenticators()

    def get_permissions(self):
        return [AllowAny()] if self.action == "create" else [IsAuthenticated()]

    def get_throttles(self):
        return [CarritoThrottle()] if self.action == "create" else []

    def get_queryset(self):
        qs = (
            Carrito.objects.select_related("usuario_gestion")
            .prefetch_related("items__producto_talla__producto", "items__producto_talla__talla")
            .order_by("-fecha_creacion", "-id")
        )
        estado = self.request.query_params.get("estado")
        if self.action == "list" and estado:
            qs = qs.filter(estado=estado)
        return qs

    def create(self, request):
        """Guarda el pedido como pendiente (sin descontar stock) y devuelve el enlace de WhatsApp."""
        datos = CarritoEntradaSerializer(data=request.data)
        datos.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                carrito = services.crear_carrito(**datos.validated_data)
                enlace = url_whatsapp(carrito)
        except services.ErrorCarrito as exc:
            return _error_carrito(exc)
        except ValueError:  # sin número configurado no se guarda un pedido que no se podría enviar
            return Response(
                {"detail": "La tienda no tiene configurado el número de WhatsApp."}, status=503
            )
        return Response(
            {"id": carrito.pk, "estado": carrito.estado, "total": str(carrito.total), "whatsapp_url": enlace},
            status=201,
        )

    def _gestionar(self, servicio):
        pk = self.get_object().pk
        try:
            servicio(pk, self.request.user)
        except services.ErrorCarrito as exc:
            return _error_carrito(exc)
        return Response(self.get_serializer(self.get_object()).data)

    @action(detail=True, methods=["post"])
    def vender(self, request, pk=None):
        """Pendiente -> vendido: descuenta el stock de todos los productos o de ninguno."""
        return self._gestionar(services.marcar_vendido)

    @action(detail=True, methods=["post"])
    def descartar(self, request, pk=None):
        """Pendiente -> descartado: no toca el stock."""
        return self._gestionar(services.marcar_descartado)

    @action(detail=True, methods=["post"])
    def revertir(self, request, pk=None):
        """Vendido -> descartado: devuelve el stock."""
        return self._gestionar(services.revertir_venta)
