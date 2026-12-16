import { useEffect, useState } from "react";
import { api } from "./api";
import { Marca, Salud, SaludPestanas } from "./comun.jsx";
import NuevaSesion from "./NuevaSesion.jsx";
import DisenoPestanas from "./DisenoPestanas.jsx";

const fecha = f => f.split("-").reverse().join("-");

export default function Vista({ codigo }) {
  const [c, setC] = useState();
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Ficha");
  const [nueva, setNueva] = useState(false);

  const cargar = () => api(`ver/${encodeURIComponent(codigo)}/`).then(setC)
    .catch(() => setError("No se pudo abrir la ficha. Revisa el link."));
  useEffect(() => { cargar(); }, [codigo]);

  if (!c) return <><Marca /><p className="centro">{error || "Cargando…"}</p></>;

  const dato = (k, texto) => <label>{texto}<span className="dato">{c[k] || "—"}</span></label>;
  const solo = { border: 0, padding: 0, margin: 0 };

  return (
    <>
      <Marca />
      <div className="cabeza">
        <span className="av grande">{c.nombre[0]}{c.apellido[0]}</span>
        <h2>{c.nombre} {c.apellido}</h2>
        <span className="fono">{c.telefono}</span>
      </div>
      <nav className="tabs">{["Ficha", "Salud", "Diseño"].map(t =>
        <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</nav>

      {tab === "Ficha" && <>
        <h2>Ficha de la clienta</h2>
        <div className="dos">{dato("nombre", "Nombre")}{dato("apellido", "Apellido")}</div>
        {dato("email", "Email")}{dato("telefono", "Número de teléfono")}{dato("origen", "¿Cómo nos conociste?")}
      </>}
      {tab === "Salud" && <fieldset disabled style={solo}>
        <SaludPestanas valor={c.pestanas || {}} cambiar={() => { }} />
        <h2>Cuestionario de salud</h2>
        <Salud valor={c.salud} cambiar={() => { }} />
      </fieldset>}
        {tab === "Diseño" && <DisenoPestanas valor={c.diseno_pestanas} soloLectura />}

      <h2>Historial de citas</h2>
      <div className="scroll"><table>
        <thead><tr>{["Fecha", "Hora", "Servicio", "Monto total", "Anticipo", "Estado"].map(t => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>{c.citas.map((t, i) => <tr key={i}>
          <td>{fecha(t.fecha)}</td><td>{t.hora || "—"}</td><td>{t.servicio}</td><td>${t.monto}</td><td>${t.anticipo}</td>
          <td>{t.rechazada ? "✕ Rechazada" : t.confirmada ? "✓ Confirmada" : "Pendiente"}</td>
        </tr>)}</tbody>
      </table></div>

      {nueva
        ? <>
          <NuevaSesion codigo={codigo} alGuardar={() => { setNueva(false); cargar(); }} />
          <button className="link" onClick={() => setNueva(false)}>Cancelar</button>
        </>
        : <button className="btn ancho" style={{ marginTop: 14 }} onClick={() => setNueva(true)}>Agendar nueva cita</button>}

      <h2>Tarjeta de lealtad</h2>
      <div className="tarjeta">
        <small>LASH BOOK · 10 VISITAS</small><h3>Tarjeta de Lealtad</h3><p className="firma">Katitastudio</p>
        <div className="corazones">{Array.from({ length: 10 }, (_, i) =>
          <button key={i} disabled className={`${i < c.sellos ? "lleno" : ""} ${i === 9 ? "premio" : ""}`}>
            {i < c.sellos ? "♥" : "♡"}{i === 9 && <i>30%</i>}
          </button>)}</div>
        <p><b>{c.sellos}</b> de 10 servicios acumulados</p>
      </div>
    </>
  );
}