import { useState } from "react";
import { api, setToken } from "../api";
import { Errors, Cta } from "./ui";

export default function Settings({ user, status, onUser, onLogout, toast }) {
  const [f, setF] = useState({ shopName: user.shopName, telegramChatId: user.telegramChatId });
  const [errs, setErrs] = useState({});
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (f.shopName.trim().length < 2) return setErrs({ shopName: "Do'kon nomini kiriting (kamida 2 belgi)." });
    if (f.telegramChatId && !/^-?\d{5,15}$/.test(f.telegramChatId)) return setErrs({ tg: "Telegram ID faqat raqamlardan iborat bo'lsin." });
    try { const r = await api("/me", "PUT", f); onUser(r.user); setErrs({}); toast("Saqlandi"); } catch (err) { setErrs({ server: err.message }); }
  };
  const remind = async () => {
    setBusy(true);
    try { setRun((await api("/reminders/run", "POST", { force: true })).items); } catch (err) { toast(err.message); }
    setBusy(false);
  };
  const Chip = ({ on, children }) => <span className={"tag " + (on ? "ok" : "")}>{children}: {on ? "ulangan" : "ulanmagan"}</span>;

  return (
    <main className="work">
      <h1>Sozlamalar <span className="it">va eslatmalar</span></h1>
      <p className="sub">Boshliq: {user.ownerName} · {user.phone}</p>
      <form onSubmit={save} noValidate>
        <input placeholder="Do'kon nomi (xabarlarda ko'rinadi)" value={f.shopName} onChange={(e) => setF({ ...f, shopName: e.target.value })} aria-invalid={!!errs.shopName} />
        <input placeholder="Telegram ID (ixtiyoriy, hisobot uchun)" value={f.telegramChatId} onChange={(e) => setF({ ...f, telegramChatId: e.target.value })} aria-invalid={!!errs.tg} />
        <Cta>Saqlash</Cta>
        <Errors errs={errs} />
      </form>

      <h2>Avtomatik eslatma</h2>
      <p className="sub" style={{ marginBottom: 12 }}>Har kuni soat 09:00 da to'lov vaqti kelgan mijozlarga AI yozgan xabar SMS bilan boradi. Hozir sinab ko'rishingiz ham mumkin.</p>
      <div className="chips"><Chip on={status.ai}>AI</Chip><Chip on={status.sms}>SMS</Chip><Chip on={status.telegram}>Telegram</Chip></div>
      <button className="pill lime" onClick={remind} disabled={busy}>{busy ? "Yuborilmoqda..." : "Eslatmani hozir yuborish"}</button>
      {run && (
        <div className="list" style={{ marginTop: 14 }}>
          {run.map((i, k) => <div className="item" key={k}><div><div className="t">{i.customer} · {i.phone}</div><div className="s">{i.text}</div></div><div className="r"><span className="tag">{i.mode === "demo" ? "demo" : i.mode}</span></div></div>)}
          {!run.length && <div className="empty">Hozir to'lov vaqti kelgan mijoz yo'q.</div>}
        </div>
      )}
      <h2>Hisob</h2>
      <button className="pill" onClick={() => { setToken(""); onLogout(); }}>Chiqish</button>
    </main>
  );
}
