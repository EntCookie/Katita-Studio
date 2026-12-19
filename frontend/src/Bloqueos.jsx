import { useEffect, useState } from "react";
import { api } from "./api";
import { Dias } from "./comun.jsx";

const HORAS = ["11:00", "15:00", "18:30", "21:00"];
const fmt = f => f.split("-").reverse().join("-");

export default function Bloqueos() {
  const [lista, setLista] = useState([]);
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState("");

  const cargar = () => api("bloqueos/").then(setLista).catch(e => setError(e.message));
  useEffect(() => { cargar(); }, []);

  const hoy = new Date().toLocaleDateString("en-CA");
  const delDia = lista.filter(b => b.fecha === fecha);
  const diaCompleto = delDia.find(b => !b.hora);
  const deHora = h => delDia.find(b => b.hora === h);

  const alternar = hora => {
    const existente = hora ? deHora(hora) : diaCompleto;
    (existente ? api(`bloqueos/${existente.id}/`, "DELETE") : api("bloqueos/", "POST", { fecha, hora }))
      .then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));
  };

  const activos = lista.filter(b => b.fecha >= hoy);

  return (
    <>
      <h2>Días y horas no disponibles</h2>
      <small>Elige un día y toca lo que quieras bloquear. Vuelve a tocarlo para liberarlo.</small>
      <Dias valor={fecha} elegir={setFecha} desde={0} />
      <p role="alert">{error}</p>
      {fecha && <>
        <button className={`btn ancho ${diaCompleto ? "rojo" : "claro"}`} onClick={() => alternar(null)}>
          {diaCompleto ? "Día bloqueado · tocar para liberar" : "Bloquear día completo"}
        </button>
        <h4 style={{ marginTop: 18 }}>Horas</h4>
        <div className="chips">{HORAS.map(h => (
          <button key={h} type="button" disabled={!!diaCompleto} onClick={() => alternar(h)}
            style={deHora(h) ? { background: "#a83b3b", borderColor: "#a83b3b", color: "#fff" } : undefined}>
            {h}{deHora(h) ? " ✕" : ""}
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
    </>
  );
}