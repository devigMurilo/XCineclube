from datetime import datetime, time, timedelta

import django_filters
from django.utils import timezone

from .models import Filme, Sessao


class FilmeFilter(django_filters.FilterSet):
    em_cartaz = django_filters.BooleanFilter(method='filtrar_em_cartaz')

    class Meta:
        model = Filme
        fields = ['genero', 'classificacao', 'em_cartaz']

    def filtrar_em_cartaz(self, queryset, name, value):
        agora = timezone.now()
        if value is True:
            return queryset.filter(sessoes__inicio__gt=agora).distinct()
        if value is False:
            return queryset.exclude(sessoes__inicio__gt=agora).distinct()
        return queryset


class SessaoFilter(django_filters.FilterSet):
    data = django_filters.DateFilter(method='filtrar_data')
    passadas = django_filters.BooleanFilter(method='filtrar_passadas')

    class Meta:
        model = Sessao
        fields = ['filme', 'sala', 'data', 'passadas']

    def filtrar_data(self, queryset, name, value):
        tz = timezone.get_current_timezone()
        inicio_dia = timezone.make_aware(datetime.combine(value, time.min), tz)
        fim_dia = inicio_dia + timedelta(days=1)
        return queryset.filter(inicio__gte=inicio_dia, inicio__lt=fim_dia)

    def filtrar_passadas(self, queryset, name, value):
        # Regra aplicada em SessaoViewSet.get_queryset (somente admin)
        return queryset