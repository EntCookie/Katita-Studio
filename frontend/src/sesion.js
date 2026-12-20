const CLAVES = ["token", "refresh"];

export const leer = k => localStorage.getItem(k) ?? sessionStorage.getItem(k);

export function guardar(access, refresh, recordar) {
  const [destino, otro] = recordar ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
  CLAVES.forEach(k => otro.removeItem(k));
  destino.setItem("token", access);
  destino.setItem("refresh", refresh);
}

export function actualizar(access, refresh) {
  const destino = localStorage.getItem("refresh") ? localStorage : sessionStorage;
  destino.setItem("token", access);
  if (refresh) destino.setItem("refresh", refresh);
}

export const cerrar = () => CLAVES.forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k); });