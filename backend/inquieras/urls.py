from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "inquieras"

router = SimpleRouter()
router.register("productos", views.ProductoViewSet, basename="producto")
router.register("carritos", views.CarritoViewSet, basename="carrito")

urlpatterns = [
    path("", views.index, name="index"),
    path("auth/login/", views.login, name="login"),
    path("auth/sesion/", views.sesion, name="sesion"),
    path("categorias/", views.CategoriaLista.as_view(), name="categorias"),
    path("tallas/", views.TallaLista.as_view(), name="tallas"),
    path("imagenes/<int:pk>/", views.imagen, name="imagen"),
    path("imagenes/<int:pk>/principal/", views.imagen_principal, name="imagen-principal"),
    path("", include(router.urls)),
]
