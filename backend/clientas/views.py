import random
import secrets

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_date
from rest_framework import generics, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from django.http import HttpResponse
from rest_framework.parsers import FormParser, MultiPartParser

from . import avisos
from .catalogo import CATALOGO
from .models import Bloqueo, Cita, Ficha, Foto, Horario, HorarioDia, Suscripcion
from .serializers import (
    BloqueoSerializer,
    CitaSerializer,
    FichaSerializer,
    FotoSerializer,
    HorarioDiaSerializer,
    HorarioSerializer,
    ReservaSerializer,
    SesionSerializer,
    VistaClientaSerializer,
)
from .utils import horas_activas

OCUPADA = {"hora": ["Esa hora ya está reservada."]}
NO_DISPONIBLE = {"hora": ["Esa hora no está disponible."]}
TELEFONO_DUPLICADO = {
    "telefono": [
        "Ese número ya está registrado. Si ya eres clienta, entra a tu ficha para agendar una nueva cita."
    ]
}

PREMIOS = [
    ("5%", 30),
    ("10%", 30),
    ("15%", 15),
    ("20%", 9),
    ("30%", 5),
    ("50%", 1),
    ("Sorpresa", 10),
]

PREMIOS_SORPRESA = [
    ("Diseño uñas", 2),
    ("Hidratación de manos", 35),
    ("Perfilado de cejas", 14),
    ("Mini aceite de cutícula", 19),
    ("Mini crema de manos", 23),
    ("Llavero personalizado", 7),
    ("Exfoliación de manos", 10),
]


def horas_para_fecha(fecha):
    base = set(horas_activas())
    if not fecha:
        return sorted(base)
    extras = set(HorarioDia.objects.filter(fecha=fecha).values_list("hora", flat=True))
    return sorted(base | extras)


def bloqueada(fecha, hora):
    return (
        Bloqueo.objects.filter(fecha=fecha)
        .filter(Q(hora__isnull=True) | Q(hora=hora))
        .exists()
    )


def hora_valida_en_fecha(fecha, hora):
    if bloqueada(fecha, hora):
        return False
    return hora in set(horas_para_fecha(fecha))


def _es_error_telefono(exc):
    msg = str(exc).lower()
    return "telefono" in msg or "uniq_ficha_telefono" in msg


class Reserva(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        raw_fecha = request.query_params.get("fecha", "")
        fecha = parse_date(raw_fecha) if raw_fecha else None
        if not fecha:
            return Response({"libres": []})

        ocupadas = set(
            Cita.objects.filter(fecha=fecha, rechazada=False).values_list(
                "hora", flat=True
            )
        )
        bloqueos = Bloqueo.objects.filter(fecha=fecha)
        if bloqueos.filter(hora__isnull=True).exists():
            return Response({"libres": []})

        ocupadas |= set(bloqueos.values_list("hora", flat=True))
        return Response(
            {"libres": [h for h in horas_para_fecha(fecha) if h not in ocupadas]}
        )

    def post(self, request):
        s = ReservaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = dict(s.validated_data)
        cita = {
            "servicio": d.pop("servicio"),
            "fecha": d.pop("fecha"),
            "hora": d.pop("hora"),
            "retiro": d.pop("retiro", False),
        }
        if not hora_valida_en_fecha(cita["fecha"], cita["hora"]):
            raise ValidationError(NO_DISPONIBLE)
        if Ficha.objects.filter(telefono=d["telefono"]).exists():
            raise ValidationError(TELEFONO_DUPLICADO)

        codigo_nuevo = secrets.token_urlsafe(24)
        try:
            with transaction.atomic():
                ficha = Ficha.objects.create(nueva=True, codigo=codigo_nuevo, **d)
                Cita.objects.create(ficha=ficha, **cita)
        except IntegrityError as exc:
            if _es_error_telefono(exc):
                raise ValidationError(TELEFONO_DUPLICADO)
            raise ValidationError(OCUPADA)

        try:
            avisos.avisar_duena(
                "Nueva reserva",
                f"{d['nombre']} {d['apellido']} · {cita['servicio']} · {cita['fecha'].strftime('%d-%m-%Y')} {cita['hora']}",
            )
        except Exception:
            pass

        return Response({"ok": True, "codigo": codigo_nuevo}, status=201)


class FichaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = FichaSerializer
    queryset = Ficha.objects.prefetch_related("citas")

    def _guardar(self, serializer, **extra):
        try:
            with transaction.atomic():
                serializer.save(**extra)
        except IntegrityError as exc:
            if _es_error_telefono(exc):
                raise ValidationError(TELEFONO_DUPLICADO)
            raise

    def perform_create(self, serializer):
        self._guardar(serializer)

    def perform_update(self, serializer):
        if serializer.validated_data.get("sellos") == 0:
            extra = {"premio": "", "premio_canjeado": False}
            if hasattr(self.get_object(), "premio_detalle"):
                extra["premio_detalle"] = ""
            self._guardar(serializer, **extra)
        else:
            self._guardar(serializer)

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


class BloqueoViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = BloqueoSerializer
    queryset = Bloqueo.objects.all()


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
        if not hora_valida_en_fecha(
            s.validated_data["fecha"], s.validated_data["hora"]
        ):
            raise ValidationError(NO_DISPONIBLE)

        try:
            with transaction.atomic():
                Cita.objects.create(ficha=ficha, **s.validated_data)
        except IntegrityError:
            raise ValidationError(OCUPADA)

        try:
            avisos.avisar_duena(
                "Nueva cita",
                f"{ficha.nombre} {ficha.apellido} · {s.validated_data['servicio']} · "
                f"{s.validated_data['fecha'].strftime('%d-%m-%Y')} {s.validated_data['hora']}",
            )
        except Exception:
            pass

        return Response({"ok": True}, status=201)


class RuletaClienta(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, codigo):
        rng = random.SystemRandom()
        with transaction.atomic():
            ficha = get_object_or_404(Ficha.objects.select_for_update(), codigo=codigo)
            if ficha.sellos < 10:
                raise ValidationError(
                    {"detail": ["Completa tu tarjeta para girar la ruleta."]}
                )
            if ficha.premio:
                raise ValidationError(
                    {"detail": ["Ya giraste la ruleta con esta tarjeta."]}
                )

            i = rng.choices(range(len(PREMIOS)), weights=[p[1] for p in PREMIOS])[0]
            premio_base = PREMIOS[i][0]
            ficha.premio = premio_base

            payload = {"premio": premio_base, "indice": i}
            if premio_base == "Sorpresa":
                j = rng.choices(
                    range(len(PREMIOS_SORPRESA)),
                    weights=[p[1] for p in PREMIOS_SORPRESA],
                )[0]
                detalle = PREMIOS_SORPRESA[j][0]
                if hasattr(ficha, "premio_detalle"):
                    ficha.premio_detalle = detalle
                    ficha.save(update_fields=["premio", "premio_detalle"])
                else:
                    ficha.save(update_fields=["premio"])
                payload["sorpresa_indice"] = j
                payload["sorpresa_premio"] = detalle
            else:
                ficha.save(update_fields=["premio"])

        return Response(payload)


class Servicios(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(
            [
                {
                    "categoria": c,
                    "servicios": [{"nombre": n, "descripcion": d} for n, d in lista],
                }
                for c, lista in CATALOGO.items()
            ]
        )


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class Login(TokenObtainPairView):
    throttle_classes = [LoginThrottle]


class HorarioViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = HorarioSerializer
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        horas_activas()
        return Horario.objects.all()

    def perform_destroy(self, instance):
        if Horario.objects.count() <= 1:
            raise ValidationError(
                {"detail": ["Debe quedar al menos una hora de atención."]}
            )
        instance.delete()


class HorarioDiaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = HorarioDiaSerializer
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = HorarioDia.objects.all()
        fecha = self.request.query_params.get("fecha")
        if fecha:
            parsed = parse_date(fecha)
            if parsed:
                qs = qs.filter(fecha=parsed)
            else:
                qs = qs.none()
        return qs


class SuscribirPush(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        d = request.data or {}
        endpoint = d.get("endpoint") or ""
        claves = d.get("keys") or {}
        if not (
            endpoint.startswith("https://")
            and claves.get("p256dh")
            and claves.get("auth")
        ):
            raise ValidationError({"detail": ["Suscripción inválida."]})
        Suscripcion.objects.update_or_create(
            endpoint=endpoint,
            defaults={"p256dh": claves["p256dh"], "auth": claves["auth"]},
        )
        return Response({"ok": True}, status=201)

    def delete(self, request):
        endpoint = (request.data or {}).get("endpoint", "")
        if endpoint:
            Suscripcion.objects.filter(endpoint=endpoint).delete()
        return Response(status=204)


class ProbarPush(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        return Response(avisos.probar())
    
    
class CancelarCita(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, codigo, pk):
        with transaction.atomic():
            cita = get_object_or_404(Cita.objects.select_for_update(), pk=pk, ficha__codigo=codigo)
            if cita.confirmada or cita.rechazada or cita.finalizada:
                raise ValidationError({"detail": ["Esta cita ya fue confirmada o procesada. Para cambiarla, comunícate con el estudio."]})
            cita.rechazada = True  # así se libera la hora
            cita.cancelada = True
            cita.save(update_fields=["rechazada", "cancelada"])
        try:  # aviso a la dueña, solo si las notificaciones están configuradas
            from . import avisos
            avisos.avisar_duena(
                "Cita cancelada",
                f"{cita.ficha.nombre} {cita.ficha.apellido} · {cita.servicio} · {cita.fecha.strftime('%d-%m-%Y')} {cita.hora or ''}")
        except Exception:
            pass
        return Response({"ok": True})
    
JPEG = b"\xff\xd8\xff"


class GaleriaLista(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "GET" else [IsAdminUser()]

    def get(self, request):
        return Response(FotoSerializer(Foto.objects.defer("imagen", "miniatura"), many=True).data)

    def post(self, request):
        imagen, mini = request.FILES.get("imagen"), request.FILES.get("miniatura")
        if not imagen or not mini:
            raise ValidationError({"detail": ["Faltan las imágenes."]})
        datos_i, datos_m = imagen.read(), mini.read()
        if len(datos_i) > 2 * 1024 * 1024 or len(datos_m) > 400 * 1024:
            raise ValidationError({"detail": ["La imagen es demasiado pesada."]})
        if not (datos_i.startswith(JPEG) and datos_m.startswith(JPEG)):
            raise ValidationError({"detail": ["Solo se aceptan fotos JPEG."]})
        foto = Foto.objects.create(
            titulo=str(request.data.get("titulo", ""))[:80],
            categoria=str(request.data.get("categoria", ""))[:30],
            imagen=datos_i, miniatura=datos_m)
        return Response(FotoSerializer(foto).data, status=201)


class GaleriaItem(APIView):
    permission_classes = [IsAdminUser]

    def delete(self, request, pk):
        get_object_or_404(Foto, pk=pk).delete()
        return Response(status=204)

    def patch(self, request, pk):
        foto = get_object_or_404(Foto.objects.defer("imagen", "miniatura"), pk=pk)
        titulo, categoria = request.data.get("titulo"), request.data.get("categoria")
        if titulo is not None:
            foto.titulo = str(titulo)[:80]
        if categoria is not None:
            foto.categoria = str(categoria)[:30]
        foto.save(update_fields=["titulo", "categoria"])
        return Response(FotoSerializer(foto).data)

class GaleriaImagen(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []

    def get(self, request, pk, tipo):
        campo = "miniatura" if tipo == "miniatura" else "imagen"
        foto = get_object_or_404(Foto.objects.only(campo), pk=pk)
        r = HttpResponse(bytes(getattr(foto, campo)), content_type="image/jpeg")
        r["Cache-Control"] = "public, max-age=31536000, immutable"
        return r
    
    