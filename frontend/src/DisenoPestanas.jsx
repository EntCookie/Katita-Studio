import { useState } from "react";
import { Confirmar } from "./comun.jsx";

const CAMPOS = [
  ["tecnica", "Técnica", "Ej. Volumen 3D"], ["largo", "Largo", "Ej. 9–12 mm"],
  ["curvatura", "Curvatura", "Ej. C / CC"], ["diseno", "Diseño", "Ej. Cat eye"], ["grosor", "Grosor", "Ej. 0.07"],
];
const GROSOR = { Fino: 0.6, Medio: 1.2, Grueso: 2.2 };
const COLORES = ["#1d1b1a", "#a9822f", "#e58aa5"];
const NUMEROS = ["6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "J", "B", "C", "D"];

function Ojo({ titulo, trazos, editable, herr, color, grosor, numero, guardar, limpiar }) {
  const [actual, setActual] = useState(null);
  const id = "area-" + titulo.replace(/\s/g, "-");
  const punto = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 55];
  };
  const dentro = ([x, y]) => y <= 52 && Math.hypot(x - 50, y - 52) <= 46;
  const quitar = (x, y) => trazos.filter(t => !(t.p
    ? t.p.some(([a, b]) => Math.hypot(a - x, b - y) < 3)
    : Math.hypot(t.x - x, t.y - y) < 4));

  const abajo = e => {
    if (!editable) return;
    const p = punto(e);
    if (!dentro(p)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = p;
    if (herr === "Número") return guardar([...trazos, { n: numero, x, y, c: color }]);
    if (herr === "Borrador") return guardar(quitar(x, y));
    setActual({ c: color, w: GROSOR[grosor], p: [p] });
  };
  const mover = e => {
    if (!actual) return;
    const p = punto(e);
    if (dentro(p)) setActual({ ...actual, p: [...actual.p, p] });
  };
  const arriba = () => { if (actual) { guardar([...trazos, actual]); setActual(null); } };

  return (
    <>
      <div className="ojo-cab">
        <h3>{titulo}</h3>
        {editable && <span>
          <button className="link" onClick={() => guardar(trazos.slice(0, -1))}>Deshacer</button>{" "}
          <button className="link" onClick={limpiar}>Borrar todo</button>
        </span>}
      </div>
      <svg viewBox="0 0 100 55" className="mapeo" style={{ touchAction: editable ? "none" : "auto" }}
        onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba} onPointerCancel={arriba}>
        <defs><clipPath id={id}><path d="M4 52 A46 46 0 0 1 96 52 Z" /></clipPath></defs>
        <path d="M4 52 A46 46 0 0 1 96 52 Z" fill="#faf6f4" stroke="#e8dcd5" strokeWidth=".6" />
        {[1, 2, 3, 4, 5].map(i => {
          const a = (Math.PI * i) / 6;
          return <line key={i} x1="50" y1="52" x2={50 - 46 * Math.cos(a)} y2={52 - 46 * Math.sin(a)}
            stroke="#e8dcd5" strokeWidth=".3" strokeDasharray="1.5 1.5" />;
        })}
        <g clipPath={`url(#${id})`}>
          {[...trazos, ...(actual ? [actual] : [])].map((t, i) => t.p
            ? <polyline key={i} points={t.p.map(q => q.join(",")).join(" ")} fill="none" stroke={t.c}
              strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
            : <text key={i} x={t.x} y={t.y} fill={t.c} fontSize="4" fontWeight="600" textAnchor="middle">{t.n}</text>)}
        </g>
      </svg>
    </>
  );
}

export default function DisenoPestanas({ valor, cambiar, soloLectura }) {
  const v = valor || {};
  const mapeo = v.mapeo || {};
  const editable = !soloLectura;
  const [herr, setHerr] = useState("Lápiz");
  const [color, setColor] = useState(COLORES[0]);
  const [grosor, setGrosor] = useState("Fino");
  const [numero, setNumero] = useState("10");
  const [limpiar, setLimpiar] = useState(null);
  const guardar = (ojo, trazos) => cambiar({ ...v, mapeo: { ...mapeo, [ojo]: trazos } });

  const campo = (k, titulo, ph, area) => {
    const Tag = area ? "textarea" : "input";
    return <label key={k}>{titulo}
      {editable
        ? <Tag defaultValue={v[k] || ""} placeholder={ph}
          onBlur={e => e.target.value !== (v[k] || "") && cambiar({ ...v, [k]: e.target.value })} />
        : <span className="dato">{v[k] || "—"}</span>}
    </label>;
  };
  const botones = (lista, actual, elegir) => (
    <div className="chips">{lista.map(o =>
      <button key={o} type="button" className={o === actual ? "on" : ""} onClick={() => elegir(o)}>{o}</button>)}</div>
  );

  return (
    <>
      <h2>Diseño de pestañas</h2>
      {CAMPOS.map(([k, t, ph]) => campo(k, t, ph))}
      {campo("notas", "Notas", "Pegamento, tiempo de secado, preferencias…", true)}

      <h2>Mapeo de pestañas</h2>
      {editable && <>
        <small>Dibuja con el dedo o el mouse. Con «Número» toca el ojo para marcar un largo; con «Borrador» toca un trazo.</small>
        {botones(["Lápiz", "Número", "Borrador"], herr, setHerr)}
        <div className="colores">{COLORES.map(c =>
          <button key={c} aria-label={`Color ${c}`} className={`punto ${c === color ? "on" : ""}`}
            style={{ background: c }} onClick={() => setColor(c)} />)}</div>
        {botones(["Fino", "Medio", "Grueso"], grosor, setGrosor)}
        {herr === "Número" && botones(NUMEROS, numero, setNumero)}
      </>}
      {[["izq", "Ojo izquierdo"], ["der", "Ojo derecho"]].map(([k, t]) =>
        <Ojo key={k} titulo={t} trazos={mapeo[k] || []} editable={editable}
          herr={herr} color={color} grosor={grosor} numero={numero}
          guardar={tr => guardar(k, tr)} limpiar={() => setLimpiar(k)} />)}

      {limpiar && <Confirmar boton="Borrar" texto="¿Borrar todo el mapeo de este ojo?"
        no={() => setLimpiar(null)} si={() => { guardar(limpiar, []); setLimpiar(null); }} />}
    </>
  );
}