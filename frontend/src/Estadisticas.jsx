import { clp } from "./comun.jsx";

export default function Estadisticas({ lista }) {
  const mes = new Date().toLocaleDateString("en-CA").slice(0, 7);
  const validas = lista.flatMap(c => c.citas).filter(t => !t.rechazada);
  const cobrado = t => (t.finalizada ? Math.max(t.monto, t.anticipo) : t.confirmada ? t.anticipo : 0);

  const total = validas.reduce((s, t) => s + cobrado(t), 0);
  const delMes = validas.filter(t => t.fecha.startsWith(mes)).reduce((s, t) => s + cobrado(t), 0);
  const porCobrar = validas.filter(t => t.confirmada && !t.finalizada)
    .reduce((s, t) => s + Math.max(0, t.monto - t.anticipo), 0);
  const finalizadas = validas.filter(t => t.finalizada).length;

  const conteo = {};
  lista.forEach(c => { const o = c.origen || "Sin respuesta"; conteo[o] = (conteo[o] || 0) + 1; });
  const filas = Object.entries(conteo).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...filas.map(f => f[1]));

  return (
    <>
      <h2>Estadísticas</h2>
      <div className="tarjetas">
        <div><small>Total recaudado</small><b>{clp(total)}</b></div>
        <div><small>Este mes</small><b>{clp(delMes)}</b></div>
        <div><small>Por cobrar</small><b>{clp(porCobrar)}</b></div>
        <div><small>Citas finalizadas</small><b>{finalizadas}</b></div>
      </div>
      <small>El total suma el monto de las citas finalizadas y el anticipo de las confirmadas. No incluye las rechazadas ni las canceladas.</small>

      <h2>¿Cómo nos conocieron?</h2>
      {filas.length === 0 && <p>Aún no hay clientas registradas.</p>}
      {filas.map(([origen, n]) => (
        <div key={origen} className="est-fila">
          <span>{origen}</span>
          <span>{n} · {Math.round((n * 100) / lista.length)}%</span>
          <div className="est-barra"><i style={{ width: `${(n * 100) / max}%` }} /></div>
        </div>
      ))}
    </>
  );
}