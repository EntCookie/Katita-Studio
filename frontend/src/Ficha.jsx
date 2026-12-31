import { useState } from "react";
import { api } from "./api";
import { Confirmar, ConfirmarCita, EnviarConfirmacion, Salud, SaludPestanas, saldo } from "./comun.jsx";
import NuevaSesion from "./NuevaSesion.jsx";
import DisenoPestanas from "./DisenoPestanas.jsx";


export default function Ficha({ c, cargar }) {
  const [tab, setTab] = useState("Ficha");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [borrar, setBorrar] = useState(null);
  const [confirmandoCita, setConfirmandoCita] = useState(null);
  const [enviarWsp, setEnviarWsp] = useState(null);
  const [seguimiento, setSeguimiento] = useState(null);

  const compartir = () => api(`clientas/${c.id}/compartir/`, "POST").then(({ codigo }) => {
    const l = `${location.origin}/ficha/${codigo}`;
    setLink(l);
    navigator.clipboard.writeText(l).catch(() => { });
  }).catch(e => setError(e.message));

  const enviar = (ruta, metodo, body) =>
    api(ruta, metodo, body).then(() => { setError(""); return cargar(); }).catch(e => setError(e.message));
  const cambiar = d => enviar(`clientas/${c.id}/`, "PATCH", d);
  const abrirWsp = async t => {
    try {
      const { codigo } = await api(`clientas/${c.id}/compartir/`, "POST");
      setEnviarWsp({ cita: t, ficha: { telefono: c.telefono, link: `${location.origin}/ficha/${codigo}` } });
    } catch (e) { setError(e.message); }
  };
  const campo = (k, texto) => <label>{texto}<input defaultValue={c[k]}
    onBlur={e => e.target.value !== c[k] && cambiar({ [k]: e.target.value })} /></label>;
  const celda = (t, k, type) => {
    if (type === "checkbox") {
      return (
        <input
          key={`${t.id}-${Boolean(t[k])}`}
          aria-label={k}
          type="checkbox"
          defaultChecked={Boolean(t[k])}
          onChange={e => enviar(`citas/${t.id}/`, "PATCH", { [k]: e.target.checked })}
        />
      );
    }
    return (
      <input
        aria-label={k}
        type={type}
        defaultValue={t[k] ?? ""}
        onBlur={e =>
          e.target.value !== String(t[k] ?? "") &&
          enviar(`citas/${t.id}/`, "PATCH", { [k]: e.target.value || (type === "number" ? 0 : null) })
        }
      />
    );
  };

  const premioMostrar = c.premio_detalle || c.premio;
  const textoPremio = premioMostrar
    ? `${premioMostrar}${String(premioMostrar).includes("%") && !/descuento/i.test(premioMostrar) ? " de descuento" : ""}`
    : "";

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
        {campo("telefono", "Número de teléfono")}{campo("origen", "¿Cómo nos conociste?")}
      </>}
      {tab === "Salud" && <>
        <SaludPestanas valor={c.pestanas || {}} cambiar={pestanas => cambiar({ pestanas })} />
        <h2>Cuestionario de salud</h2>
        <Salud valor={c.salud} cambiar={salud => cambiar({ salud })} />
      </>}
      {tab === "Diseño" && <DisenoPestanas valor={c.diseno_pestanas} cambiar={diseno_pestanas => cambiar({ diseno_pestanas })} />}

      <h2>Historial de citas</h2>
      <div className="scroll"><table>
        <thead><tr>
          {["Fecha", "Hora", "Servicio", "Retiro", "Monto total", "Anticipo", "Monto Restante", "Estado", ""].map(t => <th key={t}>{t}</th>)}
        </tr></thead>
        <tbody>{c.citas.map(t => <tr key={t.id}>
          <td>{celda(t, "fecha", "date")}</td>
          <td>{celda(t, "hora", "time")}</td>
          <td>{t.servicio}</td>
          <td>{celda(t, "retiro", "checkbox")}</td>
          <td>{celda(t, "monto", "number")}</td>
          <td>{celda(t, "anticipo", "number")}</td>
          <td>{saldo(t)}</td>
          <td>{t.rechazada
            ? <>{t.cancelada ? "✕ Cancelada por la clienta" : "✕ Rechazada"} <button className="link" onClick={() => enviar(`citas/${t.id}/`, "PATCH", { rechazada: false, cancelada: false, confirmada: true })}>Reactivar</button></>
            : t.confirmada ? (t.finalizada ? <>✓ Finalizada{" "}<button className="link" onClick={() => setSeguimiento({ cita: t, telefono: c.telefono })}>WhatsApp</button></> : <>
              ✓ Confirmada{" "}
              <button className="link" onClick={() => abrirWsp(t)}>WhatsApp</button>{" "}
              <button className="link" onClick={() => setConfirmandoCita(t)}>Confirmar</button>
            </>)
              : <>
                <button className="link" onClick={() => setConfirmandoCita(t)}>Confirmar</button>{" "}
                <button className="link" onClick={() => setBorrar({ texto: "¿Rechazar esta cita?", ruta: `citas/${t.id}/`, metodo: "PATCH", body: { rechazada: true }, boton: "Rechazar" })}>Rechazar</button>
              </>}</td>
          <td><button aria-label="Eliminar cita" onClick={() => setBorrar({
            texto: `¿Eliminar la cita del ${t.fecha.split("-").reverse().join("-")}?`,
            ruta: `citas/${t.id}/`,
          })}>✕</button></td>
        </tr>)}</tbody>
      </table></div>

      <NuevaSesion desde={0} alGuardar={cargar}
        guardar={d => api("citas/", "POST", { ...d, ficha: c.id, confirmada: true })} />

      <h2>Tarjeta de lealtad</h2>
      <div className="tarjeta">
        <small>Glam & Glow Studio · 10 VISITAS</small><h3>Tarjeta de Lealtad</h3><p className="firma">Katitastudio</p>
        <div className="corazones">{Array.from({ length: 10 }, (_, i) =>
          <button key={i} className={`${i < c.sellos ? "lleno" : ""} ${i === 9 ? "premio" : ""}`} aria-label={`Marcar ${i + 1} visitas`}
            onClick={() => cambiar({ sellos: c.sellos === i + 1 ? i : i + 1 })}>{i < c.sellos ? "♥" : "♡"}{i === 9 && <i>Ruleta</i>}</button>)}</div>
        <p><b>{c.sellos}</b> de 10 servicios acumulados · <button className="link" onClick={() => cambiar({ sellos: 0, premio: "", premio_detalle: "", premio_canjeado: false })}>Nueva tarjeta</button></p>
        {c.premio && <p className="centro">
          Premio de la ruleta: <b>{textoPremio}</b>{" "}
          {c.premio_canjeado ? "(canjeado)" : <button className="link" onClick={() => cambiar({ premio_canjeado: true })}>Marcar como canjeado</button>}
        </p>}
      </div>

      <button className="btn ancho rojo" style={{ marginTop: 30 }}
        onClick={() => setBorrar({
          texto: `¿Eliminar a ${c.nombre} ${c.apellido} y todas sus citas?`,
          ruta: `clientas/${c.id}/`,
        })}>
        Eliminar perfil
      </button>

      {borrar && <Confirmar texto={borrar.texto} boton={borrar.boton} suave={borrar.suave} no={() => setBorrar(null)}
        si={() => { enviar(borrar.ruta, borrar.metodo || "DELETE", borrar.body); setBorrar(null); }} />}
      {confirmandoCita && <ConfirmarCita cita={confirmandoCita} titulo={`${c.nombre} ${c.apellido}`}
        no={() => setConfirmandoCita(null)}
        si={async d => {
          const t = confirmandoCita;
          setConfirmandoCita(null);
          try {
            const actualizada = await api(`citas/${t.id}/`, "PATCH", { confirmada: true, ...d });
            const { codigo } = await api(`clientas/${c.id}/compartir/`, "POST");
            await cargar();
            setEnviarWsp({
              cita: { ...t, ...actualizada },
              ficha: { telefono: c.telefono, link: `${location.origin}/ficha/${codigo}` },
            });
          } catch (e) { setError(e.message); }
        }} />}
      {enviarWsp && <EnviarConfirmacion cita={enviarWsp.cita} ficha={enviarWsp.ficha} cerrar={() => setEnviarWsp(null)} />}
      {seguimiento && <EnviarSeguimiento cita={seguimiento.cita} telefono={seguimiento.telefono} cerrar={() => setSeguimiento(null)} />}
    </>
  );
}