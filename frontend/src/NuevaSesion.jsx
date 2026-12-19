import { useState } from "react";
import { api } from "./api";
import { Confirmar, Dias } from "./comun.jsx";
import SelectorServicio, { permiteRetiro } from "./SelectorServicio.jsx";

export default function NuevaSesion({ codigo, guardar, alGuardar, desde = 1 }) {
  const [servicio, setServicio] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conRetiro, setConRetiro] = useState(false);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [libres, setLibres] = useState([]);
  const [msg, setMsg] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const alElegirServicio = (nuevoServicio) => {
    setServicio(nuevoServicio);
    if (!permiteRetiro(nuevoServicio, categoria)) {
      setConRetiro(false);
    }
  };

  const elegirFecha = v => {
    setFecha(v); setHora(""); setLibres([]); setMsg("");
    api(`reservas/?fecha=${v}`).then(d => setLibres(d.libres)).catch(e => setMsg(e.message));
  };
  const chips = (lista, actual, elegir) => <div className="chips">{lista.map(o =>
    <button type="button" key={o} className={o === actual ? "on" : ""} onClick={() => elegir(o)}>{o}</button>)}</div>;

  async function confirmar() {
    const retiroActivo = conRetiro && permiteRetiro(servicio, categoria);
    const payload = { servicio, fecha, hora, ...(retiroActivo ? { retiro: true } : {}) };
    try {
      await (guardar ? guardar(payload)
        : api(`ver/${codigo}/citas/`, "POST", payload));
      setServicio(""); setCategoria(""); setConRetiro(false); setFecha(""); setHora("");
      setMsg("¡Sesión agendada!");
      alGuardar();
    } catch (e) { setMsg(e.message); setHora(""); }
  }

  const dia = fecha.split("-").reverse().join("-");
  const etiquetaServicio = `${servicio}${conRetiro && permiteRetiro(servicio, categoria) ? " + retiro" : ""}`;

  return (
    <>
      <h2>Agendar nueva cita</h2>
      <SelectorServicio
        valor={servicio}
        elegir={alElegirServicio}
        alCategoria={cat => {
          setCategoria(cat);
          setConRetiro(false);
        }}
        conRetiro={conRetiro}
        alRetiro={setConRetiro}
      />
      <Dias valor={fecha} elegir={elegirFecha} desde={desde} />
      {fecha && <><h4>Elige la hora</h4>{libres.length ? chips(libres, hora, setHora) : <p>Sin horas disponibles.</p>}</>}
      {servicio && hora && <button className="btn ancho" onClick={() => setConfirmando(true)}>
        Agendar {etiquetaServicio}: {dia} a las {hora}
      </button>}
      <p role="status">{msg}</p>
      {confirmando && <Confirmar boton="Confirmar" suave
        texto={`¿Confirmas tu cita de ${etiquetaServicio} el ${dia} a las ${hora}?`}
        no={() => setConfirmando(false)}
        si={() => { setConfirmando(false); confirmar(); }} />}
    </>
  );
}