import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { Confirmar, Dias } from "./comun.jsx";

const fmt = f => f.split("-").reverse().join("-");

export default function Bloqueos({ lista: clientas = [] }) {
  const [lista, setLista] = useState([]);
  const [horas, setHoras] = useState([]);
  const [extrasDia, setExtrasDia] = useState([]); // [{ id, fecha, hora }]
  const [fecha, setFecha] = useState("");
  const [nueva, setNueva] = useState("");
  const [horaDia, setHoraDia] = useState("");
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState("");

  const cargar = () => Promise.all([api("bloqueos/"), api("horarios/")])
    .then(([b, h]) => { setLista(b); setHoras(h); })
    .catch(e => setError(e.message));

  const cargarExtrasDia = f => {
    if (!f) return setExtrasDia([]);
    return api(`horarios-dia/?fecha=${encodeURIComponent(f)}`)
      .then(setExtrasDia)
      .catch(e => setError(e.message));
  };

  useEffect(() => { cargar(); }, []);
  useEffect(() => { cargarExtrasDia(fecha); }, [fecha]);

  const hoy = new Date().toLocaleDateString("en-CA");
  const delDia = lista.filter(b => b.fecha === fecha);
  const diaCompleto = delDia.find(b => !b.hora);
  const deHora = h => delDia.find(b => b.hora === h);
  const accion = promesa => promesa.then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));

  const extrasMap = useMemo(() => new Map(extrasDia.map(x => [x.hora, x])), [extrasDia]);

  // Reservas del día elegido (las rechazadas y canceladas ya no ocupan la hora)
  const reservasDelDia = useMemo(() => !fecha ? [] : clientas
    .flatMap(c => c.citas.filter(t => t.fecha === fecha && !t.rechazada).map(t => ({ ...t, cliente: c })))
    .sort((a, b) => (a.hora || "").localeCompare(b.hora || "")), [clientas, fecha]);
  const reservaDe = h => reservasDelDia.find(t => t.hora === h);

  const horasDelDia = useMemo(() => {
    const base = horas.map(h => ({ hora: h.hora, extra: null }));
    const conocidas = new Set(base.map(x => x.hora));
    const extras = extrasDia.filter(x => !conocidas.has(x.hora)).map(x => ({ hora: x.hora, extra: x }));
    extras.forEach(x => conocidas.add(x.hora));
    // horas con reserva que ya no están en el horario (por ejemplo, una cita antigua)
    const reservadas = reservasDelDia
      .filter(t => t.hora && !conocidas.has(t.hora))
      .map(t => ({ hora: t.hora, extra: null }));
    return [...base, ...extras, ...reservadas].sort((a, b) => a.hora.localeCompare(b.hora));
  }, [horas, extrasDia, reservasDelDia]);

  const alternar = hora => {
    const existente = hora ? deHora(hora) : diaCompleto;
    accion(existente ? api(`bloqueos/${existente.id}/`, "DELETE") : api("bloqueos/", "POST", { fecha, hora }));
  };

  const agregarHora = e => {
    e.preventDefault();
    if (!nueva) return;
    accion(api("horarios/", "POST", { hora: nueva })).then(() => setNueva(""));
  };

  const agregarHoraDia = async e => {
    e.preventDefault();
    if (!fecha || !horaDia) return;
    const generales = new Set(horas.map(h => h.hora));
    if (generales.has(horaDia)) {
      setError("Esa hora ya está en las horas generales de atención.");
      return;
    }
    try {
      await api("horarios-dia/", "POST", { fecha, hora: horaDia });
      setError("");
      setHoraDia("");
      await cargarExtrasDia(fecha);
    } catch (err) {
      setError(err.message);
    }
  };

  const quitarHoraDia = async h => {
    const item = extrasMap.get(h);
    if (!item) return;
    try {
      await api(`horarios-dia/${item.id}/`, "DELETE");
      setError("");
      await cargarExtrasDia(fecha);
    } catch (err) {
      setError(err.message);
    }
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
        <div className="chips">{horasDelDia.map(({ hora, extra }) => {
          const reserva = reservaDe(hora);
          const bloqueada = !!deHora(hora);
          return (
            <span key={hora} className={extra ? "hora-item" : undefined}>
              <button
                type="button"
                className={reserva ? "hora-reservada" : undefined}
                disabled={!!diaCompleto || !!reserva}
                onClick={() => alternar(hora)}
                style={bloqueada && !reserva ? { background: "#a83b3b", borderColor: "#a83b3b", color: "#fff" } : undefined}
              >
                {hora}{bloqueada && !reserva ? " ✕" : ""}
                {reserva && <small className="hora-estado">Reservada</small>}
              </button>
              {extra && !reserva && (
                <button type="button" aria-label={`Quitar hora extra ${hora}`} onClick={() => quitarHoraDia(hora)}>
                  ✕
                </button>
              )}
            </span>
          );
        })}</div>

        {reservasDelDia.length > 0 && <>
          <h4 style={{ marginTop: 18 }}>Reservas de este día</h4>
          {reservasDelDia.map(t => (
            <div key={t.id} className="pend">
              <span>
                <b>{t.hora || "—"} · {t.cliente.nombre} {t.cliente.apellido}</b>
                <small>{t.servicio} · {t.finalizada ? "Finalizada" : t.confirmada ? "Confirmada" : "Pendiente de confirmar"}</small>
              </span>
            </div>
          ))}
        </>}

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