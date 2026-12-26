import { useState } from "react";
import { api } from "./api";
import { Marca } from "./comun.jsx";
import Panel from "./Panel.jsx";
import Reserva from "./Reserva.jsx";
import Vista from "./Vista.jsx";
import { guardar, leer } from "./sesion.js";
import GaleriaPublica from "./GaleriaPublica.jsx";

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

export default function App() {
  const [token, setToken] = useState(leer("token"));
  const params = new URLSearchParams(location.search);
  const codigo = params.get("ver");
  const publica = params.has("reservar");
  const galeria = params.has("galeria");
  return (
    <div className="hoja">
      {galeria ? <GaleriaPublica codigo={codigo} />
        : codigo ? <Vista codigo={codigo} />
          : publica ? <Reserva />
            : token ? <Panel />
              : <Acceso entrar={() => setToken(leer("token"))} />}
    </div>
  );
}