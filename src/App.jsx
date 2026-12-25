import { useCallback, useEffect, useState } from "react";
import { api, hasToken } from "./api";
import { useRoute } from "./router";
import Auth from "./components/Auth";
import Debts from "./components/Debts";
import NewDeal from "./components/NewDeal";
import Customers from "./components/Customers";
import Payments from "./components/Payments";
import Report from "./components/Report";
import Settings from "./components/Settings";
import AddChooser from "./components/AddChooser";
import SmsModal from "./components/SmsModal";

const TABS = [["/", "Qarzlar"], ["/customers", "Mijozlar"], ["/payments", "To'lovlar"], ["/report", "Hisobot"], ["/settings", "Sozlamalar"]];

export default function App() {
  const { path, params } = useRoute();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState({});
  const [booting, setBooting] = useState(hasToken());
  const [menu, setMenu] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [report, setReport] = useState({ totalDebt: 0, monthIncome: 0, totalOverdue: 0, byCustomer: [] });
  const [rates, setRates] = useState({});
  const [sms, setSms] = useState(null);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState("");

  const toast = useCallback((t) => { setMsg(t); setTimeout(() => setMsg(""), 3000); }, []);
  const onAuth = (u, s) => { setUser(u); setStatus(s); };
  const logout = useCallback(() => { setUser(null); setCustomers([]); setSales([]); location.hash = "/"; }, []);

  // Sahifa ochilganda token bo'lsa, boshliqni tiklaymiz
  useEffect(() => {
    if (!hasToken()) return;
    api("/me").then((r) => onAuth(r.user, r.status)).catch(() => {}).finally(() => setBooting(false));
  }, []);
  useEffect(() => { addEventListener("nasiya-logout", logout); return () => removeEventListener("nasiya-logout", logout); }, [logout]);

  const refresh = useCallback(async () => {
    try {
      const [c, s, r] = await Promise.all([api("/customers"), api("/sales"), api("/report")]);
      setCustomers(c); setSales(s); setReport(r);
    } catch (e) { toast(e.message); }
  }, [toast]);
  useEffect(() => {
    if (!user) return;
    refresh();
    api("/rates").then((a) => setRates(Object.fromEntries(a.map((x) => [x.months, x.rate])))).catch(() => {});
  }, [user, refresh]);

  useEffect(() => { window.scrollTo(0, 0); setMenu(false); }, [path]);
  useEffect(() => {
    const out = (e) => !e.target.closest(".top") && setMenu(false);
    const esc = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("click", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", out); document.removeEventListener("keydown", esc); };
  }, []);

  if (booting) return <div className="bg" />;
  if (!user) return <><div className="bg"><i className="beam b1" /><i className="beam b2" /></div><Auth onAuth={onAuth} /></>;

  const common = { user, customers, sales, rates, report, params, refresh, toast, openSms: setSms };
  const pages = {
    "/": <Debts {...common} openAdd={() => setAdding(true)} />,
    "/new": <NewDeal {...common} />,
    "/customers": <Customers {...common} />,
    "/payments": <Payments key={params.s || "p"} {...common} />,
    "/report": <Report report={report} />,
    "/settings": <Settings user={user} status={status} onUser={setUser} onLogout={logout} toast={toast} />,
  };

  return (
    <>
      <div className="bg"><i className="beam b1" /><i className="beam b2" /></div>
      <div className="page">
        <header className="top">
          <button className="menubtn" aria-expanded={menu} aria-controls="nav" aria-label={menu ? "Menyuni yopish" : "Menyuni ochish"} onClick={() => setMenu(!menu)}>{menu ? "✕" : "☰"}</button>
          <div className="logo">NASIYA</div>
          <nav id="nav" className={menu ? "open" : ""} aria-label="Bo'limlar">
            {TABS.map(([p, l]) => <a key={p} href={"#" + p} className={path === p ? "on" : ""}>{l}</a>)}
          </nav>
          <div className="acts">
            <a className="pill" href="#/payments">To'lov kiritish</a>
            <button className="pill lime" onClick={() => setAdding(true)}>+ Qo'shish</button>
          </div>
        </header>
        {pages[path] || pages["/"]}
      </div>
      <AddChooser open={adding} onClose={() => setAdding(false)} />
      <SmsModal ctx={sms} onClose={() => setSms(null)} toast={toast} />
      <div id="msg" role="status" style={{ display: msg ? "block" : "none" }}>{msg}</div>
    </>
  );
}
