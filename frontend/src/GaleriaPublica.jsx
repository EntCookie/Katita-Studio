import { useCallback, useEffect, useRef, useState } from "react";
import { URL as API, api } from "./api";
import { Marca, Portal } from "./comun.jsx";
import { leer } from "./sesion.js";

const ORDEN = ["Pestañas", "Manicura", "Pedicura", "Cejas"];

function Visor({ lista, inicio, alCerrar }) {
  const [i, setI] = useState(inicio);
  const toque = useRef(null);
  const n = lista.length;
  const foto = lista[i];

  const ir = useCallback(d => setI(x => (x + d + n) % n), [n]);

  useEffect(() => {
    const tecla = e => {
      if (e.key === "Escape") alCerrar();
      if (e.key === "ArrowLeft") ir(-1);
      if (e.key === "ArrowRight") ir(1);
    };
    window.addEventListener("keydown", tecla);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = previo;
    };
  }, [ir, alCerrar]);

  useEffect(() => {
    if (n < 2) return;
    [1, -1].forEach(d => {
      const img = new Image();
      img.src = `${API}/galeria/${lista[(i + d + n) % n].id}/imagen/`;
    });
  }, [i, n, lista]);

  const inicioToque = e => { toque.current = e.touches[0].clientX; };
  const finToque = e => {
    if (toque.current === null) return;
    const dx = e.changedTouches[0].clientX - toque.current;
    toque.current = null;
    if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
  };

  return (
    <div className="visor-fondo" role="dialog" aria-modal="true" onClick={alCerrar}
      onTouchStart={inicioToque} onTouchEnd={finToque}>
      <button className="visor-cerrar" aria-label="Cerrar" onClick={alCerrar}>✕</button>
      <figure className="visor-figura" onClick={e => e.stopPropagation()}>
        <div className="visor-marco">
          <img key={foto.id} src={`${API}/galeria/${foto.id}/imagen/`} alt={foto.titulo || foto.categoria} />
          {n > 1 && <>
            <button className="visor-flecha izq" aria-label="Foto anterior" onClick={() => ir(-1)}>‹</button>
            <button className="visor-flecha der" aria-label="Foto siguiente" onClick={() => ir(1)}>›</button>
          </>}
        </div>
        <figcaption>
          {foto.titulo && <span className="visor-titulo">{foto.titulo}</span>}
          {n > 1 && <span className="visor-contador">{i + 1} / {n}</span>}
        </figcaption>
      </figure>
    </div>
  );
}

export default function GaleriaPublica({ codigo: codigoProp }) {
  const [fotos, setFotos] = useState(null);
  const [visor, setVisor] = useState(null);
  const [error, setError] = useState("");

  const params = new URLSearchParams(location.search);
  const codigo = codigoProp || params.get("ver") || sessionStorage.getItem("katita_ver") || "";
  const desdeReserva = !codigo && (params.has("reservar") || sessionStorage.getItem("katita_desde_reserva") === "1");
  const tieneSesion = Boolean(leer("token"));

  useEffect(() => {
    if (codigo) sessionStorage.setItem("katita_ver", codigo);
  }, [codigo]);

  useEffect(() => {
    api("galeria/").then(setFotos).catch(() => setError("No se pudo cargar la galería."));
  }, []);

  const grupos = (() => {
    const mapa = {};
    (fotos || []).forEach(f => { (mapa[f.categoria || "Otros"] ||= []).push(f); });
    const nombres = [...ORDEN.filter(c => mapa[c]), ...Object.keys(mapa).filter(c => !ORDEN.includes(c))];
    return nombres.map(c => [c, mapa[c]]);
  })();

  return (
    <>
      <Marca />
      {tieneSesion && !codigo && (
        <a className="btn claro ancho" href="/" style={{ marginBottom: 8 }}>
          ‹ Volver al panel
        </a>
      )}
      {codigo && (
        <a className="btn claro ancho" href={`/?ver=${encodeURIComponent(codigo)}`} style={{ marginBottom: 8 }}>
          ‹ Volver a mi ficha
        </a>
      )}
      {desdeReserva && (
        <a
          className="btn ancho"
          href="/?reservar"
          style={{ marginBottom: 8 }}
          onClick={() => sessionStorage.removeItem("katita_desde_reserva")}
        >
          ‹ Volver a reservar
        </a>
      )}
      <h2>Nuestros resultados</h2>
      {error && <p role="alert">{error}</p>}
      {fotos === null && !error && <p className="centro"><small>Cargando…</small></p>}
      {fotos && fotos.length === 0 && <p className="centro">Pronto subiremos nuestros trabajos.</p>}

      {grupos.map(([categoria, lista]) => (
        <section key={categoria}>
          <h3 className="cat-titulo">{categoria}</h3>
          <div className="galeria">{lista.map((f, idx) => (
            <figure key={f.id} className="foto-item">
              <button className="foto" onClick={() => setVisor({ lista, inicio: idx })}>
                <img src={`${API}/galeria/${f.id}/miniatura/`} alt={f.titulo || categoria} loading="lazy" />
              </button>
              <figcaption>{f.titulo}</figcaption>
            </figure>
          ))}</div>
        </section>
      ))}

      {visor && (
        <Portal>
          <Visor lista={visor.lista} inicio={visor.inicio} alCerrar={() => setVisor(null)} />
        </Portal>
      )}
    </>
  );
}