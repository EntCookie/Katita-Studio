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

  const serviciosMap = {};
  validas.forEach(t => {
    const s = t.servicio || "Sin especificar";
    const item = (serviciosMap[s] ||= { total: 0, finalizadas: 0, confirmadas: 0, retiros: 0 });
    item.total += 1;
    if (t.finalizada) item.finalizadas += 1;
    else if (t.confirmada) item.confirmadas += 1;
    if (t.retiro) item.retiros += 1;
  });
  const servicios = Object.entries(serviciosMap).sort((a, b) => b[1].total - a[1].total);
  const maxServicio = Math.max(1, ...servicios.map(([, d]) => d.total));
  const totalServicios = validas.length;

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

      <h2>Servicios más solicitados</h2>
      {servicios.length === 0 && <p>Aún no hay citas registradas.</p>}
      {servicios.map(([servicio, d]) => (
        <div key={servicio} className="est-fila">
          <span>
            {servicio}
            <small style={{ display: "block", opacity: 0.75 }}>
              {d.finalizadas} finalizadas · {d.confirmadas} confirmadas{d.retiros ? ` · ${d.retiros} con retiro` : ""}
            </small>
          </span>
          <span>{d.total} · {Math.round((d.total * 100) / Math.max(1, totalServicios))}%</span>
          <div className="est-barra"><i style={{ width: `${(d.total * 100) / maxServicio}%` }} /></div>
        </div>
      ))}

      <h2>¿Cómo nos conocieron?</h2>
      {filas.length === 0 && <p>Aún no hay clientas registradas.</p>}
      {filas.map(([origen, n]) => (
        <div key={origen} className="est-fila">
          <span>{origen}</span>
          <span>{n} · {Math.round((n * 100) / Math.max(1, lista.length))}%</span>
          <div className="est-barra"><i style={{ width: `${(n * 100) / max}%` }} /></div>
        </div>
      ))}
    </>
  );
}