from django.contrib import admin
from django.urls import include, path
from rest_framework_simplejwt.views import TokenObtainPairView

urlpatterns = [
    path("api/login/", TokenObtainPairView.as_view()),
    path("api/", include("clientas.urls")),
]
