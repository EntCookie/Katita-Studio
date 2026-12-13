const URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export async function api(ruta, method = "GET", body) {
  const token = localStorage.getItem("token");
  const r = await fetch(`${URL}/${ruta}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (r.status === 401 && token) { localStorage.removeItem("token"); location.reload(); }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.status === 401) throw new Error("Usuario o contraseña incorrectos.");
  if (!r.ok) throw new Error(Object.values(data || {}).flat().join(" ") || `Error ${r.status}`);
  return data;
}
