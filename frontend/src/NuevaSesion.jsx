import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Confirmar, Dias } from "./comun.jsx";
import SelectorServicio, { permiteRetiro } from "./SelectorServicio.jsx";

const TTL_MS = 30_000;

export default function NuevaSesion({ codigo, guardar, alGuardar, desde = 1 }) {
  const [servicio, setServicio] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conRetiro, setConRetiro] = useState(false);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [libres, setLibres] = useState([]);
  const [cargandoHoras, setCargandoHoras] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  const cacheRef = useRef(new Map());
  const inflightRef = useRef(new Map());
  const reqIdRef = useRef(0);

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
    if (!fecha) {
      setLibres([]);
      setCargandoHoras(false);
      return;
    }

    const id = ++reqIdRef.current;
    const cached = cacheRef.current.get(fecha);
    const vigente = cached && Date.now() - cached.ts < TTL_MS;

    if (cached) setLibres(cached.libres);
    if (!vigente) setCargandoHoras(true);

    pedirLibres(fecha)
      .then((arr) => {
        if (id === reqIdRef.current) {
          setLibres(arr);
          setMsg("");
        }
      })
      .catch((e) => {
        if (id === reqIdRef.current) setMsg(e.message);
      })
      .finally(() => {
        if (id === reqIdRef.current) setCargandoHoras(false);
      });
  }, [fecha, pedirLibres]);

  const alElegirServicio = (nuevoServicio) => {
    setServicio(nuevoServicio);
    if (!permiteRetiro(nuevoServicio, categoria)) {
      setConRetiro(false);
    }
  };

  const elegirFecha = (v) => {
    setFecha(v);
    setHora("");
    setMsg("");
  };

  const chips = (lista, actual, elegir) => (
    <div className="chips" aria-busy={cargandoHoras}>
      {lista.map((o) => (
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

  async function confirmar() {
    const retiroActivo = conRetiro && permiteRetiro(servicio, categoria);
    const payload = { servicio, fecha, hora, ...(retiroActivo ? { retiro: true } : {}) };
    try {
      await (guardar ? guardar(payload) : api(`ver/${codigo}/citas/`, "POST", payload));
      cacheRef.current.delete(fecha);
      setServicio("");
      setCategoria("");
      setConRetiro(false);
      setFecha("");
      setHora("");
      setLibres([]);
      setMsg("¡Sesión agendada!");
      await alGuardar?.();
    } catch (e) {
      setMsg(e.message);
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

  const dia = fecha.split("-").reverse().join("-");
  const etiquetaServicio = `${servicio}${conRetiro && permiteRetiro(servicio, categoria) ? " + retiro" : ""}`;

  return (
    <>
      <h2>Agendar nueva cita</h2>
      <SelectorServicio
        valor={servicio}
        elegir={alElegirServicio}
        alCategoria={(cat) => {
          setCategoria(cat);
          setConRetiro(false);
        }}
        conRetiro={conRetiro}
        alRetiro={setConRetiro}
      />
      <Dias valor={fecha} elegir={elegirFecha} desde={desde} />
      {fecha && (
        <>
          <h4>Elige la hora</h4>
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
      {servicio && hora && (
        <button className="btn ancho" onClick={() => setConfirmando(true)}>
          Agendar {etiquetaServicio}: {dia} a las {hora}
        </button>
      )}
      <p role="status">{msg}</p>
      {confirmando && (
        <Confirmar
          boton="Confirmar"
          suave
          texto={`¿Confirmas tu cita de ${etiquetaServicio} el ${dia} a las ${hora}?`}
          no={() => setConfirmando(false)}
          si={() => {
            setConfirmando(false);
            confirmar();
          }}
        />
      )}
    </>
  );
}