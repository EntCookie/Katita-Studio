import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import { Confirmar, Marca, Salud, grupoSalud } from "./comun.jsx";
import SelectorServicio, { permiteRetiro } from "./SelectorServicio.jsx";

const TTL_MS = 30_000;

export default function Reserva({ alTerminar }) {
  const [servicio, setServicio] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conRetiro, setConRetiro] = useState(false);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [libres, setLibres] = useState([]);
  const [cargandoHoras, setCargandoHoras] = useState(false);
  const [salud, setSalud] = useState([]);
  const [error, setError] = useState("");
  const [codigoFicha, setCodigoFicha] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [datos, setDatos] = useState(null);

  const cacheRef = useRef(new Map());
  const inflightRef = useRef(new Map());

  const dias = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return d;
    }).filter((d) => d.getDay() !== 0);
  }, []);

  const pedirLibres = useCallback(async (f, { forzar = false } = {}) => {
    const ahora = Date.now();
    const cached = cacheRef.current.get(f);
    if (!forzar && cached && ahora - cached.ts < TTL_MS) {
      return cached.libres;
    }
    if (!forzar && inflightRef.current.has(f)) {
      return inflightRef.current.get(f);
    }

    const req = api(`reservas/?fecha=${encodeURIComponent(f)}`)
      .then((d) => {
        const arr = Array.isArray(d?.libres) ? d.libres : [];
        cacheRef.current.set(f, { libres: arr, ts: Date.now() });
        return arr;
      })
      .finally(() => {
        inflightRef.current.delete(f);
      });

    inflightRef.current.set(f, req);
    return req;
  }, []);

  useEffect(() => {
    if (!servicio) return;
    dias.slice(0, 2).forEach((d) => {
      const v = d.toLocaleDateString("en-CA");
      pedirLibres(v).catch(() => {});
    });
  }, [servicio, dias, pedirLibres]);

  useEffect(() => {
    setHora("");
    if (!fecha) {
      setLibres([]);
      setCargandoHoras(false);
      return;
    }

    let cancelado = false;
    const cached = cacheRef.current.get(fecha);
    const cacheVigente = cached && Date.now() - cached.ts < TTL_MS;

    if (cached) {
      setLibres(cached.libres);
    }
    if (!cacheVigente) {
      setCargandoHoras(true);
    }

    pedirLibres(fecha)
      .then((arr) => {
        if (!cancelado) {
          setLibres(arr);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelado) setError(e.message);
      })
      .finally(() => {
        if (!cancelado) setCargandoHoras(false);
      });

    return () => {
      cancelado = true;
    };
  }, [fecha, pedirLibres]);

  const alElegirServicio = (nuevoServicio) => {
    setServicio(nuevoServicio);
    if (!permiteRetiro(nuevoServicio, categoria)) {
      setConRetiro(false);
    }
  };

  function enviar(e) {
    e.preventDefault();
    if (!servicio || !fecha || !hora) return setError("Elige un servicio, un día y una hora.");
    setError("");
    setDatos(Object.fromEntries(new FormData(e.target)));
    setConfirmando(true);
  }

  async function reservar() {
    setConfirmando(false);
    const retiroActivo = conRetiro && permiteRetiro(servicio, categoria);
    try {
      const res = await api("reservas/", "POST", {
        ...datos,
        servicio,
        fecha,
        hora,
        salud,
        ...(retiroActivo ? { retiro: true } : {}),
      });
      cacheRef.current.delete(fecha);
      if (alTerminar) alTerminar();
      else setCodigoFicha(res?.codigo || "ok");
    } catch (err) {
      setError(err.message);
      setHora("");
      setCargandoHoras(true);
      try {
        const arr = await pedirLibres(fecha, { forzar: true });
        setLibres(arr);
      } catch {}
      finally {
        setCargandoHoras(false);
      }
    }
  }

  const etiquetaServicio = `${servicio}${conRetiro && permiteRetiro(servicio, categoria) ? " + retiro" : ""}`;

  if (codigoFicha) {
    const urlFicha = `${location.origin}/ficha/${encodeURIComponent(codigoFicha)}`;
    return (
      <>
        <Marca />
        <h2 className="centro">¡Reserva enviada!</h2>
        <p className="centro">
          {etiquetaServicio}, {fecha.split("-").reverse().join("-")} a las {hora}.
        </p>
        {codigoFicha !== "ok" && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginTop: 20,
            }}
          >
            <a
              className="btn ancho"
              href={`/ficha/${encodeURIComponent(codigoFicha)}`}
              style={{ textAlign: "center", textDecoration: "none", boxSizing: "border-box" }}
            >
              Ver mi ficha
            </a>
            <button
              type="button"
              className="btn ancho claro"
              style={{ boxSizing: "border-box" }}
              onClick={() => {
                navigator.clipboard?.writeText(urlFicha).then(() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2000);
                }).catch(() => {});
              }}
            >
              {copiado ? "¡Enlace copiado!" : "Copiar enlace de mi ficha"}
            </button>
          </div>
        )}
      </>
    );
  }

  const chips = (opciones, actual, elegir) => (
    <div className="chips" aria-busy={cargandoHoras}>
      {opciones.map((o) => (
        <button
          type="button"
          key={o}
          disabled={cargandoHoras}
          className={`${o === actual ? "on" : ""} ${cargandoHoras ? "cargando" : ""}`.trim()}
          aria-pressed={o === actual}
          onClick={() => elegir(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {!alTerminar && <Marca />}
      {!alTerminar && (
        <a
          className="btn claro ancho"
          href="/galeria?reservar=1"
          style={{ marginTop: 8 }}
          onClick={() => sessionStorage.setItem("katita_desde_reserva", "1")}
        >
          Ver galería
        </a>
      )}
      <form onSubmit={enviar}>
        <h2>Reserva tu hora</h2>
        <SelectorServicio
          valor={servicio}
          elegir={alElegirServicio}
          alCategoria={(c) => {
            setCategoria(c);
            setSalud([]);
            setConRetiro(false);
          }}
          conRetiro={conRetiro}
          alRetiro={setConRetiro}
        />

        <h4>
          Elige el día <b className="req">*</b>
        </h4>
        <div className="chips">
          {dias.map((d) => {
            const v = d.toLocaleDateString("en-CA");
            return (
              <button
                type="button"
                key={v}
                className={v === fecha ? "on" : ""}
                onClick={() => setFecha(v)}
              >
                {d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" })}
              </button>
            );
          })}
        </div>

        {fecha && (
          <>
            <h4 style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #eee" }}>
              Elige la hora <b className="req">*</b>
            </h4>
            {cargandoHoras && (
              <p role="status">
                <small>Cargando horarios…</small>
              </p>
            )}
            {libres.length ? (
              chips(libres, hora, setHora)
            ) : (
              !cargandoHoras && <p>Sin horas disponibles.</p>
            )}
          </>
        )}

        <h2>Tus datos</h2>
        <small>
          Los campos con <b className="req">*</b> son obligatorios.
        </small>
        <div className="dos">
          <label>
            Nombre <b className="req">*</b>
            <input name="nombre" required />
          </label>
          <label>
            Apellido <b className="req">*</b>
            <input name="apellido" required />
          </label>
        </div>
        <label>
          Número de teléfono <b className="req">*</b>
          <input
            name="telefono"
            type="tel"
            inputMode="tel"
            placeholder="Ej. 9 1234 5678"
            minLength={8}
            required
          />
        </label>
        <label>
          ¿Cómo nos conociste? <span className="opc">(opcional)</span>
          <select name="origen">
            <option value="">Elegir</option>
            {["Instagram", "Facebook", "Recomendación", "Otro"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>

        {categoria ? (
          <>
            <h2>Cuestionario de salud: {grupoSalud(categoria).toLowerCase()}</h2>
            <small>Marca lo que te aplique. Si nada aplica, puedes continuar.</small>
            <Salud grupos={[grupoSalud(categoria)]} valor={salud} cambiar={setSalud} />
          </>
        ) : (
          <p>
            <small>Elige un servicio para ver el cuestionario de salud.</small>
          </p>
        )}

        <p role="alert">{error}</p>
        <button className="btn ancho">Reservar</button>
      </form>

      {confirmando && (
        <Confirmar
          boton="Reservar"
          suave
          texto={`¿Confirmas tu cita de ${etiquetaServicio} el ${fecha.split("-").reverse().join("-")} a las ${hora}?`}
          no={() => setConfirmando(false)}
          si={reservar}
        />
      )}
    </>
  );
}