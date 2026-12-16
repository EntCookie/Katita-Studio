from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register("clientas", views.FichaViewSet)
router.register("citas", views.CitaViewSet)
urlpatterns = [
    path("reservas/", views.Reserva.as_view()),
    path("ver/<str:codigo>/", views.VistaClienta.as_view()),
    path("ver/<str:codigo>/citas/", views.SesionClienta.as_view()),
] + router.urls

