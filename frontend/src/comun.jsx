export const SERVICIOS = ["Pestañas", "Uñas", "Pies"];
const SALUD = {
  "Sensibilidad ocular": ["Ojos sensibles o irritación", "Lagrimeo frecuente", "Conjuntivitis reciente", "Ojos secos", "Usa lentes de contacto", "Molestias con algún cosmético"],
  "Antecedentes relevantes": ["Operación ocular previa", "Embarazo o lactancia", "Dermatitis o piel sensible", "Diabetes"],
};

export const Marca = () => (
  <div className="marca"><h1>Katitastudio__</h1><p>LASH BOOK</p><div className="adorno">✦</div></div>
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
