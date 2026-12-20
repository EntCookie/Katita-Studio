import { useEffect, useState } from "react";
import { api } from "./api";

const CLAVE = (import.meta.env.VITE_VAPID_PUBLIC_KEY || "")
    .trim()
    .replace(/^["']|["']$/g, "");

const aBytes = (b64) => {
    const clean = b64.trim().replace(/^["']|["']$/g, "");
    const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
    const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const TEXTOS = {
    "falta-instalar":
        "En iPhone, agrega esta página a la pantalla de inicio (Compartir → Agregar a pantalla de inicio) y ábrela desde ahí para activar las notificaciones.",
    "no-soportado": "Este navegador no permite notificaciones.",
    bloqueadas:
        "Las notificaciones están bloqueadas. Actívalas en los ajustes del teléfono o del navegador.",
    "sin-clave": "Falta configurar las notificaciones en el servidor.",
};

const registro = async () =>
    (await navigator.serviceWorker.getRegistration("/")) ||
    (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));

export default function Notificaciones() {
    const [estado, setEstado] = useState("cargando");
    const [msg, setMsg] = useState("");

    useEffect(() => {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        const instalada =
            window.matchMedia("(display-mode: standalone)").matches ||
            navigator.standalone;

        if (!CLAVE) return setEstado("sin-clave");
        if (ios && !instalada) return setEstado("falta-instalar");
        if (
            !(
                "serviceWorker" in navigator &&
                "PushManager" in window &&
                "Notification" in window
            )
        ) {
            return setEstado("no-soportado");
        }
        if (Notification.permission === "denied") return setEstado("bloqueadas");

        registro()
            .then((reg) => reg.pushManager.getSubscription())
            .then((s) => setEstado(s ? "activas" : "inactivas"))
            .catch((e) => {
                setEstado("inactivas");
                setMsg("No se pudo registrar sw.js: " + e.message);
            });
    }, []);

    async function activar() {
        setMsg("");
        try {
            const permiso = await Notification.requestPermission();
            if (permiso !== "granted") {
                return setEstado(permiso === "denied" ? "bloqueadas" : "inactivas");
            }

            const reg = await navigator.serviceWorker.register("/sw.js", {
                scope: "/",
            });
            await navigator.serviceWorker.ready;

            const actual = await reg.pushManager.getSubscription();
            if (actual) {
                await actual.unsubscribe().catch(() => { });
            }

            const sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: aBytes(CLAVE),
            });

            await api("push/suscribir/", "POST", sub.toJSON());
            setEstado("activas");
        } catch (e) {
            let info = "";
            try {
                const b = aBytes(CLAVE);
                info = `len=${CLAVE.length} bytes=${b.byteLength} first=${b[0]}`;
            } catch (err) {
                info = `keyErr=${err.message}`;
            }
            setMsg(`${e.name}: ${e.message} (${info})`);
        }
        setMsg(e.message);
    }
}

async function desactivar() {
    const reg = await navigator.serviceWorker.getRegistration("/");
    const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) {
        await api("push/suscribir/", "DELETE", { endpoint: sub.endpoint }).catch(
            () => { }
        );
        await sub.unsubscribe();
    }
    setEstado("inactivas");
}

async function probar() {
    setMsg("Enviando…");
    try {
        const r = await api("push/probar/", "POST");
        setMsg(
            r.ok
                ? `${r.dispositivos} dispositivo(s): ${r.resultados.join(" | ")}`
                : r.detalle
        );
    } catch (e) {
        setMsg(e.message);
    }
}

if (estado === "cargando") {
    return (
        <div className="aviso-push">
            <small>Revisando notificaciones…</small>
        </div>
    );
}

return (
    <div className="aviso-push">
        {estado === "activas" && (
            <>
                <span>🔔 Notificaciones activadas</span>{" "}
                <button className="link" onClick={desactivar}>
                    Desactivar
                </button>{" "}
                <button className="link" onClick={probar}>
                    Enviar prueba
                </button>
            </>
        )}
        {estado === "inactivas" && (
            <button className="btn ancho claro" onClick={activar}>
                Activar notificaciones
            </button>
        )}
        {TEXTOS[estado] && <small>{TEXTOS[estado]}</small>}
        {msg && <p role="alert">{msg}</p>}
    </div>
);
