from datetime import timedelta

from django.db.models import Avg
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import FilmeFilter, SessaoFilter
from .models import Filme, Reserva, Sala, Sessao
from .permissions import SomenteAdminEscreve
from .serializers import (
    AlterarSenhaSerializer,
    AvaliacaoSerializer,
    CadastroSerializer,
    FilmeDetalheSerializer,
    FilmeSerializer,
    ReservaSerializer,
    SalaSerializer,
    SessaoDetalheSerializer,
    SessaoSerializer,
    UsuarioSerializer,
    ValidarReservaSerializer,
)


class CadastroView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=CadastroSerializer, responses={201: UsuarioSerializer})
    def post(self, request):
        serializer = CadastroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UsuarioSerializer(user).data, status=status.HTTP_201_CREATED)


class EuView(generics.RetrieveUpdateAPIView):
    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_object(self):
        return self.request.user


class AlterarSenhaView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=AlterarSenhaSerializer, responses={204: None})
    def post(self, request):
        serializer = AlterarSenhaSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['nova_senha'])
        request.user.save(update_fields=['password'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class FilmeViewSet(viewsets.ModelViewSet):
    permission_classes = [SomenteAdminEscreve]
    filterset_class = FilmeFilter
    search_fields = ['titulo', 'diretor']
    ordering_fields = ['titulo', 'ano', 'nota_media']
    ordering = ['titulo']

    def get_queryset(self):
        return Filme.objects.annotate(nota_media=Avg('avaliacoes__nota'))

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return FilmeDetalheSerializer
        if self.action == 'avaliacoes':
            return AvaliacaoSerializer
        return FilmeSerializer

    def get_permissions(self):
        if self.action == 'avaliacoes':
            if self.request.method == 'POST':
                return [IsAuthenticated()]
            return [AllowAny()]
        return super().get_permissions()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {'detail': 'Não é possível excluir um filme que possui sessões cadastradas.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get', 'post'], url_path='avaliacoes')
    def avaliacoes(self, request, pk=None):
        filme = self.get_object()

        if request.method == 'GET':
            qs = filme.avaliacoes.select_related('socio').order_by('-id')
            page = self.paginate_queryset(qs)
            if page is not None:
                serializer = AvaliacaoSerializer(page, many=True)
                return self.get_paginated_response(serializer.data)
            serializer = AvaliacaoSerializer(qs, many=True)
            return Response(serializer.data)

        serializer = AvaliacaoSerializer(
            data=request.data,
            context={'request': request, 'filme': filme},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(filme=filme, socio=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class SalaViewSet(viewsets.ModelViewSet):
    queryset = Sala.objects.all()
    serializer_class = SalaSerializer
    permission_classes = [SomenteAdminEscreve]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {'detail': 'Não é possível excluir uma sala que possui sessões cadastradas.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class SessaoViewSet(viewsets.ModelViewSet):
    permission_classes = [SomenteAdminEscreve]
    filterset_class = SessaoFilter
    search_fields = ['filme__titulo']
    ordering_fields = ['inicio']
    ordering = ['inicio']

    def get_queryset(self):
        qs = Sessao.objects.select_related('filme', 'sala')
        if self.action == 'list':
            passadas = self.request.query_params.get('passadas', '').lower() == 'true'
            if not (passadas and self.request.user.is_staff):
                qs = qs.filter(inicio__gt=timezone.now())
        return qs

    def get_serializer_class(self):
        if self.action in ['list', 'retrieve']:
            return SessaoDetalheSerializer
        if self.action == 'reservas':
            return ReservaSerializer
        return SessaoSerializer

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {'detail': 'Não é possível excluir uma sessão que possui reservas.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'], url_path='reservas', permission_classes=[IsAdminUser])
    def reservas(self, request, pk=None):
        sessao = self.get_object()
        qs = sessao.reservas.select_related('socio', 'sessao', 'sessao__filme', 'sessao__sala')
        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = ReservaSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = ReservaSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)


class ReservaViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ReservaSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['status', 'sessao']
    search_fields = ['codigo']
    ordering_fields = ['criada_em']
    ordering = ['-criada_em']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Reserva.objects.none()
        qs = Reserva.objects.select_related('socio', 'sessao', 'sessao__filme', 'sessao__sala')
        if self.request.user.is_staff:
            return qs
        return qs.filter(socio=self.request.user)

    def perform_create(self, serializer):
        serializer.save(socio=self.request.user)

    @extend_schema(request=None, responses=ReservaSerializer)
    @action(detail=True, methods=['post'], url_path='cancelar')
    def cancelar(self, request, pk=None):
        reserva = self.get_object()

        if reserva.status != Reserva.Status.RESERVADA:
            return Response(
                {'detail': 'Apenas reservas com status "reservada" podem ser canceladas.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.is_staff and timezone.now() > reserva.sessao.inicio - timedelta(hours=1):
            return Response(
                {'detail': 'O cancelamento só é permitido até 1 hora antes do início da sessão.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reserva.status = Reserva.Status.CANCELADA
        reserva.save(update_fields=['status'])
        serializer = ReservaSerializer(reserva, context={'request': request})
        return Response(serializer.data)

    @extend_schema(request=ValidarReservaSerializer, responses=ReservaSerializer)
    @action(detail=False, methods=['post'], url_path='validar', permission_classes=[IsAdminUser])
    def validar(self, request):
        serializer = ValidarReservaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        codigo = serializer.validated_data['codigo']

        reserva = (
            Reserva.objects.select_related('socio', 'sessao', 'sessao__filme', 'sessao__sala')
            .filter(codigo=codigo)
            .first()
        )
        if not reserva:
            return Response(
                {'detail': 'Código de reserva não encontrado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if reserva.status == Reserva.Status.UTILIZADA:
            return Response(
                {'detail': 'Esta reserva já foi utilizada.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if reserva.status == Reserva.Status.CANCELADA:
            return Response(
                {'detail': 'Esta reserva foi cancelada.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if timezone.localdate(reserva.sessao.inicio) != timezone.localdate():
            return Response(
                {'detail': 'A reserva só pode ser validada no dia da sessão.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reserva.status = Reserva.Status.UTILIZADA
        reserva.save(update_fields=['status'])
        return Response(ReservaSerializer(reserva, context={'request': request}).data)