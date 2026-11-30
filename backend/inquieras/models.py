from decimal import Decimal

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models, transaction
from django.db.models import Exists, F, OuterRef, Q
from django.utils import timezone

from .validators import TIPOS_PERMITIDOS, validar_imagen

MONTO = {"max_digits": 12, "decimal_places": 2}


# ---------------------------------------------------------------------------
# Usuario (todos son administradores; no hay tabla de roles)
# ---------------------------------------------------------------------------
class UsuarioManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, correo, nombre, password=None, **extra):
        if not correo:
            raise ValueError("El correo es obligatorio.")
        usuario = self.model(correo=correo, nombre=nombre, **extra)
        usuario.set_password(password)  # hash con Argon2 (ver PASSWORD_HASHERS)
        usuario.save(using=self._db)
        return usuario

    def create_superuser(self, correo, nombre, password=None, **extra):
        # Todo usuario es administrador: no hay diferencia con create_user.
        return self.create_user(correo, nombre, password, **extra)


class Usuario(AbstractBaseUser):
    nombre = models.CharField(max_length=150)
    correo = models.EmailField(max_length=254, unique=True)
    # Se reutiliza el campo de Django; nunca guarda la contraseña en texto plano.
    password = models.CharField("contraseña (hash)", max_length=128, db_column="contrasena_hash")
    activo = models.BooleanField(default=True, db_index=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "correo"
    EMAIL_FIELD = "correo"
    REQUIRED_FIELDS = ["nombre"]

    objects = UsuarioManager()

    class Meta:
        db_table = "usuario"
        ordering = ["nombre"]

    def __str__(self):
        return f"{self.nombre} <{self.correo}>"

    def save(self, *args, **kwargs):
        self.correo = (self.correo or "").strip().lower()
        super().save(*args, **kwargs)

    # Lo que Django espera de un usuario (login, admin), derivado de "activo".
    @property
    def is_active(self):
        return self.activo

    @is_active.setter
    def is_active(self, valor):
        self.activo = valor

    @property
    def is_staff(self):
        return self.activo

    @property
    def is_superuser(self):
        return self.activo

    def has_perm(self, perm, obj=None):
        return self.activo

    def has_perms(self, perm_list, obj=None):
        return self.activo

    def has_module_perms(self, app_label):
        return self.activo


# ---------------------------------------------------------------------------
# Catálogo
# ---------------------------------------------------------------------------
class Categoria(models.Model):
    nombre = models.CharField(max_length=80, unique=True)
    descripcion = models.TextField(blank=True)

    class Meta:
        db_table = "categoria"
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre


class Talla(models.Model):
    nombre = models.CharField(max_length=10, unique=True)
    orden = models.PositiveSmallIntegerField(unique=True)

    class Meta:
        db_table = "talla"
        ordering = ["orden"]

    def __str__(self):
        return self.nombre


class ProductoQuerySet(models.QuerySet):
    def activos(self):
        return self.filter(activo=True)

    def con_disponibilidad(self):
        """Anota `hay_stock` (True si alguna talla tiene stock > 0) sin guardarlo en la tabla."""
        stock = ProductoTalla.objects.filter(producto=OuterRef("pk"), stock__gt=0)
        return self.annotate(hay_stock=Exists(stock))

    def disponibles(self):
        return self.con_disponibilidad().filter(hay_stock=True)


class Producto(models.Model):
    class Genero(models.TextChoices):
        NINO = "nino", "Niño"
        NINA = "nina", "Niña"
        UNISEX = "unisex", "Unisex"

    class Uso(models.TextChoices):
        DIARIO = "diario", "Diario"
        FIESTA = "fiesta", "Fiesta"
        PIJAMA = "pijama", "Pijama"
        DEPORTIVO = "deportivo", "Deportivo"
        ESCOLAR = "escolar", "Escolar"
        OTRO = "otro", "Otro"

    nombre = models.CharField(max_length=150)
    referencia = models.CharField(max_length=50, unique=True)
    categoria = models.ForeignKey(
        Categoria, on_delete=models.PROTECT, related_name="productos", db_column="id_categoria"
    )
    genero = models.CharField(max_length=10, choices=Genero.choices, db_index=True)
    uso = models.CharField(max_length=20, choices=Uso.choices, db_index=True)
    edad_min_meses = models.PositiveSmallIntegerField(db_index=True)
    edad_max_meses = models.PositiveSmallIntegerField(db_index=True)
    descripcion = models.TextField(blank=True)
    precio = models.DecimalField(**MONTO, db_index=True)
    precio_oferta = models.DecimalField(**MONTO, null=True, blank=True)
    fecha_inicio_oferta = models.DateField(null=True, blank=True)
    fecha_fin_oferta = models.DateField(null=True, blank=True)
    activo = models.BooleanField(default=True, db_index=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    objects = ProductoQuerySet.as_manager()

    class Meta:
        db_table = "producto"
        ordering = ["nombre"]
        constraints = [
            models.CheckConstraint(
                condition=Q(edad_min_meses__lte=F("edad_max_meses")), name="ck_producto_rango_edad"
            ),
            models.CheckConstraint(condition=Q(precio__gt=0), name="ck_producto_precio_positivo"),
            models.CheckConstraint(
                condition=Q(precio_oferta__isnull=True) | Q(precio_oferta__gt=0),
                name="ck_producto_precio_oferta_positivo",
            ),
            models.CheckConstraint(
                condition=Q(fecha_inicio_oferta__isnull=True)
                | Q(fecha_fin_oferta__isnull=True)
                | Q(fecha_inicio_oferta__lte=F("fecha_fin_oferta")),
                name="ck_producto_fechas_oferta",
            ),
        ]

    def __str__(self):
        return f"{self.nombre} ({self.referencia})"

    def oferta_vigente(self, hoy=None) -> bool:
        """Hay oferta si precio_oferta < precio y hoy está dentro de las fechas (si las hay, inclusivas)."""
        if self.precio_oferta is None or self.precio_oferta >= self.precio:
            return False
        hoy = hoy or timezone.localdate()
        if self.fecha_inicio_oferta and hoy < self.fecha_inicio_oferta:
            return False
        if self.fecha_fin_oferta and hoy > self.fecha_fin_oferta:
            return False
        return True

    def precio_vigente(self, hoy=None) -> Decimal:
        return self.precio_oferta if self.oferta_vigente(hoy) else self.precio

    @property
    def disponible(self) -> bool:
        anotado = getattr(self, "hay_stock", None)
        if anotado is not None:
            return anotado
        return self.inventario.filter(stock__gt=0).exists()

    @property
    def imagen_principal(self):
        return self.imagenes.order_by("-es_principal", "orden", "id").first()


class ProductoTalla(models.Model):
    producto = models.ForeignKey(
        Producto, on_delete=models.CASCADE, related_name="inventario", db_column="id_producto"
    )
    talla = models.ForeignKey(
        Talla, on_delete=models.PROTECT, related_name="inventario", db_column="id_talla"
    )
    stock = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "producto_talla"
        ordering = ["producto", "talla__orden"]
        verbose_name = "producto por talla"
        verbose_name_plural = "productos por talla"
        constraints = [
            models.UniqueConstraint(fields=["producto", "talla"], name="uq_producto_talla"),
            models.CheckConstraint(condition=Q(stock__gte=0), name="ck_producto_talla_stock"),
        ]

    def __str__(self):
        return f"{self.producto.referencia} / talla {self.talla.nombre}"


class Imagen(models.Model):
    producto = models.ForeignKey(
        Producto, on_delete=models.CASCADE, related_name="imagenes", db_column="id_producto"
    )
    datos = models.BinaryField()
    tipo_mime = models.CharField(max_length=20, choices=[(t, t) for t in TIPOS_PERMITIDOS])
    orden = models.PositiveSmallIntegerField(default=0)
    es_principal = models.BooleanField(default=False)

    class Meta:
        db_table = "imagen"
        ordering = ["producto", "orden", "id"]
        verbose_name_plural = "imágenes"

    def __str__(self):
        return f"Imagen {self.pk} de {self.producto_id}"

    def clean(self):
        self.tipo_mime = validar_imagen(self.datos)

    def save(self, *args, **kwargs):
        # El tipo se toma de los bytes, no de lo que diga el cliente.
        self.tipo_mime = validar_imagen(self.datos)
        with transaction.atomic():
            otras = Imagen.objects.filter(producto_id=self.producto_id).exclude(pk=self.pk)
            if not self.es_principal and not otras.filter(es_principal=True).exists():
                self.es_principal = True  # la primera imagen queda como principal
            if self.es_principal:
                otras.filter(es_principal=True).update(es_principal=False)
            super().save(*args, **kwargs)


# ---------------------------------------------------------------------------
# Carritos
# ---------------------------------------------------------------------------
class Carrito(models.Model):
    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        VENDIDO = "vendido", "Vendido"
        DESCARTADO = "descartado", "Descartado"

    nombre_cliente = models.CharField(max_length=120, null=True, blank=True)
    telefono_cliente = models.CharField(max_length=20, null=True, blank=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True, db_index=True)
    estado = models.CharField(
        max_length=12, choices=Estado.choices, default=Estado.PENDIENTE, db_index=True
    )
    total = models.DecimalField(**MONTO, default=Decimal("0"))
    fecha_gestion = models.DateTimeField(null=True, blank=True)
    usuario_gestion = models.ForeignKey(
        Usuario,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="carritos_gestionados",
        db_column="id_usuario_gestion",
    )

    class Meta:
        db_table = "carrito"
        ordering = ["-fecha_creacion"]
        constraints = [
            models.CheckConstraint(condition=Q(total__gte=0), name="ck_carrito_total"),
            # Pendiente => sin gestión; vendido/descartado => con fecha y administrador.
            models.CheckConstraint(
                condition=(
                    Q(estado="pendiente", fecha_gestion__isnull=True, usuario_gestion__isnull=True)
                    | (
                        ~Q(estado="pendiente")
                        & Q(fecha_gestion__isnull=False, usuario_gestion__isnull=False)
                    )
                ),
                name="ck_carrito_gestion_coherente",
            ),
        ]

    def __str__(self):
        return f"Carrito #{self.pk} ({self.get_estado_display()})"

    def calcular_total(self) -> Decimal:
        return sum((item.subtotal for item in self.items.all()), Decimal("0"))


class CarritoItem(models.Model):
    carrito = models.ForeignKey(
        Carrito, on_delete=models.CASCADE, related_name="items", db_column="id_carrito"
    )
    # PROTECT: un producto/talla que aparece en carritos no se puede borrar (usar Producto.activo).
    producto_talla = models.ForeignKey(
        ProductoTalla,
        on_delete=models.PROTECT,
        related_name="items_carrito",
        db_column="id_producto_talla",
    )
    cantidad = models.PositiveIntegerField()
    precio_unitario = models.DecimalField(**MONTO)

    class Meta:
        db_table = "carrito_item"
        ordering = ["carrito", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["carrito", "producto_talla"], name="uq_carrito_producto_talla"
            ),
            models.CheckConstraint(condition=Q(cantidad__gt=0), name="ck_carrito_item_cantidad"),
            models.CheckConstraint(
                condition=Q(precio_unitario__gte=0), name="ck_carrito_item_precio"
            ),
        ]

    def __str__(self):
        return f"{self.cantidad} x {self.producto_talla}"

    @property
    def subtotal(self) -> Decimal:
        return self.precio_unitario * self.cantidad


# ---------------------------------------------------------------------------
# Configuración editable desde el panel
# ---------------------------------------------------------------------------
class Configuracion(models.Model):
    WHATSAPP_EMPRESA = "whatsapp_empresa"
    MENSAJE_SALUDO = "mensaje_saludo"

    clave = models.CharField(max_length=60, unique=True)
    valor = models.TextField()

    class Meta:
        db_table = "configuracion"
        ordering = ["clave"]
        verbose_name = "configuración"
        verbose_name_plural = "configuración"

    def __str__(self):
        return self.clave

    @classmethod
    def obtener(cls, clave, default=None):
        return cls.objects.filter(clave=clave).values_list("valor", flat=True).first() or default
