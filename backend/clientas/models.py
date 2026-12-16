from django.db import models

SERVICIOS = [(s, s) for s in ("Pestañas", "Uñas", "Pies")]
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

    class Meta:
        ordering = ["nombre", "apellido"]

class Cita(models.Model):
    ficha = models.ForeignKey(Ficha, related_name="citas", on_delete=models.CASCADE)
    fecha = models.DateField()
    hora = models.CharField(max_length=5, null=True, blank=True, choices=[(h, h) for h in HORAS])
    servicio = models.CharField(max_length=80, choices=SERVICIOS)
    monto = models.PositiveIntegerField(default=0)
    anticipo = models.PositiveIntegerField(default=0)
    proxima = models.DateField(null=True, blank=True)
    confirmada = models.BooleanField(default=False)
    rechazada = models.BooleanField(default=False)

    class Meta:
        ordering = ["-fecha", "-hora"]
        constraints = [models.UniqueConstraint(fields=["fecha", "hora"], condition=models.Q(rechazada=False), name="hora_unica")]
