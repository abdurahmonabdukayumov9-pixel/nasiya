import { useEffect, useState } from "react";
// Oddiy hash-router: #/customers?c=123
const parse = () => {
  const [path, qs = ""] = (location.hash.replace(/^#/, "") || "/").split("?");
  return { path, params: Object.fromEntries(new URLSearchParams(qs)) };
};
export function useRoute() {
  const [r, setR] = useState(parse);
  useEffect(() => { const f = () => setR(parse()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return r;
}
export const go = (p) => { location.hash = p; };
