import { api } from "../api";
import { go } from "../router";
import { fmt } from "../utils";
import { Ic } from "./ui";
import GlassObject from "./GlassObject";

export default function Hero({ user, sales, report, openAdd, toast }) {
  const up = sales.filter((s) => s.debt > 0 && s.nextDue).sort((a, b) => a.nextDue.localeCompare(b.nextDue))[0];
  const remind = async () => {
    try { const r = await api("/reminders/run", "POST", {}); toast(r.items.length ? `${r.items.length} ta mijozga eslatma yuborildi` : "Hozir to'lov vaqti kelgan mijoz yo'q"); }
    catch (e) { toast(e.message); }
  };
  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">{user.shopName.toUpperCase()} · QARZLAR</p>
          <h1>Qarzni ko'ring.<br />Keyingi qadamni <span className="it">belgilang.</span></h1>
          <p className="lead">Kim qancha qarz va qachon to'lashi kerakligi bir joyda. To'lov vaqti kelganda mijozga xabar o'zi ketadi.</p>
          <div className="btns">
            <button className="pill lime" onClick={openAdd}>+ Qo'shish</button>
            <button className="pill" onClick={() => go("/report")}>Hisobotni ko'rish →</button>
          </div>
          <div className="np">
            <Ic><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></Ic>
            <div><b>Keyingi to'lov</b><small>{up ? `${up.customer} · ${up.product} · ${up.nextDue}` : "Hozircha rejalashtirilgan to'lov yo'q"}</small></div>
            <button className="go" aria-label="To'lovlarga o'tish" onClick={() => go("/payments")}>→</button>
          </div>
        </div>
        <div className="visual">
          <GlassObject />
          <div className="fp p1">To'lovni rejalash</div>
          <div className="fp p2">Eslatmadan oldin tekshirish</div>
          <div className="wallet">
            <header>Eng katta qarzdorlar <small>jonli</small></header>
            {report.byCustomer.slice(0, 3).map((c) => <div className="row" key={c.name}>{c.name}<span>{fmt(c.debt)}</span></div>)}
            {!report.byCustomer.length && <div className="none">Qarzdor yo'q</div>}
            <button className="pill lime" onClick={remind}>Eslatmani hozir yuborish</button>
          </div>
        </div>
      </div>
      <div className="strip">
        <div className="fi"><Ic><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M3 10h18" /></Ic><div><b>{fmt(report.totalDebt)}</b><small>Jami qarzdorlik</small></div></div>
        <div className="fi"><Ic><path d="M4 16l5-5 4 4 7-8" /></Ic><div><b>{fmt(report.monthIncome)}</b><small>Shu oy tushum</small></div></div>
        <div className="fi"><Ic><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></Ic><div><b>{fmt(report.totalOverdue)}</b><small>Kechikkan to'lovlar</small></div></div>
      </div>
    </>
  );
}
