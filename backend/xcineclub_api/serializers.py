from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db.models import Avg
from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Avaliacao, Filme, Reserva, Sala, Sessao

User = get_user_model()

class CadastroSerializer(serializers.Serializer):
    nome = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    senha = serializers.CharField(write_only=True)

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(username=email).exists() or User.objects.filter(email=email).exists():
            raise serializers.ValidationError('Já existe um usuário cadastrado com este e-mail.')
        return email

    def validate_senha(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        email = validated_data['email']
        return User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['senha'],
            first_name=validated_data['nome'].strip(),
            is_staff=False,
        )


class UsuarioSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(source='first_name', max_length=150)

    class Meta:
        model = User
        fields = ['id', 'nome', 'email', 'is_staff']
        read_only_fields = ['id', 'email', 'is_staff']


class AlterarSenhaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(write_only=True)
    nova_senha = serializers.CharField(write_only=True)

    def validate_senha_atual(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('A senha atual está incorreta.')
        return value

    def validate_nova_senha(self, value):
        user = self.context['request'].user
        validate_password(value, user=user)
        return value

class SalaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sala
        fields = ['id', 'nome', 'capacidade']


class SessaoResumoSerializer(serializers.ModelSerializer):
    sala = SalaSerializer(read_only=True)

    class Meta:
        model = Sessao
        fields = ['id', 'sala', 'inicio', 'fim', 'preco', 'legendado', 'lugares_restantes']
        read_only_fields = ['id', 'fim', 'lugares_restantes']


class FilmeSerializer(serializers.ModelSerializer):
    nota_media = serializers.SerializerMethodField()

    class Meta:
        model = Filme
        fields = [
            'id',
            'titulo',
            'sinopse',
            'diretor',
            'ano',
            'duracao',
            'genero',
            'classificacao',
            'cartaz',
            'nota_media',
        ]

    @extend_schema_field(serializers.FloatField(allow_null=True))
    def get_nota_media(self, obj):
        media = getattr(obj, 'nota_media', None)
        if media is None:
            media = obj.avaliacoes.aggregate(media=Avg('nota'))['media']
        return round(float(media), 1) if media is not None else None


class FilmeDetalheSerializer(FilmeSerializer):
    proximas_sessoes = serializers.SerializerMethodField()

    class Meta(FilmeSerializer.Meta):
        fields = FilmeSerializer.Meta.fields + ['proximas_sessoes']

    @extend_schema_field(SessaoResumoSerializer(many=True))
    def get_proximas_sessoes(self, obj):
        sessoes = (
            obj.sessoes.filter(inicio__gt=timezone.now())
            .select_related('sala')
            .order_by('inicio')
        )
        return SessaoResumoSerializer(sessoes, many=True, context=self.context).data


class SessaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sessao
        fields = ['id', 'filme', 'sala', 'inicio', 'fim', 'preco', 'legendado', 'lugares_restantes']
        read_only_fields = ['id', 'fim', 'lugares_restantes']

    def validate(self, attrs):
        filme = attrs.get('filme', getattr(self.instance, 'filme', None))
        sala = attrs.get('sala', getattr(self.instance, 'sala', None))
        inicio = attrs.get('inicio', getattr(self.instance, 'inicio', None))

        if filme and sala and inicio:
            novo_fim = inicio + timedelta(minutes=filme.duracao + 20)
            sessoes_sala = Sessao.objects.filter(sala=sala).select_related('filme')
            if self.instance:
                sessoes_sala = sessoes_sala.exclude(pk=self.instance.pk)

            for outra in sessoes_sala:
                if inicio < outra.fim and novo_fim > outra.inicio:
                    inicio_local = timezone.localtime(outra.inicio)
                    fim_local = timezone.localtime(outra.fim)
                    raise serializers.ValidationError({
                        'inicio': (
                            f'Conflito de horário na sala {sala.nome} com a sessão de '
                            f'"{outra.filme.titulo}" ({inicio_local:%d/%m/%Y %H:%M} às {fim_local:%H:%M}).'
                        )
                    })

        return attrs


class SessaoDetalheSerializer(serializers.ModelSerializer):
    filme = FilmeSerializer(read_only=True)
    sala = SalaSerializer(read_only=True)

    class Meta:
        model = Sessao
        fields = ['id', 'filme', 'sala', 'inicio', 'fim', 'preco', 'legendado', 'lugares_restantes']
        read_only_fields = ['id', 'fim', 'lugares_restantes']


class ReservaSerializer(serializers.ModelSerializer):
    socio_nome = serializers.CharField(source='socio.first_name', read_only=True)
    sessao_detalhe = SessaoDetalheSerializer(source='sessao', read_only=True)

    class Meta:
        model = Reserva
        fields = [
            'id',
            'socio',
            'socio_nome',
            'sessao',
            'sessao_detalhe',
            'quantidade',
            'codigo',
            'status',
            'valor_total',
            'criada_em',
        ]
        read_only_fields = [
            'id',
            'socio',
            'socio_nome',
            'sessao_detalhe',
            'codigo',
            'status',
            'valor_total',
            'criada_em',
        ]

    def validate(self, attrs):
        request = self.context['request']
        sessao = attrs['sessao']
        quantidade = attrs['quantidade']

        if sessao.inicio <= timezone.now():
            raise serializers.ValidationError({
                'sessao': 'Só é possível fazer reservas para sessões futuras.'
            })

        if Reserva.objects.filter(
            socio=request.user,
            sessao=sessao,
            status=Reserva.Status.RESERVADA,
        ).exists():
            raise serializers.ValidationError({
                'sessao': 'Você já possui uma reserva ativa para esta sessão.'
            })

        if quantidade > sessao.lugares_restantes:
            raise serializers.ValidationError({
                'quantidade': f'Apenas {sessao.lugares_restantes} lugar(es) disponível(is) nesta sessão.'
            })

        return attrs


class ValidarReservaSerializer(serializers.Serializer):
    codigo = serializers.CharField(max_length=8)

    def validate_codigo(self, value):
        return value.strip().upper()


class AvaliacaoSerializer(serializers.ModelSerializer):
    socio_nome = serializers.CharField(source='socio.first_name', read_only=True)

    class Meta:
        model = Avaliacao
        fields = ['id', 'filme', 'socio', 'socio_nome', 'nota', 'comentario']
        read_only_fields = ['id', 'filme', 'socio', 'socio_nome']

    def validate(self, attrs):
        request = self.context['request']
        filme = self.context['filme']

        assistiu = Reserva.objects.filter(
            socio=request.user,
            sessao__filme=filme,
            status=Reserva.Status.UTILIZADA,
        ).exists()
        if not assistiu:
            raise serializers.ValidationError(
                'Você só pode avaliar um filme depois de ter uma reserva utilizada em alguma sessão dele.'
            )

        if Avaliacao.objects.filter(filme=filme, socio=request.user).exists():
            raise serializers.ValidationError('Você já avaliou este filme.')

        return attrs