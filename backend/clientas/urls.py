from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views
from clientas.views import Login
from rest_framework_simplejwt.views import TokenRefreshView

router = DefaultRouter()
router.register("clientas", views.FichaViewSet)
router.register("citas", views.CitaViewSet)
router.register("bloqueos", views.BloqueoViewSet)
router.register("horarios", views.HorarioViewSet, basename="horarios")
router.register("horarios-dia", views.HorarioDiaViewSet, basename="horarios-dia")

urlpatterns = [
    path("reservas/", views.Reserva.as_view()),
    path("ver/<str:codigo>/", views.VistaClienta.as_view()),
    path("ver/<str:codigo>/citas/", views.SesionClienta.as_view()),
    path("ver/<str:codigo>/ruleta/", views.RuletaClienta.as_view()),
    path("servicios/", views.Servicios.as_view()),
    path("login/", Login.as_view()),
    path("api/login/refresh/", TokenRefreshView.as_view()),
    path("push/suscribir/", views.SuscribirPush.as_view()),
    path("push/probar/", views.ProbarPush.as_view()),
] + router.urls
