import { useEffect, useState } from "react";
import { api } from "./api";
import { Confirmar, Marca, Salud, SERVICIOS } from "./comun.jsx";

export default function Reserva({ alTerminar }) {
  const [servicio, setServicio] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [libres, setLibres] = useState([]);
  const [salud, setSalud] = useState([]);
  const [error, setError] = useState("");
  const [lista, setLista] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [datos, setDatos] = useState(null);
  const dias = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
  }).filter(d => d.getDay() !== 0);
  const cargar = () => api(`reservas/?fecha=${fecha}`).then(d => setLibres(d.libres)).catch(e => setError(e.message));
  useEffect(() => { setHora(""); if (fecha) cargar(); }, [fecha]);

  function enviar(e) {
    e.preventDefault();
    if (!servicio || !hora) return setError("Elige un servicio y una hora.");
    setDatos(Object.fromEntries(new FormData(e.target)));
    setConfirmando(true);
  }
  async function reservar() {
    setConfirmando(false);
    try {
      await api("reservas/", "POST", { ...datos, servicio, fecha, hora, salud });
      if (alTerminar) alTerminar(); else setLista(true);
    } catch (err) { setError(err.message); setHora(""); cargar(); }
  }
  if (lista) return <><Marca /><h2 className="centro">¡Reserva enviada!</h2><p className="centro">{servicio}, {fecha.split("-").reverse().join("-")} a las {hora}.</p></>;

  const chips = (opciones, actual, elegir) => <div className="chips">{opciones.map(o =>
    <button type="button" key={o} className={o === actual ? "on" : ""} aria-pressed={o === actual} onClick={() => elegir(o)}>{o}</button>)}</div>;

  return (
    <>
      {!alTerminar && <Marca />}
      <form onSubmit={enviar}>
        <h2>Reserva tu hora</h2>
        {chips(SERVICIOS, servicio, setServicio)}
        <h4>Elige el día</h4>
        <div className="chips">{dias.map(d => {
          const v = d.toLocaleDateString("en-CA");
          return <button type="button" key={v} className={v === fecha ? "on" : ""} onClick={() => setFecha(v)}>
            {d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" })}
          </button>;
        })}</div>
        {fecha && <>
          <h4 style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #eee" }}>Elige la hora</h4>
          {libres.length ? chips(libres, hora, setHora) : <p>Sin horas disponibles.</p>}
        </>}
        <h2>Tus datos</h2>
        <div className="dos">
          <label>Nombre<input name="nombre" required /></label>
          <label>Apellido<input name="apellido" required /></label>
        </div>
        <label>Número de teléfono<input name="telefono" type="tel" minLength={8} required /></label>
        <label>Email<input name="email" type="email" /></label>
        <label>¿Cómo nos conociste?<select name="origen"><option value="">Elegir</option>{["Instagram", "TikTok", "Recomendación", "Otro"].map(o => <option key={o}>{o}</option>)}</select></label>
        <h2>Cuestionario de salud</h2>
        <Salud valor={salud} cambiar={setSalud} />
        <p role="alert">{error}</p>
        <button className="btn ancho">Reservar</button>
      </form>
      {confirmando && <Confirmar boton="Reservar" suave
        texto={`¿Confirmas tu cita de ${servicio} el ${fecha.split("-").reverse().join("-")} a las ${hora}?`}
        no={() => setConfirmando(false)} si={reservar} />}
    </>
  );
}
