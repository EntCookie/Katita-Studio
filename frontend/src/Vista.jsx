import { useEffect, useState } from "react";
import { api } from "./api";
import { Confirmar, Marca, Salud, SaludPestanas, clp, saldo } from "./comun.jsx";
import NuevaSesion from "./NuevaSesion.jsx";
import Ruleta from "./Ruleta.jsx";


const fecha = f => f.split("-").reverse().join("-");

export default function Vista({ codigo }) {
  const [c, setC] = useState();
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Ficha");
  const [nueva, setNueva] = useState(false);
  const [cancelando, setCancelando] = useState(null);
  const [aviso, setAviso] = useState("");

  const cargar = () => api(`ver/${encodeURIComponent(codigo)}/`).then(setC)
    .catch(() => setError("No se pudo abrir la ficha. Revisa el link."));
  useEffect(() => { cargar(); }, [codigo]);

  if (!c) return <><Marca /><p className="centro">{error || "Cargando…"}</p></>;

  const dato = (k, texto) => <label>{texto}<span className="dato">{c[k] || "—"}</span></label>;
  const solo = { border: 0, padding: 0, margin: 0 };
  const puedeCancelar = t => !t.confirmada && !t.rechazada && !t.finalizada;
  const premioMostrar = c.premio_detalle || c.premio;
  const textoPremio = premioMostrar
    ? `${premioMostrar}${String(premioMostrar).includes("%") && !/descuento/i.test(premioMostrar) ? " de descuento" : ""}`
    : "";

  return (
    <>
      <Marca />
      <div className="cabeza">
        <span className="av grande">{c.nombre[0]}{c.apellido[0]}</span>
        <h2>{c.nombre} {c.apellido}</h2>
        <span className="fono">{c.telefono}</span>
      </div>
      <a className="btn claro ancho" href={`/?galeria&ver=${encodeURIComponent(codigo)}`} style={{ marginTop: 8 }}>Ver galería</a>
      <nav className="tabs">{["Ficha", "Salud"].map(t =>
        <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</nav>

      {tab === "Ficha" && <>
        <h2>Ficha de la clienta</h2>
        <div className="dos">{dato("nombre", "Nombre")}{dato("apellido", "Apellido")}</div>
      </>}
      {tab === "Salud" && <fieldset disabled style={solo}>
        <SaludPestanas valor={c.pestanas || {}} cambiar={() => { }} />
        <h2>Cuestionario de salud</h2>
        <small>Marca lo que te aplique. Si nada aplica, puedes continuar.</small>
        <Salud valor={c.salud} cambiar={() => { }} />
      </fieldset>}

      {c.citas.some(puedeCancelar) && <>
        <h2>Citas por confirmar</h2>
        {c.citas.filter(puedeCancelar).map(t => (
          <div key={t.id} className="pend pend-cancelar">
            <span>
              <b>{t.servicio}</b>
              <small>{fecha(t.fecha)} · {t.hora || "—"} · Esperando confirmación</small>
            </span>
            <button className="btn-cancelar" onClick={() => setCancelando(t)}>Cancelar cita</button>
          </div>
        ))}
      </>}

      <h2>Historial de citas</h2>
      <div className="scroll"><table>
        <thead><tr>
          {["Fecha", "Hora", "Servicio", "Retiro", "Monto total", "Anticipo", "Monto Restante", "Estado", ""].map((t, i) => <th key={i}>{t}</th>)}
        </tr></thead>
        <tbody>{c.citas.map((t, i) => <tr key={t.id ?? i}>
          <td>{fecha(t.fecha)}</td>
          <td>{t.hora || "—"}</td>
          <td>{t.servicio}</td>
          <td>{t.retiro ? "Sí" : "No"}</td>
          <td>{clp(t.monto)}</td>
          <td>{clp(t.anticipo)}</td>
          <td><b>{saldo(t)}</b></td>
          <td>{t.cancelada ? "✕ Cancelada" : t.rechazada ? "✕ Rechazada" : t.finalizada ? "✓ Finalizada" : t.confirmada ? "✓ Confirmada" : "Pendiente"}</td>
          <td>{puedeCancelar(t) && <button className="link" onClick={() => setCancelando(t)}>Cancelar</button>}</td>
        </tr>)}</tbody>
      </table></div>
      <p role="alert">{aviso}</p>
      <small>Puedes cancelar solo las citas que aún no han sido confirmadas.</small>

      {nueva
        ? <>
          <NuevaSesion codigo={codigo} alGuardar={() => { setNueva(false); cargar(); }} />
          <button className="link" onClick={() => setNueva(false)}>Cancelar</button>
        </>
        : <button className="btn ancho" style={{ marginTop: 14 }} onClick={() => setNueva(true)}>Agendar nueva cita</button>}

      <h2>Tarjeta de lealtad</h2>
      <div className="tarjeta">
        <small>Glam & Glow Studio · 10 VISITAS</small><h3>Tarjeta de Lealtad</h3><p className="firma">Katitastudio</p>
        <div className="corazones">{Array.from({ length: 10 }, (_, i) =>
          <button key={i} disabled className={`${i < c.sellos ? "lleno" : ""} ${i === 9 ? "premio" : ""}`}>
            {i < c.sellos ? "♥" : "♡"}{i === 9 && <i>Ruleta</i>}
          </button>)}</div>
        <p><b>{c.sellos}</b> de 10 servicios acumulados</p>
      </div>

      {c.sellos >= 10 && !c.premio && <Ruleta codigo={codigo} alTerminar={cargar} />}
      {c.premio && <p className="centro">
        <b>Tu premio: {textoPremio}</b><br />
        <small>{c.premio_canjeado ? "Ya fue canjeado." : "Muéstralo en tu próxima visita para canjearlo."}</small>
      </p>}

      {cancelando && <Confirmar boton="Cancelar cita" volver="Volver"
        texto={`¿Cancelar tu cita de ${cancelando.servicio} del ${fecha(cancelando.fecha)}?`}
        no={() => setCancelando(null)}
        si={() => {
          api(`ver/${encodeURIComponent(codigo)}/citas/${cancelando.id}/cancelar/`, "POST")
            .then(() => { setAviso(""); cargar(); })
            .catch(e => setAviso(e.message));
          setCancelando(null);
        }} />}
    </>
  );
}