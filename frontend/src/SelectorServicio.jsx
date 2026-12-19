import { useEffect, useState } from "react";
import { api } from "./api";

export const permiteRetiro = (servicio = "", categoria = "") => {
    const texto = `${categoria} ${servicio}`.toLowerCase();
    const esElegible = /manicur|pedicur|extensi[oó]n|pesta[ñn]a|liftin/.test(texto);
    const esExcluido = /\bretiro\b/.test(texto);
    return esElegible && !esExcluido;
};

export default function SelectorServicio({
    valor,
    elegir,
    alCategoria = () => { },
    conRetiro = false,
    alRetiro = () => { },
}) {
    const [catalogo, setCatalogo] = useState([]);
    const [cat, setCat] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        api("servicios/").then(setCatalogo).catch(() => setError("No se pudieron cargar los servicios."));
    }, []);

    const actual = catalogo.find(c => c.categoria === cat);

    const cambiarCategoria = (nuevaCat) => {
        setCat(nuevaCat);
        elegir("");
        alRetiro(false);
        alCategoria(nuevaCat);
    };

    const elegirServicio = (nombre) => {
        elegir(nombre);
        if (!permiteRetiro(nombre, cat)) {
            alRetiro(false);
        }
    };

    return (
        <>
            <h4>Elige el servicio <b className="req">*</b></h4>
            <div className="chips">{catalogo.map(c =>
                <button type="button" key={c.categoria} className={c.categoria === cat ? "on" : ""}
                    onClick={() => cambiarCategoria(c.categoria)}>{c.categoria}</button>)}</div>
            {error && <p role="alert">{error}</p>}
            {actual && actual.servicios.map(s =>
                <button type="button" key={s.nombre} className={`servicio ${s.nombre === valor ? "on" : ""}`}
                    onClick={() => elegirServicio(s.nombre)}>
                    <b>{s.nombre}</b><small>{s.descripcion}</small>
                </button>)}
            {valor && permiteRetiro(valor, cat) && (
                <label className="retiro-box">
                    <input
                        type="checkbox"
                        checked={conRetiro}
                        onChange={e => alRetiro(e.target.checked)}
                    />
                    <span>
                        <b>Agregar retiro</b>
                        <small>Si necesitas retirar el set anterior antes de este servicio</small>
                    </span>
                </label>
            )}
        </>
    );
}