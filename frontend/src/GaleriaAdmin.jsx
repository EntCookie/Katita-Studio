import { useEffect, useRef, useState } from "react";
import { URL as API, api } from "./api";
import { Confirmar, Portal } from "./comun.jsx";

const CATEGORIAS = ["Pestañas", "Manicura", "Pedicura", "Cejas"];

async function reducir(archivo, lado, calidad) {
  const bmp = await createImageBitmap(archivo);
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, "image/jpeg", calidad));
}

const opciones = CATEGORIAS.map(c => <option key={c}>{c}</option>);

export default function GaleriaAdmin({ volver }) {
  const [fotos, setFotos] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [msg, setMsg] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [editando, setEditando] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const input = useRef();
  const ultima = useRef("Pestañas");

  const cargar = () => api("galeria/").then(setFotos).catch(e => setMsg(e.message));
  useEffect(() => { cargar(); }, []);

  function elegir(e) {
    const nuevos = [...e.target.files].map(a => ({
      id: `${Date.now()}-${Math.random()}`,
      archivo: a,
      vista: URL.createObjectURL(a),
      titulo: "",
      categoria: ultima.current,
      error: "",
    }));
    e.target.value = "";
    setMsg("");
    setPendientes(p => [...p, ...nuevos]);
  }

  const cambiar = (id, campo, valor) => {
    if (campo === "categoria") ultima.current = valor;
    setPendientes(p => p.map(x => (x.id === id ? { ...x, [campo]: valor, error: "" } : x)));
  };

  const quitar = id => setPendientes(p => {
    const x = p.find(y => y.id === id);
    if (x) URL.revokeObjectURL(x.vista);
    return p.filter(y => y.id !== id);
  });

  const paraTodas = categoria => {
    ultima.current = categoria;
    setPendientes(p => p.map(x => ({ ...x, categoria })));
  };

  async function publicar() {
    setSubiendo(true);
    setMsg("");
    const lista = [...pendientes];
    let ok = 0;
    for (const [i, p] of lista.entries()) {
      try {
        setMsg(`Publicando ${i + 1} de ${lista.length}…`);
        const f = new FormData();
        f.append("imagen", await reducir(p.archivo, 1280, 0.82), "foto.jpg");
        f.append("miniatura", await reducir(p.archivo, 480, 0.78), "mini.jpg");
        f.append("categoria", p.categoria);
        f.append("titulo", p.titulo.trim());
        await api("galeria/", "POST", f);
        ok++;
        quitar(p.id);
      } catch (err) {
        setPendientes(prev => prev.map(x => (x.id === p.id ? { ...x, error: err.message || "No se pudo subir." } : x)));
      }
    }
    setSubiendo(false);
    setMsg(ok === lista.length
      ? `✓ ${ok} foto${ok === 1 ? "" : "s"} publicada${ok === 1 ? "" : "s"}.`
      : `${ok} publicada(s). Revisa las que tienen error.`);
    cargar();
  }

  function guardarEdicion(e) {
    e.preventDefault();
    api(`galeria/${editando.id}/`, "PATCH", { titulo: editando.titulo, categoria: editando.categoria })
      .then(() => { setEditando(null); setMsg("✓ Cambios guardados."); cargar(); })
      .catch(err => setMsg(err.message));
  }

  const copiar = () => navigator.clipboard.writeText(`${location.origin}/?galeria`)
    .then(() => setMsg("Link de la galería copiado")).catch(() => setMsg(`${location.origin}/?galeria`));

  const grupos = (() => {
    const mapa = {};
    fotos.forEach(f => { (mapa[f.categoria || "Otros"] ||= []).push(f); });
    const nombres = [...CATEGORIAS.filter(c => mapa[c]), ...Object.keys(mapa).filter(c => !CATEGORIAS.includes(c))];
    return nombres.map(c => [c, mapa[c]]);
  })();

  return (
    <>
      {volver && (
        <button className="link" onClick={volver} style={{ marginBottom: 8 }}>
          ‹ Volver al panel
        </button>
      )}
      <h2>Galería de resultados</h2>
      <small>Así se ven en la página pública. Toca una foto para cambiar su título o categoría. Pide permiso a tus clientas y evita rostros identificables.</small>

      <input ref={input} type="file" accept="image/*" multiple hidden onChange={elegir} />
      <button className="btn ancho" style={{ marginTop: 12 }} disabled={subiendo} onClick={() => input.current.click()}>
        ＋ Agregar fotos
      </button>
      <button className="btn ancho claro" style={{ marginTop: 8 }} onClick={copiar}>Copiar link de la galería</button>
      <a className="btn claro ancho" href="/?galeria" style={{ marginTop: 8 }}>
        Ver galería pública
      </a>
      <p role="status" className="centro">{msg}</p>

      {pendientes.length > 0 && (
        <section>
          <h3 className="cat-titulo">Por publicar ({pendientes.length})</h3>
          {pendientes.length > 1 && (
            <label>Categoría para todas
              <select value="" onChange={e => e.target.value && paraTodas(e.target.value)}>
                <option value="">Elegir…</option>
                {opciones}
              </select>
            </label>
          )}
          {pendientes.map(p => (
            <div key={p.id} className="pendiente">
              <img src={p.vista} alt="" />
              <div>
                <select value={p.categoria} onChange={e => cambiar(p.id, "categoria", e.target.value)}>{opciones}</select>
                <input placeholder="Título (opcional)" value={p.titulo} maxLength={80}
                  onChange={e => cambiar(p.id, "titulo", e.target.value)} />
                {p.error && <small role="alert">{p.error}</small>}
              </div>
              <button aria-label="Quitar foto" disabled={subiendo} onClick={() => quitar(p.id)}>✕</button>
            </div>
          ))}
          <button className="btn ancho" disabled={subiendo} onClick={publicar}>
            {subiendo ? "Publicando…" : `Publicar ${pendientes.length} foto${pendientes.length === 1 ? "" : "s"}`}
          </button>
        </section>
      )}

      {fotos.length === 0 && pendientes.length === 0 && (
        <p className="centro">Aún no hay fotos. Toca «Agregar fotos» para empezar.</p>
      )}

      {grupos.map(([categoria, lista]) => (
        <section key={categoria}>
          <h3 className="cat-titulo">{categoria} ({lista.length})</h3>
          <div className="galeria">{lista.map(f => (
            <figure key={f.id} className="foto-item">
              <button className="foto" onClick={() => setEditando({ id: f.id, titulo: f.titulo, categoria: f.categoria || "Pestañas" })}>
                <img src={`${API}/galeria/${f.id}/miniatura/`} alt={f.titulo || categoria} loading="lazy" />
              </button>
              <figcaption>{f.titulo || <span className="sin-titulo">Sin título</span>}</figcaption>
            </figure>
          ))}</div>
        </section>
      ))}

      {editando && (
        <Portal>
          <div className="velo" onClick={() => setEditando(null)}>
            <form className="modal" onClick={e => e.stopPropagation()} onSubmit={guardarEdicion}>
              <img className="edit-foto" src={`${API}/galeria/${editando.id}/miniatura/`} alt="" />
              <label>Categoría
                <select value={editando.categoria} onChange={e => setEditando({ ...editando, categoria: e.target.value })}>{opciones}</select>
              </label>
              <label>Título
                <input value={editando.titulo} maxLength={80} onChange={e => setEditando({ ...editando, titulo: e.target.value })} />
              </label>
              <button className="btn ancho">Guardar cambios</button>
              <button type="button" className="btn ancho claro" style={{ marginTop: 8 }} onClick={() => setEditando(null)}>Cerrar</button>
              <button type="button" className="link" style={{ color: "#a83b3b", marginTop: 8 }}
                onClick={() => { setBorrar(editando); setEditando(null); }}>Eliminar foto</button>
            </form>
          </div>
        </Portal>
      )}

      {borrar && <Confirmar texto="¿Eliminar esta foto de la galería?" no={() => setBorrar(null)}
        si={() => { api(`galeria/${borrar.id}/`, "DELETE").then(cargar).catch(e => setMsg(e.message)); setBorrar(null); }} />}
    </>
  );
}