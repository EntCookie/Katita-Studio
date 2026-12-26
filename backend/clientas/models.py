from django.db import models
from .catalogo import SERVICIOS
from .utils import normalizar_telefono

HORAS = ["11:00", "15:00", "18:30", "21:00"]


class Ficha(models.Model):
    nombre = models.CharField(max_length=60)
    apellido = models.CharField(max_length=60)
    email = models.EmailField(blank=True)
    telefono = models.CharField(max_length=20)
    origen = models.CharField(max_length=30, blank=True)
    salud = models.JSONField(default=list, blank=True)
    diseno = models.CharField(max_length=300, blank=True)
    sellos = models.PositiveSmallIntegerField(default=0)
    pestanas = models.JSONField(default=dict, blank=True)
    diseno_pestanas = models.JSONField(default=dict, blank=True)
    codigo = models.CharField(max_length=43, null=True, blank=True, unique=True, editable=False)
    premio = models.CharField(max_length=10, blank=True)
    premio_canjeado = models.BooleanField(default=False)
    nueva = models.BooleanField(default=False)
    premio_detalle = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["nombre", "apellido"]
        constraints = [
            models.UniqueConstraint(
                fields=["telefono"],
                condition=models.Q(telefono__gt=""),
                name="uniq_ficha_telefono",
            )
        ]

    def save(self, *args, **kwargs):
        if self.telefono:
            normalizado = normalizar_telefono(self.telefono)
            if normalizado:
                self.telefono = normalizado
        super().save(*args, **kwargs)


class Cita(models.Model):
    ficha = models.ForeignKey(Ficha, related_name="citas", on_delete=models.CASCADE)
    fecha = models.DateField()
    hora = models.CharField(max_length=5, null=True, blank=True)
    servicio = models.CharField(max_length=80)
    monto = models.PositiveIntegerField(default=0)
    anticipo = models.PositiveIntegerField(default=0)
    proxima = models.DateField(null=True, blank=True)
    confirmada = models.BooleanField(default=False)
    rechazada = models.BooleanField(default=False)
    retiro = models.BooleanField(default=False)
    finalizada = models.BooleanField(default=False)
    cancelada = models.BooleanField(default=False)

    class Meta:
        ordering = ["-fecha", "-hora"]
        constraints = [
            models.UniqueConstraint(
                fields=["fecha", "hora"],
                condition=models.Q(rechazada=False),
                name="hora_unica",
            )
        ]


class Bloqueo(models.Model):
    fecha = models.DateField()
    hora = models.CharField(max_length=5, null=True, blank=True)  # null = día completo

    class Meta:
        ordering = ["fecha", "hora"]


class Horario(models.Model):
    hora = models.CharField(max_length=5, unique=True)

    class Meta:
        ordering = ["hora"]
        
class HorarioDia(models.Model):
    fecha = models.DateField()
    hora = models.CharField(max_length=5)  # formato "HH:MM"

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["fecha", "hora"],
                name="uniq_horario_dia_fecha_hora",
            )
        ]
        ordering = ["hora"]
        
class Suscripcion(models.Model):
    endpoint = models.TextField(unique=True)
    p256dh = models.CharField(max_length=200)
    auth = models.CharField(max_length=100)
    creada = models.DateTimeField(auto_now_add=True)

class Foto(models.Model):
    titulo = models.CharField(max_length=80, blank=True)
    categoria = models.CharField(max_length=30, blank=True)
    imagen = models.BinaryField()
    miniatura = models.BinaryField()
    creada = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-creada"]