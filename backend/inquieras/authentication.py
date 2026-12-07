from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from .jwt_utils import verificar_token
from .models import Usuario


class JWTAuthentication(BaseAuthentication):
    """Lee `Authorization: Bearer <token>` y deja el administrador en request.user."""

    def authenticate(self, request):
        partes = get_authorization_header(request).split()
        if not partes or partes[0].lower() != b"bearer":
            return None  # sin token: petición anónima
        payload = verificar_token(partes[1]) if len(partes) == 2 else None
        if payload is None:
            raise AuthenticationFailed("Token inválido o expirado.")
        # Se consulta la base para que desactivar a un usuario anule su token de inmediato.
        usuario = Usuario.objects.filter(correo=payload.get("correo"), activo=True).first()
        if usuario is None:
            raise AuthenticationFailed("Token inválido o expirado.")
        return usuario, payload

    def authenticate_header(self, request):
        return "Bearer"  # hace que DRF responda 401 en vez de 403
