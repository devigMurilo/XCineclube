import secrets
import string
from datetime import date, timedelta
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Sum


def validar_ano_filme(valor):
    ano_atual = date.today().year
    if valor < 1888 or valor > ano_atual:
        raise ValidationError(f'O ano deve estar entre 1888 e {ano_atual}.')


def gerar_codigo_reserva():
    caracteres = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(caracteres) for _ in range(8))


class Filme(models.Model):
    class Genero(models.TextChoices):
        DRAMA = 'drama', 'Drama'
        COMEDIA = 'comedia', 'Comédia'
        ACAO = 'acao', 'Ação'
        TERROR = 'terror', 'Terror'
        ANIMACAO = 'animacao', 'Animação'
        DOCUMENTARIO = 'documentario', 'Documentário'
        FICCAO_CIENTIFICA = 'ficcao_cientifica', 'Ficção Científica'
        OUTRO = 'outro', 'Outro'

    class Classificacao(models.TextChoices):
        LIVRE = 'L', 'Livre'
        DEZ = '10', '10 anos'
        DOZE = '12', '12 anos'
        QUATORZE = '14', '14 anos'
        DEZESSEIS = '16', '16 anos'
        DEZOITO = '18', '18 anos'

    titulo = models.CharField(max_length=200)
    sinopse = models.TextField()
    diretor = models.CharField(max_length=100)
    ano = models.IntegerField(validators=[validar_ano_filme])
    duracao = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    genero = models.CharField(max_length=20, choices=Genero.choices)
    classificacao = models.CharField(max_length=2, choices=Classificacao.choices)
    cartaz = models.ImageField(upload_to='cartazes/', blank=True, null=True)

    class Meta:
        ordering = ['titulo']

    def __str__(self):
        return f'{self.titulo} ({self.ano})'


class Sala(models.Model):
    nome = models.CharField(max_length=50, unique=True)
    capacidade = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    class Meta:
        ordering = ['nome']

    def __str__(self):
        return f'{self.nome} ({self.capacidade} lugares)'


class Sessao(models.Model):
    filme = models.ForeignKey(Filme, on_delete=models.PROTECT, related_name='sessoes')
    sala = models.ForeignKey(Sala, on_delete=models.PROTECT, related_name='sessoes')
    inicio = models.DateTimeField()
    preco = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    legendado = models.BooleanField(default=True)

    class Meta:
        ordering = ['inicio']
        verbose_name = 'Sessão'
        verbose_name_plural = 'Sessões'

    @property
    def fim(self):
        return self.inicio + timedelta(minutes=self.filme.duracao + 20)

    @property
    def lugares_restantes(self):
        ocupados = (
            self.reservas.filter(
                status__in=[Reserva.Status.RESERVADA, Reserva.Status.UTILIZADA]
            ).aggregate(total=Sum('quantidade'))['total']
            or 0
        )
        return self.sala.capacidade - ocupados

    def __str__(self):
        return f'{self.filme.titulo} - {self.sala.nome} ({self.inicio:%d/%m/%Y %H:%M})'


class Reserva(models.Model):
    class Status(models.TextChoices):
        RESERVADA = 'reservada', 'Reservada'
        UTILIZADA = 'utilizada', 'Utilizada'
        CANCELADA = 'cancelada', 'Cancelada'

    socio = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reservas',
    )
    sessao = models.ForeignKey(
        Sessao,
        on_delete=models.PROTECT,
        related_name='reservas',
    )
    quantidade = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(4)]
    )
    codigo = models.CharField(max_length=8, unique=True, editable=False)
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.RESERVADA,
    )
    criada_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-criada_em']

    @property
    def valor_total(self):
        return self.quantidade * self.sessao.preco

    def save(self, *args, **kwargs):
        if not self.codigo:
            codigo = gerar_codigo_reserva()
            while Reserva.objects.filter(codigo=codigo).exists():
                codigo = gerar_codigo_reserva()
            self.codigo = codigo
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.codigo} - {self.socio.username} ({self.status})'


class Avaliacao(models.Model):
    filme = models.ForeignKey(
        Filme,
        on_delete=models.CASCADE,
        related_name='avaliacoes',
    )
    socio = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='avaliacoes',
    )
    nota = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comentario = models.TextField(blank=True, default='')

    class Meta:
        verbose_name = 'Avaliação'
        verbose_name_plural = 'Avaliações'
        constraints = [
            models.UniqueConstraint(
                fields=['filme', 'socio'],
                name='unique_avaliacao_filme_socio',
            )
        ]

    def __str__(self):
        return f'{self.filme.titulo} - {self.socio.username} ({self.nota}/5)'
