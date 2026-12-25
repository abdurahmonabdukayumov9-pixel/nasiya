import { fmt } from "../utils";
import { Empty } from "./ui";

export default function Report({ report: r }) {
  return (
    <main className="work">
      <h1>Pul qayerda, <span className="it">bir qarashda</span></h1>
      <p className="sub">Umumiy qarz, oylik tushum va kechikkan to'lovlar.</p>
      <div className="stats">
        <div className="stat d"><small>Jami qarzdorlik</small><b>{fmt(r.totalDebt)}</b></div>
        <div className="stat"><small>Oylik tushum</small><b>{fmt(r.monthIncome)}</b></div>
        <div className="stat"><small>Kechikkan to'lovlar</small><b style={{ color: "var(--bad)" }}>{fmt(r.totalOverdue)}</b></div>
      </div>
      <h2>Mijozlar bo'yicha qarz</h2>
      <div className="list">
        {r.byCustomer.map((c) => <div className="item" key={c.name}><div className="t">{c.name}</div><div className="r">{fmt(c.debt)}</div></div>)}
        {!r.byCustomer.length && <Empty>Qarzdor yo'q.</Empty>}
      </div>
    </main>
  );
}
