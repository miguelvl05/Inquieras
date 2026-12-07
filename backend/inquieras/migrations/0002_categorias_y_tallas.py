from django.db import migrations

CATEGORIAS = [
    "Blusas", "Camisas", "Camisetas", "Conjuntos", "Faldas", "Pantalones", "Shorts", "Vestidos",
]
TALLAS = ["2", "3", "4", "5", "6", "7", "8"]


def cargar(apps, schema_editor):
    Categoria = apps.get_model("inquieras", "Categoria")
    Talla = apps.get_model("inquieras", "Talla")
    for nombre in CATEGORIAS:
        Categoria.objects.get_or_create(nombre=nombre)
    for orden, nombre in enumerate(TALLAS, start=1):
        Talla.objects.get_or_create(nombre=nombre, defaults={"orden": orden})


class Migration(migrations.Migration):
    dependencies = [("inquieras", "0001_initial")]

    # Al revertir no se borra nada: puede haber productos que las usen.
    operations = [migrations.RunPython(cargar, migrations.RunPython.noop)]
