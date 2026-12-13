import { useState } from "react";
import { api } from "./api";
import { Salud, SERVICIOS } from "./comun.jsx";

const HORAS = ["11:00", "15:00", "18:30", "21:00"];

export default function Ficha({ c, cargar }) {
  const [tab, setTab] = useState("Ficha");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const compartir = () => api(`clientas/${c.id}/compartir/`, "POST").then(({ codigo }) => {
    const l = `${location.origin}/?ver=${codigo}`;
    setLink(l);
    navigator.clipboard.writeText(l).catch(() => { });
  }).catch(e => setError(e.message));
  const enviar = (ruta, metodo, body) =>
    api(ruta, metodo, body).then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));
  const cambiar = d => enviar(`clientas/${c.id}/`, "PATCH", d);
  const campo = (k, texto) => <label>{texto}<input defaultValue={c[k]}
    onBlur={e => e.target.value !== c[k] && cambiar({ [k]: e.target.value })} /></label>;
  const celda = (t, k, type) => <input aria-label={k} type={type} defaultValue={t[k] ?? ""}
    onBlur={e => e.target.value !== String(t[k] ?? "") && enviar(`citas/${t.id}/`, "PATCH", { [k]: e.target.value || (type === "number" ? 0 : null) })} />;

  function agregar(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    enviar("citas/", "POST", { ...d, hora: d.hora || null, ficha: c.id });
  }

  return (
    <>
      <div className="cabeza"><span className="av grande">{c.nombre[0]}{c.apellido[0]}</span><h2>{c.nombre} {c.apellido}</h2><a className="fono" href={`tel:${c.telefono}`}>{c.telefono}</a></div>
      <button className="btn ancho claro" onClick={compartir}>Copiar link de su ficha</button>
      {link && <p className="centro">{link}</p>}
      <nav className="tabs">{["Ficha", "Salud", "Diseño"].map(t => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</nav>
      <p role="alert">{error}</p>
      {tab === "Ficha" && <>
        <h2>Ficha de la clienta</h2><small>Los cambios se guardan al salir de cada campo.</small>
        <div className="dos">{campo("nombre", "Nombre")}{campo("apellido", "Apellido")}</div>
        {campo("email", "Email")}{campo("telefono", "Número de teléfono")}{campo("origen", "¿Cómo nos conociste?")}
      </>}
      {tab === "Salud" && <><h2>Cuestionario de salud</h2><Salud valor={c.salud} cambiar={salud => cambiar({ salud })} /></>}
      {tab === "Diseño" && campo("diseno", "Diseño y notas")}

      <h2>Historial de citas</h2>
      <div className="scroll"><table>
        <thead><tr>{["Fecha", "Hora", "Servicio", "Monto recibido", "Próxima cita", "Anticipo", ""].map(t => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>{c.citas.map(t => <tr key={t.id}>
          <td>{celda(t, "fecha", "date")}</td><td>{celda(t, "hora", "time")}</td><td>{t.servicio}</td>
          <td>{celda(t, "monto", "number")}</td><td>{celda(t, "proxima", "date")}</td><td>{celda(t, "anticipo", "number")}</td>
          <td><button aria-label="Eliminar cita" onClick={() => enviar(`citas/${t.id}/`, "DELETE")}>✕</button></td>
        </tr>)}</tbody>
      </table></div>
      <form className="dos" onSubmit={agregar}>
        <label>Fecha<input name="fecha" type="date" required /></label>
        <label>Hora<select name="hora"><option value="">Sin hora</option>{HORAS.map(h => <option key={h}>{h}</option>)}</select></label>
        <label>Servicio<select name="servicio">{SERVICIOS.map(s => <option key={s}>{s}</option>)}</select></label>
        <button className="btn">✦ Cita</button>
      </form>

      <h2>Tarjeta de lealtad</h2>
      <div className="tarjeta">
        <small>LASH BOOK · 10 VISITAS</small><h3>Tarjeta de Lealtad</h3><p className="firma">Katitastudio</p>
        <div className="corazones">{Array.from({ length: 10 }, (_, i) =>
          <button key={i} className={`${i < c.sellos ? "lleno" : ""} ${i === 9 ? "premio" : ""}`} aria-label={`Marcar ${i + 1} visitas`}
            onClick={() => cambiar({ sellos: c.sellos === i + 1 ? i : i + 1 })}>{i < c.sellos ? "♥" : "♡"}{i === 9 && <i>30%</i>}</button>)}</div>
        <p><b>{c.sellos}</b> de 10 servicios acumulados · <button className="link" onClick={() => cambiar({ sellos: 0 })}>Nueva tarjeta</button></p>
      </div>
      <button className="btn ancho" style={{ background: "#a83b3b", marginTop: 30 }}
        onClick={() => window.confirm(`¿Eliminar a ${c.nombre} ${c.apellido} y todas sus citas?`)
          && enviar(`clientas/${c.id}/`, "DELETE")}>
        Eliminar perfil
      </button>
    </>
  );
}
