import json
import logging
import os
import threading

from django.db import connections

log = logging.getLogger(__name__)


def _env(name: str) -> str:
    return (os.getenv(name) or "").strip().strip('"').strip("'")


def activo() -> bool:
    return bool(
        _env("VAPID_PRIVATE_KEY")
        and _env("VAPID_PUBLIC_KEY")
        and _env("VAPID_CONTACTO")
    )


def _normalizar_sub(contacto: str) -> str:
    if contacto.startswith(("mailto:", "https://")):
        return contacto
    if "@" in contacto:
        return f"mailto:{contacto}"
    return contacto


def _enviar_detalle(titulo: str, cuerpo: str, url: str) -> dict:
    from pywebpush import WebPushException, webpush
    from .models import Suscripcion

    vapid_private_key = _env("VAPID_PRIVATE_KEY")
    vapid_public_key = _env("VAPID_PUBLIC_KEY")
    vapid_contacto = _normalizar_sub(_env("VAPID_CONTACTO"))

    if not (vapid_private_key and vapid_public_key and vapid_contacto):
        return {
            "ok": False,
            "detalle": "Faltan variables VAPID en el servidor.",
            "dispositivos": 0,
            "resultados": [],
        }

    datos = json.dumps({"titulo": titulo, "cuerpo": cuerpo, "url": url})
    subs = list(Suscripcion.objects.all())
    resultados = []

    for s in subs:
        try:
            webpush(
                subscription_info={
                    "endpoint": s.endpoint,
                    "keys": {"p256dh": s.p256dh, "auth": s.auth},
                },
                data=datos,
                vapid_private_key=vapid_private_key,
                vapid_claims={"sub": vapid_contacto},
            )
            resultados.append("ok")
        except WebPushException as e:
            status = getattr(getattr(e, "response", None), "status_code", None)
            if status in (404, 410):
                s.delete()
                resultados.append(f"eliminada({status})")
            else:
                log.error("Push falló (status=%s): %s", status, e)
                resultados.append(f"error({status or e})")
        except Exception as e:
            log.exception("Push falló")
            resultados.append(f"error({e})")

    return {
        "ok": True,
        "dispositivos": len(subs),
        "resultados": resultados,
    }


def _enviar(titulo: str, cuerpo: str, url: str) -> None:
    _enviar_detalle(titulo, cuerpo, url)


def probar() -> dict:
    try:
        return _enviar_detalle(
            "Prueba Katitastudio",
            "Si ves esto, el push del backend funciona.",
            "/",
        )
    finally:
        connections.close_all()


def avisar_duena(titulo: str, cuerpo: str, url: str = "/") -> None:
    if not activo():
        return

    def tarea() -> None:
        try:
            _enviar(titulo, cuerpo, url)
        finally:
            connections.close_all()

    threading.Thread(target=tarea, daemon=True).start()