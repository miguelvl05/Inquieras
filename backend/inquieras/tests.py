from datetime import date, timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from . import services
from .models import Carrito, Categoria, Configuracion, Imagen, Producto, ProductoTalla, Talla, Usuario
from .whatsapp import codificar_uri_componente, construir_mensaje_whatsapp, url_whatsapp

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


class IndexTests(TestCase):
    def test_index_ok(self):
        response = self.client.get(reverse("inquieras:index"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["app"], "inquieras")


class Base(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user("Admin@Test.com", "Admin", "clave-segura-123")
        cat = Categoria.objects.create(nombre="Vestidos")
        cls.t4 = Talla.objects.create(nombre="4", orden=3)
        cls.t6 = Talla.objects.create(nombre="6", orden=5)
        cls.producto = Producto.objects.create(
            nombre="Vestido", referencia="VE-1", categoria=cat, genero="nina", uso="fiesta",
            edad_min_meses=36, edad_max_meses=72, precio=Decimal("100000"),
        )
        cls.pt4 = ProductoTalla.objects.create(producto=cls.producto, talla=cls.t4, stock=3)
        cls.pt6 = ProductoTalla.objects.create(producto=cls.producto, talla=cls.t6, stock=1)
        Configuracion.objects.create(clave="whatsapp_empresa", valor="+57 300 123 4567")

    def carrito(self, c4=2, c6=1):
        return services.crear_carrito(
            [{"producto_talla_id": self.pt4.pk, "cantidad": c4},
             {"producto_talla_id": self.pt6.pk, "cantidad": c6}]
        )

    def stock(self, pt):
        pt.refresh_from_db()
        return pt.stock


class UsuarioTests(Base):
    def test_contrasena_con_hash_y_correo_normalizado(self):
        self.assertEqual(self.admin.correo, "admin@test.com")
        self.assertTrue(self.admin.password.startswith("argon2"))
        self.assertTrue(self.admin.check_password("clave-segura-123"))
        self.assertTrue(self.admin.is_staff)


class PrecioVigenteTests(Base):
    def test_reglas_de_oferta(self):
        p, hoy = self.producto, date(2026, 5, 10)
        self.assertEqual(p.precio_vigente(hoy), Decimal("100000"))
        p.precio_oferta = Decimal("80000")
        self.assertEqual(p.precio_vigente(hoy), Decimal("80000"))  # sin fechas: vigente
        p.fecha_inicio_oferta, p.fecha_fin_oferta = date(2026, 5, 1), date(2026, 5, 10)
        self.assertTrue(p.oferta_vigente(hoy))  # el último día cuenta
        self.assertFalse(p.oferta_vigente(hoy + timedelta(days=1)))
        self.assertFalse(p.oferta_vigente(date(2026, 4, 30)))
        p.fecha_inicio_oferta = p.fecha_fin_oferta = None
        p.precio_oferta = Decimal("120000")  # oferta mayor que el precio: no aplica
        self.assertEqual(p.precio_vigente(hoy), Decimal("100000"))

    def test_disponibilidad_calculada(self):
        self.assertTrue(self.producto.disponible)
        ProductoTalla.objects.update(stock=0)
        self.assertFalse(self.producto.disponible)
        self.assertFalse(Producto.objects.disponibles().exists())


class CrearCarritoTests(Base):
    def test_usa_precio_de_la_base_y_no_descuenta_stock(self):
        self.producto.precio_oferta = Decimal("90000")
        self.producto.save()
        carrito = self.carrito()
        self.assertEqual(carrito.estado, Carrito.Estado.PENDIENTE)
        self.assertEqual(carrito.total, Decimal("270000"))
        self.assertEqual(self.stock(self.pt4), 3)
        # Cambiar el precio después no altera el carrito.
        Producto.objects.update(precio=Decimal("150000"), precio_oferta=None)
        self.assertEqual(carrito.calcular_total(), Decimal("270000"))

    def test_stock_insuficiente_avisa_y_no_crea(self):
        with self.assertRaises(services.StockInsuficiente) as ctx:
            self.carrito(c4=5)
        self.assertEqual(ctx.exception.faltantes[0].disponible, 3)
        self.assertFalse(Carrito.objects.exists())

    def test_lineas_repetidas_se_suman(self):
        carrito = services.crear_carrito([
            {"producto_talla_id": self.pt4.pk, "cantidad": 1},
            {"producto_talla_id": self.pt4.pk, "cantidad": 2},
        ])
        self.assertEqual(carrito.items.get().cantidad, 3)

    def test_rechaza_vacio_inactivo_y_cantidad_invalida(self):
        with self.assertRaises(services.CarritoVacio):
            services.crear_carrito([])
        with self.assertRaises(services.ItemsInvalidos):
            services.crear_carrito([{"producto_talla_id": self.pt4.pk, "cantidad": 0}])
        Producto.objects.update(activo=False)
        with self.assertRaises(services.ItemsInvalidos):
            self.carrito()


class GestionCarritoTests(Base):
    def test_vendido_descuenta_stock(self):
        carrito = services.marcar_vendido(self.carrito(), self.admin)
        self.assertEqual(carrito.estado, Carrito.Estado.VENDIDO)
        self.assertEqual(carrito.usuario_gestion, self.admin)
        self.assertIsNotNone(carrito.fecha_gestion)
        self.assertEqual((self.stock(self.pt4), self.stock(self.pt6)), (1, 0))

    def test_vendido_sin_stock_no_descuenta_nada(self):
        carrito = self.carrito()
        ProductoTalla.objects.filter(pk=self.pt6.pk).update(stock=0)
        with self.assertRaises(services.StockInsuficiente) as ctx:
            services.marcar_vendido(carrito, self.admin)
        self.assertEqual([f.talla for f in ctx.exception.faltantes], ["6"])
        self.assertEqual(self.stock(self.pt4), 3)
        carrito.refresh_from_db()
        self.assertEqual(carrito.estado, Carrito.Estado.PENDIENTE)

    def test_descartado_no_toca_stock(self):
        services.marcar_descartado(self.carrito(), self.admin)
        self.assertEqual(self.stock(self.pt4), 3)

    def test_solo_pendientes_se_gestionan(self):
        carrito = services.marcar_descartado(self.carrito(), self.admin)
        with self.assertRaises(services.EstadoInvalido):
            services.marcar_vendido(carrito, self.admin)
        with self.assertRaises(services.EstadoInvalido):
            services.revertir_venta(carrito, self.admin)

    def test_revertir_venta_devuelve_stock(self):
        carrito = services.marcar_vendido(self.carrito(), self.admin)
        carrito = services.revertir_venta(carrito, self.admin)
        self.assertEqual(carrito.estado, Carrito.Estado.DESCARTADO)
        self.assertEqual((self.stock(self.pt4), self.stock(self.pt6)), (3, 1))

    def test_usuario_inactivo_no_gestiona(self):
        self.admin.activo = False
        with self.assertRaises(services.UsuarioNoAutorizado):
            services.marcar_descartado(self.carrito(), self.admin)


class IntegridadTests(Base):
    def test_no_se_borra_producto_en_carritos(self):
        self.carrito()
        with self.assertRaises(ProtectedError):
            self.producto.delete()

    def test_stock_negativo_rechazado_por_la_base(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            ProductoTalla.objects.filter(pk=self.pt4.pk).update(stock=-1)

    def test_talla_unica_por_producto(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            ProductoTalla.objects.create(producto=self.producto, talla=self.t4, stock=1)


class ImagenTests(Base):
    def test_solo_una_principal_y_tipo_detectado(self):
        a = Imagen.objects.create(producto=self.producto, datos=PNG, tipo_mime="image/jpeg")
        self.assertTrue(a.es_principal)  # la primera queda como principal
        self.assertEqual(a.tipo_mime, "image/png")  # se toma de los bytes
        b = Imagen.objects.create(producto=self.producto, datos=PNG, es_principal=True)
        a.refresh_from_db()
        self.assertFalse(a.es_principal)
        self.assertEqual(self.producto.imagen_principal, b)

    def test_rechaza_formato_y_tamano(self):
        with self.assertRaises(ValidationError):
            Imagen.objects.create(producto=self.producto, datos=b"GIF89a....")
        with self.settings(IMAGEN_MAX_BYTES=10):
            with self.assertRaises(ValidationError):
                Imagen.objects.create(producto=self.producto, datos=PNG)


class WhatsappTests(Base):
    def test_mensaje_y_url(self):
        carrito = self.carrito()
        texto = construir_mensaje_whatsapp(carrito)
        self.assertIn(f"Pedido #{carrito.pk}", texto)
        self.assertIn("Ref: VE-1 | Talla: 4", texto)
        self.assertIn("Cantidad: 2 x $100.000 = $200.000", texto)
        self.assertIn("Total: $300.000", texto)
        url = url_whatsapp(carrito)
        self.assertTrue(url.startswith("https://wa.me/573001234567?text="))
        self.assertNotIn(" ", url)

    def test_codificacion_igual_a_encodeURIComponent(self):
        # encodeURIComponent("Niña #1 & más!*'()") en JavaScript:
        self.assertEqual(
            codificar_uri_componente("Niña #1 & más!*'()"), "Ni%C3%B1a%20%231%20%26%20m%C3%A1s!*'()"
        )
