from datetime import datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from xcineclub_api.models import Filme, Sala, Sessao

SALAS_DATA = [
    {'nome': 'Sala 1 - Lumière', 'capacidade': 80},
    {'nome': 'Sala 2 - Glauber Rocha', 'capacidade': 50},
    {'nome': 'Sala 3 - Estúdio', 'capacidade': 30},
]

FILMES_DATA = [
    {
        'titulo': 'O Farol das Estrelas',
        'diretor': 'Helena Vasconcelos',
        'ano': 2023,
        'duracao': 118,
        'genero': Filme.Genero.DRAMA,
        'classificacao': Filme.Classificacao.QUATORZE,
        'sinopse': (
            'Em uma ilha isolada no litoral sul, uma astrônoma e um faroleiro '
            'desencontram-se no tempo enquanto tentam registrar a passagem de um cometa raro.'
        ),
    },
    {
        'titulo': 'Horizonte Binário',
        'diretor': 'Lucas Andrade',
        'ano': 2024,
        'duracao': 132,
        'genero': Filme.Genero.FICCAO_CIENTIFICA,
        'classificacao': Filme.Classificacao.DOZE,
        'sinopse': (
            'Em 2089, uma arquivista digital descobre memórias apagadas da primeira missão '
            'lunar brasileira e precisa decidir se revela a verdade ao público.'
        ),
    },
    {
        'titulo': 'O Menino e o Cata-Vento',
        'diretor': 'Marina Siqueira',
        'ano': 2022,
        'duracao': 94,
        'genero': Filme.Genero.ANIMACAO,
        'classificacao': Filme.Classificacao.LIVRE,
        'sinopse': (
            'Um garoto curioso constrói um cata-vento capaz de capturar histórias contadas '
            'pelo vento e parte em jornada para devolvê-las à sua cidade.'
        ),
    },
    {
        'titulo': 'Quase Famosos no Subúrbio',
        'diretor': 'Rafael Nogueira',
        'ano': 2021,
        'duracao': 102,
        'genero': Filme.Genero.COMEDIA,
        'classificacao': Filme.Classificacao.DEZ,
        'sinopse': (
            'Três amigos decidem rodar um filme de baixo orçamento em um único fim de semana '
            'para vencer um festival local e salvar o cinema do bairro.'
        ),
    },
    {
        'titulo': 'Sussurros na Sala 4',
        'diretor': 'Camila Tavares',
        'ano': 2020,
        'duracao': 108,
        'genero': Filme.Genero.TERROR,
        'classificacao': Filme.Classificacao.DEZOITO,
        'sinopse': (
            'Durante a restauração de rolos antigos de 35mm, uma projetista percebe que as '
            'cenas perdidas começam a se repetir nos corredores do cineclube vazio.'
        ),
    },
    {
        'titulo': 'Cidades de Papel e Celuloide',
        'diretor': 'Eduardo Bastos',
        'ano': 2019,
        'duracao': 88,
        'genero': Filme.Genero.DOCUMENTARIO,
        'classificacao': Filme.Classificacao.DEZESSEIS,
        'sinopse': (
            'Retrato íntimo de cineclubes independentes que resistiram ao fechamento das '
            'salas de rua em cinco capitais ao longo de quatro décadas.'
        ),
    },
]

# 2 horários por sala por dia com folga > 4h (duracao máx 132 + 20 min = 152 min)
HORARIOS_POR_SALA = [
    time(15, 0),
    time(19, 30),
]

PRECOS = [
    Decimal('0.00'),
    Decimal('18.00'),
    Decimal('24.00'),
]


class Command(BaseCommand):
    help = 'Popula o banco de dados com 3 salas, 6 filmes e sessões para hoje e os próximos 5 dias.'

    @transaction.atomic
    def handle(self, *args, **options):
        salas = []
        salas_criadas = 0
        for item in SALAS_DATA:
            sala, created = Sala.objects.get_or_create(
                nome=item['nome'],
                defaults={'capacidade': item['capacidade']},
            )
            salas.append(sala)
            if created:
                salas_criadas += 1

        filmes = []
        filmes_criados = 0
        for item in FILMES_DATA:
            filme, created = Filme.objects.get_or_create(
                titulo=item['titulo'],
                diretor=item['diretor'],
                ano=item['ano'],
                defaults={
                    'sinopse': item['sinopse'],
                    'duracao': item['duracao'],
                    'genero': item['genero'],
                    'classificacao': item['classificacao'],
                },
            )
            filmes.append(filme)
            if created:
                filmes_criados += 1

        tz = timezone.get_current_timezone()
        hoje = timezone.localdate()

        sessoes_criadas = 0
        total_sessoes = 0

        for dia_offset in range(6):
            dia = hoje + timedelta(days=dia_offset)
            for sala_idx, sala in enumerate(salas):
                for slot_idx, horario in enumerate(HORARIOS_POR_SALA):
                    filme_idx = (dia_offset + sala_idx * len(HORARIOS_POR_SALA) + slot_idx) % len(filmes)
                    filme = filmes[filme_idx]
                    inicio = timezone.make_aware(datetime.combine(dia, horario), tz)
                    preco = PRECOS[(dia_offset + sala_idx + slot_idx) % len(PRECOS)]
                    legendado = (sala_idx + slot_idx) % 2 == 0

                    _, created = Sessao.objects.get_or_create(
                        filme=filme,
                        sala=sala,
                        inicio=inicio,
                        defaults={
                            'preco': preco,
                            'legendado': legendado,
                        },
                    )
                    total_sessoes += 1
                    if created:
                        sessoes_criadas += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed concluído: '
                f'{salas_criadas}/{len(salas)} salas criadas, '
                f'{filmes_criados}/{len(filmes)} filmes criados, '
                f'{sessoes_criadas}/{total_sessoes} sessões criadas.'
            )
        )
