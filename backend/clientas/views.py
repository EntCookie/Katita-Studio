from django.db import IntegrityError, transaction
from django.utils.dateparse import parse_date
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import HORAS, Cita, Ficha
from .serializers import CitaSerializer, FichaSerializer, ReservaSerializer
import secrets
from rest_framework import generics
from rest_framework.decorators import action
from .serializers import VistaClientaSerializer
from django.shortcuts import get_object_or_404
from .serializers import SesionSerializer

OCUPADA = {"hora": ["Esa hora ya está reservada."]}

class Reserva(APIView):
    """Pública: crea reservas, pero nunca entrega datos de clientas."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        try:
            fecha = parse_date(request.query_params.get("fecha", ""))
        except ValueError:
            fecha = None
        ocupadas = set(Cita.objects.filter(fecha=fecha, rechazada=False).values_list("hora", flat=True)) if fecha else set()
        return Response({"libres": [h for h in HORAS if h not in ocupadas]})

    def post(self, request):
        s = ReservaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = dict(s.validated_data)
        cita = {k: d.pop(k) for k in ("servicio", "fecha", "hora")}
        try:
            with transaction.atomic():
                ficha = Ficha.objects.filter(telefono=d["telefono"], nombre__iexact=d["nombre"],
                                             apellido__iexact=d["apellido"]).first()
                if ficha:  # no se sobrescriben sus datos; solo se suman alertas de salud
                    ficha.salud = sorted(set(ficha.salud) | set(d["salud"]))
                    ficha.save(update_fields=["salud"])
                else:
                    ficha = Ficha.objects.create(**d)
                Cita.objects.create(ficha=ficha, **cita)
        except IntegrityError:
            raise ValidationError(OCUPADA)
        return Response({"ok": True}, status=201)

class FichaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = FichaSerializer
    queryset = Ficha.objects.prefetch_related("citas")
    @action(detail=True, methods=["post"])
    def compartir(self, request, pk=None):
        ficha = self.get_object()
        if not ficha.codigo:
            ficha.codigo = secrets.token_urlsafe(24)
            ficha.save(update_fields=["codigo"])
        return Response({"codigo": ficha.codigo})

class CitaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = CitaSerializer
    queryset = Cita.objects.all()

    def _guardar(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            raise ValidationError(OCUPADA)

    perform_create = perform_update = _guardar

class VistaClienta(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    queryset = Ficha.objects.prefetch_related("citas")
    serializer_class = VistaClientaSerializer
    lookup_field = "codigo"
    
    
class SesionClienta(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, codigo):
        ficha = get_object_or_404(Ficha, codigo=codigo)
        s = SesionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                Cita.objects.create(ficha=ficha, **s.validated_data)
        except IntegrityError:
            raise ValidationError(OCUPADA)
        return Response({"ok": True}, status=201)