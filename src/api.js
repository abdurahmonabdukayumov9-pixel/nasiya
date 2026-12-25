// FRONTEND -> BACKEND ulanishi. Barcha so'rovlar shu yerdan o'tadi.
let token = "";
try { token = localStorage.getItem("nasiya_token") || ""; } catch { /* brauzer ruxsat bermasa, xotirada qoladi */ }
export const hasToken = () => !!token;
export function setToken(t) {
  token = t || "";
  try { t ? localStorage.setItem("nasiya_token", t) : localStorage.removeItem("nasiya_token"); } catch { /* e'tiborsiz */ }
}
export async function api(url, method = "GET", body) {
  const r = await fetch("/api" + url, {
    method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { setToken(""); window.dispatchEvent(new Event("nasiya-logout")); }
  if (!r.ok) throw new Error(data.error || "Xatolik yuz berdi");
  return data;
}
