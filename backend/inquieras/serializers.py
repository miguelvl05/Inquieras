from decimal import Decimal

from django.db import transaction
from django.urls import reverse
from rest_framework import serializers

from .models import Carrito, CarritoItem, Categoria, Producto, ProductoTalla, Talla


class LoginSerializer(serializers.Serializer):
    correo = serializers.EmailField()
    password = serializers.CharField(trim_whitespace=False, max_length=128)


class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ("id", "nombre")


class TallaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Talla
        fields = ("id", "nombre", "orden")


# --- Productos ---------------------------------------------------------------
class InventarioSerializer(serializers.ModelSerializer):
    producto_talla_id = serializers.IntegerField(source="id", read_only=True)
    talla = serializers.SlugRelatedField(slug_field="nombre", queryset=Talla.objects.all())
    stock = serializers.IntegerField(min_value=0, max_value=100_000)

    class Meta:
        model = ProductoTalla
        fields = ("producto_talla_id", "talla", "stock")


class ProductoSerializer(serializers.ModelSerializer):
    categoria = serializers.SlugRelatedField(slug_field="nombre", queryset=Categoria.objects.all())
    tallas = InventarioSerializer(source="inventario", many=True)
    precio = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal("0.01"))
    precio_oferta = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0.01"), required=False, allow_null=True
    )
    precio_vigente = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    en_oferta = serializers.BooleanField(source="oferta_vigente", read_only=True)
    disponible = serializers.BooleanField(read_only=True)
    imagenes = serializers.SerializerMethodField()

    class Meta:
        model = Producto
        fields = (
            "id", "nombre", "referencia", "categoria", "genero", "uso",
            "edad_min_meses", "edad_max_meses", "descripcion",
            "precio", "precio_oferta", "fecha_inicio_oferta", "fecha_fin_oferta",
            "precio_vigente", "en_oferta", "disponible", "activo",
            "tallas", "imagenes", "fecha_creacion", "fecha_actualizacion",
        )

    def get_imagenes(self, producto):
        request = self.context.get("request")
        salida = []
        for imagen in producto.imagenes.all():
            url = reverse("inquieras:imagen", args=[imagen.pk])
            salida.append({
                "id": imagen.pk,
                "url": request.build_absolute_uri(url) if request else url,
                "orden": imagen.orden,
                "es_principal": imagen.es_principal,
            })
        return salida

    def validate_tallas(self, tallas):
        nombres = [t["talla"].nombre for t in tallas]
        if not nombres:
            raise serializers.ValidationError("Indica al menos una talla.")
        if len(nombres) != len(set(nombres)):
            raise serializers.ValidationError("Hay tallas repetidas.")
        return tallas

    def validate(self, datos):
        # En una edición parcial, lo que no llega se toma del producto actual.
        def valor(campo):
            return datos[campo] if campo in datos else getattr(self.instance, campo, None)

        errores = {}
        if valor("edad_min_meses") > valor("edad_max_meses"):
            errores["edad_max_meses"] = "Debe ser mayor o igual que la edad mínima."
        oferta = valor("precio_oferta")
        if oferta is not None and oferta >= valor("precio"):
            errores["precio_oferta"] = "Debe ser menor que el precio."
        inicio, fin = valor("fecha_inicio_oferta"), valor("fecha_fin_oferta")
        if inicio and fin and inicio > fin:
            errores["fecha_fin_oferta"] = "Debe ser igual o posterior a la fecha de inicio."
        if errores:
            raise serializers.ValidationError(errores)
        return datos

    @transaction.atomic
    def create(self, datos):
        tallas = datos.pop("inventario")
        producto = Producto.objects.create(**datos)
        self._guardar_tallas(producto, tallas)
        return producto

    @transaction.atomic
    def update(self, producto, datos):
        tallas = datos.pop("inventario", [])
        for campo, valor in datos.items():
            setattr(producto, campo, valor)
        # update_fields: solo lo que llegó, para no pisar otra edición simultánea.
        producto.save(update_fields=[*datos, "fecha_actualizacion"])
        self._guardar_tallas(producto, tallas)
        return producto

    @staticmethod
    def _guardar_tallas(producto, tallas):
        # Solo toca las tallas enviadas; para agotar una, se manda con stock 0.
        for fila in sorted(tallas, key=lambda t: t["talla"].orden):
            ProductoTalla.objects.update_or_create(
                producto=producto, talla=fila["talla"], defaults={"stock": fila["stock"]}
            )


# --- Carritos ----------------------------------------------------------------
class ItemEntradaSerializer(serializers.Serializer):
    producto_talla_id = serializers.IntegerField(min_value=1, max_value=2**63 - 1)
    cantidad = serializers.IntegerField(min_value=1, max_value=1000)


class CarritoEntradaSerializer(serializers.Serializer):
    items = ItemEntradaSerializer(many=True, allow_empty=False, max_length=100)
    nombre_cliente = serializers.CharField(
        max_length=120, required=False, allow_blank=True, allow_null=True
    )
    telefono_cliente = serializers.CharField(
        max_length=20, required=False, allow_blank=True, allow_null=True
    )


class CarritoItemSerializer(serializers.ModelSerializer):
    producto = serializers.CharField(source="producto_talla.producto.nombre")
    referencia = serializers.CharField(source="producto_talla.producto.referencia")
    talla = serializers.CharField(source="producto_talla.talla.nombre")
    stock_actual = serializers.IntegerField(source="producto_talla.stock")
    subtotal = serializers.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        model = CarritoItem
        fields = (
            "producto_talla_id", "producto", "referencia", "talla",
            "cantidad", "precio_unitario", "subtotal", "stock_actual",
        )


class CarritoSerializer(serializers.ModelSerializer):
    items = CarritoItemSerializer(many=True)
    gestionado_por = serializers.CharField(source="usuario_gestion.nombre", default=None)

    class Meta:
        model = Carrito
        fields = (
            "id", "estado", "nombre_cliente", "telefono_cliente", "total",
            "fecha_creacion", "fecha_gestion", "gestionado_por", "items",
        )
