import { useState } from "react";
import { api } from "../api";
import { go } from "../router";
import { fmt, intOf, fmtPhone, phoneDigits, nameErr, phoneErr, imeiOk } from "../utils";
import { Errors, Cta } from "./ui";

const EMPTY = { firstName: "", lastName: "", phone: "", product: "", imei: "", price: "", down: "0", months: "" };
const MODELS = ["iPhone 15", "iPhone 14", "Samsung Galaxy S23", "Samsung Galaxy S24", "Samsung Galaxy A55", "Xiaomi Redmi Note 13", "Xiaomi 14T", "Honor X8b", "Realme C67"];

// Yangi mijoz + telefon + nasiya shartlari: bitta forma
export default function NewDeal({ customers, rates, refresh, toast, openSms, user }) {
  const phoneShop = /^telefon/i.test(user.sells || "Telefon");
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => {
    let v = e.target.value;
    if (k === "phone") v = fmtPhone(phoneDigits(v));
    if (k === "imei") v = v.replace(/\D/g, "").slice(0, 15);
    const next = { ...f, [k]: v };
    if (k === "phone" && phoneDigits(v).length === 9) { // shu raqamli mijoz bor bo'lsa, ismi o'zi chiqadi
      const c = customers.find((x) => phoneDigits(x.phone) === phoneDigits(v));
      if (c) { next.firstName = c.firstName; next.lastName = c.lastName; }
    }
    setF(next); setErrs({ ...errs, [k]: "" });
  };
  const known = phoneDigits(f.phone).length === 9 && customers.find((x) => phoneDigits(x.phone) === phoneDigits(f.phone));

  const p = +f.price, dn = +f.down || 0, m = +f.months, r = rates[m];
  const calc = p > dn && r ? (() => { const interest = Math.round((p - dn) * r * m / 100), total = p - dn + interest; return { r, interest, total, monthly: Math.round(total / m) }; })() : null;

  const submit = async (e) => {
    e.preventDefault();
    const price = intOf(f.price), down = intOf(f.down || "0"), product = f.product.trim();
    const x = {
      firstName: nameErr(f.firstName.trim(), "Ism"),
      lastName: nameErr(f.lastName.trim(), "Familiya"),
      phone: phoneErr(f.phone),
      product: product.length < 2 ? "Mahsulot nomini kiriting." : product.length > 60 ? "Nom juda uzun (60 belgidan oshmasin)." : "",
      imei: !phoneShop ? "" : !/^\d{15}$/.test(f.imei) ? "IMEI 15 ta raqam bo'lishi kerak (telefonda *#06# ni tering)." : !imeiOk(f.imei) ? "IMEI noto'g'ri. Raqamlarni qayta tekshiring." : "",
      price: isNaN(price) ? "Narx butun son bo'lsin, masalan 8500000." : price < 1000 ? "Narx kamida 1 000 so'm bo'lishi kerak." : price > 1e9 ? "Narx 1 000 000 000 so'mdan oshmasin." : "",
      down: isNaN(down) ? "Boshlang'ich to'lov butun son bo'lsin (yo'q bo'lsa 0)." : down >= price ? "Boshlang'ich to'lov narxdan kam bo'lishi kerak." : "",
      months: !rates[f.months] ? "Muddatni tanlang (ko'pi bilan 12 oy)." : "",
    };
    setErrs(x); if (Object.values(x).some(Boolean)) return;
    setBusy(true);
    try {
      const d = await api("/deals", "POST", { ...f, firstName: f.firstName.trim(), lastName: f.lastName.trim(), product });
      await refresh(); toast(`Saqlandi: ${d.name}, ${d.product}. Oyiga ${fmt(d.monthly)}`);
      go("/");
      // Mijoz raqamiga tasdiq xabari tayyor turadi
      openSms({ name: d.name, phone: d.phone, customerId: d.customerId, saleId: d.saleId, kind: "confirm",
        text: `Hurmatli ${d.name}! Siz ${d.product} mahsulotini nasiyaga oldingiz. Narxi: ${fmt(price)}, boshlang'ich to'lov: ${fmt(down)}, muddat: ${f.months} oy. Oyiga ${fmt(d.monthly)} to'laysiz, birinchi to'lov: ${d.firstDue}. Rahmat!` });
    } catch (err) { setErrs({ server: err.message }); }
    setBusy(false);
  };

  return (
    <main className="work">
      <h1>Yangi nasiya, <span className="it">aniq shartlar</span></h1>
      <p className="sub">Mijoz va mahsulot ma'lumotlarini kiriting. Foiz muddatga qarab o'zi hisoblanadi.</p>
      <form className="grid2" onSubmit={submit} noValidate>
        <div className="fl">Mijoz</div>
        <input placeholder="Ism" autoComplete="off" value={f.firstName} onChange={set("firstName")} aria-invalid={!!errs.firstName} />
        <input placeholder="Familiya" autoComplete="off" value={f.lastName} onChange={set("lastName")} aria-invalid={!!errs.lastName} />
        <input className="full" type="tel" inputMode="tel" placeholder="Telefon raqami: +998 90 123 45 67" autoComplete="off" value={f.phone} onChange={set("phone")} aria-invalid={!!errs.phone} />
        {known && <div className="full hint2">Bu mijoz bor: <b>{known.name}</b>. Yangi nasiya shu mijozga qo'shiladi.</div>}

        <div className="fl">Qaysi mahsulot nasiyaga olindi ({user.sells || "Telefon"})</div>
        <input list={phoneShop ? "models" : undefined} placeholder={phoneShop ? "Rusumi (masalan: Samsung Galaxy S23)" : "Mahsulot nomi"} value={f.product} onChange={set("product")} aria-invalid={!!errs.product} />
        <datalist id="models">{MODELS.map((x) => <option key={x} value={x} />)}</datalist>
        {phoneShop && <div>
          <input style={{ width: "100%" }} inputMode="numeric" placeholder="IMEI (15 ta raqam)" value={f.imei} onChange={set("imei")} aria-invalid={!!errs.imei} />
          <div className="hint2">{f.imei.length}/15 {f.imei.length === 15 && (imeiOk(f.imei) ? "· IMEI to'g'ri" : "· IMEI noto'g'ri")}</div>
        </div>}

        <div className="fl">To'lov shartlari</div>
        <input type="number" min="1" placeholder="Mahsulot narxi (so'm)" value={f.price} onChange={set("price")} aria-invalid={!!errs.price} />
        <input type="number" min="0" placeholder="Boshlang'ich to'lov (so'm)" value={f.down} onChange={set("down")} aria-invalid={!!errs.down} />
        <select className="full" value={f.months} onChange={set("months")} aria-invalid={!!errs.months}>
          <option value="">Necha oyga? (ko'pi bilan 12)</option>
          {Object.entries(rates).map(([mm, rr]) => <option key={mm} value={mm}>{mm} oy, oyiga {rr}%</option>)}
        </select>
        <div className="calc full">
          {calc ? <>Foiz: <b>{calc.r}%</b> oyiga. Ustama: <b>{fmt(calc.interest)}</b>. Jami to'lov: <b>{fmt(calc.total)}</b>. Oyiga: <b>{fmt(calc.monthly)}</b>.</>
            : "Narx va muddatni tanlang: foiz va oylik to'lov shu yerda hisoblanadi."}
        </div>
        <div className="full"><Cta disabled={busy}>Nasiyani saqlash</Cta></div>
        <div className="full"><Errors errs={errs} /></div>
      </form>
    </main>
  );
}
