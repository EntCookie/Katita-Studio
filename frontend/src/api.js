import { actualizar, cerrar, leer } from "./sesion.js";
import { PANEL } from "./rutas.js";

export const URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
let renovando = null;

function renovar() {
  const refresh = leer("refresh");
  if (!refresh) return Promise.resolve(false);
  renovando ??= fetch(`${URL}/login/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  })
    .then(async r => {
      if (!r.ok) return false;
      const d = await r.json();
      actualizar(d.access, d.refresh);
      return true;
    })
    .catch(() => false)
    .finally(() => { renovando = null; });
  return renovando;
}

function pedir(ruta, method, body) {
  const token = leer("token");
  const conSesion = token && !ruta.startsWith("login/");
  const esForm = body instanceof FormData;
  return fetch(`${URL}/${ruta}`, {
    method,
    headers: { ...(!esForm && { "Content-Type": "application/json" }), ...(conSesion && { Authorization: `Bearer ${token}` }) },
    body: esForm ? body : body && JSON.stringify(body),
  });
}

export async function api(ruta, method = "GET", body) {
  let r = await pedir(ruta, method, body);
  if (r.status === 401 && leer("token") && !ruta.startsWith("login/")) {
    if (await renovar()) r = await pedir(ruta, method, body);
    if (r.status === 401) { cerrar(); location.href = `/${PANEL}`; }
  }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.status === 401) throw new Error("Usuario o contraseña incorrectos.");
  if (!r.ok) throw new Error(Object.values(data || {}).flat().join(" ") || `Error ${r.status}`);
  return data;
}