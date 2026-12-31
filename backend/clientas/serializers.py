import re
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import serializers
from .models import SERVICIOS, Bloqueo, Cita, Ficha, Foto, Horario, HorarioDia
from .utils import horas_activas, normalizar_telefono
from .catalogo import CATALOGO


def _validar_fecha_reserva(v):
    if v <= timezone.localdate():
        raise serializers.ValidationError("Elige una fecha desde mañana en adelante.")
    if v.weekday() == 6:
        raise serializers.ValidationError("Los domingos no hay atención.")
    return v


def _normalizar_hora_hhmm(v):
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", str(v or "").strip())
    if not m or int(m[1]) > 23 or int(m[2]) > 59:
        raise serializers.ValidationError("Escribe una hora válida, por ejemplo 18:30.")
    return f"{int(m[1]):02d}:{m[2]}"


class TelefonoMixin:
    def validate_telefono(self, v):
        n = normalizar_telefono(v)
        if not n:
            raise serializers.ValidationError(
                "Ingresa un teléfono válido, por ejemplo +56 9 1234 5678."
            )
        return n


class HoraMixin:
    def validate_hora(self, v):
        hora = _normalizar_hora_hhmm(v)
        if hora in horas_activas():
            return hora
        fecha_raw = (
            self.initial_data.get("fecha") if hasattr(self, "initial_data") else None
        )
        fecha = parse_date(str(fecha_raw)) if fecha_raw else None
        if fecha and HorarioDia.objects.filter(fecha=fecha, hora=hora).exists():
            return hora
        raise serializers.ValidationError("Esa hora no está disponible.")


LEGADO = {
    "Pestañas": "Pestañas",
    "Uñas": "Manicura",
    "Pies": "Pedicura",
}  # citas antiguas


def categoria_de(servicio):
    for categoria, lista in CATALOGO.items():
        if any(nombre == servicio for nombre, _ in lista):
            return categoria
    return LEGADO.get(servicio, "")


class CitaSerializer(serializers.ModelSerializer):
    categoria = serializers.SerializerMethodField()

    def get_categoria(self, obj):
        return categoria_de(obj.servicio)

    class Meta:
        model = Cita
        fields = "__all__"
        validators = []


class FichaSerializer(TelefonoMixin, serializers.ModelSerializer):  # solo dueña
    citas = CitaSerializer(many=True, read_only=True)
    sellos = serializers.IntegerField(min_value=0, max_value=10, required=False)

    class Meta:
        model = Ficha
        fields = "__all__"


class ReservaSerializer(
    TelefonoMixin, HoraMixin, serializers.Serializer
):  # formulario público
    nombre = serializers.CharField(max_length=60)
    apellido = serializers.CharField(max_length=60)
    telefono = serializers.CharField(max_length=20, min_length=8)
    email = serializers.EmailField(required=False, allow_blank=True)
    origen = serializers.CharField(max_length=30, required=False, allow_blank=True)
    salud = serializers.ListField(
        child=serializers.CharField(max_length=120), max_length=40, default=list
    )
    servicio = serializers.ChoiceField(choices=SERVICIOS)
    fecha = serializers.DateField()
    hora = serializers.CharField(max_length=5)
    retiro = serializers.BooleanField(required=False, default=False)

    def validate_fecha(self, v):
        return _validar_fecha_reserva(v)


class CitaVistaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cita
        fields = [
            "id",
            "fecha",
            "hora",
            "servicio",
            "monto",
            "anticipo",
            "proxima",
            "confirmada",
            "rechazada",
            "cancelada",
            "finalizada",
        ]


class VistaClientaSerializer(serializers.ModelSerializer):
    citas = CitaVistaSerializer(many=True, read_only=True)

    class Meta:
        model = Ficha
        fields = [
            "nombre",
            "apellido",
            "email",
            "telefono",
            "origen",
            "salud",
            "diseno",
            "pestanas",
            "diseno_pestanas",
            "premio",
            "premio_detalle",
            "premio_canjeado",
            "sellos",
            "citas",
        ]


class SesionSerializer(HoraMixin, serializers.Serializer):
    servicio = serializers.ChoiceField(choices=SERVICIOS)
    fecha = serializers.DateField()
    hora = serializers.CharField(max_length=5)
    retiro = serializers.BooleanField(required=False, default=False)

    def validate_fecha(self, v):
        return _validar_fecha_reserva(v)


class BloqueoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bloqueo
        fields = "__all__"


class HorarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Horario
        fields = ["id", "hora"]
        extra_kwargs = {"hora": {"validators": []}}

    def validate_hora(self, v):
        h = _normalizar_hora_hhmm(v)
        if Horario.objects.filter(hora=h).exists():
            raise serializers.ValidationError("Esa hora ya existe.")
        return h


class HorarioDiaSerializer(serializers.ModelSerializer):
    class Meta:
        model = HorarioDia
        fields = ["id", "fecha", "hora"]
        validators = []

    def validate_hora(self, v):
        return _normalizar_hora_hhmm(v)

    def validate(self, attrs):
        fecha = attrs.get("fecha")
        hora = attrs.get("hora")
        if fecha and hora:
            if hora in horas_activas():
                raise serializers.ValidationError(
                    {"hora": ["Esa hora ya está en las horas generales."]}
                )
            if HorarioDia.objects.filter(fecha=fecha, hora=hora).exists():
                raise serializers.ValidationError(
                    {"hora": ["Esa hora ya está añadida para este día."]}
                )
        return attrs


class FotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Foto
        fields = ["id", "titulo", "categoria", "creada"]
