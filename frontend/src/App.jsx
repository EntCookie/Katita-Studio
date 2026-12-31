import { useEffect, useState } from "react";
import { api } from "./api";
import { Marca } from "./comun.jsx";
import Panel from "./Panel.jsx";
import Reserva from "./Reserva.jsx";
import Vista from "./Vista.jsx";
import { guardar, leer } from "./sesion.js";
import GaleriaPublica from "./GaleriaPublica.jsx";
import { PANEL } from "./rutas.js";

function Acceso({ entrar }) {
  const [error, setError] = useState("");
  async function enviar(e) {
    e.preventDefault();
    const { recordar, ...credenciales } = Object.fromEntries(new FormData(e.target));
    try {
      const d = await api("login/", "POST", credenciales);
      guardar(d.access, d.refresh, recordar === "on");
      entrar();
    } catch (err) { setError(err.message); }
  }
  return (
    <>
      <Marca />
      <form onSubmit={enviar}>
        <label>Usuario<input name="username" required /></label>
        <label>Contraseña<input name="password" type="password" required /></label>
        <label className="chk"><input type="checkbox" name="recordar" defaultChecked />Mantener la sesión iniciada</label>
        <p role="alert">{error}</p>
        <button className="btn ancho">Ingresar</button>
      </form>
    </>
  );
}

const decodificar = s => { try { return decodeURIComponent(s); } catch { return s; } };

export default function App() {
  const [token, setToken] = useState(leer("token"));
  const params = new URLSearchParams(location.search);
  const partes = location.pathname.split("/").filter(Boolean);
  const ruta = partes[0] || "";
  const codigo = ruta === "ficha" ? decodificar(partes[1] || "") : params.get("ver");
  const publica = ruta === "reservar" || params.has("reservar");
  const galeria = ruta === "galeria" || params.has("galeria");
  const enPanel = ruta === PANEL;
  const aReservar = !codigo && !galeria && !publica && !token && !enPanel;

  useEffect(() => {
    if (aReservar) history.replaceState(null, "", "/reservar");
  }, [aReservar]);

  return (
    <div className="hoja">
      {codigo ? <Vista codigo={codigo} />
        : galeria ? <GaleriaPublica />
          : publica ? <Reserva />
            : token ? <Panel />
              : enPanel ? <Acceso entrar={() => setToken(leer("token"))} />
                : <Reserva />}
    </div>
  );
}