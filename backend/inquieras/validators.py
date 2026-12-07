"""Validación de imágenes guardadas como BLOB en la base de datos."""
from django.conf import settings
from django.core.exceptions import ValidationError

TIPOS_PERMITIDOS = ("image/jpeg", "image/png", "image/webp")


def detectar_mime(datos: bytes) -> str | None:
    """Detecta el tipo real por la firma del archivo (no se confía en lo que diga el navegador)."""
    if datos[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if datos[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "image/webp"
    return None


def validar_imagen(datos: bytes) -> str:
    """Valida tamaño y tipo. Devuelve el tipo MIME detectado o lanza ValidationError."""
    if not datos:
        raise ValidationError("La imagen está vacía.")
    maximo = settings.IMAGEN_MAX_BYTES
    if len(datos) > maximo:
        raise ValidationError(
            f"La imagen pesa {len(datos) / 1048576:.1f} MB; el máximo es {maximo / 1048576:.0f} MB."
        )
    mime = detectar_mime(bytes(datos[:16]))
    if mime not in TIPOS_PERMITIDOS:
        raise ValidationError("Formato no permitido. Solo JPG, PNG o WEBP.")
    return mime
