import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { Confirmar, Dias } from "./comun.jsx";

const fmt = f => f.split("-").reverse().join("-");
const STORAGE_KEY = "katita_horas_dia_v1";

function leerHorasDia() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function Bloqueos() {
  const [lista, setLista] = useState([]);
  const [horas, setHoras] = useState([]);
  const [horasDiaMap, setHorasDiaMap] = useState(() => leerHorasDia());
  const [fecha, setFecha] = useState("");
  const [nueva, setNueva] = useState("");
  const [horaDia, setHoraDia] = useState("");
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState("");

  const cargar = () => Promise.all([api("bloqueos/"), api("horarios/")])
    .then(([b, h]) => { setLista(b); setHoras(h); })
    .catch(e => setError(e.message));
  useEffect(() => { cargar(); }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(horasDiaMap));
    } catch {}
  }, [horasDiaMap]);

  const hoy = new Date().toLocaleDateString("en-CA");
  const delDia = lista.filter(b => b.fecha === fecha);
  const diaCompleto = delDia.find(b => !b.hora);
  const deHora = h => delDia.find(b => b.hora === h);
  const accion = promesa => promesa.then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));

  const extrasDelDia = useMemo(() => (fecha ? horasDiaMap[fecha] || [] : []), [fecha, horasDiaMap]);

  const horasDelDia = useMemo(() => {
    const base = horas.map(h => ({ hora: h.hora, extra: false }));
    const setBase = new Set(base.map(x => x.hora));
    const extras = extrasDelDia
      .filter(h => !setBase.has(h))
      .map(h => ({ hora: h, extra: true }));
    return [...base, ...extras].sort((a, b) => a.hora.localeCompare(b.hora));
  }, [horas, extrasDelDia]);

  const alternar = hora => {
    const existente = hora ? deHora(hora) : diaCompleto;
    accion(existente ? api(`bloqueos/${existente.id}/`, "DELETE") : api("bloqueos/", "POST", { fecha, hora }));
  };

  const agregarHora = e => {
    e.preventDefault();
    if (!nueva) return;
    accion(api("horarios/", "POST", { hora: nueva })).then(() => setNueva(""));
  };

  const agregarHoraDia = e => {
    e.preventDefault();
    if (!fecha || !horaDia) return;
    const generales = new Set(horas.map(h => h.hora));
    if (generales.has(horaDia)) {
      setError("Esa hora ya está en las horas generales de atención.");
      return;
    }
    setError("");
    setHorasDiaMap(prev => {
      const actual = new Set(prev[fecha] || []);
      actual.add(horaDia);
      return { ...prev, [fecha]: [...actual].sort() };
    });
    setHoraDia("");
  };

  const quitarHoraDia = h => {
    setError("");
    setHorasDiaMap(prev => {
      const next = (prev[fecha] || []).filter(item => item !== h);
      const copia = { ...prev };
      if (next.length) copia[fecha] = next;
      else delete copia[fecha];
      return copia;
    });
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
      <form className="nueva-hora-fila" onSubmit={agregarHora}>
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

        <h4 style={{ marginTop: 18 }}>Horas del {fmt(fecha)}</h4>
        <div className="chips">{horasDelDia.map(({ hora, extra }) => (
          <span key={hora} className={extra ? "hora-item" : undefined}>
            <button
              type="button"
              disabled={!!diaCompleto}
              onClick={() => alternar(hora)}
              style={deHora(hora) ? { background: "#a83b3b", borderColor: "#a83b3b", color: "#fff" } : undefined}
            >
              {hora}{deHora(hora) ? " ✕" : ""}
            </button>
            {extra && (
              <button type="button" aria-label={`Quitar hora extra ${hora}`} onClick={() => quitarHoraDia(hora)}>
                ✕
              </button>
            )}
          </span>
        ))}</div>

        <form className="nueva-hora-fila" onSubmit={agregarHoraDia}>
          <label>Hora extra para este día
            <input type="time" required value={horaDia} onChange={e => setHoraDia(e.target.value)} />
          </label>
          <button className="btn claro">Añadir a este día</button>
        </form>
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