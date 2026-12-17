export const SERVICIOS = ["Pestañas", "Uñas", "Pies"];
const SALUD = {
  "Sensibilidad ocular": ["Ojos sensibles o irritación", "Lagrimeo frecuente", "Conjuntivitis reciente", "Ojos secos", "Usa lentes de contacto", "Molestias con algún cosmético"],
  "Antecedentes relevantes": ["Operación ocular previa", "Embarazo o lactancia", "Dermatitis o piel sensible", "Diabetes"],
};

export const Marca = () => (
  <div className="marca"><h1>Katitastudio</h1><p>LASH BOOK</p><div className="adorno">✦</div></div>
);

export const Salud = ({ valor, cambiar }) => Object.entries(SALUD).map(([grupo, items]) => (
  <div key={grupo}>
    <h4>{grupo}</h4>
    {items.map(x => <label key={x} className="chk">
      <input type="checkbox" checked={valor.includes(x)}
        onChange={() => cambiar(valor.includes(x) ? valor.filter(v => v !== x) : [...valor, x])} />{x}
    </label>)}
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

export const Confirmar = ({ texto, si, no, boton = "Eliminar", suave }) => (
  <div className="velo" role="dialog" aria-modal="true">
    <div className="modal">
      <p>{texto}</p>
      <div className="acciones">
        <button className="btn claro" onClick={no}>Cancelar</button>
        <button className={`btn ${suave ? "" : "rojo"}`} onClick={si}>{boton}</button>
      </div>
    </div>
  </div>
);

const OPCIONES_PESTANAS = {
  forma: ["Forma del ojo", ["Almendrado", "Redondo", "Asiático", "Caído"]],
  tamano: ["Tamaño del ojo", ["Pequeño", "Normal", "Grande"]],
  curva: ["Curva natural", ["Normal", "Hacia abajo"]],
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