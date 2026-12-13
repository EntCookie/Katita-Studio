import { useState } from "react";
import { api } from "./api";
import { Marca } from "./comun.jsx";
import Panel from "./Panel.jsx";
import Reserva from "./Reserva.jsx";
import Vista from "./Vista.jsx";

function Acceso({ entrar }) {
  const [error, setError] = useState("");
  async function enviar(e) {
    e.preventDefault();
    try {
      const d = await api("login/", "POST", Object.fromEntries(new FormData(e.target)));
      localStorage.setItem("token", d.access);
      entrar();
    } catch (err) { setError(err.message); }
  }
  return (
    <>
      <Marca />
      <form onSubmit={enviar}>
        <label>Usuario<input name="username" required /></label>
        <label>Contraseña<input name="password" type="password" required /></label>
        <p role="alert">{error}</p>
        <button className="btn ancho">Ingresar</button>
      </form>
    </>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const params = new URLSearchParams(location.search);
  const codigo = params.get("ver");
  const publica = params.has("reservar");
  return (
    <div className="hoja">
      {codigo ? <Vista codigo={codigo} />
        : publica ? <Reserva />
        : token ? <Panel />
        : <Acceso entrar={() => setToken(localStorage.getItem("token"))} />}
    </div>
  );
}