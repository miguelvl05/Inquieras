import base64

from django import forms
from django.contrib import admin, messages
from django.contrib.auth.forms import BaseUserCreationForm
from django.core.exceptions import ValidationError
from django.utils.html import format_html

from . import services
from .models import (
    Carrito,
    CarritoItem,
    Categoria,
    Configuracion,
    Imagen,
    Producto,
    ProductoTalla,
    Talla,
    Usuario,
)
from .validators import validar_imagen


# --- Usuarios ---------------------------------------------------------------
class UsuarioCreationForm(BaseUserCreationForm):
    class Meta:
        model = Usuario
        fields = ("nombre", "correo")


@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ("nombre", "correo", "activo", "fecha_creacion", "last_login")
    list_filter = ("activo",)
    search_fields = ("nombre", "correo")
    fields = ("nombre", "correo", "activo", "fecha_creacion", "last_login")
    readonly_fields = ("fecha_creacion", "last_login")

    def get_form(self, request, obj=None, **kwargs):
        if obj is None:  # alta: pide contraseña dos veces y la guarda con hash
            kwargs["form"] = UsuarioCreationForm
        return super().get_form(request, obj, **kwargs)

    def get_fields(self, request, obj=None):
        return ("nombre", "correo", "password1", "password2") if obj is None else self.fields

    def get_readonly_fields(self, request, obj=None):
        return () if obj is None else self.readonly_fields


# --- Catálogo ---------------------------------------------------------------
@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "descripcion")
    search_fields = ("nombre",)


@admin.register(Talla)
class TallaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "orden")


class ProductoTallaInline(admin.TabularInline):
    model = ProductoTalla
    extra = 0


class ImagenForm(forms.ModelForm):
    archivo = forms.FileField(required=False, help_text="JPG, PNG o WEBP (máx. 2 MB).")

    class Meta:
        model = Imagen
        fields = ("archivo", "orden", "es_principal")

    def clean(self):
        datos = super().clean()
        archivo = datos.get("archivo")
        if archivo:
            contenido = archivo.read()
            try:
                validar_imagen(contenido)
            except ValidationError as exc:
                self.add_error("archivo", exc)
            self.instance.datos = contenido
        elif not self.instance.pk and self.has_changed():
            self.add_error("archivo", "Selecciona una imagen.")
        return datos


class ImagenInline(admin.TabularInline):
    model = Imagen
    form = ImagenForm
    extra = 0
    readonly_fields = ("vista_previa",)
    fields = ("vista_previa", "archivo", "orden", "es_principal")

    @admin.display(description="Vista previa")
    def vista_previa(self, obj):
        if not obj.pk:
            return "-"
        datos = base64.b64encode(bytes(obj.datos)).decode()
        return format_html('<img src="data:{};base64,{}" style="height:80px">', obj.tipo_mime, datos)


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ("referencia", "nombre", "categoria", "genero", "precio", "precio_actual", "activo")
    list_filter = ("activo", "categoria", "genero", "uso")
    search_fields = ("nombre", "referencia")
    inlines = (ProductoTallaInline, ImagenInline)

    @admin.display(description="Precio vigente")
    def precio_actual(self, obj):
        return obj.precio_vigente()


# --- Carritos ---------------------------------------------------------------
class CarritoItemInline(admin.TabularInline):
    model = CarritoItem
    extra = 0
    can_delete = False
    readonly_fields = ("producto_talla", "cantidad", "precio_unitario", "subtotal")
    fields = readonly_fields

    def has_add_permission(self, request, obj=None):
        return False


def _gestionar(modeladmin, request, queryset, servicio, verbo):
    for carrito in queryset:
        try:
            servicio(carrito, request.user)
            modeladmin.message_user(request, f"Carrito #{carrito.pk} {verbo}.", messages.SUCCESS)
        except services.StockInsuficiente as exc:
            detalle = "; ".join(str(f) for f in exc.faltantes)
            modeladmin.message_user(
                request, f"Carrito #{carrito.pk} no se vendió. {detalle}", messages.ERROR
            )
        except services.ErrorCarrito as exc:
            modeladmin.message_user(request, str(exc), messages.ERROR)


@admin.register(Carrito)
class CarritoAdmin(admin.ModelAdmin):
    list_display = ("id", "fecha_creacion", "estado", "total", "nombre_cliente", "usuario_gestion")
    list_filter = ("estado",)
    search_fields = ("id", "nombre_cliente", "telefono_cliente")
    inlines = (CarritoItemInline,)
    actions = ("accion_vendido", "accion_descartado", "accion_revertir")
    readonly_fields = (
        "nombre_cliente",
        "telefono_cliente",
        "fecha_creacion",
        "estado",
        "total",
        "fecha_gestion",
        "usuario_gestion",
    )

    def has_add_permission(self, request):
        return False  # los carritos los crea el cliente al enviar por WhatsApp

    @admin.action(description="Marcar como vendido (descuenta stock)")
    def accion_vendido(self, request, queryset):
        _gestionar(self, request, queryset, services.marcar_vendido, "marcado como vendido")

    @admin.action(description="Marcar como descartado")
    def accion_descartado(self, request, queryset):
        _gestionar(self, request, queryset, services.marcar_descartado, "descartado")

    @admin.action(description="Revertir venta (vendido → descartado, devuelve stock)")
    def accion_revertir(self, request, queryset):
        _gestionar(self, request, queryset, services.revertir_venta, "revertido")


@admin.register(Configuracion)
class ConfiguracionAdmin(admin.ModelAdmin):
    list_display = ("clave", "valor")
