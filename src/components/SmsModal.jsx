import { useEffect, useState } from "react";
import { api } from "../api";

export default function SmsModal({ ctx, onClose, toast }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (ctx) setText(ctx.text); }, [ctx]);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  if (!ctx) return null;

  // sms: havolasi telefondagi "Xabarlar" ilovasini raqam va matn bilan ochadi
  const href = `sms:${ctx.phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}`;
  const ai = async () => {
    setBusy(true);
    try { const r = await api(`/sales/${ctx.saleId}/ai-text`, "POST", { kind: ctx.kind || "reminder" }); setText(r.text); toast(r.ai ? "AI xabarni yozdi" : "AI ulanmagan, tayyor matn qo'yildi"); }
    catch (err) { toast(err.message); }
    setBusy(false);
  };
  const send = async () => {
    try {
      const r = await api("/sms", "POST", { customerId: ctx.customerId, text: text.trim() });
      onClose(); toast(r.demo ? "Demo: SMS xizmati ulanmagan, matn server konsolida ko'rinadi" : "SMS yuborildi");
    } catch (err) { toast(err.message); }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="smsTitle" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mbox">
        <h2 id="smsTitle">Mijozga xabar</h2>
        <p className="s">{ctx.name} · {ctx.phone}</p>
        <textarea rows={6} maxLength={480} aria-label="Xabar matni" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        <div className="mact">
          {ctx.saleId && <button className="pill" type="button" onClick={ai} disabled={busy}>{busy ? "Yozilmoqda..." : "AI yozsin"}</button>}
          <button className="pill lime" type="button" onClick={send}>SMS yuborish</button>
          <a className="pill" href={href}>Telefon Xabarlarida ochish</a>
          <button className="pill" type="button" onClick={onClose}>Yopish</button>
        </div>
        <p className="hint">"SMS yuborish" server orqali mijoz raqamiga yuboradi (Eskiz.uz ulangan bo'lsa). "Telefon Xabarlarida ochish" esa sizning telefoningizdagi SMS ilovasini mijoz raqami va matn bilan ochadi.</p>
      </div>
    </div>
  );
}
