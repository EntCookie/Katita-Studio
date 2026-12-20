import json
import logging
import os
import threading

from django.db import connections

log = logging.getLogger(__name__)


def activo() -> bool:
    return bool(
        os.getenv("VAPID_PRIVATE_KEY")
        and os.getenv("VAPID_PUBLIC_KEY")
        and os.getenv("VAPID_CONTACTO")
    )


def _enviar(titulo: str, cuerpo: str, url: str) -> None:
    from pywebpush import WebPushException, webpush
    from .models import Suscripcion

    vapid_private_key = os.getenv("VAPID_PRIVATE_KEY")
    vapid_contacto = os.getenv("VAPID_CONTACTO")
    if not (vapid_private_key and vapid_contacto):
        return

    datos = json.dumps({"titulo": titulo, "cuerpo": cuerpo, "url": url})
    for s in Suscripcion.objects.all().iterator():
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
        except WebPushException as e:
            status = getattr(getattr(e, "response", None), "status_code", None)
            if status in (404, 410):
                s.delete()
            else:
                log.error("Push falló (status=%s)", status)
        except Exception:
            log.exception("Push falló")


def avisar_duena(titulo: str, cuerpo: str, url: str = "/") -> None:
    if not activo():
        return

    def tarea() -> None:
        try:
            _enviar(titulo, cuerpo, url)
        finally:
            connections.close_all()

    threading.Thread(target=tarea, daemon=True).start()