from rest_framework.permissions import SAFE_METHODS, BasePermission


class SomenteAdminEscreve(BasePermission):
    """Permite GET, HEAD e OPTIONS sem autenticação.

    Os demais métodos exigem um usuário com is_staff=True.
    A verificação vale para a requisição inteira, sem consultar o objeto.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)
