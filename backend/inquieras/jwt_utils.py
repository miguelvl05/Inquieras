"""Generación y verificación de los tokens JWT de los administradores."""
from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


def _exigir_clave():
    # Con una clave vacía cualquiera podría firmar tokens válidos.
    if not settings.JWT_SECRET:
        raise ImproperlyConfigured("Falta JWT_KEY en el .env.")


def generar_token(usuario):
    # `rol` no se usa: todos los usuarios son administradores.
    _exigir_clave()
    now = datetime.now(timezone.utc)
    payload = {
        "nombre": usuario.nombre,
        "correo": usuario.correo,
        "iat": now,
        "exp": now + timedelta(hours=getattr(settings, "JWT_EXP_DELTA_HOURS", 24)),
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return token


def verificar_token(token):
    """Devuelve el payload, o None si el token expiró o no es válido."""
    _exigir_clave()
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None  # token expirado
    except jwt.InvalidTokenError:
        return None  # token inválido
