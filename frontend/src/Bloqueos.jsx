import { useEffect, useState } from "react";
import { api } from "./api";
import { Confirmar, Dias } from "./comun.jsx";

const fmt = f => f.split("-").reverse().join("-");

export default function Bloqueos() {
  const [lista, setLista] = useState([]);
  const [horas, setHoras] = useState([]);
  const [fecha, setFecha] = useState("");
  const [nueva, setNueva] = useState("");
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState("");

  const cargar = () => Promise.all([api("bloqueos/"), api("horarios/")])
    .then(([b, h]) => { setLista(b); setHoras(h); })
    .catch(e => setError(e.message));
  useEffect(() => { cargar(); }, []);

  const hoy = new Date().toLocaleDateString("en-CA");
  const delDia = lista.filter(b => b.fecha === fecha);
  const diaCompleto = delDia.find(b => !b.hora);
  const deHora = h => delDia.find(b => b.hora === h);
  const accion = promesa => promesa.then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));

  const alternar = hora => {
    const existente = hora ? deHora(hora) : diaCompleto;
    accion(existente ? api(`bloqueos/${existente.id}/`, "DELETE") : api("bloqueos/", "POST", { fecha, hora }));
  };
  const agregarHora = e => {
    e.preventDefault();
    accion(api("horarios/", "POST", { hora: nueva })).then(() => setNueva(""));
  };

  const activos = lista.filter(b => b.fecha >= hoy);

  return (
    <>
      <h2>Horas de atención</h2>
      <small>Son las horas que ven las clientas, todos los días excepto el domingo.</small>
      <div className="chips">{horas.map(h => (
        <span key={h.id} className="hora-item">{h.hora}
          <button type="button" aria-label={`Quitar ${h.hora}`} onClick={() => setQuitar(h)}>✕</button>
        </span>
      ))}</div>
      <form className="dos" onSubmit={agregarHora}>
        <label>Nueva hora<input type="time" required value={nueva} onChange={e => setNueva(e.target.value)} /></label>
        <button className="btn">Agregar hora</button>
      </form>
      <p role="alert">{error}</p>

      <h2>Días y horas no disponibles</h2>
      <small>Elige un día y toca lo que quieras bloquear. Vuelve a tocarlo para liberarlo.</small>
      <Dias valor={fecha} elegir={setFecha} desde={0} />
      {fecha && <>
        <button className={`btn ancho ${diaCompleto ? "rojo" : "claro"}`} onClick={() => alternar(null)}>
          {diaCompleto ? "Día bloqueado · tocar para liberar" : "Bloquear día completo"}
        </button>
        <h4 style={{ marginTop: 18 }}>Horas</h4>
        <div className="chips">{horas.map(({ hora }) => (
          <button key={hora} type="button" disabled={!!diaCompleto} onClick={() => alternar(hora)}
            style={deHora(hora) ? { background: "#a83b3b", borderColor: "#a83b3b", color: "#fff" } : undefined}>
            {hora}{deHora(hora) ? " ✕" : ""}
          </button>
        ))}</div>
      </>}

      <h2>Bloqueos activos</h2>
      {activos.length === 0 && <p>No hay días ni horas bloqueados.</p>}
      {activos.map(b => (
        <button key={b.id} className="fila" onClick={() => setFecha(b.fecha)}>
          <span><b>{fmt(b.fecha)}</b><small>{b.hora ? `Solo las ${b.hora}` : "Día completo"}</small></span><em>›</em>
        </button>
      ))}

      {quitar && <Confirmar boton="Quitar"
        texto={`¿Quitar las ${quitar.hora} de las horas de atención? Las citas que ya existan a esa hora no se borran.`}
        no={() => setQuitar(null)}
        si={() => { accion(api(`horarios/${quitar.id}/`, "DELETE")); setQuitar(null); }} />}
    </>
  );
}