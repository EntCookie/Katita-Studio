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
    
def probar():
    from pywebpush import WebPushException, webpush
    from .models import Suscripcion
    if not activo():
        return {"ok": False, "detalle": "Faltan VAPID_PRIVATE_KEY o VAPID_CONTACTO en el servidor."}
    subs = list(Suscripcion.objects.all())
    if not subs:
        return {"ok": False, "detalle": "No hay dispositivos suscritos."}
    resultados = []
    for s in subs:
        try:
            r = webpush(
                subscription_info={"endpoint": s.endpoint, "keys": {"p256dh": s.p256dh, "auth": s.auth}},
                data=json.dumps({"titulo": "Prueba", "cuerpo": "Las notificaciones funcionan.", "url": "/"}),
                vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
                vapid_claims={"sub": os.environ["VAPID_CONTACTO"]},
            )
            resultados.append(f"enviada ({r.status_code})")
        except WebPushException as e:
            resultados.append(f"error {getattr(e.response, 'status_code', '?')}: {str(e)[:100]}")
        except Exception as e:
            resultados.append(f"error: {str(e)[:100]}")
    return {"ok": True, "dispositivos": len(subs), "resultados": resultados}