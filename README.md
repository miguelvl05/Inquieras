# Inquieras

Aplicación web con **Django + Django REST Framework** (backend), **React + Vite** (frontend) y **MySQL en Railway** (base de datos), todo levantado con **Docker Compose**.

```
inquieras/
├── backend/            # Django (proyecto "config", apps "core" e "inquieras")
├── frontend/           # React + Vite
├── docker-compose.yml
├── .env.example        # Plantilla de variables (el .env real NO se sube)
└── README.md
```

## Requisitos

- Docker Desktop (con Docker Compose)
- Git
- Acceso a la base de datos MySQL del proyecto en Railway

No hace falta instalar Python ni Node en tu máquina: todo corre dentro de los contenedores.

## Puesta en marcha (primera vez)

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/<organizacion-o-usuario>/inquieras.git
   cd inquieras
   ```
2. Crear tu archivo de entorno a partir de la plantilla y llenarlo con los datos que comparte el equipo (por un canal privado, nunca por GitHub):
   ```bash
   cp .env.example .env
   ```
3. Construir y levantar:
   ```bash
   docker compose up --build
   ```
4. Aplicar migraciones (en otra terminal, solo la primera vez o cuando haya migraciones nuevas):
   ```bash
   docker compose exec backend python manage.py migrate
   ```
5. Abrir:
   - Frontend: http://localhost:5173 (muestra si el backend y la base de datos responden)
   - API: http://localhost:8000/api/health/
   - Admin de Django: http://localhost:8000/admin/

## Base de datos en Railway

En el servicio MySQL de Railway, pestaña **Variables** o **Connect**, copien la conexión **pública** (`MYSQL_PUBLIC_URL`, host del tipo `xxxx.proxy.rlwy.net`). La interna (`mysql.railway.internal`) solo funciona entre servicios desplegados dentro de Railway, no desde sus computadores.

Pueden ponerla completa en `DATABASE_URL` (formato `mysql://usuario:clave@host:puerto/base`) o por partes en `DB_HOST`, `DB_PORT`, etc.

⚠️ Como todos comparten la misma base de datos, **coordinen las migraciones**: no hagan `migrate` con migraciones de una rama que todavía no se ha fusionado a `develop`.

## Modelo de datos

La app `inquieras` (`backend/inquieras/`) tiene el modelo de la tienda:

- `models.py`: tablas, restricciones e índices.
- `services.py`: crear un carrito y marcarlo como vendido, descartado o revertido.
- `whatsapp.py`: texto y enlace `wa.me` del pedido.
- `management/commands/seed.py`: datos de prueba.

Flujo: el cliente arma el carrito en el navegador (localStorage). Al pulsar **Enviar por WhatsApp**, el backend vuelve a consultar precios y stock, guarda el carrito como `pendiente` y devuelve el enlace de WhatsApp. El administrador lo marca como `vendido` (se descuenta el stock) o `descartado`.

```mermaid
erDiagram
    USUARIO ||--o{ CARRITO : "gestiona"
    CATEGORIA ||--o{ PRODUCTO : "agrupa"
    PRODUCTO ||--o{ PRODUCTO_TALLA : "inventario"
    TALLA ||--o{ PRODUCTO_TALLA : "inventario"
    PRODUCTO ||--o{ IMAGEN : "tiene"
    CARRITO ||--|{ CARRITO_ITEM : "contiene"
    PRODUCTO_TALLA ||--o{ CARRITO_ITEM : "se pide en"

    USUARIO {
        bigint id PK
        varchar nombre
        varchar correo UK
        varchar contrasena_hash "Argon2"
        bool activo
        datetime last_login "requerido por Django"
        datetime fecha_creacion
    }
    CATEGORIA {
        bigint id PK
        varchar nombre UK
        text descripcion
    }
    TALLA {
        bigint id PK
        varchar nombre UK "2..8"
        smallint orden UK
    }
    PRODUCTO {
        bigint id PK
        varchar nombre
        varchar referencia UK
        bigint id_categoria FK
        varchar genero "nino|nina|unisex"
        varchar uso "diario|fiesta|pijama|deportivo|escolar|otro"
        smallint edad_min_meses
        smallint edad_max_meses
        text descripcion
        decimal precio
        decimal precio_oferta "nullable"
        date fecha_inicio_oferta "nullable"
        date fecha_fin_oferta "nullable"
        bool activo
        datetime fecha_creacion
        datetime fecha_actualizacion
    }
    PRODUCTO_TALLA {
        bigint id PK
        bigint id_producto FK
        bigint id_talla FK
        int stock ">= 0"
    }
    IMAGEN {
        bigint id PK
        bigint id_producto FK
        longblob datos "max 2 MB"
        varchar tipo_mime "jpeg|png|webp"
        smallint orden
        bool es_principal
    }
    CARRITO {
        bigint id PK
        varchar nombre_cliente "nullable"
        varchar telefono_cliente "nullable"
        datetime fecha_creacion
        varchar estado "pendiente|vendido|descartado"
        decimal total
        datetime fecha_gestion "nullable"
        bigint id_usuario_gestion FK "nullable"
    }
    CARRITO_ITEM {
        bigint id PK
        bigint id_carrito FK
        bigint id_producto_talla FK
        int cantidad "> 0"
        decimal precio_unitario
    }
    CONFIGURACION {
        bigint id PK
        varchar clave UK
        text valor
    }
```

Restricciones únicas: `(id_producto, id_talla)` en `producto_talla` y `(id_carrito, id_producto_talla)` en `carrito_item`.

### Decisiones sobre la especificación

- **Usuario = modelo de usuario de Django** (`AUTH_USER_MODEL = "inquieras.Usuario"`), así no hay dos tablas de usuarios. `contrasena_hash` es el campo `password` de Django, con hash Argon2. Se agrega `last_login`, que Django exige. No hay roles: todo usuario activo es administrador y entra al `/admin/`.
- **Revertir una venta** (vendido → descartado) es la única excepción a "solo se gestionan carritos pendientes". Tiene su propio servicio, `revertir_venta`, que devuelve el stock. `fecha_gestion` y `id_usuario_gestion` quedan con la reversión.
- **Una sola imagen principal**: MySQL no admite índices únicos parciales, así que se controla en `Imagen.save()`. Al marcar una imagen como principal se desmarcan las demás, y la primera imagen de un producto pasa a ser principal sola. El tipo MIME se detecta por los bytes, no por lo que mande el navegador.
- **`uso`** es una lista cerrada (diario, fiesta, pijama, deportivo, escolar, otro) para que los filtros sean confiables.
- **Restricciones CHECK añadidas**: `edad_min ≤ edad_max`, `precio > 0`, `precio_oferta > 0`, `fecha_inicio_oferta ≤ fecha_fin_oferta`, `stock ≥ 0`, `cantidad > 0` y `total ≥ 0`. Un carrito pendiente no tiene datos de gestión y uno vendido o descartado sí los tiene.
- **Fechas de oferta** de tipo `date`, inclusivas: una oferta "hasta el 30" vale todo el día 30.
- **Borrado protegido**: `PROTECT` en `carrito_item → producto_talla`, `producto → categoria`, `producto_talla → talla` y `carrito → usuario`. Un producto que aparece en carritos no se puede borrar: se oculta con `activo = false`.
- **`Configuracion`** lleva `id` además de `clave` única.
- **Concurrencia**: los servicios de gestión bloquean la fila del carrito (`SELECT ... FOR UPDATE`) y revisan su estado dentro de la transacción. Luego bloquean las filas de `producto_talla` en orden de id.
- **Tallas 2–8 y ropa de bebé**: el rango en meses permite productos de bebé, pero hoy la tienda solo tiene tallas 2–8 (unos 24–108 meses).

### Datos de prueba

```bash
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed            # admin@inquieras.test / Inquieras.2026
docker compose exec backend python manage.py seed --whatsapp 573001112233 --password OtraClave
```

El seed crea:

- el administrador de prueba,
- las tallas 2–8,
- 2 de las 8 categorías (todas las carga la migración `0002`),
- 10 productos con stock por talla: ofertas vigentes, una vencida, una futura y uno agotado,
- `whatsapp_empresa` y `mensaje_saludo` en Configuracion,
- 2 carritos pendientes (solo si no hay carritos).

Se puede correr varias veces sin duplicar datos.

## Comandos útiles

| Acción | Comando |
|---|---|
| Levantar todo | `docker compose up` |
| Levantar en segundo plano | `docker compose up -d` |
| Ver logs | `docker compose logs -f backend` |
| Detener | `docker compose down` |
| Crear superusuario | `docker compose exec backend python manage.py createsuperuser` |
| Crear una app de Django | `docker compose exec backend python manage.py startapp nombre_app` |
| Crear migraciones | `docker compose exec backend python manage.py makemigrations` |
| Aplicar migraciones | `docker compose exec backend python manage.py migrate` |
| Shell de Django | `docker compose exec backend python manage.py shell` |
| Instalar paquete de npm | `docker compose exec frontend npm install nombre-paquete` |

**Al agregar dependencias:** en Python, agréguenla a `backend/requirements.txt`; en Node, instálenla con el comando de la tabla (actualiza `package.json` y `package-lock.json`). En ambos casos, quien baje esos cambios debe correr `docker compose up --build` (en el frontend, si no ve el paquete: `docker compose down -v && docker compose up --build`).

## Flujo de trabajo en Git

- `main`: versión estable. Nadie hace push directo.
- `develop`: integración del equipo. Nadie hace push directo.
- Ramas de trabajo desde `develop`, una por historia de usuario o tarea:
  `feature/hu-01-catalogo-productos`, `fix/login-google`, etc.

Ciclo de cada tarea:

```bash
git checkout develop
git pull
git checkout -b feature/hu-xx-descripcion
# ... trabajar y hacer commits pequeños ...
git push -u origin feature/hu-xx-descripcion
```

Luego abrir un **Pull Request hacia `develop`** en GitHub, pedir revisión a un compañero y fusionar cuando esté aprobado.

Mensajes de commit sugeridos: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`.
