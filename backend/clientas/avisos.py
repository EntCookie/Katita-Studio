import json
import logging
import os
import threading

from django.db import connection

log = logging.getLogger(__name__)


def activo():
    return bool(os.getenv("VAPID_PRIVATE_KEY") and os.getenv("VAPID_CONTACTO"))


def _enviar(titulo, cuerpo, url):
    from pywebpush import WebPushException, webpush
    from .models import Suscripcion
    datos = json.dumps({"titulo": titulo, "cuerpo": cuerpo, "url": url})
    for s in Suscripcion.objects.all():
        try:
            webpush(
                subscription_info={"endpoint": s.endpoint, "keys": {"p256dh": s.p256dh, "auth": s.auth}},
                data=datos,
                vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
                vapid_claims={"sub": os.environ["VAPID_CONTACTO"]},
            )
        except WebPushException as e:
            if getattr(e.response, "status_code", None) in (404, 410):
                s.delete()  # el dispositivo ya no existe
            else:
                log.error("Push falló: %s", e)
        except Exception:
            log.exception("Push falló")


def avisar_duena(titulo, cuerpo, url="/"):
    if not activo():
        return

    def tarea():
        try:
            _enviar(titulo, cuerpo, url)
        finally:
            connection.close()

    threading.Thread(target=tarea, daemon=True).start()