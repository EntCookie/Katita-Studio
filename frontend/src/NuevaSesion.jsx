import { useState } from "react";
import { api } from "./api";
import { Confirmar, Dias, SERVICIOS } from "./comun.jsx";

export default function NuevaSesion({ codigo, guardar, alGuardar, desde = 1 }) {
  const [servicio, setServicio] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [libres, setLibres] = useState([]);
  const [msg, setMsg] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const elegirFecha = v => {
    setFecha(v); setHora(""); setLibres([]); setMsg("");
    api(`reservas/?fecha=${v}`).then(d => setLibres(d.libres)).catch(e => setMsg(e.message));
  };
  const chips = (lista, actual, elegir) => <div className="chips">{lista.map(o =>
    <button type="button" key={o} className={o === actual ? "on" : ""} onClick={() => elegir(o)}>{o}</button>)}</div>;

  async function confirmar() {
    try {
      await (guardar ? guardar({ servicio, fecha, hora })
        : api(`ver/${codigo}/citas/`, "POST", { servicio, fecha, hora }));
      setServicio(""); setFecha(""); setHora("");
      setMsg("¡Sesión agendada!");
      alGuardar();
    } catch (e) { setMsg(e.message); setHora(""); }
  }

  const dia = fecha.split("-").reverse().join("-");

  return (
    <>
      <h2>Agendar nueva cita</h2>
      {chips(SERVICIOS, servicio, setServicio)}
      <Dias valor={fecha} elegir={elegirFecha} desde={desde} />
      {fecha && <><h4>Elige la hora</h4>{chips(libres, hora, setHora)}</>}
      {servicio && hora && <button className="btn ancho" onClick={() => setConfirmando(true)}>
        Agendar {servicio}: {dia} a las {hora}
      </button>}
      <p role="status">{msg}</p>
      {confirmando && <Confirmar boton="Confirmar" suave
        texto={`¿Confirmas tu cita de ${servicio} el ${dia} a las ${hora}?`}
        no={() => setConfirmando(false)}
        si={() => { setConfirmando(false); confirmar(); }} />}
    </>
  );
}