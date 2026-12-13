import { useEffect, useState } from "react";
import { api } from "./api";
import { Marca, Salud } from "./comun.jsx";

export default function Vista({ codigo }) {
    const [c, setC] = useState();
    const [error, setError] = useState("");
    useEffect(() => {
        api(`ver/${encodeURIComponent(codigo)}/`).then(setC).catch(() => setError("No se pudo abrir la ficha. Revisa el link."));
    }, [codigo]);
    if (!c) return <><Marca /><p className="centro">{error || "Cargando…"}</p></>;

    return (
        <>
            <Marca />
            <h2 className="centro">{c.nombre} {c.apellido}</h2>
            <p>Teléfono: {c.telefono}<br />Email: {c.email || "—"}<br />¿Cómo nos conociste?: {c.origen || "—"}</p>
            <h2>Cuestionario de salud</h2>
            <fieldset disabled style={{ border: 0, padding: 0, margin: 0 }}>
                <Salud valor={c.salud} cambiar={() => { }} />
            </fieldset>
            <h2>Historial de citas</h2>
            <div className="scroll"><table>
                <thead><tr>{["Fecha", "Hora", "Servicio", "Monto", "Anticipo", "Próxima"].map(t => <th key={t}>{t}</th>)}</tr></thead>
                <tbody>{c.citas.map((t, i) => <tr key={i}>
                    <td>{t.fecha.split("-").reverse().join("-")}</td><td>{t.hora || "—"}</td><td>{t.servicio}</td><td>${t.monto}</td><td>${t.anticipo}</td><td>{t.proxima || "—"}</td>
                </tr>)}</tbody>
            </table></div>
            <h2>Tarjeta de lealtad</h2>
            <div className="tarjeta">
                <small>LASH BOOK · 10 VISITAS</small>
                <h3>Tarjeta de Lealtad</h3>
                <p className="firma">Katitastudio</p>
                <div className="corazones">{Array.from({ length: 10 }, (_, i) =>
                    <button key={i} disabled className={`${i < c.sellos ? "lleno" : ""} ${i === 9 ? "premio" : ""}`}>
                        {i < c.sellos ? "♥" : "♡"}{i === 9 && <i>30%</i>}
                    </button>)}</div>
                <p>{c.sellos} de 10 servicios. Al completar 10, 30% de descuento.</p>
            </div>
        </>
    );
}