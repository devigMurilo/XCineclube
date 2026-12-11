from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    AlterarSenhaView,
    CadastroView,
    EuView,
    FilmeViewSet,
    ReservaViewSet,
    SalaViewSet,
    SessaoViewSet,
)

router = DefaultRouter()
router.register('filmes', FilmeViewSet, basename='filme')
router.register('salas', SalaViewSet, basename='sala')
router.register('sessoes', SessaoViewSet, basename='sessao')
router.register('reservas', ReservaViewSet, basename='reserva')

urlpatterns = [
    path('auth/cadastro/', CadastroView.as_view(), name='auth-cadastro'),
    path('auth/login/', TokenObtainPairView.as_view(), name='auth-login'),
    path('auth/renovar/', TokenRefreshView.as_view(), name='auth-renovar'),
    path('auth/eu/', EuView.as_view(), name='auth-eu'),
    path('auth/alterar-senha/', AlterarSenhaView.as_view(), name='auth-alterar-senha'),
    path('', include(router.urls)),
]