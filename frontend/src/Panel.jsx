import { useEffect, useState } from "react";
import { api } from "./api";
import Bloqueos from "./Bloqueos.jsx";
import { Confirmar, ConfirmarCita, EnviarConfirmacion, Marca, EnviarSeguimiento } from "./comun.jsx";
import Ficha from "./Ficha.jsx";
import { cerrar } from "./sesion.js";
import Notificaciones from "./Notificaciones.jsx";
import Estadisticas from "./Estadisticas.jsx";
import GaleriaAdmin from "./GaleriaAdmin.jsx";
import { PANEL } from "./rutas.js";

export default function Panel() {
  const [lista, setLista] = useState([]);
  const [sel, setSel] = useState(null);
  const [q, setQ] = useState("");
  const [aviso, setAviso] = useState("");
  const [rechazando, setRechazando] = useState(null);
  const [historial, setHistorial] = useState(false);
  const [bloqueos, setBloqueos] = useState(false);
  const [finalizando, setFinalizando] = useState(null);
  const [confirmandoCita, setConfirmandoCita] = useState(null);
  const [estadisticas, setEstadisticas] = useState(false);
  const [galeria, setGaleria] = useState(false);
  const [enviarWsp, setEnviarWsp] = useState(null);

  const cargar = () => api("clientas/").then(setLista).catch(e => setAviso(e.message));
  useEffect(() => { cargar(); }, []);

  const c = lista.find(x => x.id === sel);
  const letra = x => x.nombre[0].toUpperCase();
  const fmt = f => f.split("-").reverse().join("-");
  const visibles = lista.filter(x => `${x.nombre} ${x.apellido}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const hoy = new Date().toLocaleDateString("en-CA");
  const dia = f => new Date(f + "T00:00").toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" });
  const conCliente = filtro => lista.flatMap(x => x.citas.filter(filtro).map(t => ({ ...t, cliente: x })));
  const pendientes = conCliente(t => !t.confirmada && !t.rechazada)
    .sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || "")));
  const nuevas = lista.filter(x => x.nueva);
  const abrir = x => {
    setSel(x.id);
    if (x.nueva) api(`clientas/${x.id}/`, "PATCH", { nueva: false }).then(cargar).catch(() => { });
  };
  const ahora = hoy + "T" + new Date().toTimeString().slice(0, 5);
  const inicio = t => t.fecha + "T" + (t.hora || "00:00");
  const porHora = (a, b) => inicio(a).localeCompare(inicio(b));
  const activas = conCliente(t => t.confirmada && !t.rechazada && !t.finalizada);
  const proximas = activas.filter(t => inicio(t) > ahora).sort(porHora);
  const porFinalizar = activas.filter(t => inicio(t) <= ahora).sort(porHora);
  const realizadas = conCliente(t => t.finalizada && !t.rechazada).sort((a, b) => porHora(b, a));
  const finalizar = id => api(`citas/${id}/`, "PATCH", { finalizada: true }).then(cargar).catch(e => setAviso(e.message));
  const rechazar = id => api(`citas/${id}/`, "PATCH", { rechazada: true }).then(cargar).catch(e => setAviso(e.message));
  const [seguimiento, setSeguimiento] = useState(null);

    const salir = () => { cerrar(); location.href = `/${PANEL}`; };
  const copiar = () => {
    const link = `${location.origin}/reservar`;
    navigator.clipboard.writeText(link).then(() => setAviso("Link copiado")).catch(() => setAviso(link));
  };

  useEffect(() => {
    document.title = pendientes.length ? `(${pendientes.length}) Katitastudio · Glam & Glow Studio` : "Katitastudio · Glam & Glow Studio";
  }, [pendientes.length]);

  useEffect(() => {
    const refrescar = () => {
      if (document.visibilityState === "visible") api("clientas/").then(setLista).catch(() => { });
    };
    const t = setInterval(refrescar, 10000);
    document.addEventListener("visibilitychange", refrescar);
    window.addEventListener("focus", refrescar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", refrescar);
      window.removeEventListener("focus", refrescar);
    };
  }, []);

  if (c) return (
    <>
      <button className="link" onClick={() => setSel(null)}>‹ Clientas</button>
      <Ficha key={c.id} c={c} cargar={cargar} />
    </>
  );

  if (historial) return (
    <>
      <button className="link" onClick={() => setHistorial(false)}>‹ Inicio</button>
      <h2>Historial de citas</h2>
      {realizadas.length === 0 && <p className="centro">Aún no hay citas realizadas.</p>}
      {realizadas.map(t => <button key={t.id} className="fila" onClick={() => setSel(t.cliente.id)}>
        <span><b>{fmt(t.fecha)} · {t.hora || "—"}</b>
          <small>{t.cliente.nombre} {t.cliente.apellido} · {t.servicio} · ${t.monto}</small></span><em>›</em>
      </button>)}
    </>
  );

  if (bloqueos) return <><button className="link" onClick={() => setBloqueos(false)}>‹ Inicio</button><Bloqueos lista={lista} /></>;
  if (estadisticas) return <><button className="link" onClick={() => setEstadisticas(false)}>‹ Inicio</button><Estadisticas lista={lista} /></>;
  if (galeria) return (
    <>
      <button className="link" onClick={() => setGaleria(false)}>‹ Inicio</button>
      <GaleriaAdmin volver={() => setGaleria(false)} />
    </>
  );

  return (
    <>
      <div className="barra"><button className="link" onClick={salir}>Salir</button></div>
      <Marca />
      <button className="btn ancho claro" onClick={copiar}>Copiar link para reservar</button>
      <button className="btn ancho claro" style={{ marginTop: 8 }} onClick={() => setHistorial(true)}>Historial de citas</button>
      <button className="btn ancho claro" style={{ marginTop: 8 }} onClick={() => setBloqueos(true)}>Disponibilidad</button>
      <div className="dos" style={{ marginTop: 8 }}>
        <button className="btn claro" onClick={() => setGaleria(true)}>Galería</button>
        <button className="btn claro" onClick={() => setEstadisticas(true)}>Estadísticas</button>
      </div>
      <Notificaciones />
      <p role="status" className="centro">{aviso}</p>
      {nuevas.length > 0 && <p className="centro aviso-nueva">● {nuevas.length === 1 ? "1 clienta nueva" : `${nuevas.length} clientas nuevas`}</p>}

      {pendientes.length > 0 && <>
        <h2>Citas por confirmar ({pendientes.length})</h2>
        {pendientes.map(t => <div key={t.id} className="pend">
          <span><b>{t.cliente.nombre} {t.cliente.apellido}</b>
            <small>{t.servicio} · {fmt(t.fecha)} · {t.hora || "—"}</small></span>
          <div>
            <button className="btn" onClick={() => setConfirmandoCita(t)}>Confirmar</button>
            <button className="link" onClick={() => setRechazando(t)}>Rechazar</button>
          </div>
        </div>)}
      </>}
      {porFinalizar.length > 0 && <>
        <h2>Por finalizar ({porFinalizar.length})</h2>
        {porFinalizar.map(t => <div key={t.id} className="pend">
          <span><b>{t.cliente.nombre} {t.cliente.apellido}</b>
            <small>{t.servicio} · {fmt(t.fecha)} · {t.hora || "—"}</small></span>
          <button className="btn" onClick={() => setFinalizando(t)}>Finalizar</button>
        </div>)}
      </>}

      {proximas.length > 0 && <>
        <h2>Próximas citas</h2>
        {proximas.map(t => <button key={t.id} className="fila" onClick={() => setSel(t.cliente.id)}>
          <span><b>{dia(t.fecha)} · {t.hora || "—"}</b>
            <small>{t.cliente.nombre} {t.cliente.apellido} · {t.servicio}</small></span><em>›</em>
        </button>)}
      </>}

      <input className="buscar" placeholder="Buscar clienta..." aria-label="Buscar clienta" value={q} onChange={e => setQ(e.target.value)} />
      <p className="cuenta">{visibles.length} CLIENTAS</p>
      <div className="listado">
        <div>{visibles.map((x, i) => <div key={x.id}>
          {(i === 0 || letra(visibles[i - 1]) !== letra(x)) && <h3 className="letra" id={`L${letra(x)}`}>{letra(x)}</h3>}
          <button className="fila" onClick={() => abrir(x)}><span className="av">{x.nombre[0]}{x.apellido[0]}</span>
            <span><b>{x.nombre}</b> {x.apellido}{x.nueva && <span className="nueva">Nueva</span>}<small>{x.sellos}/10 corazones</small></span><em>›</em></button>
        </div>)}</div>
        <nav className="az">{[..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"].map(l =>
          <button key={l} onClick={() => document.getElementById(`L${l}`)?.scrollIntoView({ behavior: "smooth" })}>{l}</button>)}</nav>
      </div>

      {rechazando && <Confirmar boton="Rechazar"
        texto={`¿Rechazar la cita de ${rechazando.cliente.nombre} ${rechazando.cliente.apellido} (${rechazando.servicio}, ${fmt(rechazando.fecha)})?`}
        no={() => setRechazando(null)}
        si={() => { rechazar(rechazando.id); setRechazando(null); }} />}
      {finalizando && <Confirmar boton="Finalizar" suave
        texto={`¿Dar por finalizada la cita de ${finalizando.cliente.nombre} ${finalizando.cliente.apellido} (${finalizando.servicio})?`}
        no={() => setFinalizando(null)}
        si={async () => {
          const t = finalizando;
          setFinalizando(null);
          try {
            await api(`citas/${t.id}/`, "PATCH", { finalizada: true });
            await cargar();
            setSeguimiento({ cita: t, telefono: t.cliente.telefono });
          } catch (e) { setAviso(e.message); }
        }} />}
      {seguimiento && <EnviarSeguimiento cita={seguimiento.cita} telefono={seguimiento.telefono} cerrar={() => setSeguimiento(null)} />}
      {confirmandoCita && <ConfirmarCita cita={confirmandoCita}
        titulo={`${confirmandoCita.cliente.nombre} ${confirmandoCita.cliente.apellido}`}
        no={() => setConfirmandoCita(null)}
        si={async d => {
          const t = confirmandoCita;
          setConfirmandoCita(null);
          try {
            const actualizada = await api(`citas/${t.id}/`, "PATCH", { confirmada: true, ...d });
            const { codigo } = await api(`clientas/${t.cliente.id}/compartir/`, "POST");
            await cargar();
            setEnviarWsp({
              cita: { ...t, ...actualizada },
              ficha: { telefono: t.cliente.telefono, link: `${location.origin}/ficha/${codigo}` },
            });
          } catch (e) { setAviso(e.message); }
        }} />}
      {enviarWsp && <EnviarConfirmacion cita={enviarWsp.cita} ficha={enviarWsp.ficha} cerrar={() => setEnviarWsp(null)} />}
    </>
  );
}