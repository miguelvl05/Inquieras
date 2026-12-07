# Guía de la API para el frontend

**URL base:** `${VITE_API_URL}/api/inquieras/` (en local, `http://localhost:8000/api/inquieras/`)

- [Antes de empezar](#antes-de-empezar)
- [Resumen de endpoints](#resumen-de-endpoints)
- [Cliente para llamar a la API](#cliente-para-llamar-a-la-api)
- [1. Sesión del administrador](#1-sesión-del-administrador)
- [2. Categorías y tallas](#2-categorías-y-tallas)
- [3. Productos](#3-productos)
- [4. Imágenes](#4-imágenes)
- [5. Carritos](#5-carritos)
- [Errores](#errores)
- [Si algo no funciona](#si-algo-no-funciona)

## Antes de empezar

1. **Los clientes no se registran.** Solo el administrador inicia sesión. El catálogo y la creación de pedidos funcionan sin token.
2. **Todas las rutas terminan en `/`.** Usa `productos/`, no `productos`: sin la barra, los `POST`, `PATCH` y `DELETE` fallan.
3. **Los montos llegan como texto** (`"89900.00"`), para no perder precisión. Conviértelos con `Number()` solo para mostrarlos.
4. **Las edades van en meses.** 2 años = `24`.
5. **Las fechas de oferta** son `AAAA-MM-DD` e incluyen el último día. Las demás fechas traen hora y zona: `2026-11-29T23:01:30.361960-05:00`.
6. **Categorías y tallas se envían por nombre** (`"Vestidos"`, `"4"`), no por id.
7. **Todo se envía en JSON, salvo los productos con imágenes**, que van en `FormData`.

Valores permitidos:

| Campo | Valores |
|---|---|
| `categoria` | `Blusas`, `Camisas`, `Camisetas`, `Conjuntos`, `Faldas`, `Pantalones`, `Shorts`, `Vestidos` |
| `talla` | `2`, `3`, `4`, `5`, `6`, `7`, `8` |
| `genero` | `nino`, `nina`, `unisex` (sin ñ) |
| `uso` | `diario`, `fiesta`, `pijama`, `deportivo`, `escolar`, `otro` |
| `estado` del carrito | `pendiente`, `vendido`, `descartado` |

## Resumen de endpoints

| Método | Ruta | Token | Envía | Responde |
|---|---|---|---|---|
| POST | `auth/login/` | No | JSON | 200, token y usuario |
| GET | `auth/sesion/` | **Sí** | – | 200, usuario |
| GET | `categorias/` | No | – | 200, lista |
| GET | `tallas/` | No | – | 200, lista |
| GET | `productos/` | No | filtros en la URL | 200, lista paginada |
| GET | `productos/{id}/` | No | – | 200, producto |
| POST | `productos/` | **Sí** | FormData | 201, producto |
| PATCH | `productos/{id}/` | **Sí** | JSON o FormData | 200, producto |
| DELETE | `productos/{id}/` | **Sí** | – | 204, sin cuerpo |
| GET | `imagenes/{id}/` | No | – | 200, la imagen |
| POST | `imagenes/{id}/principal/` | **Sí** | – | 200 |
| DELETE | `imagenes/{id}/` | **Sí** | – | 204, sin cuerpo |
| POST | `carritos/` | No | JSON | 201, enlace de WhatsApp |
| GET | `carritos/` | **Sí** | filtros en la URL | 200, lista paginada |
| GET | `carritos/{id}/` | **Sí** | – | 200, carrito |
| POST | `carritos/{id}/vender/` | **Sí** | – | 200, carrito |
| POST | `carritos/{id}/descartar/` | **Sí** | – | 200, carrito |
| POST | `carritos/{id}/revertir/` | **Sí** | – | 200, carrito |

El token se envía en el header `Authorization: Bearer <token>`.

También existe `PUT productos/{id}/`, que exige todos los campos obligatorios. Para editar es más cómodo `PATCH`.

## Cliente para llamar a la API

Función sugerida para agregar en `frontend/src/api.js`. Los ejemplos de esta guía la usan.

```js
export async function api(ruta, { metodo = 'GET', datos, auth = false } = {}) {
  const headers = {}
  const esFormulario = datos instanceof FormData

  if (auth) headers.Authorization = `Bearer ${localStorage.getItem('token')}`
  // Con FormData NO se pone Content-Type: lo agrega el navegador.
  if (datos && !esFormulario) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${API_URL}/api/inquieras/${ruta}`, {
    method: metodo,
    headers,
    body: esFormulario ? datos : datos && JSON.stringify(datos),
  })

  // Los 204 (eliminar) no traen cuerpo
  const cuerpo = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, data: cuerpo })
  }
  return cuerpo
}
```

Usa `auth: true` solo en el panel del administrador. En la tienda no envíes token: si está vencido, incluso las consultas públicas responden 401.

## 1. Sesión del administrador

### Iniciar sesión: `POST auth/login/`

```js
const { token, usuario } = await api('auth/login/', {
  metodo: 'POST',
  datos: { correo, password },
})
localStorage.setItem('token', token)
```

Respuesta `200`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "usuario": { "id": 1, "nombre": "Ana", "correo": "ana@correo.com" }
}
```

| Error | Cuándo |
|---|---|
| 400 | Falta un campo o el correo no es válido |
| 401 | Correo o contraseña incorrectos, o usuario inactivo |
| 429 | Más de 10 intentos por minuto |

### Recuperar la sesión: `GET auth/sesion/`

Llámalo al cargar el panel, para saber si el token guardado todavía sirve.

```js
const { usuario } = await api('auth/sesion/', { auth: true })
```

Responde `200` con `{"usuario": {"id": 1, "nombre": "Ana", "correo": "ana@correo.com"}}`. Si responde `401`, borra el token y muestra el login.

**Cerrar sesión** no tiene endpoint: basta con `localStorage.removeItem('token')`. El token dura 24 horas.

## 2. Categorías y tallas

Sirven para llenar los `<select>`. Llegan como lista simple, sin paginar.

`GET categorias/` responde:

```json
[{ "id": 1, "nombre": "Blusas" }, { "id": 2, "nombre": "Camisas" }]
```

`GET tallas/` responde, ya en orden:

```json
[{ "id": 1, "nombre": "2", "orden": 1 }, { "id": 2, "nombre": "3", "orden": 2 }]
```

Como `value` del `<option>` usa `nombre`, no `id`.

## 3. Productos

### Así llega un producto

```json
{
  "id": 1,
  "nombre": "Vestido flores",
  "referencia": "VE-010",
  "categoria": "Vestidos",
  "genero": "nina",
  "uso": "fiesta",
  "edad_min_meses": 24,
  "edad_max_meses": 60,
  "descripcion": "Vestido de algodón",
  "precio": "100000.00",
  "precio_oferta": "80000.00",
  "fecha_inicio_oferta": null,
  "fecha_fin_oferta": null,
  "precio_vigente": "80000.00",
  "en_oferta": true,
  "disponible": true,
  "activo": true,
  "tallas": [
    { "producto_talla_id": 1, "talla": "2", "stock": 5 },
    { "producto_talla_id": 2, "talla": "4", "stock": 0 }
  ],
  "imagenes": [
    {
      "id": 1,
      "url": "http://localhost:8000/api/inquieras/imagenes/1/",
      "orden": 0,
      "es_principal": true
    }
  ],
  "fecha_creacion": "2026-11-29T23:01:30.361960-05:00",
  "fecha_actualizacion": "2026-11-29T23:01:30.361985-05:00"
}
```

| Campo | Cómo usarlo |
|---|---|
| `precio_vigente` | **El precio que se muestra y se cobra.** No calcules la oferta en el frontend |
| `en_oferta` | Si es `true`, muestra `precio` tachado junto a `precio_vigente` |
| `disponible` | `false` = todas las tallas agotadas |
| `tallas[].producto_talla_id` | **Guárdalo en el carrito:** es lo que se envía al hacer el pedido |
| `tallas[].stock` | Si es `0`, deshabilita esa talla |
| `imagenes[].url` | Va directo en `<img src>`. La portada es la que tiene `es_principal: true` |

### Listar: `GET productos/`

```js
const pagina = await api('productos/?categoria=Vestidos&genero=nina&page=1')
```

```json
{ "count": 40, "next": "http://.../productos/?page=2", "previous": null, "results": [] }
```

Los productos vienen en `results`, del más reciente al más antiguo. `count` es el total y `next` es `null` en la última página.

| Parámetro | Ejemplo | Filtra |
|---|---|---|
| `categoria` | `Vestidos` | Por categoría |
| `genero` | `nina` | Por género exacto (no incluye los `unisex`) |
| `uso` | `fiesta` | Por uso |
| `talla` | `4` | Con stock en esa talla |
| `edad_meses` | `36` | Cuyo rango de edad incluye esos meses |
| `buscar` | `flores` | Por parte del nombre o la referencia |
| `page` | `2` | Página |
| `page_size` | `12` | Productos por página (24 por defecto, máximo 100) |

Se pueden combinar. Arma la URL con `URLSearchParams`, que codifica tildes y espacios. Si un valor no coincide con nada, la lista llega vacía. Una página que no existe responde `404`.

Sin token solo llegan los productos activos. Con token llegan también los inactivos, para el panel.

### Ver uno: `GET productos/{id}/`

Devuelve el producto. Responde `404` si no existe, o si está inactivo y no se envió token.

### Crear: `POST productos/`

Los datos y las imágenes van **en la misma petición**, con `FormData`. Si algo falla, no se guarda nada.

```js
const form = new FormData()
form.append('nombre', 'Vestido flores')
form.append('referencia', 'VE-010')
form.append('categoria', 'Vestidos')
form.append('genero', 'nina')
form.append('uso', 'fiesta')
form.append('edad_min_meses', 24)
form.append('edad_max_meses', 60)
form.append('precio', '100000')
// Las tallas van como texto JSON
form.append('tallas', JSON.stringify([
  { talla: '2', stock: 5 },
  { talla: '4', stock: 3 },
]))
// Una vez por archivo, siempre con el mismo nombre
for (const archivo of inputImagenes.files) form.append('imagenes', archivo)
form.append('principal', 0)

const producto = await api('productos/', { metodo: 'POST', datos: form, auth: true })
```

| Campo | Obligatorio | Regla |
|---|---|---|
| `nombre` | Sí | Máximo 150 caracteres |
| `referencia` | Sí | Única, máximo 50 caracteres |
| `categoria`, `genero`, `uso` | Sí | Ver [valores permitidos](#antes-de-empezar) |
| `edad_min_meses`, `edad_max_meses` | Sí | Enteros; mínima ≤ máxima |
| `precio` | Sí | Mayor que 0, sin puntos de miles ni `$`: `100000` |
| `tallas` | Sí | Al menos una, sin repetir, stock entre 0 y 100000 |
| `imagenes` | Sí | De 1 a 8 archivos JPG, PNG o WEBP de hasta 2 MB cada uno |
| `principal` | No | Posición de la portada, desde 0. Por defecto, la primera |
| `descripcion` | No | Texto |
| `precio_oferta` | No | Mayor que 0 y menor que `precio` |
| `fecha_inicio_oferta`, `fecha_fin_oferta` | No | `AAAA-MM-DD`. Sin fechas, la oferta no vence |
| `activo` | No | `true` por defecto |

Responde `201` con el producto creado.

### Editar: `PATCH productos/{id}/`

Envía solo lo que cambia. Sin imágenes nuevas se puede usar JSON:

```js
await api(`productos/${id}/`, {
  metodo: 'PATCH',
  datos: { precio: '95000', tallas: [{ talla: '4', stock: 10 }] },
  auth: true,
})
```

Con imágenes nuevas se usa `FormData`, igual que al crear. Responde `200` con el producto actualizado.

- **Tallas:** solo cambian las enviadas, y una que no existía se agrega. `stock` es la **cantidad final**, no la que se suma. Para agotar una talla, envíala con stock `0`; las tallas no se pueden quitar.
- **Imágenes:** las enviadas **se agregan** a las actuales. Para quitar o cambiar la portada, ver [Imágenes](#4-imágenes).
- **Quitar una oferta:** `precio_oferta: null` en JSON, o `''` en FormData.
- **Ocultar del catálogo:** `activo: false`.

### Eliminar: `DELETE productos/{id}/`

```js
await api(`productos/${id}/`, { metodo: 'DELETE', auth: true })
```

Responde `204`. Si el producto aparece en algún carrito, responde `409` y no se elimina: ofrece ocultarlo con `activo: false`.

## 4. Imágenes

| Acción | Petición | Respuesta |
|---|---|---|
| Mostrar | `<img src={imagen.url} />` | La imagen |
| Elegir portada | `POST imagenes/{id}/principal/` | `200` `{"id": 2, "es_principal": true}` |
| Eliminar | `DELETE imagenes/{id}/` | `204` |

Si se elimina la portada, la siguiente imagen pasa a serlo. Después de estas acciones, vuelve a pedir el producto.

## 5. Carritos

1. **Cliente:** arma el carrito en `localStorage`.
2. **Cliente:** pulsa "Enviar por WhatsApp" → `POST carritos/`. Queda `pendiente` y **no se descuenta stock**.
3. **Frontend:** lo lleva a la `whatsapp_url` recibida.
4. **Administrador:** revisa los pendientes en el panel y marca cada uno:
   - `vender/` → pasa a `vendido` y **se descuenta el stock**.
   - `descartar/` → pasa a `descartado` y el stock no cambia.

### Crear el pedido: `POST carritos/` (sin token)

```js
try {
  const pedido = await api('carritos/', {
    metodo: 'POST',
    datos: {
      items: carrito.map((i) => ({
        producto_talla_id: i.producto_talla_id,
        cantidad: i.cantidad,
      })),
      nombre_cliente: 'Laura', // opcional, máximo 120 caracteres
      telefono_cliente: '3105550101', // opcional, máximo 20 caracteres
    },
  })
  localStorage.removeItem('carrito')
  window.location.href = pedido.whatsapp_url
} catch (e) {
  if (e.data?.faltantes) mostrarFaltantes(e.data.faltantes)
  else mostrarError(e)
}
```

No envíes precios ni total: los calcula el backend. Cada item lleva una `cantidad` de 1 a 1000, con máximo 100 items.

Usa `window.location.href` y no `window.open`, porque el navegador puede bloquear la ventana si se abre después de un `await`. Deshabilita el botón mientras responde, para no crear pedidos duplicados.

Respuesta `201`:

```json
{
  "id": 1,
  "estado": "pendiente",
  "total": "160000.00",
  "whatsapp_url": "https://wa.me/573001234567?text=Hola%2C%20quiero..."
}
```

La `whatsapp_url` ya trae el mensaje armado y codificado: no la modifiques.

| Error | Cuándo | Qué hacer |
|---|---|---|
| 400 | Carrito vacío, datos inválidos o un producto que ya no está disponible | Mostrar `detail`, si viene, y actualizar el carrito |
| 409 | No hay stock suficiente | Mostrar `faltantes` y dejar corregir la cantidad |
| 429 | Más de 10 pedidos por minuto | Pedir que espere |
| 503 | La tienda no ha configurado su WhatsApp | Avisar al administrador |

Cuerpo del `409`:

```json
{
  "detail": "Stock insuficiente: Vestido flores (Ref. VE-010) talla 4: pediste 2, hay 1",
  "faltantes": [
    {
      "producto_talla_id": 2,
      "producto": "Vestido flores",
      "referencia": "VE-010",
      "talla": "4",
      "solicitado": 2,
      "disponible": 1
    }
  ]
}
```

### Consultar pedidos: `GET carritos/` y `GET carritos/{id}/` (con token)

```js
const pagina = await api('carritos/?estado=pendiente&page=1', { auth: true })
```

El listado es paginado como el de productos y viene del más reciente al más antiguo. Admite `estado`, `page` y `page_size`. Cada carrito llega así:

```json
{
  "id": 1,
  "estado": "pendiente",
  "nombre_cliente": "Laura",
  "telefono_cliente": "3105550101",
  "total": "160000.00",
  "fecha_creacion": "2026-11-29T23:01:30.469435-05:00",
  "fecha_gestion": null,
  "gestionado_por": null,
  "items": [
    {
      "producto_talla_id": 1,
      "producto": "Vestido flores",
      "referencia": "VE-010",
      "talla": "2",
      "cantidad": 2,
      "precio_unitario": "80000.00",
      "subtotal": "160000.00",
      "stock_actual": 5
    }
  ]
}
```

- `precio_unitario` es el precio del momento del pedido, aunque después cambie.
- `stock_actual` es el de ahora. Si es menor que `cantidad` en un pedido pendiente, no se podrá vender.
- `fecha_gestion` y `gestionado_por` (nombre del administrador) son `null` mientras esté pendiente.

### Gestionar un pedido (con token, sin cuerpo)

| Petición | Cambio de estado | Stock |
|---|---|---|
| `POST carritos/{id}/vender/` | `pendiente` → `vendido` | Se descuenta |
| `POST carritos/{id}/descartar/` | `pendiente` → `descartado` | No cambia |
| `POST carritos/{id}/revertir/` | `vendido` → `descartado` | Se devuelve |

```js
const carrito = await api(`carritos/${id}/vender/`, { metodo: 'POST', auth: true })
```

Responden `200` con el carrito actualizado. Un `409` puede ser por dos razones:

- **Con `faltantes`:** no alcanza el stock. No se descontó nada y el pedido sigue pendiente.
- **Solo con `detail`:** el carrito ya no está en el estado necesario (por ejemplo, otro administrador lo gestionó). Vuelve a pedir el listado.

Muestra "Vender" y "Descartar" solo en los pendientes, y "Revertir" solo en los vendidos.

## Errores

| Código | Significado | Qué hacer en el frontend |
|---|---|---|
| 400 | Datos inválidos | Mostrar el mensaje de cada campo |
| 401 | Sin token, o token inválido o vencido | Borrar el token e ir al login |
| 404 | No existe | Mostrar "no encontrado" |
| 409 | La operación no se puede hacer en el estado actual | Mostrar `detail` (y `faltantes`, si viene) |
| 429 | Demasiadas peticiones | Pedir que espere un minuto |
| 503 | WhatsApp sin configurar | Avisar al administrador |

En `auth/login/`, el 401 significa credenciales incorrectas.

El cuerpo llega en una de estas formas:

```js
// Error general
{ "detail": "Token inválido o expirado." }

// Errores por campo (400): cada campo trae una lista
{ "referencia": ["Ya existe un/a producto con este/a referencia."],
  "imagenes": ["foto.gif: Formato no permitido. Solo JPG, PNG o WEBP."] }

// Errores dentro de una lista: la clave es la posición del elemento
{ "tallas": { "0": { "talla": ["Objeto con nombre=9 no existe."] } } }

// Error de la lista completa
{ "items": { "non_field_errors": ["Esta lista no puede estar vacía."] } }
```

## Si algo no funciona

| Síntoma | Causa probable |
|---|---|
| Error de CORS | La URL del frontend no está en `CORS_ALLOWED_ORIGINS` del `.env` |
| 401 en todo el panel | Falta `auth: true`, o el token venció |
| Falla un `POST` a una ruta correcta | Falta la `/` final |
| 400 al crear producto aunque se envían los datos | Se puso `Content-Type` a mano con `FormData`, o `tallas` sin `JSON.stringify` |
| Categorías o tallas vacías | Falta aplicar las migraciones |
| 503 al crear un pedido | Falta `whatsapp_empresa` en Configuración, dentro de `/admin/` |
| Nadie puede entrar | No hay administrador: `docker compose exec backend python manage.py createsuperuser` |
