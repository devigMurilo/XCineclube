from django.contrib import admin

from .models import Avaliacao, Filme, Reserva, Sala, Sessao


@admin.register(Filme)
class FilmeAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'diretor', 'ano', 'genero', 'classificacao', 'duracao')
    search_fields = ('titulo', 'diretor')
    list_filter = ('genero', 'classificacao', 'ano')


@admin.register(Sala)
class SalaAdmin(admin.ModelAdmin):
    list_display = ('nome', 'capacidade')
    search_fields = ('nome',)
    list_filter = ('capacidade',)


@admin.register(Sessao)
class SessaoAdmin(admin.ModelAdmin):
    list_display = ('filme', 'sala', 'inicio', 'fim', 'preco', 'legendado', 'lugares_restantes')
    search_fields = ('filme__titulo', 'sala__nome')
    list_filter = ('sala', 'legendado', 'inicio')
    list_select_related = ('filme', 'sala')


@admin.register(Reserva)
class ReservaAdmin(admin.ModelAdmin):
    list_display = ('codigo', 'socio', 'sessao', 'quantidade', 'valor_total', 'status', 'criada_em')
    search_fields = (
        'codigo',
        'socio__username',
        'socio__first_name',
        'socio__email',
        'sessao__filme__titulo',
    )
    list_filter = ('status', 'sessao__sala', 'criada_em')
    readonly_fields = ('codigo', 'criada_em')
    list_select_related = ('socio', 'sessao', 'sessao__filme', 'sessao__sala')


@admin.register(Avaliacao)
class AvaliacaoAdmin(admin.ModelAdmin):
    list_display = ('filme', 'socio', 'nota')
    search_fields = ('filme__titulo', 'socio__username', 'socio__first_name', 'comentario')
    list_filter = ('nota', 'filme')
    list_select_related = ('filme', 'socio')
