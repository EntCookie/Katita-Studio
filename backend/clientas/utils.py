import re

def normalizar_telefono(valor, solo_celular_cl=False):
    texto = (valor or "").strip()
    if not texto:
        return None

    digitos = re.sub(r"\D", "", texto)

    if texto.startswith("+") and not digitos.startswith("56"):
        digitos = digitos.lstrip("0")
        return "+" + digitos if 8 <= len(digitos) <= 15 else None

    if digitos.startswith("0056"):
        digitos = digitos[4:]
    elif digitos.startswith("56"):
        digitos = digitos[2:]

    digitos = digitos.lstrip("0")
    if len(digitos) == 8:
        digitos = "9" + digitos

    if len(digitos) != 9:
        return None
    if solo_celular_cl and not digitos.startswith("9"):
        return None
    return "+56" + digitos

def horas_activas():
    from .models import HORAS, Horario
    if not Horario.objects.exists():
        Horario.objects.bulk_create([Horario(hora=h) for h in HORAS])
    return list(Horario.objects.values_list("hora", flat=True))