from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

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
    path("login/", views.Login.as_view()),
    path("login/refresh/", TokenRefreshView.as_view()),
    path("push/suscribir/", views.SuscribirPush.as_view()),
    path("push/probar/", views.ProbarPush.as_view()),
    path("ver/<str:codigo>/citas/<int:pk>/cancelar/", views.CancelarCita.as_view()),
    path("galeria/", views.GaleriaLista.as_view()),
    path("galeria/<int:pk>/", views.GaleriaItem.as_view()),
    path("galeria/<int:pk>/<str:tipo>/", views.GaleriaImagen.as_view()),
] + router.urls
