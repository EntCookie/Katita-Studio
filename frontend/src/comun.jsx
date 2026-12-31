import { useState } from "react";
import { createPortal } from "react-dom";

export const SALUD_POR_GRUPO = {
  "Pestañas": {
    "Sensibilidad ocular": ["Ojos sensibles o irritación", "Usa lentes de contacto", "Molestias con algún cosmético"],
    "Antecedentes relevantes": [
      "Hipotiroidismo / hipertiroidismo", "Embarazo o lactancia", "Dermatitis ocular", "Alopecia",
      "Ojo seco o lagrimeo constante", "Alergias estacionales o rinitis", "Anemia o déficit de vitaminas",
      "Infección ocular reciente", "Cirugía ocular reciente (menos de 6 meses)", "Uso de sueros de pestañas",
    ],
  },
  "Uñas": {
    "Antecedentes relevantes": [
      "Hipotiroidismo / hipertiroidismo", "Embarazo o lactancia", "Onicomicosis (hongos en las uñas)",
      "Dermatitis en manos", "Hiperhidrosis (sudoración excesiva en las manos)",
      "Onicólisis (uña despegada de la piel)", "Diabetes", "Anemia o déficit de vitaminas",
      "Alergia a acrilatos o productos de uñas",
      "Uso de medicamentos fuertes (isotretinoína, corticoides, antibióticos, quimioterapia)",
    ],
  },
  "Cejas": {
    "Antecedentes relevantes": [
      "Hipotiroidismo / hipertiroidismo", "Embarazo o lactancia", "Alopecia",
      "Acné activo, heridas o descamación en las cejas", "Alergia a químicos de permanente",
    ],
  },
};

export const grupoSalud = cat => (cat === "Manicura" || cat === "Pedicura" ? "Uñas" : cat);

export const Marca = () => (
  <div className="marca"><h1>Katitastudio</h1><p>Glam & Glow Studio</p><div className="adorno">✦</div></div>
);

export const Salud = ({ valor, cambiar, grupos = Object.keys(SALUD_POR_GRUPO) }) => grupos.map(g => (
  <div key={g}>
    {grupos.length > 1 && <h3>{g}</h3>}
    {Object.entries(SALUD_POR_GRUPO[g] || {}).map(([titulo, items]) => (
      <div key={titulo}>
        <h4>{titulo}</h4>
        {items.map(x => <label key={x} className="chk">
          <input type="checkbox" checked={valor.includes(x)}
            onChange={() => cambiar(valor.includes(x) ? valor.filter(v => v !== x) : [...valor, x])} />{x}
        </label>)}
      </div>
    ))}
  </div>
));

export const Dias = ({ valor, elegir, desde = 1 }) => (
  <div className="chips">{Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + desde);
    return d;
  }).filter(d => d.getDay() !== 0).map(d => {
    const v = d.toLocaleDateString("en-CA");
    return <button type="button" key={v} className={v === valor ? "on" : ""} onClick={() => elegir(v)}>
      {d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" })}
    </button>;
  })}</div>
);

export const Confirmar = ({ texto, si, no, boton = "Eliminar", suave, volver = "Cancelar" }) => (
  <div className="velo" role="dialog" aria-modal="true">
    <div className="modal">
      <p>{texto}</p>
      <div className="acciones">
                <button className="btn claro" onClick={no}>{volver}</button>
        <button className={`btn ${suave ? "" : "rojo"}`} onClick={si}>{boton}</button>
      </div>
    </div>
  </div>
);

const OPCIONES_PESTANAS = {
  forma: ["Forma del ojo", ["Almendrado", "Redondo", "Asiático", "Caído"]],
  tamano: ["Tamaño del ojo", ["Pequeño", "Normal", "Grande"]],
  curva: ["Curva natural", ["Normal", "Hacia abajo", "Hacia arriba"]],
  largo: ["Largo natural", ["Cortas", "Medias", "Largas"]],
  grosor: ["Grosor natural", ["Fino", "Medio", "Grueso"]],
};

export const SaludPestanas = ({ valor, cambiar }) => (
  <>
    <h2>Salud de las pestañas</h2>
    <small>Toca una opción para marcarla; tócala otra vez para quitarla.</small>
    {Object.entries(OPCIONES_PESTANAS).map(([k, [titulo, opciones]]) => (
      <div key={k}>
        <h3>{titulo}</h3>
        <div className="opciones">{opciones.map(o => (
          <label key={o} className="chk">
            <input type="checkbox" checked={valor[k] === o}
              onChange={() => cambiar({ ...valor, [k]: valor[k] === o ? "" : o })} />{o}
          </label>
        ))}</div>
      </div>
    ))}
  </>
);

export const clp = n => "$" + Number(n || 0).toLocaleString("es-CL");
export const saldo = t => t.monto > 0 ? clp(Math.max(0, t.monto - t.anticipo)) : "—";

export const permiteRetiro = (servicio = "", categoria = "") => {
  const texto = `${categoria} ${servicio}`.toLowerCase();
  return /manicur|pedicur|extensi[oó]n/.test(texto);
};

export const ConfirmarCita = ({ titulo, cita, si, no }) => {
  const [monto, setMonto] = useState(cita.monto || "");
  const [anticipo, setAnticipo] = useState(cita.anticipo || "");
  const [error, setError] = useState("");
  const m = Number(monto) || 0;
  const a = Number(anticipo) || 0;

  function enviar(e) {
    e.preventDefault();
    if (a > m) return setError("El anticipo no puede superar el monto total.");
    si({ monto: m, anticipo: a });
  }

  return (
    <div className="velo" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={enviar}>
        <p><b>Confirmar cita</b><br />{titulo}<br />
          <small>{cita.servicio} · {cita.fecha.split("-").reverse().join("-")} · {cita.hora || "—"}</small></p>
        <label>Monto total
          <input type="number" min="0" step="1" inputMode="numeric" placeholder="Ej. 25000"
            value={monto} onChange={e => { setMonto(e.target.value); setError(""); }} /></label>
        <label>Anticipo recibido
          <input type="number" min="0" step="1" inputMode="numeric" placeholder="Ej. 10000"
            value={anticipo} onChange={e => { setAnticipo(e.target.value); setError(""); }} /></label>
        <p>Saldo por pagar: <b>{m > 0 ? clp(m - a) : "—"}</b></p>
        <p role="alert">{error}</p>
        <div className="acciones">
          <button type="button" className="btn claro" onClick={no}>Cancelar</button>
          <button className="btn">Confirmar cita</button>
        </div>
      </form>
    </div>
  );
};

export const Portal = ({ children }) => createPortal(children, document.body);

const REGLAS = `🏡 Reglas:
• Para darte atención exclusiva, no se admite ningún acompañante: ni pareja, familiares, niños o mascotas.

• Tolerancia máxima 10 minutos. Pasado ese tiempo, la hora se pierde y debes agendar nuevamente. (El abono no es reembolsable en ningún caso).`;

export const mensajeConfirmacion = (cita, link) => {
  const [, mes, dia] = cita.fecha.split("-");
  const cuando = `${dia}/${mes}${cita.hora ? ` - ${cita.hora}` : ""}`;
  return `Cita confirmada! ✨${cuando}\n\n${REGLAS}\n\nAquí puedes ver tu ficha y tus citas: ${link}`;
};

export const urlWhatsapp = (telefono, texto) => {
  const numero = (telefono || "").replace(/\D/g, "");
  return numero.length >= 8 ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : null;
};

export const EnviarConfirmacion = ({ cita, ficha, cerrar }) => {
  const url = urlWhatsapp(ficha.telefono, mensajeConfirmacion(cita, ficha.link));
  return (
    <div className="velo" role="dialog" aria-modal="true">
      <div className="modal">
        <p><b>✓ Cita confirmada</b><br />
          <small>{cita.fecha.split("-").reverse().join("-")} · {cita.hora || "—"}</small></p>
        {url
          ? <a className="btn ancho" href={url} target="_blank" rel="noreferrer" onClick={cerrar}>Enviar por WhatsApp</a>
          : <p role="alert">El teléfono de esta clienta no sirve para WhatsApp. Corrígelo en su ficha.</p>}
        <button className="btn ancho claro" onClick={cerrar}>Ahora no</button>
      </div>
    </div>
  );
};