import { useState } from "react";
import { fmt } from "../utils";
import { Empty } from "./ui";
import Hero from "./Hero";

// BOSH SAHIFA: faqat qarzlar
export default function Debts({ user, sales, report, toast, openSms, openAdd }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const all = sales.filter((s) => s.debt > 0);
  const rows = all
    .filter((s) => !only || s.overdue > 0)
    .filter((s) => `${s.customer} ${s.phone} ${s.product}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (b.overdue > 0) - (a.overdue > 0) || (a.nextDue || "9").localeCompare(b.nextDue || "9"));

  const msg = (s) => `Hurmatli ${s.customer}! "${user.shopName}" do'konidan ${s.product} mahsulotini nasiyaga olgansiz. Qolgan qarzingiz: ${fmt(s.debt)}. ${s.overdue > 0 ? `Hozir ${fmt(s.overdue)} to'lash vaqti keldi. ` : ""}Aloqa: ${user.phone}`;

  return (
    <>
      <Hero user={user} sales={sales} report={report} openAdd={openAdd} toast={toast} />
      <main className="work" id="work">
        <h1>Qarzlar <span className="it">ro'yxati</span></h1>
        <p className="sub">Kechikkanlar tepada. To'lov kiriting yoki mijozga xabar yuboring.</p>
        {all.length > 0 && (
          <>
            <div className="chips">
              <button className={"chip" + (!only ? " on" : "")} onClick={() => setOnly(false)}>Hammasi ({all.length})</button>
              <button className={"chip" + (only ? " on" : "")} onClick={() => setOnly(true)}>Kechikkan ({all.filter((s) => s.overdue > 0).length})</button>
            </div>
            <input placeholder="Ism, telefon yoki rusum bo'yicha qidirish" style={{ width: "100%" }} value={q} onChange={(e) => setQ(e.target.value)} />
          </>
        )}
        <div className="list">
          {rows.map((s) => (
            <div className="debt" key={s.id}>
              <div className="dmain">
                <div className="t">{s.customer} {s.overdue > 0 ? <span className="tag bad">Kechikkan {fmt(s.overdue)}</span> : <span className="tag ok">Muddatida</span>}</div>
                <div className="s">{s.phone} · {s.product}</div>
              </div>
              <div className="dprog">
                <div className="bar"><i style={{ width: Math.min(100, Math.round((s.paid / s.toPay) * 100)) + "%" }} /></div>
                <div className="s">To'langan {fmt(s.paid)} / {fmt(s.toPay)} · keyingi: {s.overdue > 0 ? s.dueDate : s.nextDue || "-"}</div>
              </div>
              <div className="damt">{fmt(s.debt)}</div>
              <div className="dact">
                <a className="ghost" href={`#/payments?s=${s.id}`}>To'lov</a>
                <button className="ghost" onClick={() => openSms({ name: s.customer, phone: s.phone, customerId: s.customerId, saleId: s.id, kind: "reminder", text: msg(s) })}>Xabar</button>
              </div>
            </div>
          ))}
          {!all.length && (
            <Empty>
              Hali qarz yo'q. Birinchi nasiyani qo'shing.<br /><br />
              <button className="pill lime" onClick={openAdd}>+ Yangi nasiya</button>
            </Empty>
          )}
          {all.length > 0 && !rows.length && <Empty>Hech narsa topilmadi.</Empty>}
        </div>
      </main>
    </>
  );
}
