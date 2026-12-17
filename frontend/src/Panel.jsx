import { useEffect, useState } from "react";
import { api } from "./api";
import { Confirmar, Marca } from "./comun.jsx";
import Ficha from "./Ficha.jsx";

export default function Panel() {
  const [lista, setLista] = useState([]);
  const [sel, setSel] = useState(null);
  const [q, setQ] = useState("");
  const [aviso, setAviso] = useState("");
  const [rechazando, setRechazando] = useState(null);
  const [verTodas, setVerTodas] = useState(false);
  const [historial, setHistorial] = useState(false);

  const cargar = () => api("clientas/").then(setLista).catch(e => setAviso(e.message));
  useEffect(() => { cargar(); }, []);

  const c = lista.find(x => x.id === sel);
  const letra = x => x.nombre[0].toUpperCase();
  const visibles = lista.filter(x => `${x.nombre} ${x.apellido}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const pendientes = lista.flatMap(x => x.citas.filter(t => !t.confirmada && !t.rechazada).map(t => ({ ...t, cliente: x })))
    .sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || "")));
  const hoy = new Date().toLocaleDateString("en-CA");
  const dia = f => new Date(f + "T00:00").toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" });
  const proximas = lista.flatMap(x => x.citas.filter(t => t.confirmada && !t.rechazada && t.fecha >= hoy).map(t => ({ ...t, cliente: x })))
    .sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || "")));
  const realizadas = lista.flatMap(x => x.citas.filter(t => t.confirmada && !t.rechazada && t.fecha < hoy).map(t => ({ ...t, cliente: x })))
    .sort((a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || "")));
  const confirmar = id => api(`citas/${id}/`, "PATCH", { confirmada: true }).then(cargar).catch(e => setAviso(e.message));
  const rechazar = id => api(`citas/${id}/`, "PATCH", { rechazada: true }).then(cargar).catch(e => setAviso(e.message));

  const salir = () => { localStorage.removeItem("token"); location.reload(); };
  const copiar = () => {
    const link = `${location.origin}/?reservar`;
    navigator.clipboard.writeText(link).then(() => setAviso("Link copiado")).catch(() => setAviso(link));
  };

  if (c) return <><button className="link" onClick={() => setSel(null)}>‹ Clientas</button><Ficha key={c.id} c={c} cargar={cargar} /></>;
  if (historial) return (
    <>
      <button className="link" onClick={() => setHistorial(false)}>‹ Inicio</button>
      <h2>Historial de citas</h2>
      {realizadas.length === 0 && <p className="centro">Aún no hay citas realizadas.</p>}
      {realizadas.map(t => <button key={t.id} className="fila" onClick={() => setSel(t.cliente.id)}>
        <span><b>{t.fecha.split("-").reverse().join("-")} · {t.hora || "—"}</b>
          <small>{t.cliente.nombre} {t.cliente.apellido} · {t.servicio} · ${t.monto}</small></span><em>›</em>
      </button>)}
    </>
  );

  return (
    <>
      <div className="barra"><button className="link" onClick={salir}>Salir</button></div>
      <Marca />
      <button className="btn ancho claro" onClick={copiar}>Copiar link para clientas</button>
      <button className="btn ancho claro" style={{ marginTop: 8 }} onClick={() => setHistorial(true)}>Historial de citas</button>
      <p role="status" className="centro">{aviso}</p>

      {pendientes.length > 0 && <>
        <h2>Citas por confirmar ({pendientes.length})</h2>
        {pendientes.map(t => <div key={t.id} className="pend">
          <span><b>{t.cliente.nombre} {t.cliente.apellido}</b>
            <small>{t.servicio} · {t.fecha.split("-").reverse().join("-")} · {t.hora || "—"}</small></span>
          <div>
            <button className="btn" onClick={() => confirmar(t.id)}>Confirmar</button>
            <button className="link" onClick={() => setRechazando(t)}>Rechazar</button>
          </div>
        </div>)}
      </>}
      {proximas.length > 0 && <>
        <h2>Próximas citas</h2>
        {proximas.map(t => <button key={t.id} className="fila" onClick={() => setSel(t.cliente.id)}>
          <span><b>{dia(t.fecha)} · {t.hora || "—"}</b>
            <small>{t.cliente.nombre} {t.cliente.apellido} · {t.servicio}</small></span><em>›</em>
        </button>)}
      </>}
      {realizadas.length > 0 && <>
        <h2>Historial de citas</h2>
        {(verTodas ? realizadas : realizadas.slice(0, 5)).map(t =>
          <button key={t.id} className="fila" onClick={() => setSel(t.cliente.id)}>
            <span><b>{t.fecha.split("-").reverse().join("-")} · {t.hora || "—"}</b>
              <small>{t.cliente.nombre} {t.cliente.apellido} · {t.servicio} · ${t.monto}</small></span><em>›</em>
          </button>)}
        {realizadas.length > 5 &&
          <button className="link" onClick={() => setVerTodas(!verTodas)}>
            {verTodas ? "Ver menos" : `Ver todas (${realizadas.length})`}
          </button>}
      </>}

      <input className="buscar" placeholder="Buscar clienta..." aria-label="Buscar clienta" value={q} onChange={e => setQ(e.target.value)} />
      <p className="cuenta">{visibles.length} CLIENTAS</p>
      <div className="listado">
        <div>{visibles.map((x, i) => <div key={x.id}>
          {(i === 0 || letra(visibles[i - 1]) !== letra(x)) && <h3 className="letra" id={`L${letra(x)}`}>{letra(x)}</h3>}
          <button className="fila" onClick={() => setSel(x.id)}><span className="av">{x.nombre[0]}{x.apellido[0]}</span>
            <span><b>{x.nombre}</b> {x.apellido}<small>{x.sellos}/10 corazones</small></span><em>›</em></button>
        </div>)}</div>
        <nav className="az">{[..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"].map(l =>
          <button key={l} onClick={() => document.getElementById(`L${l}`)?.scrollIntoView({ behavior: "smooth" })}>{l}</button>)}</nav>
      </div>

      {rechazando && <Confirmar boton="Rechazar"
        texto={`¿Rechazar la cita de ${rechazando.cliente.nombre} ${rechazando.cliente.apellido} (${rechazando.servicio}, ${rechazando.fecha.split("-").reverse().join("-")})?`}
        no={() => setRechazando(null)}
        si={() => { rechazar(rechazando.id); setRechazando(null); }} />}
    </>
  );
}