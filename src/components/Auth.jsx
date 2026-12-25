import { useState } from "react";
import { api, setToken } from "../api";
import { fmtPhone, phoneDigits, nameErr, phoneErr } from "../utils";
import { Errors, Cta } from "./ui";

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ shopName: "", ownerName: "", sells: "", phone: "", password: "" });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const reg = mode === "register";
  const set = (k) => (e) => { setF({ ...f, [k]: k === "phone" ? fmtPhone(phoneDigits(e.target.value)) : e.target.value }); setErrs({ ...errs, [k]: "" }); };

  const submit = async (e) => {
    e.preventDefault();
    const x = {
      shopName: reg && f.shopName.trim().length < 2 ? "Do'kon nomini kiriting (kamida 2 belgi)." : "",
      ownerName: reg ? nameErr(f.ownerName.trim(), "Ismingiz") : "",
      sells: reg && f.sells.trim().length < 2 ? "Nima sotishingizni yozing (masalan: Telefon)." : "",
      phone: phoneErr(f.phone),
      password: f.password.length < (reg ? 6 : 1) ? (reg ? "Parol kamida 6 belgi bo'lsin." : "Parolni kiriting.") : "",
    };
    setErrs(x); if (Object.values(x).some(Boolean)) return;
    setBusy(true);
    try {
      const r = await api(reg ? "/auth/register" : "/auth/login", "POST", f);
      setToken(r.token); onAuth(r.user, r.status);
    } catch (err) { setErrs({ server: err.message }); }
    setBusy(false);
  };

  return (
    <div className="auth">
      <div>
        <div className="logo" style={{ marginBottom: 36 }}>NASIYA</div>
        <p className="eyebrow">DO'KON BOSHLIG'I UCHUN</p>
        <h1>Qarzlaringiz <span className="it">nazoratda.</span></h1>
        <p className="lead" style={{ color: "#bfd0c6", fontSize: 18, lineHeight: 1.55, maxWidth: 440 }}>
          Mahsulotni nasiyaga bergan mijozlaringiz, ularning to'lovlari va muddati bir joyda. To'lov vaqti kelganda mijozga xabarni AI o'zi yozib yuboradi.
        </p>
      </div>
      <div className="card">
        <div className="tabs">
          <button type="button" className={!reg ? "on" : ""} onClick={() => { setMode("login"); setErrs({}); }}>Kirish</button>
          <button type="button" className={reg ? "on" : ""} onClick={() => { setMode("register"); setErrs({}); }}>Ro'yxatdan o'tish</button>
        </div>
        <form onSubmit={submit} noValidate>
          {reg && <input placeholder="Do'kon nomi" value={f.shopName} onChange={set("shopName")} aria-invalid={!!errs.shopName} />}
          {reg && <input placeholder="Ismingiz" autoComplete="name" value={f.ownerName} onChange={set("ownerName")} aria-invalid={!!errs.ownerName} />}
          {reg && <input list="sells" placeholder="Nima sotasiz? (masalan: Telefon)" value={f.sells} onChange={set("sells")} aria-invalid={!!errs.sells} />}
          <datalist id="sells">{["Telefon", "Maishiy texnika", "Mebel", "Kompyuter", "Kiyim-kechak"].map((v) => <option key={v} value={v} />)}</datalist>
          <input type="tel" inputMode="tel" placeholder={reg ? "Sizning telefon raqamingiz: +998 90 123 45 67" : "+998 90 123 45 67"} autoComplete="tel" value={f.phone} onChange={set("phone")} aria-invalid={!!errs.phone} />
          <input type="password" placeholder={reg ? "Parol (kamida 6 belgi)" : "Parol"} autoComplete={reg ? "new-password" : "current-password"} value={f.password} onChange={set("password")} aria-invalid={!!errs.password} />
          <Cta disabled={busy}>{reg ? "Ro'yxatdan o'tish" : "Kirish"}</Cta>
          <Errors errs={errs} />
        </form>
      </div>
    </div>
  );
}
