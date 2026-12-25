import { useState } from "react";
import { api } from "../api";
import { fmt } from "../utils";
import { Empty } from "./ui";

export default function Customers({ customers, toast, openSms }) {
  const [q, setQ] = useState("");
  const [hist, setHist] = useState(null);
  const list = customers.filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(q.trim().toLowerCase()));
  const history = async (c) => { try { setHist({ name: c.name, items: await api(`/customers/${c.id}/history`) }); } catch (e) { toast(e.message); } };

  return (
    <main className="work">
      <h1>Mijozlar <span className="it">ro'yxati</span></h1>
      <p className="sub">Yangi mijoz "Yangi nasiya" orqali qo'shiladi.</p>
      <input placeholder="Ism yoki telefon bo'yicha qidirish" style={{ width: "100%" }} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list">
        {list.map((c) => (
          <div className="item" key={c.id}>
            <div><div className="t">{c.name}</div><div className="s">{c.phone}</div></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="ghost" onClick={() => history(c)}>Xaridlar</button>
              <button className="ghost" onClick={() => openSms({ name: c.name, phone: c.phone, customerId: c.id, text: `Hurmatli ${c.name}! ` })}>Xabar</button>
            </div>
          </div>
        ))}
        {!list.length && <Empty>Mijoz topilmadi.</Empty>}
      </div>
      {hist && (
        <div>
          <h2>Xaridlar: {hist.name}</h2>
          <div className="list">
            {hist.items.map((s) => (
              <div className="item" key={s.id}>
                <div><div className="t">{s.product}</div><div className="s">{s.imei ? `IMEI ${s.imei} · ` : ""}{fmt(s.price)} · {s.months} oy · {s.rate}%/oy</div></div>
                <div className="r">{s.debt > 0 ? fmt(s.debt) : <span className="tag ok">To'langan</span>}</div>
              </div>
            ))}
            {!hist.items.length && <Empty>Xarid yo'q.</Empty>}
          </div>
        </div>
      )}
    </main>
  );
}
