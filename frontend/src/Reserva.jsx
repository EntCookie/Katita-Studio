import { useEffect, useState } from "react";
import { api } from "./api";
import { Confirmar, Marca, Salud, grupoSalud } from "./comun.jsx";
import SelectorServicio, { permiteRetiro } from "./SelectorServicio.jsx";

export default function Reserva({ alTerminar }) {
  const [servicio, setServicio] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conRetiro, setConRetiro] = useState(false);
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

  const alElegirServicio = (nuevoServicio) => {
    setServicio(nuevoServicio);
    if (!permiteRetiro(nuevoServicio, categoria)) {
      setConRetiro(false);
    }
  };

  function enviar(e) {
    e.preventDefault();
    if (!servicio || !fecha || !hora) return setError("Elige un servicio, un día y una hora.");
    setError("");
    setDatos(Object.fromEntries(new FormData(e.target)));
    setConfirmando(true);
  }

  async function reservar() {
    setConfirmando(false);
    const retiroActivo = conRetiro && permiteRetiro(servicio, categoria);
    try {
      await api("reservas/", "POST", {
        ...datos,
        servicio,
        fecha,
        hora,
        salud,
        ...(retiroActivo ? { retiro: true } : {}),
      });
      if (alTerminar) alTerminar(); else setLista(true);
    } catch (err) { setError(err.message); setHora(""); cargar(); }
  }

  const etiquetaServicio = `${servicio}${conRetiro && permiteRetiro(servicio, categoria) ? " + retiro" : ""}`;

  if (lista) return <><Marca /><h2 className="centro">¡Reserva enviada!</h2><p className="centro">{etiquetaServicio}, {fecha.split("-").reverse().join("-")} a las {hora}.</p></>;

  const chips = (opciones, actual, elegir) => <div className="chips">{opciones.map(o =>
    <button type="button" key={o} className={o === actual ? "on" : ""} aria-pressed={o === actual} onClick={() => elegir(o)}>{o}</button>)}</div>;

  return (
    <>
      {!alTerminar && <Marca />}
      <form onSubmit={enviar}>
        <h2>Reserva tu hora</h2>
        <SelectorServicio
          valor={servicio}
          elegir={alElegirServicio}
          alCategoria={c => { setCategoria(c); setSalud([]); setConRetiro(false); }}
          conRetiro={conRetiro}
          alRetiro={setConRetiro}
        />

        <h4>Elige el día <b className="req">*</b></h4>
        <div className="chips">{dias.map(d => {
          const v = d.toLocaleDateString("en-CA");
          return <button type="button" key={v} className={v === fecha ? "on" : ""} onClick={() => setFecha(v)}>
            {d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" })}
          </button>;
        })}</div>

        {fecha && <>
          <h4 style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #eee" }}>Elige la hora <b className="req">*</b></h4>
          {libres.length ? chips(libres, hora, setHora) : <p>Sin horas disponibles.</p>}
        </>}

        <h2>Tus datos</h2>
        <small>Los campos con <b className="req">*</b> son obligatorios.</small>
        <div className="dos">
          <label>Nombre <b className="req">*</b><input name="nombre" required /></label>
          <label>Apellido <b className="req">*</b><input name="apellido" required /></label>
        </div>
        <label>Número de teléfono <b className="req">*</b><input name="telefono" type="tel" inputMode="tel" placeholder="Ej. 9 1234 5678" minLength={8} required /></label>
        <label>¿Cómo nos conociste? <span className="opc">(opcional)</span>
          <select name="origen"><option value="">Elegir</option>{["Instagram", "Facebook", "Recomendación", "Otro"].map(o => <option key={o}>{o}</option>)}</select>
        </label>

        {categoria
          ? <>
            <h2>Cuestionario de salud: {grupoSalud(categoria).toLowerCase()}</h2>
            <small>Marca lo que te aplique. Si nada aplica, puedes continuar.</small>
            <Salud grupos={[grupoSalud(categoria)]} valor={salud} cambiar={setSalud} />
          </>
          : <p><small>Elige un servicio para ver el cuestionario de salud.</small></p>}

        <p role="alert">{error}</p>
        <button className="btn ancho">Reservar</button>
      </form>

      {confirmando && <Confirmar boton="Reservar" suave
        texto={`¿Confirmas tu cita de ${etiquetaServicio} el ${fecha.split("-").reverse().join("-")} a las ${hora}?`}
        no={() => setConfirmando(false)} si={reservar} />}
    </>
  );
}