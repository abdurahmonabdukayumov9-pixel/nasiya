import { useEffect } from "react";
import { go } from "../router";

const OPTS = [
  ["/new", "Yangi nasiya", "Mijoz, mahsulot, narx va muddat"],
  ["/payments", "To'lov kiritish", "Mavjud qarzga to'lov qabul qilish"],
];

export default function AddChooser({ open, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="addTitle" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mbox">
        <h2 id="addTitle">Nimani qo'shmoqchisiz?</h2>
        <p className="s">Tanlang, tegishli bo'limga o'tasiz.</p>
        <div className="opts">
          {OPTS.map(([to, t, d]) => <button key={to} className="opt" onClick={() => { onClose(); go(to); }}><span><b>{t}</b><small>{d}</small></span></button>)}
        </div>
      </div>
    </div>
  );
}
