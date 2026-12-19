import re


def normalizar_telefono(valor):
    """Devuelve el teléfono en formato +56XXXXXXXXX, o None si no es válido."""
    texto = (valor or "").strip()
    digitos = re.sub(r"\D", "", texto).lstrip("0")
    if texto.startswith("+") and not digitos.startswith("56"):  # número extranjero
        return "+" + digitos if 8 <= len(digitos) <= 15 else None
    if digitos.startswith("56") and len(digitos) >= 11:
        digitos = digitos[2:]
    if len(digitos) == 8:  # escribió el celular sin el 9 inicial
        digitos = "9" + digitos
    return "+56" + digitos if len(digitos) == 9 else None

def horas_activas():
    from .models import HORAS, Horario
    if not Horario.objects.exists():
        Horario.objects.bulk_create([Horario(hora=h) for h in HORAS])
    return list(Horario.objects.values_list("hora", flat=True))