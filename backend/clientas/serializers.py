from django.utils import timezone
from rest_framework import serializers
from .models import HORAS, SERVICIOS, Cita, Ficha

class CitaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cita
        fields = "__all__"
        validators = []  # el choque de horario lo controla la base de datos

class FichaSerializer(serializers.ModelSerializer):  # solo dueña
    citas = CitaSerializer(many=True, read_only=True)
    sellos = serializers.IntegerField(min_value=0, max_value=10, required=False)

    class Meta:
        model = Ficha
        fields = "__all__"

class ReservaSerializer(serializers.Serializer):  # formulario público
    nombre = serializers.CharField(max_length=60)
    apellido = serializers.CharField(max_length=60)
    telefono = serializers.CharField(max_length=20, min_length=8)
    email = serializers.EmailField(required=False, allow_blank=True)
    origen = serializers.CharField(max_length=30, required=False, allow_blank=True)
    salud = serializers.ListField(child=serializers.CharField(max_length=60), max_length=15, default=list)
    servicio = serializers.ChoiceField(choices=SERVICIOS)
    fecha = serializers.DateField()
    hora = serializers.ChoiceField(choices=HORAS)

    def validate_fecha(self, v):
        if v <= timezone.localdate():
            raise serializers.ValidationError("Elige una fecha desde mañana en adelante.")
        if v.weekday() == 6:
            raise serializers.ValidationError("Los domingos no hay atención.")
        return v

class CitaVistaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cita
        fields = ["fecha", "hora", "servicio", "monto", "anticipo", "proxima", "confirmada", "rechazada"]

class VistaClientaSerializer(serializers.ModelSerializer):
    citas = CitaVistaSerializer(many=True, read_only=True)

    class Meta:
        model = Ficha
        fields = ["nombre", "apellido", "email", "telefono", "origen", "salud", "diseno", "pestanas", "diseno_pestanas", "sellos", "citas"]
        
class SesionSerializer(serializers.Serializer):
    servicio = serializers.ChoiceField(choices=SERVICIOS)
    fecha = serializers.DateField()
    hora = serializers.ChoiceField(choices=HORAS)
    validate_fecha = ReservaSerializer.validate_fecha