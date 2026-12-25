import { useState } from "react";
import { api } from "../api";
import { go } from "../router";
import { fmt, intOf } from "../utils";
import { Errors, Cta } from "./ui";

export default function Payments({ sales, params, refresh, toast }) {
  const [f, setF] = useState({ saleId: params.s || "", amount: "" });
  const [errs, setErrs] = useState({});
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); };
  const open = sales.filter((s) => s.debt > 0), cur = open.find((s) => s.id === f.saleId);

  const submit = async (e) => {
    e.preventDefault();
    const amount = intOf(f.amount);
    const x = {
      saleId: !f.saleId ? "Savdoni tanlang." : "",
      amount: isNaN(amount) ? "Summa butun son bo'lsin, masalan 500000." : amount < 1 ? "Summa 0 dan katta bo'lishi kerak."
        : cur && amount > cur.debt ? `Summa qarzdan oshmasin. Qolgan qarz: ${fmt(cur.debt)}.` : "",
    };
    setErrs(x); if (Object.values(x).some(Boolean)) return;
    try {
      const r = await api("/payments", "POST", f);
      await refresh(); toast("To'lov kiritildi. Qolgan qarz: " + fmt(r.debt)); go("/");
    } catch (err) { setErrs({ server: err.message }); }
  };

  return (
    <main className="work">
      <h1>To'lov kiriting, <span className="it">qarz kamayadi</span></h1>
      <p className="sub">Qisman to'lov ham bo'ladi. Qoldiq avtomatik hisoblanadi.</p>
      <form onSubmit={submit} noValidate>
        <select value={f.saleId} onChange={set("saleId")} aria-invalid={!!errs.saleId}>
          <option value="">Mijozni tanlang</option>
          {open.map((s) => <option key={s.id} value={s.id}>{s.customer}: {s.product} (qarz {fmt(s.debt)})</option>)}
        </select>
        <input type="number" min="1" placeholder={cur ? `Summa (ko'pi bilan ${cur.debt})` : "Summa"} value={f.amount} onChange={set("amount")} aria-invalid={!!errs.amount} />
        <Cta>To'lov kiritish</Cta>
        <Errors errs={errs} />
      </form>
    </main>
  );
}
