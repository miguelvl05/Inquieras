"""
Datos de prueba. Se puede correr varias veces: actualiza lo que ya existe y
solo crea los carritos de ejemplo si todavía no hay carritos.

    python manage.py seed
    python manage.py seed --password OtraClave --whatsapp 573001112233
"""
import os
from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from inquieras import services
from inquieras.models import Carrito, Categoria, Configuracion, Producto, ProductoTalla, Talla, Usuario
from inquieras.whatsapp import url_whatsapp

ADMIN_CORREO = "admin@inquieras.test"
TALLAS = ["2", "3", "4", "5", "6", "7", "8"]
CATEGORIAS = {
    "Conjuntos": "Conjuntos de dos o más piezas.",
    "Vestidos": "Vestidos y enterizos.",
    "Pijamas": "Ropa para dormir.",
}

G, U = Producto.Genero, Producto.Uso
# (referencia, nombre, categoría, género, uso, edad_min, edad_max, precio, oferta, días_oferta, stock por talla)
# días_oferta: None = sin fechas; (a, b) = desde hoy+a hasta hoy+b.
PRODUCTOS = [
    ("CJ-001", "Conjunto deportivo azul", "Conjuntos", G.NINO, U.DEPORTIVO, 24, 72, "89900", None, None,
     {"2": 3, "3": 5, "4": 4, "5": 2, "6": 0}),
    ("CJ-002", "Conjunto jean y camiseta", "Conjuntos", G.NINO, U.DIARIO, 36, 96, "109900", "89900", (-3, 10),
     {"3": 2, "4": 6, "5": 6, "6": 3, "7": 1}),
    ("CJ-003", "Conjunto leggins flores", "Conjuntos", G.NINA, U.DIARIO, 24, 60, "74900", "59900", None,
     {"2": 4, "3": 4, "4": 2}),
    ("CJ-004", "Sudadera unisex gris", "Conjuntos", G.UNISEX, U.DEPORTIVO, 48, 108, "79900", None, None,
     {"4": 5, "5": 5, "6": 5, "7": 4, "8": 2}),
    ("VE-001", "Vestido de fiesta tul rosa", "Vestidos", G.NINA, U.FIESTA, 24, 84, "149900", "119900", (-1, 15),
     {"2": 1, "3": 2, "4": 3, "5": 2, "6": 1, "7": 1}),
    ("VE-002", "Vestido casual rayas", "Vestidos", G.NINA, U.DIARIO, 36, 96, "69900", None, None,
     {"3": 3, "4": 3, "5": 3, "6": 3}),
    ("VE-003", "Enterizo de jean", "Vestidos", G.NINA, U.DIARIO, 48, 108, "99900", "79900", (-30, -5),  # oferta vencida
     {"5": 2, "6": 2, "7": 2, "8": 2}),
    ("PI-001", "Pijama dinosaurios", "Pijamas", G.NINO, U.PIJAMA, 24, 72, "59900", None, None,
     {"2": 6, "3": 6, "4": 6, "5": 4, "6": 2}),
    ("PI-002", "Pijama unicornios", "Pijamas", G.NINA, U.PIJAMA, 24, 72, "59900", "49900", (5, 20),  # oferta futura
     {"2": 5, "3": 5, "4": 5, "5": 3}),
    ("PI-003", "Pijama térmica estrellas", "Pijamas", G.UNISEX, U.PIJAMA, 36, 108, "64900", None, None,
     {"3": 0, "4": 0, "5": 0}),  # agotado: no aparece como disponible
]


class Command(BaseCommand):
    help = "Carga datos de prueba (admin, tallas, categorías, productos, configuración y 2 carritos)."

    def add_arguments(self, parser):
        parser.add_argument("--password", default=os.environ.get("SEED_ADMIN_PASSWORD", "Inquieras.2026"))
        parser.add_argument("--whatsapp", default="573001234567", help="Número con indicativo, sin +.")

    @transaction.atomic
    def handle(self, *args, password, whatsapp, **options):
        hoy = timezone.localdate()

        admin, creado = Usuario.objects.get_or_create(
            correo=ADMIN_CORREO, defaults={"nombre": "Administrador de prueba"}
        )
        if creado:
            admin.set_password(password)
            admin.save()

        tallas = {}
        for orden, nombre in enumerate(TALLAS, start=1):
            tallas[nombre], _ = Talla.objects.update_or_create(nombre=nombre, defaults={"orden": orden})

        categorias = {}
        for nombre, descripcion in CATEGORIAS.items():
            categorias[nombre], _ = Categoria.objects.update_or_create(
                nombre=nombre, defaults={"descripcion": descripcion}
            )

        for ref, nombre, cat, genero, uso, emin, emax, precio, oferta, dias, stock in PRODUCTOS:
            producto, _ = Producto.objects.update_or_create(
                referencia=ref,
                defaults={
                    "nombre": nombre,
                    "categoria": categorias[cat],
                    "genero": genero,
                    "uso": uso,
                    "edad_min_meses": emin,
                    "edad_max_meses": emax,
                    "descripcion": f"{nombre}. Producto de prueba.",
                    "precio": Decimal(precio),
                    "precio_oferta": Decimal(oferta) if oferta else None,
                    "fecha_inicio_oferta": hoy + timedelta(days=dias[0]) if dias else None,
                    "fecha_fin_oferta": hoy + timedelta(days=dias[1]) if dias else None,
                    "activo": True,
                },
            )
            for talla, cantidad in stock.items():
                ProductoTalla.objects.update_or_create(
                    producto=producto, talla=tallas[talla], defaults={"stock": cantidad}
                )

        Configuracion.objects.update_or_create(
            clave=Configuracion.WHATSAPP_EMPRESA, defaults={"valor": whatsapp}
        )
        Configuracion.objects.get_or_create(
            clave=Configuracion.MENSAJE_SALUDO, defaults={"valor": "¡Hola Inquieras! Quiero hacer este pedido:"}
        )

        if not Carrito.objects.exists():
            def pt(ref, talla):
                return ProductoTalla.objects.get(producto__referencia=ref, talla__nombre=talla).pk

            c1 = services.crear_carrito(
                [{"producto_talla_id": pt("CJ-002", "4"), "cantidad": 2},
                 {"producto_talla_id": pt("PI-001", "3"), "cantidad": 1}],
                nombre_cliente="Laura Gómez",
                telefono_cliente="3105550101",
            )
            c2 = services.crear_carrito(
                [{"producto_talla_id": pt("VE-001", "5"), "cantidad": 1},
                 {"producto_talla_id": pt("CJ-003", "2"), "cantidad": 1},
                 {"producto_talla_id": pt("PI-002", "3"), "cantidad": 2}],
            )
            self.stdout.write(f"Carritos creados: #{c1.pk} (total {c1.total}), #{c2.pk} (total {c2.total})")
            self.stdout.write(f"Ejemplo de enlace: {url_whatsapp(c1)}")

        self.stdout.write(self.style.SUCCESS("Seed listo."))
        if creado:
            self.stdout.write(f"Admin: {ADMIN_CORREO} / {password}  (solo para desarrollo)")
